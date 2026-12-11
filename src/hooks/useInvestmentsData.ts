import { useState, useMemo, useEffect, useRef } from 'react';
import {
  InvestmentTransaction,
  Dividend,
  DividendType,
  DividendStatus,
  ReserveTransaction,
  UserSettings,
} from '../types';
import {
  isMarketQuotedAsset,
  getAssetTypeForTicker as detectAssetClassFromTicker,
} from '../lib/b3Fundamentals';
import { getAssetCnpj, formatCnpj } from '../lib/cnpjUtils';
import { parseNumericValue } from '../lib/numberUtils';
import { fetchSingleQuote, fetchCryptoQuoteBRL } from '../lib/quoteService';
import {
  calculatePortfolioProjections,
  calculatePortfolioPerformanceMetrics,
  getInvestmentTransactionNetAmount,
} from '../lib/investmentCalculations';
import { formatLocalDateBR, getTodayLocalDateStr } from '../lib/utils';
import { toast } from '@/lib/toast';

export interface Position {
  ticker: string;
  type: string;
  totalQuantity: number;
  totalInvested: number;
  averagePrice: number;
  currentPrice: number | null;
  currentValue: number | null;
  currentPct?: number;
  dividendsReceived: number;
  yieldOnCost: number;
  realizedGain?: number;
  id?: string;
  name?: string;
  profitability?: number;
  profitabilityAmount?: number;
  allocationPct?: number;
}

