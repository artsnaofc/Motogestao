import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { UserSettings } from '../types';
import { toast } from '@/lib/toast';
import { cacheManager } from '../lib/cacheManager';
import { DEFAULT_VEHICLE_CATEGORIES } from '../lib/vehicleUtils';
import { executeQuoteFetch, QuoteFetchResult } from '../lib/quoteService';
import {
  BiometricSettings,
  detectBiometricLabel,
  getBiometricSettings,
  saveBiometricSettings,
  registerBiometrics,
  removeBiometricsFromDevice,
  isPlatformAuthenticatorAvailable,
  isBiometricsConfiguredOnDevice,
  authenticateWithBiometrics,
  getFriendlyDeviceName,
} from '../lib/biometrics';

export type ProfileTabId =
  | 'all'
  | 'account'
  | 'security'
  | 'categories'
  | 'vehicle'
  | 'pizzaria'
  | 'financial';

export interface SettingsSnapshot {
  settings: UserSettings;
  personalCategories: string[];
  operationalCategories: string[];
  incomeCategories: string[];
  categoriesWithKm: string[];
  vehicleCategories: string[];
  categoryIcons: Record<string, string>;
}

const DEFAULT_INCOME_CATEGORIES = [
  'iFood',
  'Uber',
  '99Moto',
  'Particular',
  'Gorjeta',
  'Frete do Dia',
  'Pizzaria',
  'Outros',
];

const DEFAULT_OPERATIONAL_CATEGORIES = ['Combustível', 'Pedágio', 'Manutenção'];

const DEFAULT_PERSONAL_CATEGORIES = [
  'Alimentação',
  'Plano de Internet',
  'Equipamento',
  'Outras Despesas',
  'Outros',
];

export const PROTECTED_INCOME_CATEGORIES = ['Pizzaria', 'Frete do Dia', 'Outros'];
export const PROTECTED_OPERATIONAL_CATEGORIES = ['Combustível', 'Manutenção', 'Pedágio'];
export const PROTECTED_PERSONAL_CATEGORIES = ['Outros'];

export function isCategoryProtected(
  type: 'income' | 'personal' | 'operational',
  name: string
): boolean {
  if (type === 'income') return PROTECTED_INCOME_CATEGORIES.includes(name);
  if (type === 'operational') return PROTECTED_OPERATIONAL_CATEGORIES.includes(name);
  return PROTECTED_PERSONAL_CATEGORIES.includes(name);
}

function buildDefaultSettings(): UserSettings {
  return {
    user_id: '',
    full_name: '',
    pizzaria_base_deliveries: 8,
    pizzaria_base_rate: 90,
    pizzaria_daily_rate_above_base: 50,
    pizzaria_delivery_rate: 5,
    pizzaria_out_of_neighborhood_rate: 4,
    expense_categories: [...DEFAULT_OPERATIONAL_CATEGORIES, ...DEFAULT_PERSONAL_CATEGORIES],
    operational_expense_categories: [...DEFAULT_OPERATIONAL_CATEGORIES],
    personal_expense_categories: [...DEFAULT_PERSONAL_CATEGORIES],
    income_categories: [...DEFAULT_INCOME_CATEGORIES],
    vehicle_km_per_liter: 30,
    fuel_price: 6,
    default_driver_labor: 100,
    initial_balance: 0,
    brapi_token: '',
    quote_provider: 'auto',
    active_vehicle_id: '',
    default_investment_reserve_id: '',
  };
}

interface UseProfileSettingsProps {
  globalSettings: UserSettings | null;
  refreshData: (silent?: boolean, force?: boolean) => Promise<any>;
  dataLoading: boolean;
  transactions: any[];
  setActiveVehicle?: (id: string) => Promise<void>;
}

