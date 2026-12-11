import { useState, useEffect, useMemo, useRef } from 'react';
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

export interface SettingsSnapshot {
  settings: UserSettings;
  personalCategories: string[];
  operationalCategories: string[];
  incomeCategories: string[];
  categoriesWithKm: string[];
  vehicleCategories: string[];
  categoryIcons: Record<string, string>;
}

interface UseProfileSettingsProps {
  globalSettings: UserSettings | null;
  refreshData: (force?: boolean) => Promise<any>;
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
  const [activeTab, setActiveTab] = useState<
    'all' | 'security' | 'account' | 'categories' | 'vehicle' | 'pizzaria' | 'financial'
  >('all');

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
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Settings states
  const [settings, setSettings] = useState<UserSettings>({
    user_id: '',
    full_name: '',
    pizzaria_base_deliveries: 8,
    pizzaria_base_rate: 90,
    pizzaria_daily_rate_above_base: 50,
    pizzaria_delivery_rate: 5,
    pizzaria_out_of_neighborhood_rate: 4,
    expense_categories: [
      'Combustível',
      'Pedágio',
      'Manutenção',
      'Alimentação',
      'Plano de Internet',
      'Equipamento',
      'Outras Despesas',
      'Outros',
    ],
    operational_expense_categories: ['Combustível', 'Pedágio', 'Manutenção'],
    personal_expense_categories: ['Alimentação', 'Plano de Internet', 'Equipamento', 'Outras Despesas', 'Outros'],
    income_categories: ['iFood', 'Uber', '99Moto', 'Particular', 'Gorjeta', 'Frete do Dia', 'Pizzaria', 'Outros'],
    vehicle_km_per_liter: 30,
    fuel_price: 6,
    default_driver_labor: 100,
    initial_balance: 0,
    brapi_token: '',
    quote_provider: 'auto',
  });

  const [personalCategories, setPersonalCategories] = useState<string[]>([]);
  const [operationalCategories, setOperationalCategories] = useState<string[]>([]);
  const [incomeCategories, setIncomeCategories] = useState<string[]>([]);
  const [categoriesWithKm, setCategoriesWithKm] = useState<string[]>([]);
  const [vehicleCategories, setVehicleCategories] = useState<string[]>(DEFAULT_VEHICLE_CATEGORIES);
  const [categoryIcons, setCategoryIcons] = useState<Record<string, string>>({});
  const [newPersonalCat, setNewPersonalCat] = useState('');
  const [newIncomeCat, setNewIncomeCat] = useState('');
  const [newOperationalCat, setNewOperationalCat] = useState('');

  // Quote testing in Profile
  const [testingProfileQuote, setTestingProfileQuote] = useState(false);
  const [profileQuoteTestResult, setProfileQuoteTestResult] = useState<QuoteFetchResult | null>(null);

  const handleTestQuotesInProfile = async (customTickers = 'PETR4, MXRF11, HGLG11, VALE3') => {
    setTestingProfileQuote(true);
    setProfileQuoteTestResult(null);
    try {
      const tickers = customTickers.split(',').map(t => t.trim().toUpperCase()).filter(Boolean);
      const res = await executeQuoteFetch(tickers, {
        provider: settings.quote_provider || 'auto',
        brapiToken: settings.brapi_token,
      });
      setProfileQuoteTestResult(res);
      if (res.successCount > 0) {
        toast.success(`${res.successCount} cotações obtidas com sucesso (${res.durationMs}ms)!`);
      } else {
        toast.error('Nenhuma cotação retornada.');
      }
    } catch (e: any) {
      toast.error('Falha no teste: ' + (e?.message || e));
    } finally {
      setTestingProfileQuote(false);
    }
  };

  // Initial snapshot to track dirty state
  const [initialSnapshot, setInitialSnapshot] = useState<SettingsSnapshot | null>(null);
  const hasInitializedRef = useRef(false);

  useEffect(() => {
    let isMounted = true;

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (isMounted && data?.user?.email) {
          setEmail(data.user.email);
        }
      })
      .catch(err => {
        console.warn('Could not fetch user email in Profile:', err);
      });

