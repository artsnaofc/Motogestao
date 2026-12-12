import React, { useMemo, useState, useEffect } from 'react';
import { InvestmentTransaction, Dividend, Reserve, UserSettings } from '../types';
import { useData } from '../contexts/DataContext';
import { useInvestments } from '../contexts/InvestmentsContext';
import { fetchSingleQuote } from '../lib/quoteService';
import { toast } from '@/lib/toast';
import { getTodayLocalDateStr } from '../lib/utils';
import { getInvestmentTransactionNetAmount } from '../lib/investmentCalculations';
import { EditAssetMetadataModal } from './investments/EditAssetMetadataModal';
import { AnalyticsGeralTab } from './investments/analytics/AnalyticsGeralTab';
import { AnalyticsAlocacaoTab } from './investments/analytics/AnalyticsAlocacaoTab';
import { AnalyticsPrecoTetoTab } from './investments/analytics/AnalyticsPrecoTetoTab';
import {
  TrendingUp,
  PieChart as PieIcon,
  Percent,
  Wallet,
  Award,
  DollarSign,
  Sparkles,
  Calculator,
  CheckCircle2,
  Clock,
} from 'lucide-react';

interface InvestmentAnalyticsProps {
  investmentTransactions: InvestmentTransaction[];
  dividends: Dividend[];
  quotes: Record<string, number>;
  reserves: Reserve[];
  settings: UserSettings | null;
  hideValues: boolean;
  initialSubTab?: 'geral' | 'alocacao' | 'preco_teto';
  activeSubTab?: 'geral' | 'alocacao' | 'preco_teto';
  initialTicker?: string;
  onSubTabChange?: (subTab: 'geral' | 'alocacao' | 'preco_teto') => void;
  includeProvisioned?: boolean;
  onIncludeProvisionedChange?: (include: boolean) => void;
  hideTopCards?: boolean;
  hideSubTabButtons?: boolean;
}