export function useProfileSettings({
  globalSettings,
  refreshData,
  dataLoading,
  transactions,
  setActiveVehicle,
}: UseProfileSettingsProps) {
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingAuth, setSavingAuth] = useState(false);
  const [savingCategoryAction, setSavingCategoryAction] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTabId>('all');
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // Biometrics states
  const [bioSupported, setBioSupported] = useState(false);
  const [bioConfigured, setBioConfigured] = useState(false);
  const [bioSettings, setBioSettings] = useState<BiometricSettings>({
    enabled: false,
    autoLockMinutes: 5,
  });
  const [bioLabel, setBioLabel] = useState<{
    name: string;
    type: 'face' | 'fingerprint' | 'generic';
  }>({ name: 'Biometria', type: 'generic' });
  const [enrollingBio, setEnrollingBio] = useState(false);
  const [testingBio, setTestingBio] = useState(false);

  const [deleteCategoryConfirm, setDeleteCategoryConfirm] = useState<{
    type: 'income' | 'personal' | 'operational';
    name: string;
  } | null>(null);
  const [editCategoryData, setEditCategoryData] = useState<{
    type: 'income' | 'personal' | 'operational';
    oldName: string;
    newName: string;
  } | null>(null);

  // Auth states
  const [email, setEmail] = useState('');
  const [originalEmail, setOriginalEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Settings states
  const [settings, setSettings] = useState<UserSettings>(() => buildDefaultSettings());
  const [personalCategories, setPersonalCategories] = useState<string[]>([
    ...DEFAULT_PERSONAL_CATEGORIES,
  ]);
  const [operationalCategories, setOperationalCategories] = useState<string[]>([
    ...DEFAULT_OPERATIONAL_CATEGORIES,
  ]);
  const [incomeCategories, setIncomeCategories] = useState<string[]>([
    ...DEFAULT_INCOME_CATEGORIES,
  ]);
  const [categoriesWithKm, setCategoriesWithKm] = useState<string[]>([]);
  const [vehicleCategories, setVehicleCategories] = useState<string[]>([
    ...DEFAULT_VEHICLE_CATEGORIES,
  ]);
  const [categoryIcons, setCategoryIcons] = useState<Record<string, string>>({});
  const [newPersonalCat, setNewPersonalCat] = useState('');
  const [newIncomeCat, setNewIncomeCat] = useState('');
  const [newOperationalCat, setNewOperationalCat] = useState('');

  // Quote testing in Profile
  const [testingProfileQuote, setTestingProfileQuote] = useState(false);
  const [profileQuoteTestResult, setProfileQuoteTestResult] = useState<QuoteFetchResult | null>(
    null
  );

  // Initial snapshot to track dirty state
  const [initialSnapshot, setInitialSnapshot] = useState<SettingsSnapshot | null>(null);
  const initializedFromCloudRef = useRef(false);
  const initializedFallbackRef = useRef(false);

  const applySnapshot = useCallback((source: UserSettings) => {
    const pers = source.personal_expense_categories?.length
      ? [...source.personal_expense_categories]
      : [...DEFAULT_PERSONAL_CATEGORIES];
    const oper = source.operational_expense_categories?.length
      ? [...source.operational_expense_categories]
      : [...DEFAULT_OPERATIONAL_CATEGORIES];
    const inc = source.income_categories?.length
      ? [...source.income_categories]
      : [...DEFAULT_INCOME_CATEGORIES];
    const kmCats = [...(source.categories_with_km || [])];
    const vehCats = source.vehicle_categories?.length
      ? [...source.vehicle_categories]
      : [...DEFAULT_VEHICLE_CATEGORIES];
    const icons = { ...(source.category_icons || {}) };

    const normalized: UserSettings = {
      ...buildDefaultSettings(),
      ...source,
      full_name: source.full_name || '',
      active_vehicle_id: source.active_vehicle_id || '',
      default_investment_reserve_id: source.default_investment_reserve_id || '',
      brapi_token: source.brapi_token || '',
      quote_provider: source.quote_provider || 'auto',
      fuel_price: Number(source.fuel_price) || 6,
      vehicle_km_per_liter: Number(source.vehicle_km_per_liter) || 30,
      initial_balance: Number(source.initial_balance) || 0,
      pizzaria_base_deliveries: Number(source.pizzaria_base_deliveries) || 8,
      pizzaria_base_rate: Number(source.pizzaria_base_rate) || 90,
      pizzaria_daily_rate_above_base: Number(source.pizzaria_daily_rate_above_base) || 50,
      pizzaria_delivery_rate: Number(source.pizzaria_delivery_rate) || 5,
      pizzaria_out_of_neighborhood_rate: Number(source.pizzaria_out_of_neighborhood_rate) || 4,
    };

    setSettings(normalized);
    setPersonalCategories(pers);
    setOperationalCategories(oper);
    setIncomeCategories(inc);
    setCategoriesWithKm(kmCats);
    setVehicleCategories(vehCats);
    setCategoryIcons(icons);

    setInitialSnapshot({
      settings: { ...normalized },
      personalCategories: [...pers],
      operationalCategories: [...oper],
      incomeCategories: [...inc],
      categoriesWithKm: [...kmCats],
      vehicleCategories: [...vehCats],
      categoryIcons: { ...icons },
    });
  }, []);

  useEffect(() => {
    let isMounted = true;

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (isMounted && data?.user?.email) {
          setEmail(prev => prev || data.user!.email!);
          setOriginalEmail(data.user.email);
        }
      })
      .catch(err => {
        console.warn('Could not fetch user email in Profile:', err);
      });

    if (globalSettings && !initializedFromCloudRef.current) {
      initializedFromCloudRef.current = true;
      applySnapshot(globalSettings);
      setLoading(false);
    } else if (!globalSettings && !dataLoading && !initializedFallbackRef.current) {
      initializedFallbackRef.current = true;
      applySnapshot(buildDefaultSettings());
      setLoading(false);
    } else if (globalSettings || !dataLoading) {
      setLoading(false);
    }

    return () => {
      isMounted = false;
    };
  }, [dataLoading, globalSettings, applySnapshot]);

  // Dirty check comparing normalized values
  const isDirty = useMemo(() => {
    if (!initialSnapshot) return false;

    const s1 = settings;
    const s0 = initialSnapshot.settings;
    if (
      (s1.full_name || '') !== (s0.full_name || '') ||
      Number(s1.vehicle_km_per_liter || 0) !== Number(s0.vehicle_km_per_liter || 0) ||
      Number(s1.fuel_price || 0) !== Number(s0.fuel_price || 0) ||
      Number(s1.default_driver_labor || 0) !== Number(s0.default_driver_labor || 0) ||
      Number(s1.initial_balance || 0) !== Number(s0.initial_balance || 0) ||
      (s1.default_investment_reserve_id || '') !== (s0.default_investment_reserve_id || '') ||
      (s1.active_vehicle_id || '') !== (s0.active_vehicle_id || '') ||
      Number(s1.pizzaria_base_deliveries || 0) !== Number(s0.pizzaria_base_deliveries || 0) ||
      Number(s1.pizzaria_base_rate || 0) !== Number(s0.pizzaria_base_rate || 0) ||
      Number(s1.pizzaria_daily_rate_above_base || 0) !==
        Number(s0.pizzaria_daily_rate_above_base || 0) ||
      Number(s1.pizzaria_delivery_rate || 0) !== Number(s0.pizzaria_delivery_rate || 0) ||
      Number(s1.pizzaria_out_of_neighborhood_rate || 0) !==
        Number(s0.pizzaria_out_of_neighborhood_rate || 0) ||
      (s1.quote_provider || 'auto') !== (s0.quote_provider || 'auto') ||
      (s1.brapi_token || '') !== (s0.brapi_token || '')
    ) {
      return true;
    }

    if (JSON.stringify(personalCategories) !== JSON.stringify(initialSnapshot.personalCategories))
      return true;
    if (
      JSON.stringify(operationalCategories) !== JSON.stringify(initialSnapshot.operationalCategories)
    )
      return true;
    if (JSON.stringify(incomeCategories) !== JSON.stringify(initialSnapshot.incomeCategories))
      return true;
    if (JSON.stringify(categoriesWithKm) !== JSON.stringify(initialSnapshot.categoriesWithKm))
      return true;
    if (JSON.stringify(vehicleCategories) !== JSON.stringify(initialSnapshot.vehicleCategories))
      return true;
    if (JSON.stringify(categoryIcons) !== JSON.stringify(initialSnapshot.categoryIcons))
      return true;

    return false;
  }, [
    settings,
    personalCategories,
    operationalCategories,
    incomeCategories,
    categoriesWithKm,
    vehicleCategories,
    categoryIcons,
    initialSnapshot,
  ]);

  const handleDiscardChanges = () => {
    if (!initialSnapshot) return;
    setSettings({ ...initialSnapshot.settings });
    setPersonalCategories([...initialSnapshot.personalCategories]);
    setOperationalCategories([...initialSnapshot.operationalCategories]);
    setIncomeCategories([...initialSnapshot.incomeCategories]);
    setCategoriesWithKm([...initialSnapshot.categoriesWithKm]);
    setVehicleCategories([...initialSnapshot.vehicleCategories]);
    setCategoryIcons({ ...initialSnapshot.categoryIcons });
    toast.info('Alterações descartadas.');
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, type, value } = e.target;
    if (type === 'number') {
      if (value === '') {
        setSettings(prev => ({ ...prev, [name]: '' as any }));
        return;
      }
      const parsed = Number(value);
      setSettings(prev => ({
        ...prev,
        [name]: Number.isNaN(parsed) ? 0 : parsed,
      }));
      return;
    }
    setSettings(prev => ({ ...prev, [name]: value }));
  };

  const handleTestQuotesInProfile = async (customTickers = 'PETR4, MXRF11, HGLG11, VALE3') => {
    const tickers = customTickers
      .split(',')
      .map(t => t.trim().toUpperCase())
      .filter(Boolean);
    if (tickers.length === 0) {
      toast.error('Informe ao menos um ativo para testar.');
      return;
    }

    setTestingProfileQuote(true);
    setProfileQuoteTestResult(null);
    try {
      const res = await executeQuoteFetch(tickers, {
        provider: settings.quote_provider || 'auto',
        brapiToken: settings.brapi_token,
      });
      setProfileQuoteTestResult(res);
      if (res.successCount > 0) {
        toast.success(`${res.successCount} cotações obtidas (${res.durationMs}ms).`);
      } else {
        toast.error('Nenhuma cotação retornada pelo provedor selecionado.');
      }
    } catch (e: any) {
      toast.error('Falha no teste: ' + (e?.message || e));
    } finally {
      setTestingProfileQuote(false);
    }
  };

  const confirmRemoveCategory = (type: 'income' | 'personal' | 'operational', cat: string) => {
    if (isCategoryProtected(type, cat)) {
      toast.error('Esta categoria é essencial e não pode ser removida.');
      return;
    }
    setDeleteCategoryConfirm({ type, name: cat });
  };

  const performDeleteCategory = async () => {
    if (!deleteCategoryConfirm || savingCategoryAction) return;
    const { type, name } = deleteCategoryConfirm;
    setSavingCategoryAction(true);

    try {
      const affected = transactions.filter(t => t.category === name);
      if (affected.length > 0) {
        const { data: userData } = await supabase.auth.getUser();
        if (userData?.user) {
          const { error } = await supabase
            .from('transactions')
            .update({ category: 'Outros' })
            .eq('category', name)
            .eq('user_id', userData.user.id);
          if (error) {
            toast.error('Não foi possível reatribuir os lançamentos desta categoria.');
            return;
          }
        }
      }

      if (type === 'income') {
        setIncomeCategories(prev => prev.filter(c => c !== name));
      } else if (type === 'personal') {
        setPersonalCategories(prev => prev.filter(c => c !== name));
      } else {
        setOperationalCategories(prev => prev.filter(c => c !== name));
      }
      setCategoriesWithKm(prev => prev.filter(c => c !== name));
      setCategoryIcons(prev => {
        if (!(name in prev)) return prev;
        const next = { ...prev };
        delete next[name];
        return next;
      });

      setDeleteCategoryConfirm(null);
      if (affected.length > 0) {
        await refreshData(true, true);
        toast.success(`Categoria "${name}" removida e ${affected.length} lançamento(s) movidos para Outros.`);
      } else {
        toast.info(`Categoria "${name}" removida. Clique em Salvar para confirmar.`);
      }
    } finally {
      setSavingCategoryAction(false);
    }
  };

  const confirmEditCategory = (type: 'income' | 'personal' | 'operational', cat: string) => {
    if (isCategoryProtected(type, cat)) {
      toast.error('Esta categoria é essencial e não pode ser renomeada.');
      return;
    }
    setEditCategoryData({ type, oldName: cat, newName: cat });
  };

  const performEditCategory = async () => {
    if (!editCategoryData || savingCategoryAction) return;
    const { type, oldName, newName } = editCategoryData;
    const trimmed = newName.trim();
    if (!trimmed) {
      toast.error('Informe um nome válido para a categoria.');
      return;
    }
    if (trimmed === oldName) {
      setEditCategoryData(null);
      return;
    }

    const list =
      type === 'income'
        ? incomeCategories
        : type === 'personal'
          ? personalCategories
          : operationalCategories;
    if (list.some(c => c.toLowerCase() === trimmed.toLowerCase() && c !== oldName)) {
      toast.error('Já existe uma categoria com esse nome.');
      return;
    }

    setSavingCategoryAction(true);
    try {
      const affected = transactions.filter(t => t.category === oldName);
      if (affected.length > 0) {
        const { data: userData } = await supabase.auth.getUser();
        if (userData?.user) {
          const { error } = await supabase
            .from('transactions')
            .update({ category: trimmed })
            .eq('category', oldName)
            .eq('user_id', userData.user.id);
          if (error) {
            toast.error('Erro ao atualizar lançamentos: ' + error.message);
            return;
          }
        }
      }

      if (type === 'income') {
        setIncomeCategories(prev => prev.map(c => (c === oldName ? trimmed : c)));
      } else if (type === 'personal') {
        setPersonalCategories(prev => prev.map(c => (c === oldName ? trimmed : c)));
      } else {
        setOperationalCategories(prev => prev.map(c => (c === oldName ? trimmed : c)));
      }

      if (categoriesWithKm.includes(oldName)) {
        setCategoriesWithKm(prev => prev.map(c => (c === oldName ? trimmed : c)));
      }

      if (categoryIcons[oldName]) {
        setCategoryIcons(prev => {
          const next = { ...prev };
          next[trimmed] = next[oldName];
          delete next[oldName];
          return next;
        });
      }

      setEditCategoryData(null);
      if (affected.length > 0) {
        await refreshData(true, true);
        toast.success(`Categoria renomeada e ${affected.length} lançamento(s) atualizados.`);
      } else {
        toast.info(`Categoria renomeada para "${trimmed}". Clique em Salvar para confirmar.`);
      }
    } finally {
      setSavingCategoryAction(false);
    }
  };

  const moveCategory = (
    type: 'income' | 'personal' | 'operational',
    index: number,
    direction: 'up' | 'down'
  ) => {
    const reorder = (prev: string[]) => {
      const targetIdx = direction === 'up' ? index - 1 : index + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[targetIdx]] = [next[targetIdx], next[index]];
      return next;
    };

    if (type === 'income') setIncomeCategories(reorder);
    else if (type === 'personal') setPersonalCategories(reorder);
    else setOperationalCategories(reorder);
  };

  const addCategory = (type: 'income' | 'personal' | 'operational') => {
    const raw =
      type === 'income'
        ? newIncomeCat
        : type === 'personal'
          ? newPersonalCat
          : newOperationalCat;
    const val = raw.trim();
    if (!val) return;

    const list =
      type === 'income'
        ? incomeCategories
        : type === 'personal'
          ? personalCategories
          : operationalCategories;

    if (list.some(c => c.toLowerCase() === val.toLowerCase())) {
      toast.error('Essa categoria já existe neste grupo.');
      return;
    }

    if (type === 'income') {
      setIncomeCategories(prev => [...prev, val]);
      setNewIncomeCat('');
    } else if (type === 'personal') {
      setPersonalCategories(prev => [...prev, val]);
      setNewPersonalCat('');
    } else {
      setOperationalCategories(prev => [...prev, val]);
      setNewOperationalCat('');
    }
  };

  const toggleCategoryKm = (cat: string) => {
    setCategoriesWithKm(prev => (prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]));
  };

  const toggleVehicleCategory = (cat: string) => {
    setVehicleCategories(prev => (prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]));
  };

  const handleResetVehicleCategories = () => {
    setVehicleCategories([...DEFAULT_VEHICLE_CATEGORIES]);
    toast.info('Categorias de veículo restauradas para o padrão.');
  };

  const handleUpdateIcon = (cat: string, iconName: string) => {
    setCategoryIcons(prev => ({
      ...prev,
      [cat]: iconName,
    }));
  };

  const handleSaveSettings = async () => {
    if (!isDirty) {
      toast.info('Não há alterações pendentes para salvar.');
      return;
    }

    if (Number(settings.fuel_price) < 0) {
      toast.error('O preço do combustível não pode ser negativo.');
      return;
    }

    setSavingSettings(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) {
        toast.error('Sessão não encontrada. Faça login novamente.');
        return;
      }

      const prevActiveVehicleId = initialSnapshot?.settings.active_vehicle_id || '';
      const nextActiveVehicleId = settings.active_vehicle_id || '';

      const normalizedSettings: UserSettings = {
        ...settings,
        user_id: userData.user.id,
        full_name: (settings.full_name || '').trim(),
        pizzaria_base_deliveries: Math.max(0, Number(settings.pizzaria_base_deliveries) || 0),
        pizzaria_base_rate: Math.max(0, Number(settings.pizzaria_base_rate) || 0),
        pizzaria_daily_rate_above_base: Math.max(
          0,
          Number(settings.pizzaria_daily_rate_above_base) || 0
        ),
        pizzaria_delivery_rate: Math.max(0, Number(settings.pizzaria_delivery_rate) || 0),
        pizzaria_out_of_neighborhood_rate: Math.max(
          0,
          Number(settings.pizzaria_out_of_neighborhood_rate) || 0
        ),
        vehicle_km_per_liter: Math.max(0, Number(settings.vehicle_km_per_liter) || 0),
        fuel_price: Math.max(0, Number(settings.fuel_price) || 0),
        weekly_goal: Number(settings.weekly_goal) || 0,
        weekly_net_goal: Number(settings.weekly_net_goal) || 0,
        default_driver_labor: Number(settings.default_driver_labor) || 0,
        initial_balance: Number(settings.initial_balance) || 0,
        brapi_token: (settings.brapi_token || '').trim(),
        quote_provider: settings.quote_provider || 'auto',
        default_investment_reserve_id: settings.default_investment_reserve_id || undefined,
        active_vehicle_id: nextActiveVehicleId || undefined,
        operational_expense_categories: operationalCategories,
        personal_expense_categories: personalCategories,
        expense_categories: [...operationalCategories, ...personalCategories],
        income_categories: incomeCategories,
        categories_with_km: categoriesWithKm,
        vehicle_categories: vehicleCategories,
        category_icons: categoryIcons,
        asset_cnpjs: settings.asset_cnpjs || {},
        rebalance_targets: settings.rebalance_targets || {},
      };

      const payload = {
        ...normalizedSettings,
        default_investment_reserve_id: normalizedSettings.default_investment_reserve_id || null,
        active_vehicle_id: normalizedSettings.active_vehicle_id || null,
        biometrics_enabled:
          typeof bioConfigured === 'boolean' && bioConfigured
            ? true
            : Boolean(globalSettings?.biometrics_enabled),
        biometrics_auto_lock_minutes: bioConfigured
          ? (bioSettings.autoLockMinutes ?? 0)
          : (globalSettings?.biometrics_auto_lock_minutes ?? 0),
        biometrics_device_info: bioConfigured
          ? {
              credential_id:
                bioSettings.credentialId ||
                globalSettings?.biometrics_device_info?.credential_id ||
                null,
              device_name:
                bioSettings.deviceName ||
                globalSettings?.biometrics_device_info?.device_name ||
                'Este Dispositivo',
              last_used_at: bioSettings.lastUsedAt || new Date().toISOString(),
              registered_at:
                bioSettings.registeredAt ||
                globalSettings?.biometrics_device_info?.registered_at ||
                new Date().toISOString(),
              type:
                bioSettings.biometricType ||
                globalSettings?.biometrics_device_info?.type ||
                'generic',
            }
          : globalSettings?.biometrics_device_info || {},
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from('user_settings').upsert(payload);

      const localKey = `user_settings_${userData.user.id}`;
      cacheManager.set(localKey, payload, undefined, 'settings');

      const snapshotSettings: UserSettings = {
        ...normalizedSettings,
        active_vehicle_id: nextActiveVehicleId,
        default_investment_reserve_id: normalizedSettings.default_investment_reserve_id || '',
      };

      setSettings(snapshotSettings);
      setInitialSnapshot({
        settings: { ...snapshotSettings },
        personalCategories: [...personalCategories],
        operationalCategories: [...operationalCategories],
        incomeCategories: [...incomeCategories],
        categoriesWithKm: [...categoriesWithKm],
        vehicleCategories: [...vehicleCategories],
        categoryIcons: { ...categoryIcons },
      });

      if (nextActiveVehicleId && nextActiveVehicleId !== prevActiveVehicleId && setActiveVehicle) {
        await setActiveVehicle(nextActiveVehicleId);
      }

      if (error) {
        console.warn('[Profile] Supabase save warning (saved locally):', error.message);
        toast.warning('Salvo neste dispositivo. A sincronização na nuvem falhou: ' + error.message);
      } else {
        toast.success('Configurações salvas com sucesso!');
      }

      await refreshData(true, true);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar as configurações.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUpdateAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const trimmedName = (settings.full_name || '').trim();
    const prevName = (initialSnapshot?.settings.full_name || '').trim();
    const emailChanged = Boolean(trimmedEmail && trimmedEmail !== originalEmail);
    const nameChanged = trimmedName !== prevName;
    const passwordChanged = newPassword.length > 0;

    if (passwordChanged && newPassword.length < 6) {
      toast.error('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (!emailChanged && !nameChanged && !passwordChanged) {
      toast.info('Nenhuma alteração de conta para atualizar.');
      return;
    }

    setSavingAuth(true);
    try {
      const updates: { email?: string; password?: string; data?: { full_name?: string } } = {};
      if (emailChanged) updates.email = trimmedEmail;
      if (passwordChanged) updates.password = newPassword;
      if (nameChanged) updates.data = { full_name: trimmedName };

      const { error } = await supabase.auth.updateUser(updates);
      if (error) throw error;

      if (nameChanged) {
        const { data: userData } = await supabase.auth.getUser();
        if (userData?.user) {
          await supabase
            .from('user_settings')
            .upsert({
              user_id: userData.user.id,
              full_name: trimmedName,
              updated_at: new Date().toISOString(),
            });

          const localKey = `user_settings_${userData.user.id}`;
          const cached = cacheManager.get<UserSettings>(localKey);
          if (cached) {
            cacheManager.set(localKey, { ...cached, full_name: trimmedName }, undefined, 'settings');
          }
        }
        setSettings(prev => ({ ...prev, full_name: trimmedName }));
        setInitialSnapshot(prev =>
          prev ? { ...prev, settings: { ...prev.settings, full_name: trimmedName } } : prev
        );
        await refreshData(true, true);
      }

      if (emailChanged) {
        setOriginalEmail(trimmedEmail);
        toast.success('Solicitação enviada! Confirme a alteração no seu email.');
      } else {
        toast.success('Dados da conta atualizados.');
      }
      setNewPassword('');
      setShowPassword(false);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao atualizar dados da conta.');
    } finally {
      setSavingAuth(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await supabase.auth.signOut();
    } finally {
      setSigningOut(false);
      setShowSignOutConfirm(false);
    }
  };

  // Biometrics handlers
  useEffect(() => {
    const loadBioState = async () => {
      const label = detectBiometricLabel();
      setBioLabel(label);
      const available = await isPlatformAuthenticatorAvailable();
      setBioSupported(available);

      const { data: userData } = await supabase.auth.getUser();
      const uid = userData?.user?.id || globalSettings?.user_id;

      let conf = Boolean(isBiometricsConfiguredOnDevice(uid));
      let bs = getBiometricSettings(uid);

      if (!conf && globalSettings?.biometrics_enabled) {
        conf = true;
        bs = {
          enabled: true,
          autoLockMinutes: globalSettings.biometrics_auto_lock_minutes ?? 0,
          credentialId: globalSettings.biometrics_device_info?.credential_id || 'bio_synced',
          deviceName: globalSettings.biometrics_device_info?.device_name || getFriendlyDeviceName(),
          registeredAt:
            globalSettings.biometrics_device_info?.registered_at || new Date().toISOString(),
          lastUsedAt:
            globalSettings.biometrics_device_info?.last_used_at || new Date().toISOString(),
          biometricType: globalSettings.biometrics_device_info?.type || label.type,
        };
        if (uid) {
          saveBiometricSettings(uid, bs);
        }
      }

      setBioConfigured(conf);
      setBioSettings(bs);
    };

    loadBioState();
  }, [
    globalSettings?.user_id,
    globalSettings?.biometrics_enabled,
    globalSettings?.biometrics_auto_lock_minutes,
    globalSettings?.biometrics_device_info,
  ]);

  const handleToggleBiometrics = async () => {
    if (enrollingBio) return;
    setEnrollingBio(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const uid = user?.id || globalSettings?.user_id || 'current_user';
      const uEmail = user?.email || email || 'usuario@motogestao.app';

      if (!bioConfigured) {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        await registerBiometrics(
          {
            id: uid,
            email: uEmail,
            name: settings.full_name || undefined,
          },
          session
        );

        saveBiometricSettings(uid, {
          enabled: true,
          autoLockMinutes: 0,
        });

        setBioConfigured(true);
        const updated = getBiometricSettings(uid);
        setBioSettings(updated);

        refreshData(true, true).catch(() => {});
        toast.success(`${bioLabel.name} ativado neste dispositivo.`);
      } else {
        await removeBiometricsFromDevice(uid);
        setBioConfigured(false);
        setBioSettings({ enabled: false, autoLockMinutes: 0 });

        refreshData(true, true).catch(() => {});
        toast.success('Biometria desativada deste dispositivo.');
      }
    } catch (err: any) {
      toast.error('Erro na configuração biométrica: ' + (err?.message || err));
    } finally {
      setEnrollingBio(false);
    }
  };

  const handleUpdateAutoLock = async (minutes: number) => {
    const { data: userData } = await supabase.auth.getUser();
    const uid = userData?.user?.id || globalSettings?.user_id || 'current_user';
    saveBiometricSettings(uid, { autoLockMinutes: minutes });
    setBioSettings(prev => ({ ...prev, autoLockMinutes: minutes }));
    toast.success(
      minutes === 0
        ? 'Bloqueio configurado para pedir sempre ao abrir o app.'
        : minutes === -1
          ? 'Bloqueio automático desativado.'
          : 'Tempo de bloqueio atualizado.'
    );
  };

  const handleTestBiometrics = async () => {
    if (testingBio) return;
    setTestingBio(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const res = await authenticateWithBiometrics(user?.id);
      if (res.success) {
        toast.success(`Leitura confirmada (${bioLabel.name}).`);
      } else {
        toast.error(res.error || 'Leitura não reconhecida.');
      }
    } catch (err: any) {
      toast.error('Falha no teste biométrico: ' + (err?.message || err));
    } finally {
      setTestingBio(false);
    }
  };

  return {
    loading,
    savingSettings,
    savingAuth,
    savingCategoryAction,
    activeTab,
    setActiveTab,
    showSignOutConfirm,
    setShowSignOutConfirm,
    signingOut,
    bioSupported,
    bioConfigured,
    bioSettings,
    bioLabel,
    enrollingBio,
    testingBio,
    deleteCategoryConfirm,
    setDeleteCategoryConfirm,
    editCategoryData,
    setEditCategoryData,
    email,
    originalEmail,
    setEmail,
    newPassword,
    setNewPassword,
    showPassword,
    setShowPassword,
    settings,
    setSettings,
    personalCategories,
    setPersonalCategories,
    operationalCategories,
    setOperationalCategories,
    incomeCategories,
    setIncomeCategories,
    categoriesWithKm,
    setCategoriesWithKm,
    vehicleCategories,
    setVehicleCategories,
    categoryIcons,
    setCategoryIcons,
    newPersonalCat,
    setNewPersonalCat,
    newIncomeCat,
    setNewIncomeCat,
    newOperationalCat,
    setNewOperationalCat,
    testingProfileQuote,
    profileQuoteTestResult,
    handleTestQuotesInProfile,
    isDirty,
    handleDiscardChanges,
    handleChange,
    confirmRemoveCategory,
    performDeleteCategory,
    confirmEditCategory,
    performEditCategory,
    moveCategory,
    addCategory,
    toggleCategoryKm,
    toggleVehicleCategory,
    handleResetVehicleCategories,
    handleUpdateIcon,
    handleSaveSettings,
    handleUpdateAuth,
    handleSignOut,
    handleToggleBiometrics,
    handleUpdateAutoLock,
    handleTestBiometrics,
  };
}
