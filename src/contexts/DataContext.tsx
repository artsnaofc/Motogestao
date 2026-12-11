import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Transaction, UserSettings, Reserve, ReserveTransaction, InvestmentTransaction, Dividend, DividendAnalysisMode, ValuationTarget, DividendSyncResult, DividendSyncStatus, MonthlyPatrimonySnapshot } from '../types';
import { QuoteProvider, QuoteFetchResult } from '../lib/quoteService';
import { cacheManager } from '../lib/cacheManager';
import { syncQueueManager } from '../lib/syncQueue';
import { toast } from '../lib/toast';
import { getEffectiveUserId } from '../lib/authUtils';
import { planningStorage } from '../lib/planningStorage';
import { compareByDateTimeDesc, getRtTimeMap, getTxTimeMap } from '../lib/timeUtils';

// Segregated Contexts & Hooks
import { QuotesProvider, useQuotes } from './QuotesContext';
import { ReservesProvider, useReserves } from './ReservesContext';
import { InvestmentsProvider, useInvestments } from './InvestmentsContext';
import { TransactionsProvider, useTransactions } from './TransactionsContext';
import { VehiclesProvider, useVehicles } from './VehiclesContext';

export { useQuotes } from './QuotesContext';
export { useReserves } from './ReservesContext';
export { useInvestments } from './InvestmentsContext';
export { useTransactions } from './TransactionsContext';
export { useVehicles } from './VehiclesContext';

// Global In-Flight Request Deduplicator for master data fetching
let activeRefreshPromise: Promise<void> | null = null;

export interface DataContextType {
  // Operational Transactions & Settings
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  updateTransaction: (id: string, transaction: Partial<Transaction>, options?: { silent?: boolean }) => Promise<void>;
  deleteTransaction: (id: string, options?: { silent?: boolean }) => Promise<void>;
  settings: UserSettings | null;
  loading: boolean;
  refreshData: (silent?: boolean, force?: boolean) => Promise<void>;
  globalPeriod: string;
  setGlobalPeriod: (period: string) => void;
  customDateRange: { start: string, end: string } | null;
  setCustomDateRange: (range: { start: string, end: string } | null) => void;
  hideValues: boolean;
  setHideValues: (hide: boolean) => void;