    if (globalSettings) {
      if (!hasInitializedRef.current) {
        hasInitializedRef.current = true;
        setSettings(globalSettings);

        const pers =
          globalSettings.personal_expense_categories || [
            'Alimentação',
            'Plano de Internet',
            'Equipamento',
            'Outras Despesas',
            'Outros',
          ];
        const oper = globalSettings.operational_expense_categories || ['Combustível', 'Pedágio', 'Manutenção'];
        const inc = globalSettings.income_categories || [];
        const kmCats = globalSettings.categories_with_km || [];
        const vehCats = globalSettings.vehicle_categories || DEFAULT_VEHICLE_CATEGORIES;
        const icons = globalSettings.category_icons || {};

        setPersonalCategories(pers);
        setOperationalCategories(oper);
        setIncomeCategories(inc);
        setCategoriesWithKm(kmCats);
        setVehicleCategories(vehCats);
        setCategoryIcons(icons);

        setInitialSnapshot({
          settings: { ...globalSettings },
          personalCategories: [...pers],
          operationalCategories: [...oper],
          incomeCategories: [...inc],
          categoriesWithKm: [...kmCats],
          vehicleCategories: [...vehCats],
          categoryIcons: { ...icons },
        });
      }
      setLoading(false);
    } else if (!dataLoading) {
      setLoading(false);
    }