export function InvestmentAnalytics({
  investmentTransactions,
  dividends,
  quotes,
  settings,
  hideValues,
  initialSubTab = 'geral',
  activeSubTab: controlledSubTab,
  initialTicker = 'PETR4',
  onSubTabChange,
  includeProvisioned = true,
  onIncludeProvisionedChange,
  hideTopCards = false,
  hideSubTabButtons = false,
}: InvestmentAnalyticsProps) {
  const [internalSubTab, setInternalSubTab] = useState<'geral' | 'alocacao' | 'preco_teto'>(
    initialSubTab
  );
  const activeSubTab = controlledSubTab || internalSubTab;

  const handleSubTabChange = (subTab: 'geral' | 'alocacao' | 'preco_teto') => {
    if (onSubTabChange) {
      onSubTabChange(subTab);
    } else {
      setInternalSubTab(subTab);
    }
  };

  const [isProvisionedIncluded, setIsProvisionedIncluded] = useState<boolean>(includeProvisioned);

  useEffect(() => {
    setIsProvisionedIncluded(includeProvisioned);
  }, [includeProvisioned]);

  const handleToggleProvisioned = (incl: boolean) => {
    setIsProvisionedIncluded(incl);
    if (onIncludeProvisionedChange) {
      onIncludeProvisionedChange(incl);
    }
  };

  // State for Valuation Calculator
  const [selectedTicker, setSelectedTicker] = useState<string>(initialTicker);
  const [assetType, setAssetType] = useState<string>('Ação');
  const [calcCurrentPrice, setCalcCurrentPrice] = useState<number>(0);
  const [bazinDPA, setBazinDPA] = useState<number>(0);
  const [bazinTargetYield, setBazinTargetYield] = useState<number>(6);
  const [grahamLPA, setGrahamLPA] = useState<number>(0);
  const [grahamVPA, setGrahamVPA] = useState<number>(0);
  const [gordonD1, setGordonD1] = useState<number>(0);
  const [gordonRequiredReturn, setGordonRequiredReturn] = useState<number>(10);
  const [gordonGrowthRate, setGordonGrowthRate] = useState<number>(2);
  const [plTarget, setPlTarget] = useState<number>(10);
  const [pvpTarget, setPvpTarget] = useState<number>(1);
  const [showEquityMethodsForFii, setShowEquityMethodsForFii] = useState<boolean>(false);
  const [isSavingValuation, setIsSavingValuation] = useState<boolean>(false);

  // Price comparison chart view mode & type filter
  const [priceChartMode, setPriceChartMode] = useState<
    'percent' | 'totalReturn' | 'base100' | 'absolute'
  >('percent');
  const [perfTypeFilter, setPerfTypeFilter] = useState<string>('all');
  const [allocationViewMode, setAllocationViewMode] = useState<
    'charts' | 'sectors' | 'risk' | 'table'
  >('charts');
  const [allocationSearch, setAllocationSearch] = useState<string>('');
  const [editingMetadataTicker, setEditingMetadataTicker] = useState<string | null>(null);

  const { valuationTargets, saveValuationTarget, deleteValuationTarget } = useData();
  const { b3AssetsMetadata } = useInvestments();

  const formatCurrency = (val: number) => {
    if (hideValues) return 'R$ •••••';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const formatPercent = (val: number) => {
    if (hideValues) return '•••%';
    const sign = val > 0 ? '+' : '';
    return `${sign}${val.toFixed(2)}%`;
  };

  // 1. POSITION & PORTFOLIO CALCULATIONS
  const analyticsData = useMemo(() => {
    const posMap: Record<
      string,
      {
        ticker: string;
        type: string;
        quantity: number;
        totalInvested: number;
        avgPrice: number;
        currentPrice: number | null;
        currentValue: number;
        dividendsReceived: number;
        realizedGain: number;
      }
    > = {};

    const sortedTx = [...investmentTransactions].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.created_at || '').localeCompare(b.created_at || '');
    });

    sortedTx.forEach((tx) => {
      const t = tx.ticker.toUpperCase();
      if (!posMap[t]) {
        posMap[t] = {
          ticker: t,
          type: tx.type,
          quantity: 0,
          totalInvested: 0,
          avgPrice: 0,
          currentPrice: quotes[t] || null,
          currentValue: 0,
          dividendsReceived: 0,
          realizedGain: 0,
        };
      }

      const p = posMap[t];
      const netAmount = getInvestmentTransactionNetAmount(tx);

      if (tx.operation === 'buy') {
        p.totalInvested += netAmount;
        p.quantity += tx.quantity;
        p.avgPrice = p.quantity > 0 ? p.totalInvested / p.quantity : 0;
      } else if (tx.operation === 'sell') {
        const netProceeds = netAmount;
        const costBasisSold = tx.quantity * p.avgPrice;
        const gainOnSale = netProceeds - costBasisSold;

        p.realizedGain += gainOnSale;
        p.quantity -= tx.quantity;
        if (p.quantity <= 0) {
          p.quantity = 0;
          p.totalInvested = 0;
          p.avgPrice = 0;
        } else {
          p.totalInvested = p.quantity * p.avgPrice;
        }
      }
    });

    dividends.forEach((d) => {
      const isIncluded = isProvisionedIncluded
        ? d.status === 'received' || d.status === 'provisioned'
        : d.status === 'received';

      if (isIncluded) {
        const t = d.ticker.toUpperCase();
        if (posMap[t]) {
          posMap[t].dividendsReceived += d.amount;
        }
      }
    });

    let totalInvestedPortfolio = 0;
    let totalCurrentPortfolio = 0;

    const activePositions = Object.values(posMap).filter((p) => p.quantity > 0);
    activePositions.forEach((p) => {
      p.currentPrice = quotes[p.ticker] || null;
      p.currentValue = p.currentPrice ? p.currentPrice * p.quantity : p.totalInvested;
      totalInvestedPortfolio += p.totalInvested;
      totalCurrentPortfolio += p.currentValue;
    });

    const capitalGain = totalCurrentPortfolio - totalInvestedPortfolio;
    const capitalGainPercent =
      totalInvestedPortfolio > 0 ? (capitalGain / totalInvestedPortfolio) * 100 : 0;

    const totalRealizedGain = Object.values(posMap).reduce((sum, p) => sum + p.realizedGain, 0);

    const totalDividendsReceived = dividends
      .filter((d) => d.status === 'received')
      .reduce((sum, d) => sum + d.amount, 0);

    const totalDividendsProvisioned = dividends
      .filter((d) => d.status === 'provisioned')
      .reduce((sum, d) => sum + d.amount, 0);

    const totalDividendsConsidered = isProvisionedIncluded
      ? totalDividendsReceived + totalDividendsProvisioned
      : totalDividendsReceived;

    const yieldOnCost =
      totalInvestedPortfolio > 0
        ? (totalDividendsConsidered / totalInvestedPortfolio) * 100
        : 0;
    const totalReturnR$ = capitalGain + totalRealizedGain + totalDividendsConsidered;
    const totalReturnPercent =
      totalInvestedPortfolio > 0 ? (totalReturnR$ / totalInvestedPortfolio) * 100 : 0;

    return {
      activePositions,
      totalInvestedPortfolio,
      totalCurrentPortfolio,
      capitalGain,
      capitalGainPercent,
      totalRealizedGain,
      totalDividendsReceived,
      totalDividendsProvisioned,
      totalDividendsConsidered,
      yieldOnCost,
      totalReturnR$,
      totalReturnPercent,
    };
  }, [investmentTransactions, dividends, quotes, isProvisionedIncluded]);

  // Timeline Data
  const timelineData = useMemo(() => {
    let accumulatedInvested = 0;
    const sorted = [...investmentTransactions].sort((a, b) => a.date.localeCompare(b.date));
    return sorted.map((tx) => {
      const net = getInvestmentTransactionNetAmount(tx);
      if (tx.operation === 'buy') {
        accumulatedInvested += net;
      } else {
        accumulatedInvested = Math.max(0, accumulatedInvested - net);
      }
      return {
        dateStr: tx.date,
        date: tx.date.split('-').slice(1).join('/'),
        totalInvested: Math.round(accumulatedInvested * 100) / 100,
      };
    });
  }, [investmentTransactions]);

  // Price comparison data
  const priceComparisonData = useMemo(() => {
    return analyticsData.activePositions
      .map((p) => {
        const curPrice = p.currentPrice || p.avgPrice;
        const diffR = curPrice - p.avgPrice;
        const variacaoPct = p.avgPrice > 0 ? (diffR / p.avgPrice) * 100 : 0;
        const cotacaoBase100 = p.avgPrice > 0 ? (curPrice / p.avgPrice) * 100 : 100;
        const curVal = curPrice * p.quantity;
        const capGainR$ = curVal - p.totalInvested;
        const proventosR$ = p.dividendsReceived || 0;
        const retornoTotalR$ = capGainR$ + proventosR$;
        const retornoTotalPct =
          p.totalInvested > 0 ? (retornoTotalR$ / p.totalInvested) * 100 : 0;

        return {
          ticker: p.ticker,
          type: p.type,
          precoMedio: Number(p.avgPrice.toFixed(2)),
          cotacao: Number(curPrice.toFixed(2)),
          diffR: Number(diffR.toFixed(2)),
          variacaoPct: Number(variacaoPct.toFixed(2)),
          pmBase100: 100,
          cotacaoBase100: Number(cotacaoBase100.toFixed(2)),
          capGainR$: Number(capGainR$.toFixed(2)),
          proventosR$: Number(proventosR$.toFixed(2)),
          retornoTotalR$: Number(retornoTotalR$.toFixed(2)),
          retornoTotalPct: Number(retornoTotalPct.toFixed(2)),
          totalInvested: Number(p.totalInvested.toFixed(2)),
        };
      })
      .sort((a, b) => b.variacaoPct - a.variacaoPct);
  }, [analyticsData]);

  const availableAssetTypes = useMemo(() => {
    const types = new Set(priceComparisonData.map((p) => p.type).filter(Boolean));
    return ['all', ...Array.from(types)];
  }, [priceComparisonData]);

  const filteredPriceComparisonData = useMemo(() => {
    if (perfTypeFilter === 'all') return priceComparisonData;
    return priceComparisonData.filter((p) => p.type === perfTypeFilter);
  }, [priceComparisonData, perfTypeFilter]);

  // Allocation Data
  const allocationData = useMemo(() => {
    const totalPortfolio = analyticsData.totalCurrentPortfolio || 1;
    const catMap: Record<string, { value: number; count: number }> = {};
    const secMap: Record<string, { value: number; count: number; assets: any[] }> = {};
    const fiiMap: Record<string, { value: number; count: number }> = {};

    let unclassifiedCount = 0;
    let totalFiiValue = 0;

    const sortedPositions = analyticsData.activePositions
      .map((p) => {
        const meta = b3AssetsMetadata[p.ticker];
        const sector = meta?.sector || 'Outros / Não Classificado';
        if (!meta?.cnpj && !meta?.sector) unclassifiedCount += 1;

        const val = p.currentValue || p.totalInvested;
        const pct = (val / totalPortfolio) * 100;

        catMap[p.type] = catMap[p.type] || { value: 0, count: 0 };
        catMap[p.type].value += val;
        catMap[p.type].count += 1;

        secMap[sector] = secMap[sector] || { value: 0, count: 0, assets: [] };
        secMap[sector].value += val;
        secMap[sector].count += 1;
        secMap[sector].assets.push({ ticker: p.ticker, type: p.type, value: val, percent: pct });

        if (p.type === 'FII') {
          totalFiiValue += val;
          const fiiType = meta?.subsector || 'Híbrido / Outros';
          fiiMap[fiiType] = fiiMap[fiiType] || { value: 0, count: 0 };
          fiiMap[fiiType].value += val;
          fiiMap[fiiType].count += 1;
        }

        return {
          ticker: p.ticker,
          type: p.type,
          sector,
          quantity: p.quantity,
          currentValue: val,
          percent: pct,
        };
      })
      .sort((a, b) => b.currentValue - a.currentValue);

    const palette = [
      '#10b981',
      '#3b82f6',
      '#8b5cf6',
      '#f59e0b',
      '#ec4899',
      '#06b6d4',
      '#f97316',
      '#64748b',
    ];

    const byCategory = Object.entries(catMap).map(([name, d], idx) => ({
      name,
      value: d.value,
      count: d.count,
      percent: (d.value / totalPortfolio) * 100,
      color: palette[idx % palette.length],
    }));

    const bySector = Object.entries(secMap)
      .map(([name, d], idx) => ({
        name,
        value: d.value,
        count: d.count,
        percent: (d.value / totalPortfolio) * 100,
        assets: d.assets,
        color: palette[idx % palette.length],
      }))
      .sort((a, b) => b.value - a.value);

    const byFiiType = Object.entries(fiiMap).map(([name, d], idx) => ({
      name,
      value: d.value,
      count: d.count,
      percent: totalFiiValue > 0 ? (d.value / totalFiiValue) * 100 : 0,
      color: palette[idx % palette.length],
    }));

    const topTickers = sortedPositions.slice(0, 6).map((p, idx) => ({
      name: p.ticker,
      type: p.type,
      value: p.currentValue,
      percent: p.percent,
      color: palette[idx % palette.length],
    }));

    let hhiScore = 0;
    sortedPositions.forEach((p) => {
      hhiScore += Math.pow(p.percent, 2);
    });
    hhiScore = Math.round(hhiScore);

    let diversificationGrade = 'Alta';
    let diversificationColor = 'text-emerald-500';
    let diversificationBg = 'bg-emerald-500/10 border-emerald-500/20';

    if (hhiScore > 2500) {
      diversificationGrade = 'Baixa';
      diversificationColor = 'text-rose-500';
      diversificationBg = 'bg-rose-500/10 border-rose-500/20';
    } else if (hhiScore > 1500) {
      diversificationGrade = 'Média';
      diversificationColor = 'text-amber-500';
      diversificationBg = 'bg-amber-500/10 border-amber-500/20';
    }

    return {
      totalPortfolio,
      activePositionsCount: sortedPositions.length,
      unclassifiedCount,
      totalFiiValue,
      byCategory,
      bySector,
      byFiiType,
      topTickers,
      sortedPositions,
      hhiScore,
      diversificationGrade,
      diversificationColor,
      diversificationBg,
      topAsset: sortedPositions[0] || null,
      topSector: bySector[0] || null,
    };
  }, [analyticsData, b3AssetsMetadata]);

  // Valuation Results
  const valuationResults = useMemo(() => {
    const bazinCeiling = bazinTargetYield > 0 ? bazinDPA / (bazinTargetYield / 100) : 0;
    const bazinMargin =
      calcCurrentPrice > 0 ? ((bazinCeiling - calcCurrentPrice) / calcCurrentPrice) * 100 : 0;

    const grahamVal = 22.5 * grahamLPA * grahamVPA;
    const grahamCeiling = grahamVal > 0 ? Math.sqrt(grahamVal) : 0;
    const grahamMargin =
      calcCurrentPrice > 0 ? ((grahamCeiling - calcCurrentPrice) / calcCurrentPrice) * 100 : 0;

    const rateDiff = (gordonRequiredReturn - gordonGrowthRate) / 100;
    const gordonCeiling = rateDiff > 0 ? gordonD1 / rateDiff : 0;
    const gordonMargin =
      calcCurrentPrice > 0 ? ((gordonCeiling - calcCurrentPrice) / calcCurrentPrice) * 100 : 0;

    const plCeiling = grahamLPA * plTarget;
    const plMargin =
      calcCurrentPrice > 0 ? ((plCeiling - calcCurrentPrice) / calcCurrentPrice) * 100 : 0;

    const pvpCeiling = grahamVPA * pvpTarget;
    const pvpMargin =
      calcCurrentPrice > 0 ? ((pvpCeiling - calcCurrentPrice) / calcCurrentPrice) * 100 : 0;

    return {
      bazinCeiling,
      bazinMargin,
      grahamCeiling,
      grahamMargin,
      gordonCeiling,
      gordonMargin,
      plCeiling,
      plMargin,
      pvpCeiling,
      pvpMargin,
    };
  }, [
    calcCurrentPrice,
    bazinDPA,
    bazinTargetYield,
    grahamLPA,
    grahamVPA,
    gordonD1,
    gordonRequiredReturn,
    gordonGrowthRate,
    plTarget,
    pvpTarget,
  ]);

  // Load saved target into valuation inputs when ticker changes
  useEffect(() => {
    const tk = selectedTicker.toUpperCase().trim();
    if (!tk) return;

    const saved = valuationTargets[tk];
    if (saved) {
      if (saved.asset_type) setAssetType(saved.asset_type);
      if (saved.bazin_target_yield) setBazinTargetYield(saved.bazin_target_yield);
      if (saved.bazin_dpa) setBazinDPA(saved.bazin_dpa);
      if (saved.graham_lpa) setGrahamLPA(saved.graham_lpa);
      if (saved.graham_vpa) setGrahamVPA(saved.graham_vpa);
      if (saved.gordon_d1) setGordonD1(saved.gordon_d1);
      if (saved.gordon_required_return) setGordonRequiredReturn(saved.gordon_required_return);
      if (saved.gordon_growth_rate) setGordonGrowthRate(saved.gordon_growth_rate);
      if (saved.pl_target) setPlTarget(saved.pl_target);
      if (saved.pvp_target) setPvpTarget(saved.pvp_target);
    } else {
      const liveQ = quotes[tk] || analyticsData.activePositions.find((p) => p.ticker === tk)?.currentPrice || 0;
      if (liveQ > 0) setCalcCurrentPrice(liveQ);
    }
  }, [selectedTicker, valuationTargets]);

  const handleSaveValuation = async () => {
    const tk = selectedTicker.toUpperCase().trim();
    if (!tk) {
      toast.error('Informe um ticker válido.');
      return;
    }

    setIsSavingValuation(true);
    try {
      await saveValuationTarget({
        ticker: tk,
        asset_type: assetType,
        bazin_ceiling: valuationResults.bazinCeiling || undefined,
        bazin_target_yield: bazinTargetYield || undefined,
        bazin_dpa: bazinDPA || undefined,
        graham_ceiling: valuationResults.grahamCeiling || undefined,
        graham_lpa: grahamLPA || undefined,
        graham_vpa: grahamVPA || undefined,
        gordon_ceiling: valuationResults.gordonCeiling || undefined,
        gordon_d1: gordonD1 || undefined,
        gordon_required_return: gordonRequiredReturn || undefined,
        gordon_growth_rate: gordonGrowthRate || undefined,
        pl_target: plTarget || undefined,
        pvp_target: pvpTarget || undefined,
        pvp_ceiling: valuationResults.pvpCeiling || undefined,
        current_price: calcCurrentPrice || undefined,
        updated_at: getTodayLocalDateStr(),
      });
      toast.success(`Valuation de ${tk} salvo com sucesso!`);
    } catch (err: any) {
      toast.error('Erro ao salvar valuation: ' + (err?.message || err));
    } finally {
      setIsSavingValuation(false);
    }
  };

  const isTargetSaved = Boolean(valuationTargets[selectedTicker.toUpperCase().trim()]);
  const hasUnsavedChanges = false;

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* 1. TOP CARDS (IF NOT HIDDEN) */}
      {!hideTopCards && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3.5">
          <div className="p-3 sm:p-4 rounded-2xl bg-card border border-border/50 flex flex-col justify-between shadow-2xs min-w-0 overflow-hidden">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider truncate">
                Patrimônio em Ativos
              </span>
              <Wallet className="w-4 h-4 text-primary shrink-0" />
            </div>
            <div className="mt-2 min-w-0">
              <p className="text-base sm:text-xl font-black font-mono tabular-nums tracking-tight text-foreground truncate">
                {formatCurrency(analyticsData.totalCurrentPortfolio)}
              </p>
              <p className="text-[10px] text-muted-foreground font-medium mt-0.5 truncate">
                {analyticsData.activePositions.length} ativos em custódia
              </p>
            </div>
          </div>

          <div className="p-3 sm:p-4 rounded-2xl bg-sky-500/[0.04] border border-sky-500/20 flex flex-col justify-between shadow-2xs min-w-0 overflow-hidden">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider truncate">
                Ganho de Capital
              </span>
              <TrendingUp className="w-4 h-4 text-sky-500 shrink-0" />
            </div>
            <div className="mt-2 min-w-0">
              <p
                className={`text-base sm:text-xl font-black font-mono tabular-nums tracking-tight truncate ${
                  analyticsData.capitalGain >= 0
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-rose-500'
                }`}
              >
                {formatCurrency(analyticsData.capitalGain)}
              </p>
              <p className="text-[10px] text-muted-foreground font-medium mt-0.5 truncate font-mono tabular-nums">
                {formatPercent(analyticsData.capitalGainPercent)} sobre aportes
              </p>
            </div>
          </div>

          <div className="p-3 sm:p-4 rounded-2xl bg-amber-500/[0.04] border border-amber-500/20 flex flex-col justify-between shadow-2xs min-w-0 overflow-hidden">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider truncate">
                Yield on Cost (YoC)
              </span>
              <DollarSign className="w-4 h-4 text-amber-500 shrink-0" />
            </div>
            <div className="mt-2 min-w-0">
              <p className="text-base sm:text-xl font-black font-mono tabular-nums tracking-tight text-amber-600 dark:text-amber-400 truncate">
                {formatPercent(analyticsData.yieldOnCost)}
              </p>
              <p className="text-[10px] text-muted-foreground font-medium mt-0.5 truncate">
                {formatCurrency(analyticsData.totalDividendsConsidered)} em proventos
              </p>
            </div>
          </div>

          <div className="p-3 sm:p-4 rounded-2xl border border-border/50 bg-card shadow-xs flex flex-col justify-between min-w-0 overflow-hidden">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider truncate">
                Retorno Total
              </span>
              <Award className="w-4 h-4 text-emerald-500 shrink-0" />
            </div>
            <div className="mt-2 min-w-0">
              <p
                className={`text-base sm:text-xl font-black font-mono tabular-nums tracking-tight truncate ${
                  analyticsData.totalReturnR$ >= 0 ? 'text-emerald-500' : 'text-rose-500'
                }`}
              >
                {formatCurrency(analyticsData.totalReturnR$)}
              </p>
              <p className="text-[10px] font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5 truncate">
                Rentabilidade: {formatPercent(analyticsData.totalReturnPercent)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* PROVISIONED DIVIDENDS BANNER */}
      {!hideTopCards && analyticsData.totalDividendsProvisioned > 0 && (
        <div className="p-3.5 rounded-2xl border border-border/50 bg-card shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground">
                Provisionados (Anunciados Reais):{' '}
                <strong className="text-amber-500 font-mono tabular-nums">
                  {formatCurrency(analyticsData.totalDividendsProvisioned)}
                </strong>
              </p>
              <p className="text-[11px] text-muted-foreground">
                {isProvisionedIncluded
                  ? 'Retorno e YoC incluem proventos já confirmados/provisionados.'
                  : 'Considerando apenas proventos já creditados em conta.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center p-1 bg-muted/50 rounded-xl border border-border/50 w-full sm:w-auto min-w-0 gap-1">
            <button
              type="button"
              onClick={() => handleToggleProvisioned(false)}
              className={`min-w-0 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                !isProvisionedIncluded
                  ? 'bg-card text-emerald-600 dark:text-emerald-400 shadow-xs border border-border/60 font-black'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Apenas Recebidos</span>
            </button>

            <button
              type="button"
              onClick={() => handleToggleProvisioned(true)}
              className={`min-w-0 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                isProvisionedIncluded
                  ? 'bg-card text-amber-500 shadow-xs border border-border/60 font-black'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Incluir Provisionados</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. SUB-TAB BUTTONS */}
      {!hideSubTabButtons && (
        <div className="grid grid-cols-3 sm:flex p-1.5 bg-muted/40 rounded-2xl border border-border/40 w-full min-w-0 gap-1">
          <button
            onClick={() => handleSubTabChange('geral')}
            className={`min-w-0 sm:flex-1 px-2 sm:px-3.5 py-2 text-[11px] sm:text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeSubTab === 'geral'
                ? 'bg-card text-foreground shadow-xs border border-border/50'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate">Geral & Visão</span>
          </button>

          <button
            onClick={() => handleSubTabChange('alocacao')}
            className={`min-w-0 sm:flex-1 px-2 sm:px-3.5 py-2 text-[11px] sm:text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeSubTab === 'alocacao'
                ? 'bg-card text-foreground shadow-xs border border-border/50'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <PieIcon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span className="truncate">Alocação</span>
          </button>

          <button
            onClick={() => handleSubTabChange('preco_teto')}
            className={`min-w-0 sm:flex-1 px-2 sm:px-3.5 py-2 text-[11px] sm:text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeSubTab === 'preco_teto'
                ? 'bg-card text-foreground shadow-xs border border-border/50'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Calculator className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate">Preço Teto</span>
          </button>
        </div>
      )}

      {/* 3. DYNAMIC SUB-TAB CONTENT */}
      {activeSubTab === 'geral' && (
        <AnalyticsGeralTab
          timelineData={timelineData}
          priceComparisonData={priceComparisonData}
          filteredPriceComparisonData={filteredPriceComparisonData}
          priceChartMode={priceChartMode}
          setPriceChartMode={setPriceChartMode}
          availableAssetTypes={availableAssetTypes}
          perfTypeFilter={perfTypeFilter}
          setPerfTypeFilter={setPerfTypeFilter}
          activePositions={analyticsData.activePositions}
          totalCurrentPortfolio={analyticsData.totalCurrentPortfolio}
          formatCurrency={formatCurrency}
          formatPercent={formatPercent}
          hideValues={hideValues}
          onSelectTickerForValuation={(tk) => {
            setSelectedTicker(tk);
            handleSubTabChange('preco_teto');
          }}
        />
      )}

      {activeSubTab === 'alocacao' && (
        <AnalyticsAlocacaoTab
          allocationData={allocationData}
          allocationViewMode={allocationViewMode}
          setAllocationViewMode={setAllocationViewMode}
          allocationSearch={allocationSearch}
          setAllocationSearch={setAllocationSearch}
          formatCurrency={formatCurrency}
          hideValues={hideValues}
          onOpenEditMetadata={(tk) => setEditingMetadataTicker(tk)}
        />
      )}

      {activeSubTab === 'preco_teto' && (
        <AnalyticsPrecoTetoTab
          selectedTicker={selectedTicker}
          setSelectedTicker={setSelectedTicker}
          assetType={assetType}
          setAssetType={setAssetType}
          calcCurrentPrice={calcCurrentPrice}
          setCalcCurrentPrice={setCalcCurrentPrice}
          bazinDPA={bazinDPA}
          setBazinDPA={setBazinDPA}
          bazinTargetYield={bazinTargetYield}
          setBazinTargetYield={setBazinTargetYield}
          grahamLPA={grahamLPA}
          setGrahamLPA={setGrahamLPA}
          grahamVPA={grahamVPA}
          setGrahamVPA={setGrahamVPA}
          gordonD1={gordonD1}
          setGordonD1={setGordonD1}
          gordonRequiredReturn={gordonRequiredReturn}
          setGordonRequiredReturn={setGordonRequiredReturn}
          gordonGrowthRate={gordonGrowthRate}
          setGordonGrowthRate={setGordonGrowthRate}
          plTarget={plTarget}
          setPlTarget={setPlTarget}
          pvpTarget={pvpTarget}
          setPvpTarget={setPvpTarget}
          showEquityMethodsForFii={showEquityMethodsForFii}
          setShowEquityMethodsForFii={setShowEquityMethodsForFii}
          isTargetSaved={isTargetSaved}
          hasUnsavedChanges={hasUnsavedChanges}
          isSavingValuation={isSavingValuation}
          handleSaveValuation={handleSaveValuation}
          valuationResults={valuationResults}
          savedValuations={valuationTargets}
          deleteValuationTarget={deleteValuationTarget}
          quotes={quotes}
          activePositions={analyticsData.activePositions}
          formatCurrency={formatCurrency}
          formatPercent={formatPercent}
          onOpenEditMetadata={(tk) => setEditingMetadataTicker(tk)}
        />
      )}

      {/* METADATA EDIT MODAL */}
      {editingMetadataTicker && (
        <EditAssetMetadataModal
          ticker={editingMetadataTicker}
          onClose={() => setEditingMetadataTicker(null)}
        />
      )}
    </div>
  );
}