export function estimateNextDividendDate(
  lastPaymentDateStr?: string,
  lastDataComStr?: string
): { estimatedDataCom: string; estimatedDataEx: string } {
  const today = new Date();
  const todayStr = getTodayLocalDateStr();

  if (!lastPaymentDateStr) {
    const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
    const estCom = `${endOfLastMonth.getFullYear()}-${String(endOfLastMonth.getMonth() + 1).padStart(2, '0')}-${String(endOfLastMonth.getDate()).padStart(2, '0')}`;
    const estEx = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-15`;
    return { estimatedDataCom: estCom, estimatedDataEx: estEx };
  }

  const lastPay = new Date(
    lastPaymentDateStr.includes('T') ? lastPaymentDateStr : `${lastPaymentDateStr}T12:00:00`
  );
  const lastPayDay = lastPay.getDate();

  let dayDiff = 15;
  let isLastDayOfMonth = false;

  if (lastDataComStr) {
    const lastCom = new Date(
      lastDataComStr.includes('T') ? lastDataComStr : `${lastDataComStr}T12:00:00`
    );
    const nextDay = new Date(lastCom.getFullYear(), lastCom.getMonth(), lastCom.getDate() + 1);
    if (nextDay.getDate() === 1) isLastDayOfMonth = true;
    const diffMs = lastPay.getTime() - lastCom.getTime();
    if (diffMs > 0) dayDiff = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));
  }

  let targetYear = today.getFullYear();
  let targetMonth = today.getMonth();

  let candidatePay = new Date(targetYear, targetMonth, lastPayDay);
  let candidatePayStr = `${candidatePay.getFullYear()}-${String(candidatePay.getMonth() + 1).padStart(2, '0')}-${String(candidatePay.getDate()).padStart(2, '0')}`;
  if (candidatePayStr < todayStr) {
    targetMonth += 1;
    candidatePay = new Date(targetYear, targetMonth, lastPayDay);
  }

  const payYear = candidatePay.getFullYear();
  const payMonth = candidatePay.getMonth();
  const maxDayInPayMonth = new Date(payYear, payMonth + 1, 0).getDate();
  const payDay = Math.min(lastPayDay, maxDayInPayMonth);
  const estimatedDataEx = `${payYear}-${String(payMonth + 1).padStart(2, '0')}-${String(payDay).padStart(2, '0')}`;

  let estimatedDataCom: string;
  if (isLastDayOfMonth) {
    const prevMonthLastDay = new Date(payYear, payMonth, 0);
    estimatedDataCom = `${prevMonthLastDay.getFullYear()}-${String(prevMonthLastDay.getMonth() + 1).padStart(2, '0')}-${String(prevMonthLastDay.getDate()).padStart(2, '0')}`;
  } else {
    const comDate = new Date(candidatePay.getTime() - dayDiff * 24 * 60 * 60 * 1000);
    estimatedDataCom = `${comDate.getFullYear()}-${String(comDate.getMonth() + 1).padStart(2, '0')}-${String(comDate.getDate()).padStart(2, '0')}`;
  }

  return { estimatedDataCom, estimatedDataEx };
}

interface UseInvestmentsDataProps {
  investmentTransactions: InvestmentTransaction[];
  dividends: Dividend[];
  quotes: Record<string, number>;
  reserveTransactions?: ReserveTransaction[];
  settings: UserSettings | null;
  dividendAnalysisMode: 'received_only' | 'include_provisioned';
  b3AssetsMetadata: Record<string, any>;
  valuationTargets: Record<string, any>;
  addInvestmentTransaction: (t: any) => Promise<any>;
  updateInvestmentTransaction: (id: string, t: any) => Promise<any>;
  deleteInvestmentTransaction: (id: string) => Promise<any>;
  deleteInvestmentTransactionsByTicker: (ticker: string) => Promise<any>;
  addDividend: (d: any) => Promise<any>;
  updateDividend: (id: string, d: any) => Promise<any>;
  deleteDividend: (id: string) => Promise<any>;
  updateReserveTransaction: (id: string, rt: any) => Promise<any>;
  updateAssetCnpj: (ticker: string, cnpj: string) => Promise<any>;
  fetchQuotes: (
    overrideProvider?: any,
    overrideToken?: string,
    customTickers?: string[],
    forceRefresh?: boolean
  ) => Promise<any>;
}

export function useInvestmentsData({
  investmentTransactions,
  dividends,
  quotes,
  reserveTransactions = [],
  settings,
  dividendAnalysisMode,
  b3AssetsMetadata,
  valuationTargets,
  addInvestmentTransaction,
  updateInvestmentTransaction,
  deleteInvestmentTransaction,
  deleteInvestmentTransactionsByTicker,
  addDividend,
  updateDividend,
  deleteDividend,
  updateReserveTransaction,
  updateAssetCnpj,
  fetchQuotes,
}: UseInvestmentsDataProps) {
  // Navigation & SubTabs
  const [carteiraSubTab, setCarteiraSubTab] = useState<'carteira' | 'geral' | 'alocacao'>('carteira');
  const [analyticsTicker, setAnalyticsTicker] = useState<string>('PETR4');
  const [tirMode, setTirMode] = useState<'dynamic' | 'period' | 'annual'>('dynamic');
  const [showTooltipInfo, setShowTooltipInfo] = useState<string | null>(null);

  // Filters for Carteira
  const [portfolioSearch, setPortfolioSearch] = useState('');
  const [portfolioTypeFilter, setPortfolioTypeFilter] = useState<string>('all');
  const [portfolioSort, setPortfolioSort] = useState<
    'value_desc' | 'value_asc' | 'gain_desc' | 'gain_asc' | 'ticker_asc' | 'div_desc'
  >('value_desc');
  const [portfolioViewMode, setPortfolioViewMode] = useState<'grid' | 'table'>('grid');

  // Filters for Transactions
  const [txSearch, setTxSearch] = useState('');
  const [txOpFilter, setTxOpFilter] = useState<'all' | 'buy' | 'sell'>('all');

  // Filters for Dividends
  const [divSearch, setDivSearch] = useState('');
  const [divTypeFilter, setDivTypeFilter] = useState<string>('all');
  const [divStatusFilter, setDivStatusFilter] = useState<string>('all');
  const [divOriginFilter, setDivOriginFilter] = useState<string>('all');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<InvestmentTransaction | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [txToDelete, setTxToDelete] = useState<InvestmentTransaction | null>(null);
  const [deleteAllForTicker, setDeleteAllForTicker] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);
  const hasManualTypeRef = useRef(false);

  // Transaction form state
  const [operation, setOperation] = useState<'buy' | 'sell'>('buy');
  const [type, setType] = useState<string>('Ação');
  const [ticker, setTicker] = useState('');
  const [formCnpj, setFormCnpj] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [costs, setCosts] = useState('');
  const [reserveId, setReserveId] = useState(settings?.default_investment_reserve_id || '');
  const [date, setDate] = useState(() => getTodayLocalDateStr());

  // Dividend form state
  const [isDivModalOpen, setIsDivModalOpen] = useState(false);
  const [editDiv, setEditDiv] = useState<Dividend | null>(null);
  const [divTicker, setDivTicker] = useState('');
  const [divAmount, setDivAmount] = useState('');
  const [divGrossAmount, setDivGrossAmount] = useState('');
  const [divType, setDivType] = useState<DividendType>('Dividendo');
  const [divDataCom, setDivDataCom] = useState('');
  const [divDataEx, setDivDataEx] = useState('');

  // Dividend delete modal state
  const [isDivDeleteModalOpen, setIsDivDeleteModalOpen] = useState(false);
  const [divToDelete, setDivToDelete] = useState<Dividend | null>(null);
  const [isDeletingDiv, setIsDeletingDiv] = useState(false);

  // Detail / Raio-X modal state
  const [selectedAssetDetail, setSelectedAssetDetail] = useState<Position | null>(null);
  const [raioXInitialTab, setRaioXInitialTab] = useState<
    'geral' | 'proventos' | 'valuation' | 'historico' | 'fundamentos'
  >('geral');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isQuoteProviderModalOpen, setIsQuoteProviderModalOpen] = useState(false);
  const [editingAssetTicker, setEditingAssetTicker] = useState<string | null>(null);

  // Specialized asset class form state
  const [rfSubtype, setRfSubtype] = useState<string>('CDB');
  const [rfIndexer, setRfIndexer] = useState<string>('100% CDI');
  const [rfIssuer, setRfIssuer] = useState<string>('');
  const [selectedTesouroBond, setSelectedTesouroBond] = useState<string>('');
  const [divAutoFillNotice, setDivAutoFillNotice] = useState<{
    ticker: string;
    unitAmount: number;
    lastPaymentDate: string;
    divType: DividendType;
  } | null>(null);

  useEffect(() => {
    if (!editItem && settings?.default_investment_reserve_id && !reserveId) {
      setReserveId(settings.default_investment_reserve_id);
    }
  }, [settings?.default_investment_reserve_id]);

  // Initial background quote sync
  useEffect(() => {
    if (investmentTransactions.length > 0) {
      const tickers = Array.from(
        new Set(
          investmentTransactions
            .filter((it) => isMarketQuotedAsset(it.type, it.ticker))
            .map((it) => it.ticker.toUpperCase().trim())
        )
      ).filter(Boolean);
      if (tickers.length > 0) {
        fetchQuotes(undefined, undefined, tickers, true);
      }
    }
  }, []);

  const handleManualRefreshQuotes = async () => {
    const tickers = Array.from(
      new Set(
        investmentTransactions
          .filter((it) => isMarketQuotedAsset(it.type, it.ticker))
          .map((it) => it.ticker.toUpperCase().trim())
      )
    ).filter(Boolean);
    if (tickers.length === 0) {
      toast.info('Nenhum ativo com cotação online (Ação/FII/ETF/BDR/Cripto) na carteira para atualizar.');
      return;
    }

    toast.promise(fetchQuotes(undefined, undefined, tickers, true), {
      loading: 'Buscando cotações em tempo real (Yahoo Spark + B3)...',
      success: (data) =>
        `Cotações atualizadas com sucesso (${data?.successCount || tickers.length} ativos)!`,
      error: 'Falha ao atualizar cotações de investimento.',
    });
  };

  // Helper to fetch live quote
  const handleFetchQuoteForTicker = async (targetTicker: string, force = false, typeOverride?: string) => {
    const clean = targetTicker.toUpperCase().trim();
    if (!clean || clean.length < 2) return;
    const effectiveType = typeOverride ?? type;

    if (
      effectiveType === 'Cripto' ||
      [
        'BTC',
        'ETH',
        'SOL',
        'USDT',
        'USDC',
        'BNB',
        'XRP',
        'ADA',
        'DOGE',
        'AVAX',
        'LINK',
        'DOT',
      ].includes(clean)
    ) {
      setIsLoadingQuote(true);
      try {
        const cryptoResult = await fetchCryptoQuoteBRL(clean);
        if (cryptoResult && cryptoResult.price > 0) {
          setPrice(cryptoResult.price.toString().replace('.', ','));
          toast.info(
            `Cotação de ${clean} atualizada (${cryptoResult.provider}): R$ ${cryptoResult.price.toLocaleString(
              'pt-BR',
              { minimumFractionDigits: 2, maximumFractionDigits: 4 }
            )}`
          );
          setIsLoadingQuote(false);
          return;
        }
      } catch (err) {
        console.warn('Erro ao buscar cripto:', err);
      }
    }

    if (!isMarketQuotedAsset(effectiveType, clean)) {
      if (force) {
        toast.info(
          `Ativos do tipo "${effectiveType}" utilizam valor manual — informe o preço/valor unitário.`
        );
      }
      return;
    }

    if (!force && quotes[clean] && quotes[clean] > 0) {
      setPrice(quotes[clean].toString().replace('.', ','));
      return;
    }

    setIsLoadingQuote(true);
    try {
      const res = await fetchQuotes(undefined, undefined, [clean], true);
      if (res && res.quotes && res.quotes[clean] > 0) {
        setPrice(res.quotes[clean].toString().replace('.', ','));
        toast.info(
          `Preço de mercado de ${clean} atualizado: R$ ${res.quotes[clean].toFixed(2).replace('.', ',')}`
        );
      } else {
        const result = await fetchSingleQuote(clean, settings?.brapi_token);
        if (result && result.price > 0) {
          setPrice(result.price.toString().replace('.', ','));
          toast.info(
            `Preço de mercado de ${clean} atualizado: R$ ${result.price.toFixed(2).replace('.', ',')}`
          );
        } else if (force) {
          toast.error(`Cotação para ${clean} não encontrada online.`);
        }
      }
    } catch (err) {
      console.warn('Erro ao buscar cotação de', clean, err);
      if (force) toast.error(`Erro ao buscar cotação de ${clean}.`);
    } finally {
      setIsLoadingQuote(false);
    }
  };

  // 1. Calculate Portfolio Positions
  const allPositions = useMemo(() => {
    const posMap: Record<string, Position> = {};

    const sortedTx = [...investmentTransactions].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.created_at || '').localeCompare(b.created_at || '');
    });

    sortedTx.forEach((it) => {
      const tk = it.ticker.toUpperCase();
      if (!posMap[tk]) {
        posMap[tk] = {
          ticker: tk,
          type: it.type,
          totalQuantity: 0,
          totalInvested: 0,
          averagePrice: 0,
          currentPrice: null,
          currentValue: null,
          dividendsReceived: 0,
          yieldOnCost: 0,
          realizedGain: 0,
        };
      }

      const pos = posMap[tk];
      const netAmount = getInvestmentTransactionNetAmount(it);

      if (it.operation === 'buy') {
        pos.totalInvested += netAmount;
        pos.totalQuantity += it.quantity;
        pos.averagePrice = pos.totalQuantity > 0 ? pos.totalInvested / pos.totalQuantity : 0;
      } else if (it.operation === 'sell') {
        const netProceeds = netAmount;
        const costBasisSold = it.quantity * pos.averagePrice;
        const gainOnSale = netProceeds - costBasisSold;

        pos.realizedGain = (pos.realizedGain || 0) + gainOnSale;
        pos.totalQuantity -= it.quantity;
        if (pos.totalQuantity <= 0) {
          pos.totalQuantity = 0;
          pos.totalInvested = 0;
          pos.averagePrice = 0;
        } else {
          pos.totalInvested = pos.totalQuantity * pos.averagePrice;
        }
      }
    });

    dividends.forEach((d) => {
      const isIncluded =
        dividendAnalysisMode === 'include_provisioned'
          ? d.status === 'received' || d.status === 'provisioned'
          : d.status === 'received';

      if (isIncluded) {
        const tk = d.ticker.toUpperCase();
        if (posMap[tk]) {
          posMap[tk].dividendsReceived += d.amount;
        }
      }
    });

    const posArray = Object.values(posMap);
    const totalPosValue = posArray.reduce((acc, p) => {
      const q = quotes[p.ticker] || p.averagePrice || 0;
      return acc + q * p.totalQuantity;
    }, 0);

    posArray.forEach((p) => {
      if (quotes[p.ticker]) {
        p.currentPrice = quotes[p.ticker];
      }
      p.currentValue = (p.currentPrice || p.averagePrice || 0) * p.totalQuantity;
      p.currentPct = totalPosValue > 0 ? (p.currentValue / totalPosValue) * 100 : 0;
      p.yieldOnCost = p.totalInvested > 0 ? (p.dividendsReceived / p.totalInvested) * 100 : 0;
    });

    return posArray;
  }, [investmentTransactions, dividends, quotes, dividendAnalysisMode]);

  const positions = useMemo(() => {
    return allPositions.filter((p) => p.totalQuantity > 0);
  }, [allPositions]);

  // Overall KPI metrics
  const totalInvested = useMemo(() => {
    return positions.reduce((acc, p) => acc + p.totalInvested, 0);
  }, [positions]);

  const currentPortfolioValue = useMemo(() => {
    return positions.reduce((acc, p) => acc + (p.currentValue || p.totalInvested), 0);
  }, [positions]);

  const totalCapitalGain = currentPortfolioValue - totalInvested;
  const capitalGainPercent = totalInvested > 0 ? (totalCapitalGain / totalInvested) * 100 : 0;

  const divTotals = useMemo(() => {
    let received = 0;
    let provisioned = 0;
    dividends.forEach((d) => {
      if (d.status === 'received') received += d.amount;
      if (d.status === 'provisioned') provisioned += d.amount;
    });
    const considered =
      dividendAnalysisMode === 'include_provisioned' ? received + provisioned : received;
    return { received, provisioned, considered };
  }, [dividends, dividendAnalysisMode]);

  const overallYieldOnCost = totalInvested > 0 ? (divTotals.considered / totalInvested) * 100 : 0;
  const totalReturnWithDividends = totalCapitalGain + divTotals.considered;
  const totalReturnPercent = totalInvested > 0 ? (totalReturnWithDividends / totalInvested) * 100 : 0;

  // Projections & Performance Metrics
  const portfolioProjections = useMemo(() => {
    return calculatePortfolioProjections(
      positions,
      dividends,
      dividendAnalysisMode,
      valuationTargets
    );
  }, [positions, dividends, dividendAnalysisMode, valuationTargets]);

  const performanceMetrics = useMemo(() => {
    return calculatePortfolioPerformanceMetrics(
      investmentTransactions,
      dividends,
      quotes,
      currentPortfolioValue,
      dividendAnalysisMode
    );
  }, [investmentTransactions, dividends, quotes, currentPortfolioValue, dividendAnalysisMode]);

  // Allocation breakdown by type
  const allocationBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    positions.forEach((p) => {
      const typeKey = p.type || 'Outros';
      const val = p.currentValue || p.totalInvested || 0;
      map[typeKey] = (map[typeKey] || 0) + val;
    });
    const total = Object.values(map).reduce((a, b) => a + b, 0);
    return Object.entries(map)
      .map(([type, val]) => ({
        type,
        val,
        pct: total > 0 ? (val / total) * 100 : 0,
      }))
      .sort((a, b) => b.val - a.val);
  }, [positions]);

  // Filtered positions list
  const filteredPositions = useMemo(() => {
    let list = [...positions];
    if (portfolioSearch.trim()) {
      const q = portfolioSearch.toUpperCase().trim();
      list = list.filter((p) => p.ticker.includes(q) || p.type.toUpperCase().includes(q));
    }
    if (portfolioTypeFilter !== 'all') {
      list = list.filter((p) => p.type.toLowerCase() === portfolioTypeFilter.toLowerCase());
    }

    list.sort((a, b) => {
      const valA = a.currentValue || a.totalInvested;
      const valB = b.currentValue || b.totalInvested;
      const gainA = a.totalInvested > 0 ? ((valA - a.totalInvested) / a.totalInvested) * 100 : 0;
      const gainB = b.totalInvested > 0 ? ((valB - b.totalInvested) / b.totalInvested) * 100 : 0;

      switch (portfolioSort) {
        case 'value_desc':
          return valB - valA;
        case 'value_asc':
          return valA - valB;
        case 'gain_desc':
          return gainB - gainA;
        case 'gain_asc':
          return gainA - gainB;
        case 'div_desc':
          return b.dividendsReceived - a.dividendsReceived;
        case 'ticker_asc':
          return a.ticker.localeCompare(b.ticker);
        default:
          return 0;
      }
    });

    return list;
  }, [positions, portfolioSearch, portfolioTypeFilter, portfolioSort]);

  // Filtered dividends list
  const filteredDividends = useMemo(() => {
    return dividends
      .filter((d) => {
        if (divSearch && !d.ticker.toUpperCase().includes(divSearch.toUpperCase().trim())) {
          return false;
        }
        if (divTypeFilter !== 'all' && d.type !== divTypeFilter) {
          return false;
        }
        if (divStatusFilter !== 'all' && d.status !== divStatusFilter) {
          return false;
        }
        if (divOriginFilter !== 'all') {
          if (divOriginFilter === 'auto') {
            if (!d.source_provider || d.source_provider === 'manual') return false;
          } else if (divOriginFilter === 'manual') {
            if (d.source_provider && d.source_provider !== 'manual') return false;
          } else if (d.source_provider !== divOriginFilter) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        const dateA = a.data_ex || a.date || '';
        const dateB = b.data_ex || b.date || '';
        return dateB.localeCompare(dateA);
      });
  }, [dividends, divSearch, divTypeFilter, divStatusFilter, divOriginFilter]);

  // Filtered transactions list
  const filteredTransactions = useMemo(() => {
    return investmentTransactions
      .filter((tx) => {
        if (txSearch && !tx.ticker.toUpperCase().includes(txSearch.toUpperCase().trim())) {
          return false;
        }
        if (txOpFilter !== 'all' && tx.operation !== txOpFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [investmentTransactions, txSearch, txOpFilter]);

  // Asset type detection helper
  const VALID_CLASSES_SET = new Set([
    'Ação',
    'FII',
    'ETF',
    'BDR',
    'Tesouro Direto',
    'Renda Fixa',
    'Cripto',
    'Outros',
  ]);

  const getAssetTypeForTicker = (tk: string, explicitType?: string): string => {
    if (explicitType && VALID_CLASSES_SET.has(explicitType)) {
      return explicitType;
    }
    const clean = (tk || '').toUpperCase().trim();
    if (!clean) return 'Ação';

    const pos =
      positions.find((p) => p.ticker.toUpperCase() === clean) ||
      allPositions.find((p) => p.ticker.toUpperCase() === clean);
    if (pos && pos.type && VALID_CLASSES_SET.has(pos.type)) {
      return pos.type;
    }

    const valTarget = valuationTargets[clean];
    if (valTarget?.asset_type && VALID_CLASSES_SET.has(valTarget.asset_type)) {
      return valTarget.asset_type;
    }

    const lastTx = investmentTransactions
      .slice()
      .reverse()
      .find((t) => t.ticker.toUpperCase() === clean);
    if (lastTx && lastTx.type && VALID_CLASSES_SET.has(lastTx.type)) {
      return lastTx.type;
    }

    return detectAssetClassFromTicker(clean);
  };

  const handleOpenRaioXModal = (
    tk: string,
    initialTab: 'geral' | 'proventos' | 'valuation' | 'historico' | 'fundamentos' = 'geral'
  ) => {
    setRaioXInitialTab(initialTab);
    const clean = (tk || '').toUpperCase().trim();
    if (!clean) return;
    const existing = positions.find((p) => p.ticker.toUpperCase() === clean);
    if (existing) {
      setSelectedAssetDetail(existing);
    } else {
      const meta = b3AssetsMetadata[clean];
      const livePrice = quotes[clean] || meta?.last_price || meta?.lastPrice || 0;
      const detectedClass = meta?.asset_type || detectAssetClassFromTicker(clean);
      setSelectedAssetDetail({
        id: `synthetic-${clean}`,
        ticker: clean,
        name: meta?.name || `${clean} (${detectedClass})`,
        type: detectedClass,
        totalQuantity: 0,
        averagePrice: 0,
        totalInvested: 0,
        currentPrice: livePrice,
        currentValue: 0,
        yieldOnCost: 0,
        dividendsReceived: 0,
      });
    }
  };

  const resetForm = (
    prefilledTicker?: string,
    initialOp: 'buy' | 'sell' = 'buy',
    prefilledType?: string
  ) => {
    const tk = prefilledTicker || '';
    hasManualTypeRef.current = Boolean(prefilledType);
    setOperation(initialOp);

    const detectedType = getAssetTypeForTicker(tk, prefilledType);
    setType(detectedType);
    setTicker(tk);

    const isNoCnpjClass =
      detectedType === 'Tesouro Direto' || detectedType === 'Renda Fixa' || detectedType === 'Cripto';
    setFormCnpj(isNoCnpjClass ? '' : tk ? getAssetCnpj(tk, settings) || '' : '');

    if (tk && quotes[tk.toUpperCase()] && quotes[tk.toUpperCase()] > 0) {
      setPrice(quotes[tk.toUpperCase()].toString().replace('.', ','));
    } else {
      setPrice('');
    }

    setQuantity('');
    setCosts('');
    setReserveId(settings?.default_investment_reserve_id || '');
    setDate(getTodayLocalDateStr());
    setEditItem(null);
    setSelectedTesouroBond(detectedType === 'Tesouro Direto' ? tk : '');
    setRfSubtype('CDB');
    setRfIndexer('100% CDI');
    setRfIssuer('');
  };

  const openAddModal = (
    prefilledTicker?: string,
    initialOp: 'buy' | 'sell' = 'buy',
    prefilledType?: string
  ) => {
    resetForm(prefilledTicker, initialOp, prefilledType);
    setIsModalOpen(true);

    if (prefilledTicker) {
      const clean = prefilledTicker.toUpperCase().trim();
      const targetType = getAssetTypeForTicker(clean, prefilledType);
      if (targetType === 'Cripto') {
        handleFetchQuoteForTicker(clean, true, 'Cripto');
      } else if ((!quotes[clean] || quotes[clean] <= 0) && isMarketQuotedAsset(targetType, clean)) {
        handleFetchQuoteForTicker(clean, false, targetType);
      }
    }
  };

  const openEditModal = (tx: InvestmentTransaction) => {
    hasManualTypeRef.current = true;
    setEditItem(tx);
    setOperation(tx.operation);
    setType(tx.type);
    setTicker(tx.ticker);
    const isNoCnpjClass =
      tx.type === 'Tesouro Direto' || tx.type === 'Renda Fixa' || tx.type === 'Cripto';
    setFormCnpj(isNoCnpjClass ? '' : tx.cnpj || getAssetCnpj(tx.ticker, settings) || '');
    setPrice(tx.price.toString().replace('.', ','));
    setQuantity(tx.quantity.toString().replace('.', ','));
    setCosts(tx.costs ? tx.costs.toString().replace('.', ',') : '');
    setReserveId(tx.reserve_id || '');
    setDate(tx.date);
    setSelectedTesouroBond(tx.type === 'Tesouro Direto' ? tx.ticker : '');
    setIsModalOpen(true);
  };

  const applyAutoFillForDividendTicker = (targetTicker: string) => {
    const clean = targetTicker.toUpperCase().trim();
    setDivTicker(clean);
    if (!clean) {
      setDivAutoFillNotice(null);
      return;
    }

    const matchingDivs = dividends
      .filter((d) => d.ticker.toUpperCase().trim() === clean)
      .sort((a, b) => {
        const dateA = a.data_ex || a.date || '';
        const dateB = b.data_ex || b.date || '';
        return dateB.localeCompare(dateA);
      });

    const lastDiv = matchingDivs[0];
    const matchingPos = positions.find((p) => p.ticker.toUpperCase() === clean);
    const isFii = clean.endsWith('11') || matchingPos?.type === 'FII';

    if (lastDiv) {
      let unitVal = lastDiv.unit_amount;
      if (unitVal === undefined || unitVal === null || unitVal <= 0) {
        if (lastDiv.eligible_quantity && lastDiv.eligible_quantity > 0) {
          unitVal = lastDiv.amount / lastDiv.eligible_quantity;
        } else if (matchingPos && matchingPos.totalQuantity > 0) {
          unitVal = lastDiv.amount / matchingPos.totalQuantity;
        } else {
          unitVal = lastDiv.amount;
        }
      }

      const targetType: DividendType = (lastDiv.type as string) === 'JSCP' ? 'JCP' : lastDiv.type;
      setDivType(targetType);

      if (targetType === 'JCP') {
        const grossVal = Math.round((unitVal / 0.85) * 100000) / 100000;
        setDivGrossAmount(grossVal.toFixed(5));
        setDivAmount(unitVal.toFixed(5));
      } else {
        const valStr = unitVal.toFixed(5);
        setDivAmount(valStr);
        setDivGrossAmount(valStr);
      }

      const { estimatedDataCom, estimatedDataEx } = estimateNextDividendDate(
        lastDiv.data_ex || lastDiv.date,
        lastDiv.data_com
      );
      setDivDataCom(estimatedDataCom);
      setDivDataEx(estimatedDataEx);

      setDivAutoFillNotice({
        ticker: clean,
        unitAmount: unitVal,
        lastPaymentDate: lastDiv.data_ex || lastDiv.date || '',
        divType: targetType,
      });
    } else {
      setDivAutoFillNotice(null);
      if (isFii) {
        setDivType('Rendimento');
        const today = new Date();
        const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
        const estCom = `${endOfLastMonth.getFullYear()}-${String(endOfLastMonth.getMonth() + 1).padStart(2, '0')}-${String(endOfLastMonth.getDate()).padStart(2, '0')}`;
        const estEx = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-15`;
        setDivDataCom(estCom);
        setDivDataEx(estEx);
      } else {
        setDivType('Dividendo');
        const todayStr = getTodayLocalDateStr();
        setDivDataEx(todayStr);
        setDivDataCom(todayStr);
      }
    }
  };

  const openAddDivModal = (prefilledTicker?: string) => {
    setEditDiv(null);
    setIsDivModalOpen(true);
    if (prefilledTicker) {
      applyAutoFillForDividendTicker(prefilledTicker);
    } else {
      setDivTicker('');
      setDivAmount('');
      setDivGrossAmount('');
      setDivType('Dividendo');
      setDivDataCom('');
      const today = getTodayLocalDateStr();
      setDivDataEx(today);
      setDivAutoFillNotice(null);
    }
  };

  const openEditDivModal = (div: Dividend) => {
    setEditDiv(div);
    setDivTicker(div.ticker);

    let unitAmountVal = div.unit_amount;
    if (unitAmountVal === undefined || unitAmountVal === null) {
      const targetDate = (div.data_com || div.data_ex || '').split('T')[0];
      const tickerSearch = div.ticker.toUpperCase().trim();

      const quantityOnDate = investmentTransactions
        .filter((tx) => {
          const txTicker = tx.ticker.toUpperCase().trim();
          const txDate = tx.date.split('T')[0];
          return txTicker === tickerSearch && txDate <= targetDate;
        })
        .reduce((acc, tx) => {
          return tx.operation === 'buy' ? acc + tx.quantity : acc - tx.quantity;
        }, 0);

      if (quantityOnDate > 0) {
        unitAmountVal = div.amount / quantityOnDate;
      } else {
        unitAmountVal = div.amount;
      }
    }

    const normalizedType: DividendType = (div.type as string) === 'JSCP' ? 'JCP' : div.type;
    const netStr = unitAmountVal.toString().replace('.', ',');
    setDivAmount(netStr);
    if (normalizedType === 'JCP') {
      const grossVal = Math.round((unitAmountVal / 0.85) * 100000) / 100000;
      setDivGrossAmount(grossVal.toString().replace('.', ','));
    } else {
      setDivGrossAmount(netStr);
    }
    setDivType(normalizedType);
    setDivDataCom(div.data_com || '');
    setDivDataEx(div.data_ex || '');
    setIsDivModalOpen(true);
  };

  const handleOpenDelete = (tx: InvestmentTransaction) => {
    setTxToDelete(tx);
    setDeleteAllForTicker(false);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!txToDelete) return;

    if (deleteAllForTicker) {
      await deleteInvestmentTransactionsByTicker(txToDelete.ticker);
      toast.success(`Todos os lançamentos de ${txToDelete.ticker} foram excluídos.`);
      if (selectedAssetDetail?.ticker === txToDelete.ticker) {
        setSelectedAssetDetail(null);
      }
    } else {
      await deleteInvestmentTransaction(txToDelete.id);
      toast.success('Lançamento excluído com sucesso.');
    }

    setIsDeleteModalOpen(false);
    setTxToDelete(null);
  };

  const handleOpenDeleteDiv = (div: Dividend) => {
    setDivToDelete(div);
    setIsDivDeleteModalOpen(true);
  };

  const handleConfirmDeleteDiv = async () => {
    if (!divToDelete || isDeletingDiv) return;
    setIsDeletingDiv(true);
    try {
      await deleteDividend(divToDelete.id);
      toast.success('Provento excluído com sucesso.');
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir provento.');
    } finally {
      setIsDeletingDiv(false);
      setIsDivDeleteModalOpen(false);
      setDivToDelete(null);
    }
  };

  const handleSaveDiv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    if (!divTicker || !divAmount || !divDataEx) {
      toast.error('Preencha os campos obrigatórios!');
      return;
    }

    setIsSaving(true);
    try {
      const numUnitAmount = parseNumericValue(divAmount);
      if (isNaN(numUnitAmount) || numUnitAmount <= 0) {
        toast.error('Valor inválido!');
        setIsSaving(false);
        return;
      }

      const targetDate = (divDataCom || divDataEx).split('T')[0];
      const tickerSearch = divTicker.toUpperCase().trim();

      const quantityOnDate = investmentTransactions
        .filter((tx) => {
          const txTicker = tx.ticker.toUpperCase().trim();
          const txDate = tx.date.split('T')[0];
          return txTicker === tickerSearch && txDate <= targetDate;
        })
        .reduce((acc, tx) => {
          return tx.operation === 'buy' ? acc + tx.quantity : acc - tx.quantity;
        }, 0);

      const totalAmount = numUnitAmount * quantityOnDate;

      if (quantityOnDate <= 0) {
        toast.error(
          `Você não possuía posição em ${divTicker.toUpperCase()} na data informada (${targetDate}).`
        );
        setIsSaving(false);
        return;
      }

      const todayStr = getTodayLocalDateStr();
      const autoStatus: DividendStatus = divDataEx <= todayStr ? 'received' : 'provisioned';

      const payload = {
        ticker: divTicker.toUpperCase().trim(),
        amount: totalAmount,
        unit_amount: numUnitAmount,
        type: divType,
        status: autoStatus,
        date: divDataEx,
        data_com: divDataCom || undefined,
        data_ex: divDataEx || undefined,
      };

      if (editDiv) {
        await updateDividend(editDiv.id, payload);
      } else {
        await addDividend(payload);
      }
      setIsDivModalOpen(false);
    } catch (error) {
      console.error('Error saving dividend:', error);
      toast.error('Erro ao salvar provento.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSettleDividend = async (div: Dividend) => {
    try {
      const todayStr = getTodayLocalDateStr();
      await updateDividend(div.id, {
        status: 'received',
        date: div.date || div.data_ex || todayStr,
      });
      toast.success(`Provento de ${div.ticker} confirmado e creditado na reserva com sucesso!`);
    } catch (error) {
      console.error('Error settling dividend:', error);
      toast.error('Erro ao creditar provento.');
    }
  };

  const handleSettleSaleD2 = async (tx: InvestmentTransaction, linkedRt: ReserveTransaction) => {
    try {
      const todayStr = getTodayLocalDateStr();
      await updateReserveTransaction(linkedRt.id, {
        payment_status: 'paid',
        payment_date: todayStr,
      });
      toast.success(`Liquidação D+2 de ${tx.ticker} creditada na reserva!`);
    } catch (error) {
      console.error('Error settling D+2 sale:', error);
      toast.error('Erro ao creditar liquidação D+2.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    if (!ticker || !price || !quantity || !date) {
      toast.error('Preencha os campos obrigatórios!');
      return;
    }

    setIsSaving(true);
    try {
      const numPrice = parseNumericValue(price);
      const numQtd = parseNumericValue(quantity);
      const numCosts = parseNumericValue(costs);

      if (
        isNaN(numPrice) ||
        numPrice <= 0 ||
        isNaN(numQtd) ||
        numQtd <= 0 ||
        isNaN(numCosts) ||
        numCosts < 0
      ) {
        toast.error('Valores inválidos. Verifique os campos preenchidos.');
        setIsSaving(false);
        return;
      }

      const cleanTicker = ticker.toUpperCase().trim();
      const isNoCnpjClass =
        type === 'Tesouro Direto' || type === 'Renda Fixa' || type === 'Cripto';

      if (formCnpj && !isNoCnpjClass) {
        const cleanCnpjDigits = formCnpj.replace(/\D/g, '');
        if (cleanCnpjDigits.length >= 8) {
          const formatted = formatCnpj(cleanCnpjDigits);
          await updateAssetCnpj(cleanTicker, formatted);
        }
      }

      if (operation === 'sell') {
        const matchingPos = positions.find((p) => p.ticker.toUpperCase() === cleanTicker);
        if (matchingPos && numQtd > matchingPos.totalQuantity + 0.000001) {
          toast.warning(
            `Atenção: A quantidade informada (${numQtd}) é superior ao saldo em custódia (${matchingPos.totalQuantity}).`
          );
        }
      }

      const subtotal = numPrice * numQtd;
      const isBuy = operation === 'buy';
      const totalOpAmount = isBuy ? subtotal + numCosts : Math.max(0, subtotal - numCosts);

      const payload = {
        operation,
        type,
        ticker: cleanTicker,
        cnpj: isNoCnpjClass ? undefined : formCnpj || undefined,
        price: numPrice,
        quantity: numQtd,
        costs: numCosts,
        amount: Math.round(totalOpAmount * 100) / 100,
        reserve_id: reserveId || undefined,
        date,
      };

      if (editItem) {
        await updateInvestmentTransaction(editItem.id, payload);
      } else {
        await addInvestmentTransaction(payload);
      }

      setIsModalOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error saving transaction:', error);
      toast.error('Erro ao salvar lançamento.');
    } finally {
      setIsSaving(false);
    }
  };

  return {
    carteiraSubTab,
    setCarteiraSubTab,
    analyticsTicker,
    setAnalyticsTicker,
    tirMode,
    setTirMode,
    showTooltipInfo,
    setShowTooltipInfo,
    portfolioSearch,
    setPortfolioSearch,
    portfolioTypeFilter,
    setPortfolioTypeFilter,
    portfolioSort,
    setPortfolioSort,
    portfolioViewMode,
    setPortfolioViewMode,
    txSearch,
    setTxSearch,
    txOpFilter,
    setTxOpFilter,
    divSearch,
    setDivSearch,
    divTypeFilter,
    setDivTypeFilter,
    divStatusFilter,
    setDivStatusFilter,
    divOriginFilter,
    setDivOriginFilter,
    isModalOpen,
    setIsModalOpen,
    editItem,
    setEditItem,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    txToDelete,
    setTxToDelete,
    deleteAllForTicker,
    setDeleteAllForTicker,
    isSaving,
    isLoadingQuote,
    operation,
    setOperation,
    type,
    setType,
    ticker,
    setTicker,
    formCnpj,
    setFormCnpj,
    price,
    setPrice,
    quantity,
    setQuantity,
    costs,
    setCosts,
    reserveId,
    setReserveId,
    date,
    setDate,
    isDivModalOpen,
    setIsDivModalOpen,
    editDiv,
    setEditDiv,
    divTicker,
    setDivTicker,
    divAmount,
    setDivAmount,
    divGrossAmount,
    setDivGrossAmount,
    divType,
    setDivType,
    divDataCom,
    setDivDataCom,
    divDataEx,
    setDivDataEx,
    isDivDeleteModalOpen,
    setIsDivDeleteModalOpen,
    divToDelete,
    setDivToDelete,
    isDeletingDiv,
    selectedAssetDetail,
    setSelectedAssetDetail,
    raioXInitialTab,
    setRaioXInitialTab,
    isReportModalOpen,
    setIsReportModalOpen,
    isQuoteProviderModalOpen,
    setIsQuoteProviderModalOpen,
    editingAssetTicker,
    setEditingAssetTicker,
    rfSubtype,
    setRfSubtype,
    rfIndexer,
    setRfIndexer,
    rfIssuer,
    setRfIssuer,
    selectedTesouroBond,
    setSelectedTesouroBond,
    divAutoFillNotice,
    allPositions,
    positions,
    totalInvested,
    currentPortfolioValue,
    totalCapitalGain,
    capitalGainPercent,
    divTotals,
    overallYieldOnCost,
    totalReturnWithDividends,
    totalReturnPercent,
    portfolioProjections,
    performanceMetrics,
    allocationBreakdown,
    filteredPositions,
    filteredDividends,
    filteredTransactions,
    handleManualRefreshQuotes,
    handleFetchQuoteForTicker,
    handleOpenRaioXModal,
    openAddModal,
    openEditModal,
    openAddDivModal,
    openEditDivModal,
    handleOpenDelete,
    handleConfirmDelete,
    handleOpenDeleteDiv,
    handleConfirmDeleteDiv,
    handleSaveDiv,
    handleSettleDividend,
    handleSettleSaleD2,
    handleSave,
    resetForm,
    applyAutoFillForDividendTicker,
  };
}