    return () => {
      isMounted = false;
    };
  }, [dataLoading, globalSettings]);

  // DIRTY CHECK LOGIC
  const isDirty = useMemo(() => {
    if (!initialSnapshot) return false;

    const s1 = settings;
    const s0 = initialSnapshot.settings;
    if (
      s1.full_name !== s0.full_name ||
      s1.vehicle_km_per_liter !== s0.vehicle_km_per_liter ||
      s1.fuel_price !== s0.fuel_price ||
      s1.default_driver_labor !== s0.default_driver_labor ||
      s1.initial_balance !== s0.initial_balance ||
      s1.default_investment_reserve_id !== s0.default_investment_reserve_id ||
      s1.active_vehicle_id !== s0.active_vehicle_id ||
      s1.pizzaria_base_deliveries !== s0.pizzaria_base_deliveries ||
      s1.pizzaria_base_rate !== s0.pizzaria_base_rate ||
      s1.pizzaria_daily_rate_above_base !== s0.pizzaria_daily_rate_above_base ||
      s1.pizzaria_delivery_rate !== s0.pizzaria_delivery_rate ||
      s1.pizzaria_out_of_neighborhood_rate !== s0.pizzaria_out_of_neighborhood_rate ||
      s1.quote_provider !== s0.quote_provider ||
      s1.brapi_token !== s0.brapi_token
    ) {
      return true;
    }

    if (JSON.stringify(personalCategories) !== JSON.stringify(initialSnapshot.personalCategories)) return true;
    if (JSON.stringify(operationalCategories) !== JSON.stringify(initialSnapshot.operationalCategories)) return true;
    if (JSON.stringify(incomeCategories) !== JSON.stringify(initialSnapshot.incomeCategories)) return true;
    if (JSON.stringify(categoriesWithKm) !== JSON.stringify(initialSnapshot.categoriesWithKm)) return true;
    if (JSON.stringify(vehicleCategories) !== JSON.stringify(initialSnapshot.vehicleCategories)) return true;
    if (JSON.stringify(categoryIcons) !== JSON.stringify(initialSnapshot.categoryIcons)) return true;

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
    setSettings({
      ...settings,
      [e.target.name]: e.target.type === 'number' ? Number(e.target.value) : e.target.value,
    });
  };

  const confirmRemoveCategory = (type: 'income' | 'personal' | 'operational', cat: string) => {
    if (['Pizzaria', 'Frete do Dia', 'Combustível', 'Manutenção', 'Pedágio'].includes(cat)) {
      toast.error('Esta categoria é protegida pelo sistema.');
      return;
    }
    setDeleteCategoryConfirm({ type, name: cat });
  };

  const performDeleteCategory = async () => {
    if (!deleteCategoryConfirm) return;
    const { type, name } = deleteCategoryConfirm;

    const affected = transactions.filter(t => t.category === name);
    if (affected.length > 0) {
      toast.message(`Atualizando ${affected.length} lançamentos...`);
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user) {
        const { error } = await supabase
          .from('transactions')
          .update({ category: 'Outros' })
          .eq('category', name)
          .eq('user_id', userData.user.id);
        if (error) {
          toast.error('Erro ao atualizar lançamentos.');
        } else {
          refreshData(true);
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
    setDeleteCategoryConfirm(null);
  };

  const confirmEditCategory = (type: 'income' | 'personal' | 'operational', cat: string) => {
    if (['Pizzaria', 'Frete do Dia', 'Combustível', 'Manutenção', 'Pedágio'].includes(cat)) {
      toast.error('Esta categoria é protegida pelo sistema.');
      return;
    }
    setEditCategoryData({ type, oldName: cat, newName: cat });
  };

  const performEditCategory = async () => {
    if (!editCategoryData) return;
    const { type, oldName, newName } = editCategoryData;
    const trimmed = newName.trim();
    if (!trimmed || trimmed === oldName) {
      setEditCategoryData(null);
      return;
    }

    if (type === 'income' && incomeCategories.includes(trimmed)) {
      toast.error('O novo nome da categoria já existe nos Ganhos.');
      return;
    }
    if (type === 'personal' && personalCategories.includes(trimmed)) {
      toast.error('O novo nome da categoria já existe nas Despesas Pessoais.');
      return;
    }
    if (type === 'operational' && operationalCategories.includes(trimmed)) {
      toast.error('O novo nome da categoria já existe nas Despesas Operacionais.');
      return;
    }

    const affected = transactions.filter(t => t.category === oldName);
    if (affected.length > 0) {
      toast.message(`Atualizando ${affected.length} confirmados...`);
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user) {
        const { error } = await supabase
          .from('transactions')
          .update({ category: trimmed })
          .eq('category', oldName)
          .eq('user_id', userData.user.id);
        if (error) {
          toast.error('Erro ao atualizar lançamentos: ' + error.message);
        } else {
          refreshData(true);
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
  };

  const moveCategory = (type: 'income' | 'personal' | 'operational', index: number, direction: 'up' | 'down') => {
    if (type === 'income') {
      if ((direction === 'up' && index === 0) || (direction === 'down' && index === incomeCategories.length - 1)) return;
      const newArr = [...incomeCategories];
      const targetIdx = direction === 'up' ? index - 1 : index + 1;
      [newArr[index], newArr[targetIdx]] = [newArr[targetIdx], newArr[index]];
      setIncomeCategories(newArr);
    } else if (type === 'personal') {
      if ((direction === 'up' && index === 0) || (direction === 'down' && index === personalCategories.length - 1)) return;
      const newArr = [...personalCategories];
      const targetIdx = direction === 'up' ? index - 1 : index + 1;
      [newArr[index], newArr[targetIdx]] = [newArr[targetIdx], newArr[index]];
      setPersonalCategories(newArr);
    } else {
      if ((direction === 'up' && index === 0) || (direction === 'down' && index === operationalCategories.length - 1)) return;
      const newArr = [...operationalCategories];
      const targetIdx = direction === 'up' ? index - 1 : index + 1;
      [newArr[index], newArr[targetIdx]] = [newArr[targetIdx], newArr[index]];
      setOperationalCategories(newArr);
    }
  };

  const addCategory = (type: 'income' | 'personal' | 'operational') => {
    if (type === 'income') {
      const val = newIncomeCat.trim();
      if (!val) return;
      if (incomeCategories.includes(val)) {
        toast.error('Categoria já existe!');
        return;
      }
      setIncomeCategories(prev => [...prev, val]);
      setNewIncomeCat('');
    } else if (type === 'personal') {
      const val = newPersonalCat.trim();
      if (!val) return;
      if (personalCategories.includes(val)) {
        toast.error('Categoria já existe!');
        return;
      }
      setPersonalCategories(prev => [...prev, val]);
      setNewPersonalCat('');
    } else {
      const val = newOperationalCat.trim();
      if (!val) return;
      if (operationalCategories.includes(val)) {
        toast.error('Categoria já existe!');
        return;
      }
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
    toast.info('Categorias de veículo restauradas para o padrão do sistema.');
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

    setSavingSettings(true);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    try {
      const payload = {
        user_id: userData.user.id,
        ...settings,
        pizzaria_base_deliveries: Number(settings.pizzaria_base_deliveries) || 0,
        pizzaria_base_rate: Number(settings.pizzaria_base_rate) || 0,
        pizzaria_daily_rate_above_base: Number(settings.pizzaria_daily_rate_above_base) || 0,
        pizzaria_delivery_rate: Number(settings.pizzaria_delivery_rate) || 0,
        pizzaria_out_of_neighborhood_rate: Number(settings.pizzaria_out_of_neighborhood_rate) || 0,
        vehicle_km_per_liter: Number(settings.vehicle_km_per_liter) || 0,
        fuel_price: Number(settings.fuel_price) || 0,
        weekly_goal: Number(settings.weekly_goal) || 0,
        weekly_net_goal: Number(settings.weekly_net_goal) || 0,
        default_driver_labor: Number(settings.default_driver_labor) || 0,
        initial_balance: Number(settings.initial_balance) || 0,
        brapi_token: settings.brapi_token || '',
        quote_provider: settings.quote_provider || 'auto',
        default_investment_reserve_id: settings.default_investment_reserve_id || null,
        operational_expense_categories: operationalCategories,
        personal_expense_categories: personalCategories,
        expense_categories: [...operationalCategories, ...personalCategories],
        income_categories: incomeCategories,
        categories_with_km: categoriesWithKm,
        vehicle_categories: vehicleCategories,
        active_vehicle_id: settings.active_vehicle_id || null,
        category_icons: categoryIcons,
        asset_cnpjs: settings.asset_cnpjs || {},
        rebalance_targets: settings.rebalance_targets || {},
        biometrics_enabled: bioConfigured || Boolean(globalSettings?.biometrics_enabled),
        biometrics_auto_lock_minutes: bioConfigured
          ? (bioSettings.autoLockMinutes ?? 0)
          : (globalSettings?.biometrics_auto_lock_minutes ?? 0),
        biometrics_device_info: bioConfigured
          ? {
              credential_id:
                bioSettings.credentialId || globalSettings?.biometrics_device_info?.credential_id || null,
              device_name:
                bioSettings.deviceName || globalSettings?.biometrics_device_info?.device_name || 'Este Dispositivo',
              last_used_at: new Date().toISOString(),
              registered_at:
                bioSettings.registeredAt ||
                globalSettings?.biometrics_device_info?.registered_at ||
                new Date().toISOString(),
              type: bioSettings.biometricType || globalSettings?.biometrics_device_info?.type || 'generic',
            }
          : globalSettings?.biometrics_device_info || {},
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from('user_settings').upsert(payload);

      if (error) {
        console.warn('[Profile] Supabase save warning (saving locally):', error.message);
      }

      // Update cache
      const localKey = `user_settings_${userData.user.id}`;
      cacheManager.set(localKey, payload, undefined, 'settings');

      if (settings.active_vehicle_id && setActiveVehicle) {
        await setActiveVehicle(settings.active_vehicle_id);
      }

      setInitialSnapshot({
        settings: { ...settings },
        personalCategories: [...personalCategories],
        operationalCategories: [...operationalCategories],
        incomeCategories: [...incomeCategories],
        categoriesWithKm: [...categoriesWithKm],
        vehicleCategories: [...vehicleCategories],
        categoryIcons: { ...categoryIcons },
      });

      toast.success('Configurações salvas com sucesso!');
      await refreshData(true);
    } catch (err: any) {
      toast.error(err.message || 'Erro ao salvar as configurações.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUpdateAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAuth(true);
    try {
      const updates: { email?: string; password?: string; data?: { full_name?: string } } = {};
      if (email) updates.email = email;
      if (newPassword) updates.password = newPassword;
      if (settings.full_name !== globalSettings?.full_name) {
        updates.data = { full_name: settings.full_name };
      }

      const { error } = await supabase.auth.updateUser(updates);
      if (error) throw error;

      if (settings.full_name !== globalSettings?.full_name) {
        const { data: userData } = await supabase.auth.getUser();
        if (userData.user) {
          await supabase
            .from('user_settings')
            .update({ full_name: settings.full_name })
            .eq('user_id', userData.user.id);
          refreshData(true);
        }
      }

      toast.success('Dados da conta atualizados com sucesso!');
      setNewPassword('');
    } catch (err: any) {
      toast.error(err.message || 'Erro ao atualizar dados da conta.');
    } finally {
      setSavingAuth(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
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
          registeredAt: globalSettings.biometrics_device_info?.registered_at || new Date().toISOString(),
          lastUsedAt: globalSettings.biometrics_device_info?.last_used_at || new Date().toISOString(),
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
  }, [globalSettings?.user_id, globalSettings?.biometrics_enabled]);

  const handleToggleBiometrics = async () => {
    if (enrollingBio) return;
    setEnrollingBio(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const uid = user?.id || globalSettings?.user_id || 'current_user';
      const uEmail = user?.email || email || 'usuario@financaspro.com';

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

        refreshData(true).catch(() => {});
        toast.success(`${bioLabel.name} ativado com sucesso! O app solicitará confirmação ao abrir.`);
      } else {
        await removeBiometricsFromDevice(uid);
        setBioConfigured(false);
        setBioSettings({ enabled: false, autoLockMinutes: 0 });

        refreshData(true).catch(() => {});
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
        ? 'Configurado para pedir sempre ao abrir ou alternar o app!'
        : 'Tempo de bloqueio automático atualizado!'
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
        toast.success(`Leitura biométrica confirmada com sucesso (${bioLabel.name})!`);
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
    activeTab,
    setActiveTab,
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