  // Reserves
  reserves: Reserve[];
  setReserves: React.Dispatch<React.SetStateAction<Reserve[]>>;
  reserveTransactions: ReserveTransaction[];
  setReserveTransactions: React.Dispatch<React.SetStateAction<ReserveTransaction[]>>;
  addReserve: (reserve: Omit<Reserve, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<void>;
  updateReserve: (id: string, reserve: Partial<Reserve>) => Promise<void>;
  deleteReserve: (id: string) => Promise<void>;
  addReserveTransaction: (rt: Omit<ReserveTransaction, 'id' | 'user_id' | 'created_at'>, options?: { silent?: boolean }) => Promise<string | undefined>;
  deleteReserveTransaction: (id: string, options?: { silent?: boolean }) => Promise<void>;
  updateReserveTransaction: (id: string, rt: Partial<ReserveTransaction>, options?: { silent?: boolean }) => Promise<void>;

  // Investments & Dividends
  investmentTransactions: InvestmentTransaction[];
  addInvestmentTransaction: (it: Omit<InvestmentTransaction, 'id' | 'user_id' | 'created_at'>) => Promise<string | undefined>;
  updateInvestmentTransaction: (id: string, it: Partial<InvestmentTransaction>) => Promise<void>;
  deleteInvestmentTransaction: (id: string) => Promise<void>;
  deleteInvestmentTransactionsByTicker: (ticker: string) => Promise<void>;
  dividends: Dividend[];
  addDividend: (div: Omit<Dividend, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  updateDividend: (id: string, div: Partial<Dividend>) => Promise<void>;
  deleteDividend: (id: string) => Promise<void>;
  updateAssetCnpj: (ticker: string, cnpj: string) => Promise<void>;
  dividendAnalysisMode: DividendAnalysisMode;
  setDividendAnalysisMode: (mode: DividendAnalysisMode) => void;
  syncDividends: (tickers?: string[]) => Promise<DividendSyncResult | null>;
  isSyncingDividends: boolean;
  dividendSyncStatus: DividendSyncStatus | null;
  fetchDividendSyncStatus: () => Promise<DividendSyncStatus | null>;
  valuationTargets: Record<string, ValuationTarget>;
  saveValuationTarget: (target: ValuationTarget) => Promise<void>;
  deleteValuationTarget: (ticker: string) => Promise<void>;

  // Market Quotes
  quotes: Record<string, number>;
  quoteVariations: Record<string, number>;
  quoteTimestamps: Record<string, string>;
  lastQuoteUpdatedAt: string | null;
  isFetchingQuotes: boolean;
  lastQuoteFetchResult: QuoteFetchResult | null;
  fetchQuotes: (
    overrideProvider?: QuoteProvider,
    overrideToken?: string,
    customTickers?: string[],
    forceRefresh?: boolean
  ) => Promise<QuoteFetchResult | undefined>;
  getQuoteAgeMinutes: (ticker: string) => number | null;
  saveMonthlyPatrimonySnapshot: (monthKey: string, snapshot: MonthlyPatrimonySnapshot) => Promise<void>;
}

export const DataContext = createContext<DataContextType | undefined>(undefined);

const getDefaultReserves = (userId: string): Reserve[] => [
  {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'res-manutencao',
    user_id: userId,
    name: 'Reserva de Manutenção',
    description: 'Fundo para manutenção preventiva e corretiva do veículo.',
    color: '#f59e0b',
    icon: 'Wrench',
    saldo_inicial: 0,
    status: 'active',
    regra_tipo: 'km',
    regra_valor: 0.15,
    regra_categorias: ['iFood', 'Uber', '99Moto', 'Pizzaria', 'Frete do Dia'],
    regra_ativa: true,
    regra_inicio_validade: new Date().toISOString(),
  },
  {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'res-emergencia',
    user_id: userId,
    name: 'Reserva de Emergência',
    description: 'Fundo para imprevistos e emergências pessoais ou do veículo.',
    color: '#ef4444',
    icon: 'ShieldAlert',
    saldo_inicial: 0,
    status: 'active',
    regra_tipo: 'bruto',
    regra_valor: 5,
    regra_categorias: ['iFood', 'Uber', '99Moto', 'Particular', 'Gorjeta', 'Frete do Dia', 'Pizzaria', 'Outros'],
    regra_ativa: true,
    regra_inicio_validade: new Date().toISOString(),
  }
];

// Inner Consumer that stitches together segregated contexts into the unified useData interface
function DataContextBridge({
  children,
  onSaveMonthlyPatrimonySnapshot
}: {
  children: ReactNode;
  onSaveMonthlyPatrimonySnapshot: (monthKey: string, snapshot: MonthlyPatrimonySnapshot) => Promise<void>;
}) {
  const transCtx = useTransactions();
  const resCtx = useReserves();
  const invCtx = useInvestments();
  const quotesCtx = useQuotes();

  const handleFetchQuotes = useCallback(async (
    overrideProvider?: QuoteProvider,
    overrideToken?: string,
    customTickers?: string[],
    forceRefresh?: boolean
  ) => {
    const portfolioTickers = invCtx.investmentTransactions.map(it => it.ticker);
    let tickersToUse = customTickers && customTickers.length > 0 
      ? customTickers 
      : portfolioTickers;
    
    // If portfolio is empty and testing, use sample benchmark tickers
    if (tickersToUse.length === 0) {
      tickersToUse = ['PETR4', 'MXRF11', 'VALE3', 'ITUB4'];
    }

    return quotesCtx.fetchQuotes(tickersToUse, overrideProvider, transCtx.settings, overrideToken, forceRefresh);
  }, [invCtx.investmentTransactions, quotesCtx, transCtx.settings]);

  // Auto-fetch quotes on load has been removed to respect user request and save API calls.
  // Quotes will only be fetched when explicitly visiting the Investments page.
  useEffect(() => {
    // No-op to avoid automatic network requests on app load
  }, []);

  const unifiedValue = useMemo<DataContextType>(() => ({
    // Transactions
    transactions: transCtx.transactions,
    setTransactions: transCtx.setTransactions,
    updateTransaction: transCtx.updateTransaction,
    deleteTransaction: transCtx.deleteTransaction,
    settings: transCtx.settings,
    loading: transCtx.loading,
    refreshData: transCtx.refreshData,
    globalPeriod: transCtx.globalPeriod,
    setGlobalPeriod: transCtx.setGlobalPeriod,
    customDateRange: transCtx.customDateRange,
    setCustomDateRange: transCtx.setCustomDateRange,
    hideValues: transCtx.hideValues,
    setHideValues: transCtx.setHideValues,

    // Reserves
    reserves: resCtx.reserves,
    setReserves: resCtx.setReserves,
    reserveTransactions: resCtx.reserveTransactions,
    setReserveTransactions: resCtx.setReserveTransactions,
    addReserve: resCtx.addReserve,
    updateReserve: resCtx.updateReserve,
    deleteReserve: resCtx.deleteReserve,
    addReserveTransaction: resCtx.addReserveTransaction,
    deleteReserveTransaction: resCtx.deleteReserveTransaction,
    updateReserveTransaction: resCtx.updateReserveTransaction,

    // Investments
    investmentTransactions: invCtx.investmentTransactions,
    addInvestmentTransaction: invCtx.addInvestmentTransaction,
    updateInvestmentTransaction: invCtx.updateInvestmentTransaction,
    deleteInvestmentTransaction: invCtx.deleteInvestmentTransaction,
    deleteInvestmentTransactionsByTicker: invCtx.deleteInvestmentTransactionsByTicker,
    dividends: invCtx.dividends,
    addDividend: invCtx.addDividend,
    updateDividend: invCtx.updateDividend,
    deleteDividend: invCtx.deleteDividend,
    updateAssetCnpj: invCtx.updateAssetCnpj,
    dividendAnalysisMode: invCtx.dividendAnalysisMode,
    setDividendAnalysisMode: invCtx.setDividendAnalysisMode,
    syncDividends: invCtx.syncDividends,
    isSyncingDividends: invCtx.isSyncingDividends,
    dividendSyncStatus: invCtx.dividendSyncStatus,
    fetchDividendSyncStatus: invCtx.fetchDividendSyncStatus,
    valuationTargets: invCtx.valuationTargets,
    saveValuationTarget: invCtx.saveValuationTarget,
    deleteValuationTarget: invCtx.deleteValuationTarget,

    // Quotes
    quotes: quotesCtx.quotes,
    quoteVariations: quotesCtx.quoteVariations,
    quoteTimestamps: quotesCtx.quoteTimestamps,
    lastQuoteUpdatedAt: quotesCtx.lastQuoteUpdatedAt,
    isFetchingQuotes: quotesCtx.isFetchingQuotes,
    lastQuoteFetchResult: quotesCtx.lastQuoteFetchResult,
    fetchQuotes: handleFetchQuotes,
    getQuoteAgeMinutes: quotesCtx.getQuoteAgeMinutes,
    saveMonthlyPatrimonySnapshot: onSaveMonthlyPatrimonySnapshot,
  }), [
    transCtx,
    resCtx,
    invCtx,
    quotesCtx,
    handleFetchQuotes,
    onSaveMonthlyPatrimonySnapshot
  ]);

  return (
    <DataContext.Provider value={unifiedValue}>
      {children}
    </DataContext.Provider>
  );
}

/**
 * Helper to fetch all rows for a user across multiple 1000-row pages from PostgREST/Supabase.
 * PostgREST defaults to max 1000 rows per query; this loop guarantees 100% complete data loading.
 */
async function fetchAllUserTableRows<T = any>(
  table: string,
  userId: string,
  orders: { column: string; ascending?: boolean }[] = [{ column: 'date', ascending: false }]
): Promise<{ data: T[] | null; error: any }> {
  const PAGE_SIZE = 1000;
  const allRows: T[] = [];
  let from = 0;

  try {
    while (true) {
      let query = supabase.from(table).select('*').eq('user_id', userId);
      for (const ord of orders) {
        query = query.order(ord.column, { ascending: ord.ascending ?? false });
      }
      const { data, error } = await query.range(from, from + PAGE_SIZE - 1);

      if (error) {
        console.error(`[DataContext] Erro ao buscar registros paginados de ${table} (offset ${from}):`, error);
        return { data: allRows.length > 0 ? allRows : null, error };
      }

      if (!data || data.length === 0) {
        break;
      }

      allRows.push(...(data as T[]));

      if (data.length < PAGE_SIZE) {
        break;
      }

      from += PAGE_SIZE;
    }

    return { data: allRows, error: null };
  } catch (err) {
    console.error(`[DataContext] Exceção na busca paginada de ${table}:`, err);
    return { data: allRows.length > 0 ? allRows : null, error: err };
  }
}

// Master DataProvider that fetches data from backend and mounts segregated providers
export function DataProvider({ children, userId: propUserId }: { children: ReactNode; userId?: string }) {
  const getInitialCache = <T,>(keySuffix: string, fallback: T): T => {
    try {
      const uid = propUserId || localStorage.getItem('financas_pro_last_user_id') || cacheManager.get<string>('current_user_id');
      if (uid) {
        const cached = cacheManager.get<T>(`${keySuffix}_${uid}`);
        if (cached !== null && cached !== undefined) return cached;
        const lastKnownOwner = cacheManager.get<string>('last_known_owner_id');
        if (lastKnownOwner === uid) {
          const generic = cacheManager.get<T>(`last_known_${keySuffix}`);
          if (generic !== null && generic !== undefined) return generic;
        }
      }
    } catch {}
    return fallback;
  };

  const [transactions, setTransactions] = useState<Transaction[]>(() => getInitialCache('transactions', []));
  const [settings, setSettings] = useState<UserSettings | null>(() => getInitialCache('user_settings', null));
  const [reserves, setReserves] = useState<Reserve[]>(() => getInitialCache('reserves', []));
  const [reserveTransactions, setReserveTransactions] = useState<ReserveTransaction[]>(() => getInitialCache('reserve_transactions', []));
  const [investmentTransactions, setInvestmentTransactions] = useState<InvestmentTransaction[]>(() => getInitialCache('investment_transactions', []));
  const [dividends, setDividends] = useState<Dividend[]>(() => getInitialCache('dividends', []));
  const [loading, setLoading] = useState(false);
  const [cloudHydrated, setCloudHydrated] = useState(false);

  const settingsRef = useRef<UserSettings | null>(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  // Fast L2 IndexedDB hydration on mount (essential when > 50 items are stored in IDB and app opens offline)
  useEffect(() => {
    let cancelled = false;
    cacheManager.init().then(() => {
      if (cancelled) return;
      const uid = propUserId || localStorage.getItem('financas_pro_last_user_id') || cacheManager.get<string>('current_user_id');
      if (!uid) return;
      const lastKnownOwner = cacheManager.get<string>('last_known_owner_id');
      const allowLastKnown = lastKnownOwner === uid;

      const localSettings = cacheManager.get<UserSettings>(`user_settings_${uid}`) || (allowLastKnown ? cacheManager.get<UserSettings>('last_known_user_settings') : null);
      if (localSettings) setSettings(prev => prev || localSettings);

      const localTxs = cacheManager.get<Transaction[]>(`transactions_${uid}`) || (allowLastKnown ? cacheManager.get<Transaction[]>('last_known_transactions') : null);
      if (localTxs && localTxs.length > 0) setTransactions(prev => (prev.length === 0 ? localTxs : prev));

      const localRes = cacheManager.get<Reserve[]>(`reserves_${uid}`) || (allowLastKnown ? cacheManager.get<Reserve[]>('last_known_reserves') : null);
      if (localRes && localRes.length > 0) setReserves(prev => (prev.length === 0 ? localRes : prev));

      const localRts = cacheManager.get<ReserveTransaction[]>(`reserve_transactions_${uid}`) || (allowLastKnown ? cacheManager.get<ReserveTransaction[]>('last_known_reserve_transactions') : null);
      if (localRts && localRts.length > 0) setReserveTransactions(prev => (prev.length === 0 ? localRts : prev));

      const localIts = cacheManager.get<InvestmentTransaction[]>(`investment_transactions_${uid}`) || (allowLastKnown ? cacheManager.get<InvestmentTransaction[]>('last_known_investment_transactions') : null);
      if (localIts && localIts.length > 0) setInvestmentTransactions(prev => (prev.length === 0 ? localIts : prev));

      const localDivs = cacheManager.get<Dividend[]>(`dividends_${uid}`) || (allowLastKnown ? cacheManager.get<Dividend[]>('last_known_dividends') : null);
      if (localDivs && localDivs.length > 0) setDividends(prev => (prev.length === 0 ? localDivs : prev));
    }).catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [propUserId]);

  const lastFetchTimestampRef = useRef<number>(0);
  const REFRESH_COOLDOWN_MS = 15000; // 15 seconds cooldown for background/silent refreshes

  const refreshData = useCallback(async (silent = false, force = false) => {
    const now = Date.now();
    // If not forced and is a silent background refresh within the cooldown window, skip redundant queries!
    if (!force && silent && (now - lastFetchTimestampRef.current < REFRESH_COOLDOWN_MS)) {
      return;
    }

    // If a master refresh is already in-flight, reuse it rather than spamming duplicate queries!
    if (activeRefreshPromise) {
      return activeRefreshPromise;
    }

    activeRefreshPromise = (async () => {
      if (!silent && !settingsRef.current) setLoading(true);
      try {
        await cacheManager.init();
        const userId = propUserId || (await getEffectiveUserId());
        if (!userId) {
          if (!silent) setLoading(false);
          return;
        }

        lastFetchTimestampRef.current = Date.now();

        // 1. Immediately hydrate all available data from user-scoped cacheManager (0ms L1/L2)
        const lastKnownOwner = cacheManager.get<string>('last_known_owner_id');
        const allowLastKnown = lastKnownOwner === userId;

        const localSettings = cacheManager.get<UserSettings>(`user_settings_${userId}`) || (allowLastKnown ? cacheManager.get<UserSettings>('last_known_user_settings') : null);
        if (localSettings) setSettings(localSettings);

        const localTxs = cacheManager.get<Transaction[]>(`transactions_${userId}`) || (allowLastKnown ? cacheManager.get<Transaction[]>('last_known_transactions') : null);
        if (localTxs) setTransactions(localTxs);

        const localRes = cacheManager.get<Reserve[]>(`reserves_${userId}`) || (allowLastKnown ? cacheManager.get<Reserve[]>('last_known_reserves') : null);
        if (localRes) setReserves(localRes);

        const localRts = cacheManager.get<ReserveTransaction[]>(`reserve_transactions_${userId}`) || (allowLastKnown ? cacheManager.get<ReserveTransaction[]>('last_known_reserve_transactions') : null);
        if (localRts) setReserveTransactions(localRts);

        const localIts = cacheManager.get<InvestmentTransaction[]>(`investment_transactions_${userId}`) || (allowLastKnown ? cacheManager.get<InvestmentTransaction[]>('last_known_investment_transactions') : null);
        if (localIts) setInvestmentTransactions(localIts);

        const localDivs = cacheManager.get<Dividend[]>(`dividends_${userId}`) || (allowLastKnown ? cacheManager.get<Dividend[]>('last_known_dividends') : null);
        if (localDivs) setDividends(localDivs);

        const isForcedOffline =
          typeof sessionStorage !== 'undefined' &&
          sessionStorage.getItem('motogestao_force_offline') === '1';

        // If device is offline or user explicitly chose offline entry, stop right here! Cache is already loaded and UI is intact!
        if ((typeof navigator !== 'undefined' && !navigator.onLine) || isForcedOffline) {
          console.log('[Finanças Pro - DataContext] Modo offline ativo. Dados servidos do cache local.');
          if (!silent) setLoading(false);
          return;
        }

        // When online: first flush any pending sync queue items
        try {
          if (syncQueueManager.getPendingCount() > 0) {
            await syncQueueManager.flushQueue(15000);
          }
        } catch (qErr) {
          console.warn('[DataContext] Aviso na sincronização prévia da fila:', qErr);
        }

        // 2. Fetch all collections in parallel with full multi-page support!
        const [settingsResult, txResult, reservesResult, rtResult, itResult, divResult] = await Promise.allSettled([
          supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
          fetchAllUserTableRows<Transaction>('transactions', userId, [
            { column: 'date', ascending: false },
            { column: 'created_at', ascending: false }
          ]),
          supabase.from('reserves').select('*').eq('user_id', userId).order('name', { ascending: true }),
          fetchAllUserTableRows<ReserveTransaction>('reserve_transactions', userId, [
            { column: 'date', ascending: false },
            { column: 'created_at', ascending: false }
          ]),
          fetchAllUserTableRows<InvestmentTransaction>('investment_transactions', userId, [
            { column: 'date', ascending: false },
            { column: 'created_at', ascending: false }
          ]),
          fetchAllUserTableRows<Dividend>('dividends', userId, [
            { column: 'date', ascending: false }
          ])
        ]);

        // Process Settings
        if (settingsResult.status === 'fulfilled' && settingsResult.value.data) {
          const settingsData = settingsResult.value.data;
          const opCats = settingsData.operational_expense_categories ? [...settingsData.operational_expense_categories] : [];
          if (!opCats.includes('Manutenção')) opCats.push('Manutenção');
          const expCats = settingsData.expense_categories ? [...settingsData.expense_categories] : [];
          if (!expCats.includes('Manutenção')) expCats.push('Manutenção');

          const rawAssetCnpjs = { ...(settingsData.asset_cnpjs || {}) } as Record<string, any>;
          const fallbackCloudSnapshots = (rawAssetCnpjs.__monthly_patrimony_snapshots || {}) as Record<string, MonthlyPatrimonySnapshot>;
          const cloudSnapshots = {
            ...fallbackCloudSnapshots,
            ...(settingsData.monthly_patrimony_snapshots || {}),
          } as Record<string, MonthlyPatrimonySnapshot>;
          const localSnapshots = cacheManager.get<Record<string, MonthlyPatrimonySnapshot>>(`monthly_patrimony_snapshots_${userId}`) || {};
          const mergedSnapshots: Record<string, MonthlyPatrimonySnapshot> = { ...cloudSnapshots };
          Object.entries(localSnapshots).forEach(([mKey, localSnap]) => {
            const cloudSnap = mergedSnapshots[mKey];
            if (!cloudSnap || (localSnap?.updatedAt && (!cloudSnap.updatedAt || localSnap.updatedAt > cloudSnap.updatedAt))) {
              mergedSnapshots[mKey] = localSnap;
            }
          });
          cacheManager.set(`monthly_patrimony_snapshots_${userId}`, mergedSnapshots, undefined, 'settings');

          const finalSettings: UserSettings = {
            ...settingsData,
            pizzaria_base_deliveries: Number(settingsData.pizzaria_base_deliveries) || 8,
            pizzaria_base_rate: Number(settingsData.pizzaria_base_rate) || 90,
            pizzaria_daily_rate_above_base: Number(settingsData.pizzaria_daily_rate_above_base) || 50,
            pizzaria_delivery_rate: Number(settingsData.pizzaria_delivery_rate) || 5,
            pizzaria_out_of_neighborhood_rate: Number(settingsData.pizzaria_out_of_neighborhood_rate) || 4,
            vehicle_km_per_liter: Number(settingsData.vehicle_km_per_liter) || 30,
            fuel_price: Number(settingsData.fuel_price) || 6,
            initial_balance: Number(settingsData.initial_balance) || 0,
            weekly_goal: Number(settingsData.weekly_goal) || 0,
            weekly_net_goal: Number(settingsData.weekly_net_goal) || 0,
            default_driver_labor: Number(settingsData.default_driver_labor) || 100,
            brapi_token: settingsData.brapi_token || '',
            quote_provider: settingsData.quote_provider || 'auto',
            operational_expense_categories: opCats,
            expense_categories: expCats,
            asset_cnpjs: rawAssetCnpjs,
            rebalance_targets: settingsData.rebalance_targets || {},
            category_icons: settingsData.category_icons || {},
            cached_quotes: settingsData.cached_quotes || {},
            monthly_patrimony_snapshots: mergedSnapshots,
            biometrics_enabled: settingsData.biometrics_enabled ?? false,
            biometrics_auto_lock_minutes: settingsData.biometrics_auto_lock_minutes ?? 0,
            biometrics_device_info: settingsData.biometrics_device_info || {},
          };
          
          // Check if settings actually changed to prevent re-render cascades
          const isSettingsEqual = settingsRef.current && 
            JSON.stringify(settingsRef.current) === JSON.stringify(finalSettings);
          if (!isSettingsEqual) {
            setSettings(finalSettings);
            settingsRef.current = finalSettings;
          }
          cacheManager.set(`user_settings_${userId}`, finalSettings, undefined, 'settings');

          if (settingsData.cached_quotes && Object.keys(settingsData.cached_quotes).length > 0) {
            cacheManager.set('cached_quotes', settingsData.cached_quotes, undefined, 'quotes');
          }
        }

        // Process Transactions
        if (txResult.status === 'fulfilled' && !txResult.value.error && txResult.value.data) {
          const txData = txResult.value.data;
          const localStored = cacheManager.get<Transaction[]>(`transactions_${userId}`) || [];
          const supaMap = new Map(txData.map(item => [item.id, item]));
          const merged: Transaction[] = [];
          const seenIds = new Set<string>();

          for (const localItem of localStored) {
            seenIds.add(localItem.id);
            if (syncQueueManager.hasPendingTaskFor('transactions', localItem.id)) {
              merged.push(localItem);
            } else if (supaMap.has(localItem.id)) {
              merged.push(supaMap.get(localItem.id)!);
            }
          }

          for (const remoteItem of txData) {
            if (!seenIds.has(remoteItem.id)) {
              merged.push(remoteItem);
            }
          }

          const txTimeMap = getTxTimeMap(userId);
          const hydratedTxMerged = merged.map(txItem => {
            if (!txItem.time && txTimeMap[txItem.id]) {
              return { ...txItem, time: txTimeMap[txItem.id] };
            }
            return txItem;
          });

          // Sort chronologically (newest first by date + time + created_at)
          hydratedTxMerged.sort(compareByDateTimeDesc);

          setTransactions(hydratedTxMerged);
          cacheManager.set(`transactions_${userId}`, hydratedTxMerged, undefined, 'transactions');
          cacheManager.set('last_known_owner_id', userId, undefined, 'transactions');
          cacheManager.set('last_known_transactions', hydratedTxMerged, undefined, 'transactions');

          // Map any transactions with card_id to local txCardMap
          const cardTxs = hydratedTxMerged.filter(t => t.card_id);
          if (cardTxs.length > 0) {
            const cardMapUpdates: Record<string, string> = {};
            cardTxs.forEach(t => {
              if (t.card_id) cardMapUpdates[t.id] = t.card_id;
            });
            const existingMap = planningStorage.getTxCardMap(userId);
            const combinedMap = { ...cardMapUpdates, ...existingMap };
            cacheManager.set(`tx_card_map_${userId}`, combinedMap, undefined, 'settings');
            try {
              localStorage.setItem(`tx_card_map_${userId}`, JSON.stringify(combinedMap));
            } catch {}
          }
        }

        // Process Reserves (only seed defaults when Supabase cleanly returned 0 rows with no error!)
        if (reservesResult.status === 'fulfilled' && !reservesResult.value.error) {
          const rSupadata = reservesResult.value.data || [];
          const hasSeededKey = `has_seeded_reserves_${userId}`;
          const hasSeeded = cacheManager.get<boolean>(hasSeededKey) === true;

          if (rSupadata.length > 0) {
            const localStored = cacheManager.get<Reserve[]>(`reserves_${userId}`) || [];
            const supaMap = new Map(rSupadata.map(item => [item.id, item]));
            const merged: Reserve[] = [];
            const seenIds = new Set<string>();

            for (const localItem of localStored) {
              seenIds.add(localItem.id);
              if (syncQueueManager.hasPendingTaskFor('reserves', localItem.id)) {
                merged.push(localItem);
              } else if (supaMap.has(localItem.id)) {
                merged.push(supaMap.get(localItem.id)!);
              }
            }

            for (const remoteItem of rSupadata) {
              if (!seenIds.has(remoteItem.id)) {
                merged.push(remoteItem as Reserve);
              }
            }

            // Hydrate client-side boost settings if Supabase table doesn't yet store boost_* columns
            let localBoostMap: Record<string, any> = {};
            try {
              const rawBoost = localStorage.getItem(`reserve_boost_map_${userId}`);
              localBoostMap = rawBoost ? JSON.parse(rawBoost) : (cacheManager.get(`reserve_boost_map_${userId}`) || {});
            } catch {}

            const hydratedMerged = merged.map(resItem => {
              const b = localBoostMap[resItem.id];
              if (!b) return resItem;
              const nextItem = { ...resItem };
              if (nextItem.boost_ativo === undefined && b.boost_ativo !== undefined) {
                nextItem.boost_ativo = b.boost_ativo ?? false;
              }
              if (nextItem.boost_tipo === undefined && b.boost_tipo !== undefined) {
                nextItem.boost_tipo = b.boost_tipo ?? 'increment';
              }
              if (nextItem.boost_valor === undefined && b.boost_valor !== undefined) {
                nextItem.boost_valor = b.boost_valor ?? 0;
              }
              if (nextItem.reset_suggestion_on_withdraw === undefined && b.reset_suggestion_on_withdraw !== undefined) {
                nextItem.reset_suggestion_on_withdraw = b.reset_suggestion_on_withdraw;
              }
              if (nextItem.weekly_goal_mode === undefined && b.weekly_goal_mode !== undefined) {
                nextItem.weekly_goal_mode = b.weekly_goal_mode;
              }
              if (nextItem.weekly_goal_amount === undefined && b.weekly_goal_amount !== undefined) {
                nextItem.weekly_goal_amount = b.weekly_goal_amount;
              }
              if (nextItem.weekly_goal_include_manual === undefined && b.weekly_goal_include_manual !== undefined) {
                nextItem.weekly_goal_include_manual = b.weekly_goal_include_manual;
              }
              if (b.regra_base !== undefined && (nextItem.regra_base === undefined || nextItem.regra_base === 'bruto')) {
                nextItem.regra_base = b.regra_base;
              }
              if ((nextItem.regra_inicio_hora === undefined || nextItem.regra_inicio_hora === null) && b.regra_inicio_hora !== undefined) {
                nextItem.regra_inicio_hora = b.regra_inicio_hora;
              }
              return nextItem;
            });

            setReserves(hydratedMerged);
            cacheManager.set(`reserves_${userId}`, hydratedMerged, undefined, 'reserves');
            if (!hasSeeded) cacheManager.set(hasSeededKey, true, undefined, 'reserves');
          } else if (!hasSeeded) {
            const defaults = getDefaultReserves(userId);
            const sanitizedDefaults = defaults.map(({ saldo_atual, ...rest }) => rest);
            const { data: rInserted, error: rInsertError } = await supabase
              .from('reserves')
              .insert(sanitizedDefaults)
              .select();

            if (!rInsertError && rInserted && rInserted.length > 0) {
              setReserves(rInserted);
              cacheManager.set(`reserves_${userId}`, rInserted, undefined, 'reserves');
              cacheManager.set(hasSeededKey, true, undefined, 'reserves');
            } else {
              setReserves(defaults);
              cacheManager.set(`reserves_${userId}`, defaults, undefined, 'reserves');
              cacheManager.set(hasSeededKey, true, undefined, 'reserves');
            }
          } else {
            setReserves([]);
            cacheManager.set(`reserves_${userId}`, [], undefined, 'reserves');
          }
        }

        // Process Reserve Transactions
        if (rtResult.status === 'fulfilled' && !rtResult.value.error && rtResult.value.data) {
          const rtSupadata = rtResult.value.data;
          const localStored = cacheManager.get<ReserveTransaction[]>(`reserve_transactions_${userId}`) || [];
          const supaMap = new Map(rtSupadata.map(item => [item.id, item]));
          const merged: ReserveTransaction[] = [];
          const seenIds = new Set<string>();

          for (const localItem of localStored) {
            seenIds.add(localItem.id);
            if (syncQueueManager.hasPendingTaskFor('reserve_transactions', localItem.id)) {
              merged.push(localItem);
            } else if (supaMap.has(localItem.id)) {
              merged.push(supaMap.get(localItem.id)!);
            }
          }

          for (const remoteItem of rtSupadata) {
            if (!seenIds.has(remoteItem.id)) {
              merged.push(remoteItem);
            }
          }

          let boostExtraMap: Record<string, number> = {};
          try {
            const rawExtra = localStorage.getItem(`boost_aporte_extras_map_${userId}`);
            boostExtraMap = rawExtra ? JSON.parse(rawExtra) : (cacheManager.get(`boost_aporte_extras_map_${userId}`) || {});
          } catch {}

          const rtTimeMap = getRtTimeMap(userId);
          const hydratedRts = merged.map(rt => {
            const nextRt = { ...rt };
            if (nextRt.boost_extra === undefined && boostExtraMap[nextRt.id] !== undefined) {
              nextRt.boost_extra = boostExtraMap[nextRt.id];
            }
            if (!nextRt.time && rtTimeMap[nextRt.id]) {
              nextRt.time = rtTimeMap[nextRt.id];
            }
            return nextRt;
          });

          hydratedRts.sort(compareByDateTimeDesc);

          setReserveTransactions(hydratedRts);
          cacheManager.set(`reserve_transactions_${userId}`, hydratedRts, undefined, 'reserves');
        }

        // Process Investment Transactions
        if (itResult.status === 'fulfilled' && !itResult.value.error && itResult.value.data) {
          const itSupadata = itResult.value.data;
          const localStored = cacheManager.get<InvestmentTransaction[]>(`investment_transactions_${userId}`) || [];
          const supaMap = new Map(itSupadata.map(item => [item.id, item]));
          const merged: InvestmentTransaction[] = [];
          const seenIds = new Set<string>();

          for (const localItem of localStored) {
            seenIds.add(localItem.id);
            if (syncQueueManager.hasPendingTaskFor('investment_transactions', localItem.id)) {
              merged.push(localItem);
            } else if (supaMap.has(localItem.id)) {
              merged.push(supaMap.get(localItem.id)!);
            }
          }

          for (const remoteItem of itSupadata) {
            if (!seenIds.has(remoteItem.id)) {
              merged.push(remoteItem);
            }
          }

          setInvestmentTransactions(merged);
          cacheManager.set(`investment_transactions_${userId}`, merged, undefined, 'investments');
        }

        // Process Dividends
        if (divResult.status === 'fulfilled' && !divResult.value.error && divResult.value.data) {
          const divData = divResult.value.data;
          const localStored = cacheManager.get<Dividend[]>(`dividends_${userId}`) || [];
          const supaMap = new Map(divData.map(item => [item.id, item]));
          const merged: Dividend[] = [];
          const seenIds = new Set<string>();

          for (const localItem of localStored) {
            seenIds.add(localItem.id);
            if (syncQueueManager.hasPendingTaskFor('dividends', localItem.id)) {
              merged.push(localItem);
            } else if (supaMap.has(localItem.id)) {
              merged.push(supaMap.get(localItem.id)!);
            }
          }

          for (const remoteItem of divData) {
            if (!seenIds.has(remoteItem.id)) {
              merged.push(remoteItem);
            }
          }

          setDividends(merged);
          cacheManager.set(`dividends_${userId}`, merged, undefined, 'investments');
        }

        // Mark cloud hydration complete only if critical collections loaded cleanly without errors
        const reservesClean = reservesResult.status === 'fulfilled' && !reservesResult.value.error;
        const rtsClean = rtResult.status === 'fulfilled' && !rtResult.value.error;
        const divsClean = divResult.status === 'fulfilled' && !divResult.value.error;
        if (reservesClean && rtsClean && divsClean) {
          setCloudHydrated(true);
        }

        // Record last sync timestamp
        cacheManager.set(`last_sync_timestamp_${userId}`, Date.now(), undefined, 'system');

        // Load cloud planning data (credit cards, templates, budgets, reconciliations)
        try {
          await planningStorage.loadAllFromCloud(userId);
        } catch (planningErr) {
          console.warn('[DataContext] Erro ao sincronizar planejamento/cartões da nuvem:', planningErr);
        }

      } catch (err) {
        console.error('Master data loading error:', err);
      } finally {
        activeRefreshPromise = null;
        if (!silent) setLoading(false);
      }
    })();

    return activeRefreshPromise;
  }, [propUserId]);

  useEffect(() => {
    refreshData(false, true);
  }, [refreshData]);

  // Automatic online synchronization: when internet reconnects, flush queue and refresh data automatically!
  useEffect(() => {
    const handleOnline = async () => {
      console.log('[Finanças Pro - DataContext] Internet reconectada! Sincronizando fila pendente e atualizando dados...');
      toast.info('Internet reconectada! Sincronizando dados com a nuvem...');
      await syncQueueManager.flushQueue(15000);
      await refreshData(true, true);
    };

    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [refreshData]);

  // Stable handlers for nested providers to prevent cascading effect triggers
  const handleDataChange = useCallback((force = true) => {
    return refreshData(true, force);
  }, [refreshData]);

  const handleUpdateSettings = useCallback((newSettings: UserSettings) => {
    const isSettingsEqual = settingsRef.current && 
      JSON.stringify(settingsRef.current) === JSON.stringify(newSettings);
    if (!isSettingsEqual) {
      setSettings(newSettings);
      settingsRef.current = newSettings;
    }
  }, []);

  const saveMonthlyPatrimonySnapshot = useCallback(async (monthKey: string, snapshot: MonthlyPatrimonySnapshot) => {
    const userId = propUserId || (await getEffectiveUserId());
    if (!userId) return;

    const currentSettings = settingsRef.current;
    const prevSnapshots = {
      ...(cacheManager.get<Record<string, MonthlyPatrimonySnapshot>>(`monthly_patrimony_snapshots_${userId}`) || {}),
      ...(currentSettings?.monthly_patrimony_snapshots || {}),
    };
    const nextSnapshots: Record<string, MonthlyPatrimonySnapshot> = {
      ...prevSnapshots,
      [monthKey]: snapshot,
    };

    cacheManager.set(`monthly_patrimony_snapshots_${userId}`, nextSnapshots, undefined, 'settings');

    if (currentSettings) {
      const nextSettings: UserSettings = {
        ...currentSettings,
        monthly_patrimony_snapshots: nextSnapshots,
      };
      setSettings(nextSettings);
      settingsRef.current = nextSettings;
      cacheManager.set(`user_settings_${userId}`, nextSettings, undefined, 'settings');
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    try {
      const { error } = await supabase
        .from('user_settings')
        .update({ monthly_patrimony_snapshots: nextSnapshots })
        .eq('user_id', userId);

      if (error && (error.code === '42703' || error.code === 'PGRST204' || error.message?.includes('monthly_patrimony_snapshots'))) {
        // Fallback when monthly_patrimony_snapshots column does not exist yet in Supabase: store inside existing JSONB column
        const nextAssetCnpjs = {
          ...(currentSettings?.asset_cnpjs || {}),
          __monthly_patrimony_snapshots: nextSnapshots,
        };
        await supabase
          .from('user_settings')
          .update({ asset_cnpjs: nextAssetCnpjs })
          .eq('user_id', userId);
      }
    } catch (err) {
      console.warn('[DataContext] Erro ao persistir snapshot mensal patrimonial:', err);
    }
  }, [propUserId]);

  return (
    <TransactionsProvider
      initialTransactions={transactions}
      initialSettings={settings}
      initialLoading={loading}
      onRefresh={refreshData}
    >
      <ReservesProvider
        initialReserves={reserves}
        initialReserveTransactions={reserveTransactions}
        onDataChange={handleDataChange}
      >
        <InvestmentsProvider
          userId={propUserId}
          isCloudHydrated={cloudHydrated}
          initialInvestmentTransactions={investmentTransactions}
          initialDividends={dividends}
          settings={settings}
          reserves={reserves}
          reserveTransactions={reserveTransactions}
          onDataChange={handleDataChange}
          onUpdateSettings={handleUpdateSettings}
          onReserveTransactionsSync={setReserveTransactions}
        >
          <QuotesProvider userId={propUserId} initialCachedQuotes={settings?.cached_quotes}>
            <VehiclesProvider userId={propUserId}>
              <DataContextBridge onSaveMonthlyPatrimonySnapshot={saveMonthlyPatrimonySnapshot}>
                {children}
              </DataContextBridge>
            </VehiclesProvider>
          </QuotesProvider>
        </InvestmentsProvider>
      </ReservesProvider>
    </TransactionsProvider>
  );
}

export function useData(): DataContextType {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
