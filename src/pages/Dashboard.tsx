import { useState, useMemo, useEffect, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from '@/lib/toast';
import { useNavigate } from 'react-router-dom';
import { cacheManager } from '../lib/cacheManager';
import { getEffectiveUserId } from '../lib/authUtils';
import { syncQueueManager } from '../lib/syncQueue';
import { planningStorage, ExpenseBudgetsMap } from '../lib/planningStorage';
import { supabase } from '../lib/supabase';
import { startOfWeek, format } from 'date-fns';
import { recordDashboardWeeklyGoalSnapshot } from '../lib/goalHistoryStorage';
import { useData } from '../contexts/DataContext';
import { useDashboardMetrics } from '../hooks/useDashboardMetrics';
import { ExecutiveReportModal } from '../components/ExecutiveReportModal';
import { PatrimonyEvolution } from '../components/PatrimonyEvolution';
import { DailyProductivityHeatmap } from '../components/dashboard/DailyProductivityHeatmap';
import { PassiveIncomeEvolutionChart } from '../components/dashboard/PassiveIncomeEvolutionChart';
import { PersonalExpenseBarConfigDialog } from '../components/dashboard/PersonalExpenseBarConfigDialog';
import { VacationSimulatorCard } from '../components/dashboard/VacationSimulatorCard';
import { FutureCashFlowCard } from '../components/dashboard/FutureCashFlowCard';
import { PlatformReconciliationCard } from '../components/dashboard/PlatformReconciliationCard';
import { IndicatorHistoryModal, IndicatorType } from '../components/IndicatorHistoryModal';
import { BudgetLimitsModal } from '../components/BudgetLimitsModal';
import { DashboardHeader } from '../components/dashboard/DashboardHeader';
import { DashboardPatrimonySection } from '../components/dashboard/DashboardPatrimonySection';
import { DashboardWeeklyGoalsCard } from '../components/dashboard/DashboardWeeklyGoalsCard';
import { DashboardReservesRow } from '../components/dashboard/DashboardReservesRow';
import { DashboardPeriodAndIndicators } from '../components/dashboard/DashboardPeriodAndIndicators';
import { DashboardFundamentalIndices } from '../components/dashboard/DashboardFundamentalIndices';
import {
  DashboardMonthlyTrendCard,
  DashboardAnalyticsChartsSection,
  DashboardChartsGrid,
} from '../components/dashboard/DashboardChartsGrid';
import { DashboardModals } from '../components/dashboard/DashboardModals';
import {
  parseDecimal,
  formatCurrencyValue,
  formatCompactCurrencyValue,
} from '../components/dashboard/dashboardUtils';

export function Dashboard() {
  const navigate = useNavigate();
  const savedDashboardPrefs = useMemo(() => cacheManager.get<any>('dashboard_preferences_v1') || null, []);

  const [showMonthlyReport, setShowMonthlyReport] = useState(false);
  const [pizzariaOrFreteTab, setPizzariaOrFreteTab] = useState<'pizzaria' | 'frete'>(
    savedDashboardPrefs?.pizzariaOrFreteTab || 'pizzaria'
  );

  // Customizable margin thresholds
  const [marginThresholds, setMarginThresholds] = useState<{
    outstanding: number;
    excellent: number;
    healthy: number;
    moderate: number;
    attention: number;
    idealOp: number;
    idealPer: number;
  }>(() => {
    const parsed = cacheManager.get<any>('margin_thresholds');
    if (parsed) {
      return {
        outstanding: parsed.outstanding ?? 70,
        excellent: parsed.excellent ?? 50,
        healthy: parsed.healthy ?? 25,
        moderate: parsed.moderate ?? 10,
        attention: parsed.attention ?? 0,
        idealOp: parsed.idealOp ?? 70,
        idealPer: parsed.idealPer ?? 40,
      };
    }
    return { outstanding: 70, excellent: 50, healthy: 25, moderate: 10, attention: 0, idealOp: 70, idealPer: 40 };
  });

  const [showMarginConfig, setShowMarginConfig] = useState(false);
  const [showFundamentalHelpDialog, setShowFundamentalHelpDialog] = useState(false);
  const [selectedFundamentalIndices, setSelectedFundamentalIndices] = useState<string[]>([]);
  const [fundamentalHistoryTimeframe, setFundamentalHistoryTimeframe] = useState<'daily' | 'monthly'>('monthly');

  const [tempOutstanding, setTempOutstanding] = useState<string>(String(marginThresholds.outstanding).replace('.', ','));
  const [tempExcellent, setTempExcellent] = useState<string>(String(marginThresholds.excellent).replace('.', ','));
  const [tempHealthy, setTempHealthy] = useState<string>(String(marginThresholds.healthy).replace('.', ','));
  const [tempModerate, setTempModerate] = useState<string>(String(marginThresholds.moderate).replace('.', ','));
  const [tempAttention, setTempAttention] = useState<string>(String(marginThresholds.attention).replace('.', ','));
  const [tempIdealOp, setTempIdealOp] = useState<string>(String(marginThresholds.idealOp).replace('.', ','));
  const [tempIdealPer, setTempIdealPer] = useState<string>(String(marginThresholds.idealPer).replace('.', ','));

  const handleSaveThresholds = () => {
    const newThresholds = {
      outstanding: parseDecimal(tempOutstanding),
      excellent: parseDecimal(tempExcellent),
      healthy: parseDecimal(tempHealthy),
      moderate: parseDecimal(tempModerate),
      attention: parseDecimal(tempAttention),
      idealOp: parseDecimal(tempIdealOp),
      idealPer: parseDecimal(tempIdealPer),
    };
    setMarginThresholds(newThresholds);
    cacheManager.set('margin_thresholds', newThresholds, undefined, 'settings');
    setShowMarginConfig(false);
  };

  // Customizable KM Efficiency Targets
  const [kmTargets, setKmTargets] = useState<{
    targetOpKm: number;
    targetFatKm: number;
    targetLucroKm: number;
  }>(() => {
    const parsed = cacheManager.get<any>('km_targets');
    if (parsed) {
      return {
        targetOpKm: parsed.targetOpKm ?? 0.65,
        targetFatKm: parsed.targetFatKm ?? 2.5,
        targetLucroKm: parsed.targetLucroKm ?? 1.85,
      };
    }
    return { targetOpKm: 0.65, targetFatKm: 2.5, targetLucroKm: 1.85 };
  });

  const [showKmConfig, setShowKmConfig] = useState(false);
  const [tempTargetOpKm, setTempTargetOpKm] = useState<string>(String(kmTargets.targetOpKm).replace('.', ','));
  const [tempTargetFatKm, setTempTargetFatKm] = useState<string>(String(kmTargets.targetFatKm).replace('.', ','));
  const [tempTargetLucroKm, setTempTargetLucroKm] = useState<string>(String(kmTargets.targetLucroKm).replace('.', ','));

  const handleSaveKmTargets = () => {
    const updated = {
      targetOpKm: parseDecimal(tempTargetOpKm),
      targetFatKm: parseDecimal(tempTargetFatKm),
      targetLucroKm: parseDecimal(tempTargetLucroKm),
    };
    setKmTargets(updated);
    cacheManager.set('km_targets', updated, undefined, 'settings');
    setShowKmConfig(false);
  };

  // State for Personal Expense Bar Configuration
  const [showPersonalBarConfig, setShowPersonalBarConfig] = useState(false);
  const [personalBarCategories, setPersonalBarCategories] = useState<string[]>(() => {
    const cached = cacheManager.get<string[]>('personal_expense_bar_categories');
    if (cached && Array.isArray(cached) && cached.length > 0) return cached;
    try {
      const raw = localStorage.getItem('financas_pro_personal_expense_bar_categories');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [];
  });

  const [groupUnselectedCategories, setGroupUnselectedCategories] = useState<boolean>(() => {
    const cached = cacheManager.get<boolean>('personal_expense_bar_group_others');
    if (cached !== undefined && cached !== null) return Boolean(cached);
    try {
      const raw = localStorage.getItem('financas_pro_personal_expense_bar_group_others');
      if (raw !== null) return raw === 'true';
    } catch {}
    return true;
  });

  const handleSavePersonalBarConfig = (cats: string[], groupOthers: boolean) => {
    setPersonalBarCategories(cats);
    setGroupUnselectedCategories(groupOthers);
    cacheManager.set('personal_expense_bar_categories', cats, undefined, 'settings');
    cacheManager.set('personal_expense_bar_group_others', groupOthers, undefined, 'settings');
    try {
      localStorage.setItem('financas_pro_personal_expense_bar_categories', JSON.stringify(cats));
      localStorage.setItem('financas_pro_personal_expense_bar_group_others', String(groupOthers));
    } catch {}
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      toast.success('Logout realizado com sucesso!');
    } catch (err: any) {
      console.error(err);
      toast.error('Erro ao fazer logout');
    }
  };

  const [showWeeklyGoalConfig, setShowWeeklyGoalConfig] = useState(false);
  const [tempWeeklyGoal, setTempWeeklyGoal] = useState<string>('');
  const [tempWeeklyNetGoal, setTempWeeklyNetGoal] = useState<string>('');

  const [showIgnoredInCharts, setShowIgnoredInCharts] = useState<boolean>(false);
  const [showIgnoredModal, setShowIgnoredModal] = useState<boolean>(false);
  const [dashUserId, setDashUserId] = useState<string>('');
  const [expenseBudgets, setExpenseBudgets] = useState<ExpenseBudgetsMap>({});
  const [showBudgetModal, setShowBudgetModal] = useState<boolean>(false);
  const [budgetFocusCategory, setBudgetFocusCategory] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let activeUid = '';
    getEffectiveUserId().then((uid) => {
      if (!active) return;
      const effectiveId = uid || 'default';
      activeUid = effectiveId;
      setDashUserId(effectiveId);
      setExpenseBudgets(planningStorage.getExpenseBudgets(effectiveId));
    });

    const handleSync = (e: Event) => {
      if (!active) return;
      const detailUid = (e as CustomEvent)?.detail?.userId;
      const targetUid = detailUid || activeUid;
      if (targetUid) {
        setExpenseBudgets(planningStorage.getExpenseBudgets(targetUid));
      }
    };

    window.addEventListener('planning_data_synced', handleSync);
    return () => {
      active = false;
      window.removeEventListener('planning_data_synced', handleSync);
    };
  }, []);

  const {
    transactions,
    setTransactions,
    updateTransaction,
    settings,
    loading,
    refreshData,
    globalPeriod,
    setGlobalPeriod,
    customDateRange,
    setCustomDateRange,
    hideValues,
    setHideValues,
    reserves,
    reserveTransactions,
    updateReserveTransaction,
    investmentTransactions,
    dividends,
    quotes,
    saveMonthlyPatrimonySnapshot,
  } = useData();

  const [visibleLines, setVisibleLines] = useState<Record<string, boolean>>(() => {
    if (savedDashboardPrefs?.visibleLines && typeof savedDashboardPrefs.visibleLines === 'object') {
      return savedDashboardPrefs.visibleLines;
    }
    return {
      Faturamento: true,
      DespesasTotais: true,
      LucroLiquido: false,
      DespesasOperacionais: false,
      DespesasPessoais: false,
      LucroPatrimonio: true,
      FaturamentoAnt: true,
      DespesasTotaisAnt: true,
      LucroPatrimonioAnt: true,
      LucroLiquidoAnt: false,
      DespesasOperacionaisAnt: false,
      DespesasPessoaisAnt: false,
    };
  });

  const [selectedIndicator, setSelectedIndicator] = useState<IndicatorType | null>(null);
  const [monthlyTrendPeriod, setMonthlyTrendPeriod] = useState<'6m' | '12m' | 'all'>(() => {
    return cacheManager.get<'6m' | '12m' | 'all'>('dashboard_monthly_trend_period') || 'all';
  });

  const [gainsExpensesScale, setGainsExpensesScale] = useState<'daily' | 'weekly' | 'monthly'>(() => {
    if (savedDashboardPrefs?.gainsExpensesScale) return savedDashboardPrefs.gainsExpensesScale;
    return 'weekly';
  });

  const handleSetMonthlyTrendPeriod = useCallback((period: '6m' | '12m' | 'all') => {
    setMonthlyTrendPeriod(period);
    cacheManager.set('dashboard_monthly_trend_period', period, undefined, 'settings');
  }, []);

  const handleIndicatorModalOpenChange = useCallback((isOpen: boolean) => {
    if (!isOpen) setSelectedIndicator(null);
  }, []);

  useEffect(() => {
    cacheManager.set(
      'dashboard_preferences_v1',
      {
        showEffOpCost: savedDashboardPrefs?.showEffOpCost ?? true,
        showEffFat: savedDashboardPrefs?.showEffFat ?? true,
        showEffLucro: savedDashboardPrefs?.showEffLucro ?? true,
        pizzariaOrFreteTab,
        visibleLines,
        gainsExpensesScale,
      },
      undefined,
      'settings'
    );
  }, [pizzariaOrFreteTab, visibleLines, gainsExpensesScale, savedDashboardPrefs]);

  const metrics = useDashboardMetrics({
    transactions,
    reserveTransactions,
    investmentTransactions,
    dividends,
    reserves,
    settings,
    quotes,
    globalPeriod,
    setGlobalPeriod,
    customDateRange,
    setCustomDateRange,
    hideValues,
    showIgnoredInCharts,
    monthlyTrendPeriod,
    gainsExpensesScale,
    setGainsExpensesScale,
    expenseBudgets,
    selectedIndicator,
  });

  useEffect(() => {
    if (!settings?.user_id) return;
    const g = Number(settings.weekly_goal || 0);
    const ng = Number(settings.weekly_net_goal || 0);
    if (g > 0 || ng > 0) {
      const currentWeekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');
      recordDashboardWeeklyGoalSnapshot(settings.user_id, currentWeekStart, g, ng, true);
    }
  }, [settings?.user_id, settings?.weekly_goal, settings?.weekly_net_goal]);

  const handleSaveWeeklyGoal = async () => {
    try {
      const userId = await getEffectiveUserId();
      const parsedValue = Number(String(tempWeeklyGoal || '').replace(/\D/g, '')) / 100;
      const parsedNetValue = Number(String(tempWeeklyNetGoal || '').replace(/\D/g, '')) / 100;
      if (userId) {
        const currentWeekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');
        recordDashboardWeeklyGoalSnapshot(userId, currentWeekStart, parsedValue, parsedNetValue, false);
        if (navigator.onLine) {
          try {
            await supabase.from('user_settings').upsert({
              user_id: userId,
              weekly_goal: parsedValue,
              weekly_net_goal: parsedNetValue,
            });
          } catch {
            syncQueueManager.enqueue('settings', 'update', userId, {
              weekly_goal: parsedValue,
              weekly_net_goal: parsedNetValue,
            });
          }
        } else {
          syncQueueManager.enqueue('settings', 'update', userId, {
            weekly_goal: parsedValue,
            weekly_net_goal: parsedNetValue,
          });
        }
      }
      setShowWeeklyGoalConfig(false);
      refreshData(true);
    } catch (e) {
      console.error(e);
    }
  };

  const handleRestoreIgnoredItem = useCallback(
    async (item: any) => {
      try {
        if (item.isReserveTx) {
          await updateReserveTransaction(item.id, { ignore_in_charts: false });
        } else {
          await updateTransaction(item.id, { ignore_in_charts: false }, { silent: true });
          if (item.is_reserve_use || item.description?.startsWith('[Reserva]')) {
            const matchRt = (reserveTransactions || []).find(
              (rt) =>
                rt.type === 'utilizacao' &&
                rt.date === (item.originalDate || item.date || '').split('T')[0] &&
                Math.abs(Number(rt.amount) - Number(item.amount)) < 0.01
            );
            if (matchRt) {
              await updateReserveTransaction(matchRt.id, { ignore_in_charts: false });
            }
          }
        }
        toast.success('Lançamento restaurado nos gráficos e médias!');
      } catch {
        toast.error('Erro ao restaurar lançamento.');
      }
    },
    [updateTransaction, updateReserveTransaction, reserveTransactions]
  );

  const handleOpenBudgetModal = useCallback((focusCat: string | null = null) => {
    setBudgetFocusCategory(focusCat);
    setShowBudgetModal(true);
  }, []);

  const cyclePeriod = useCallback(
    (e?: React.MouseEvent) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (globalPeriod === 'last30Days') {
        setGlobalPeriod('last90Days');
        toast.info('Período alterado para: 90 dias', { duration: 1500 });
      } else if (globalPeriod === 'last90Days') {
        setGlobalPeriod('thisYear');
        toast.info('Período alterado para: Este Ano', { duration: 1500 });
      } else {
        setGlobalPeriod('last30Days');
        toast.info('Período alterado para: 30 dias', { duration: 1500 });
      }
    },
    [globalPeriod, setGlobalPeriod]
  );

  const handleLegendClick = useCallback((o: any) => {
    const rawKey = typeof o === 'string' ? o : o?.dataKey || o?.payload?.dataKey || o?.id;
    if (!rawKey) return;

    const baseKeyMap: Record<string, string> = {
      FaturamentoNormal: 'Faturamento',
      FaturamentoTotal: 'Faturamento',
      DespesasTotaisNormal: 'DespesasTotais',
      DespesasTotaisTotal: 'DespesasTotais',
      DespesasOperacionaisNormal: 'DespesasOperacionais',
      DespesasOperacionaisTotal: 'DespesasOperacionais',
      DespesasPessoaisNormal: 'DespesasPessoais',
      DespesasPessoaisTotal: 'DespesasPessoais',
      LucroPatrimonioNormal: 'LucroPatrimonio',
      LucroPatrimonioTotal: 'LucroPatrimonio',
      LucroLiquidoNormal: 'LucroLiquido',
      LucroLiquidoTotal: 'LucroLiquido',
    };

    const dataKey = baseKeyMap[rawKey] || rawKey;

    setVisibleLines((prev) => {
      const isCurrentlyActive = prev[dataKey] !== false;
      const next = {
        ...prev,
        [dataKey]: !isCurrentlyActive,
      };
      if (!dataKey.endsWith('Ant') && !dataKey.endsWith('Ignorado') && !dataKey.endsWith('Ignoradas')) {
        next[`${dataKey}Ant`] = !isCurrentlyActive;
      }
      return next;
    });
  }, []);

  const formatCurrency = useCallback(
    (val: any, ignoreHide = false) => formatCurrencyValue(val, hideValues, ignoreHide),
    [hideValues]
  );

  const formatCompactValue = useCallback(
    (val: number) => formatCompactCurrencyValue(val, hideValues),
    [hideValues]
  );

  if (loading) {
    return (
      <div className="flex-1 w-full flex justify-center items-center h-full min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const periodLabel = metrics.getPeriodLabel();

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto p-3 sm:p-4 md:p-8 space-y-5 sm:space-y-8 animate-fade-in">
      <DashboardHeader
        ignoredAllCount={metrics.ignoredSummary.allCount}
        showIgnoredInCharts={showIgnoredInCharts}
        onToggleIgnored={() => setShowIgnoredInCharts((prev) => !prev)}
        hideValues={hideValues}
        onToggleHideValues={() => setHideValues(!hideValues)}
        onOpenReport={() => setShowMonthlyReport(true)}
        onLogout={handleLogout}
        globalPeriod={globalPeriod}
        onSelectPeriod={(p) => setGlobalPeriod(p as any)}
        periodLabel={periodLabel}
        currentStart={metrics.currentStart}
        currentEnd={metrics.currentEnd}
        urgentBillsAlert={metrics.urgentBillsAlert}
        formatCurrency={formatCurrency}
        onNavigatePending={() => navigate('/history?filter=pending')}
        onNavigatePlanning={() => navigate('/planning')}
      />

      <DashboardPatrimonySection
        totalPatrimony={metrics.totalPatrimony}
        bancaLivre={metrics.bancaLivre}
        totalInReserves={metrics.totalInReserves}
        totalInvestmentEquity={metrics.totalInvestmentEquity}
        dayListLength={(metrics.dayList || []).length}
        summaryPerExpense={metrics.summary.perExpense}
        summaryOpExpensePuro={metrics.summary.opExpensePuro}
        pastMonthsStats={metrics.pastMonthsStats}
        hideValues={hideValues}
        formatCurrency={formatCurrency}
        formatCompactValue={formatCompactValue}
        onNavigateReserves={() => navigate('/reserves')}
        onNavigateInvestments={() => navigate('/investments?tab=carteira', { state: { tab: 'carteira' } })}
      />

      <DashboardWeeklyGoalsCard
        weeklyGoalStats={metrics.weeklyGoalStats}
        hideValues={hideValues}
        formatCurrency={formatCurrency}
        onConfigure={() => {
          try {
            const goalVal = settings?.weekly_goal;
            const netGoalVal = settings?.weekly_net_goal;
            setTempWeeklyGoal(
              goalVal !== undefined && goalVal !== null && !isNaN(Number(goalVal))
                ? (Number(goalVal) * 100).toFixed(0)
                : ''
            );
            setTempWeeklyNetGoal(
              netGoalVal !== undefined && netGoalVal !== null && !isNaN(Number(netGoalVal))
                ? (Number(netGoalVal) * 100).toFixed(0)
                : ''
            );
            setShowWeeklyGoalConfig(true);
          } catch (err) {
            console.error('Erro ao abrir configuração de metas:', err);
          }
        }}
      />

      <DailyProductivityHeatmap
        transactions={metrics.chartTransactionsAdjusted}
        settings={settings}
        hideValues={hideValues}
        formatCurrency={formatCurrency}
      />

      <PatrimonyEvolution
        transactions={transactions}
        reserveTransactions={reserveTransactions}
        investmentTransactions={investmentTransactions}
        reserves={reserves}
        settings={settings}
        quotes={quotes}
        dividends={dividends}
        hideValues={hideValues}
        formatCurrency={formatCurrency}
        onSaveMonthlySnapshot={saveMonthlyPatrimonySnapshot}
      />

      <DashboardMonthlyTrendCard
        monthlyTrendPeriod={monthlyTrendPeriod}
        onSetMonthlyTrendPeriod={handleSetMonthlyTrendPeriod}
        monthlyTrend={metrics.monthlyTrend}
        ignoredSummary={metrics.ignoredSummary}
        showIgnoredInCharts={showIgnoredInCharts}
        onToggleShowIgnored={() => setShowIgnoredInCharts((prev) => !prev)}
        onOpenIgnoredModal={() => setShowIgnoredModal(true)}
        formatCurrency={formatCurrency}
      />

      <PassiveIncomeEvolutionChart
        dividends={dividends}
        reserveTransactions={reserveTransactions}
        investmentTransactions={investmentTransactions}
        reserves={reserves}
        hideValues={hideValues}
        formatCurrency={formatCurrency}
      />

      <DashboardReservesRow
        reserves={reserves}
        sortedReservesByLastTransaction={metrics.sortedReservesByLastTransaction}
        reserveTransactions={reserveTransactions}
        transactions={transactions}
        operationalCategories={settings?.operational_expense_categories}
        reserveMovimentacaoPeriod={metrics.reserveMovimentacaoPeriod}
        totalDepositedInReservesPeriod={metrics.totalDepositedInReservesPeriod}
        totalUtilizadosInReservesPeriod={metrics.totalUtilizadosInReservesPeriod}
        totalInReserves={metrics.totalInReserves}
        globalPeriod={globalPeriod}
        currentStart={metrics.currentStart}
        currentEnd={metrics.currentEnd}
        hideValues={hideValues}
        formatCurrency={formatCurrency}
        formatCompactValue={formatCompactValue}
        onNavigateReserves={() => navigate('/reserves')}
      />

      <div>
        <VacationSimulatorCard
          pastMonthsStats={metrics.pastMonthsStats}
          fallbackMonthlyPersonal={metrics.summary.perExpense || 0}
          fallbackMonthlyOpExp={metrics.summary.opExpensePuro || 0}
          bancaLivre={metrics.bancaLivre}
          totalInReserves={metrics.totalInReserves}
          hideValues={hideValues}
          formatCurrency={formatCurrency}
        />
      </div>

      <FutureCashFlowCard
        bancaLivre={metrics.bancaLivre}
        totalInReserves={metrics.totalInReserves}
        transactions={transactions}
        reserveTransactions={reserveTransactions}
        dividends={dividends}
        pastMonthsStats={metrics.pastMonthsStats}
        fallbackMonthlyIncome={
          ((metrics.summary.totalIncome || 0) + (metrics.summary.rendimentosReserva || 0)) *
          (30 / Math.max(1, (metrics.dayList || []).length))
        }
        fallbackMonthlyExpense={
          ((metrics.summary.perExpense || 0) + (metrics.summary.opExpensePuro || 0)) *
          (30 / Math.max(1, (metrics.dayList || []).length))
        }
        hideValues={hideValues}
        formatCurrency={formatCurrency}
        onOpenPlanning={() => navigate('/planning')}
      />

      <DashboardPeriodAndIndicators
        now={metrics.now}
        globalPeriod={globalPeriod}
        setGlobalPeriod={(p) => setGlobalPeriod(p as any)}
        customDateRange={customDateRange}
        setCustomDateRange={setCustomDateRange}
        currentStart={metrics.currentStart}
        currentEnd={metrics.currentEnd}
        pastStart={metrics.pastStart}
        pastEnd={metrics.pastEnd}
        periodLabel={periodLabel}
        onStepPeriod={metrics.handleStepDashboardPeriod}
        showIgnoredInCharts={showIgnoredInCharts}
        onToggleShowIgnored={() => setShowIgnoredInCharts((prev) => !prev)}
        onOpenIgnoredModal={() => setShowIgnoredModal(true)}
        ignoredSummary={metrics.ignoredSummary}
        summary={metrics.summary}
        past={metrics.past}
        reserves={reserves}
        reserveTransactions={reserveTransactions}
        settings={settings}
        pastPeriodTx={metrics.pastPeriodTx}
        totalInReserves={metrics.totalInReserves}
        totalUtilizadosInReservesPeriod={metrics.totalUtilizadosInReservesPeriod}
        pastTotalUtilizadosInReservesPeriod={metrics.pastTotalUtilizadosInReservesPeriod}
        reserveMovimentacaoPeriod={metrics.reserveMovimentacaoPeriod}
        totalInvestedInPeriodCurrent={metrics.totalInvestedInPeriodCurrent}
        pastPeriodInvBuysTotal={metrics.pastPeriodInvBuysTotal}
        totalInvestmentEquity={metrics.totalInvestmentEquity}
        currentPeriodDivSum={metrics.currentPeriodDivSum}
        currentPeriodInvSells={metrics.currentPeriodInvSells}
        actualFuelCost={metrics.actualFuelCost}
        estimatedFuelCost={metrics.estimatedFuelCost}
        personalBarCategories={personalBarCategories}
        groupUnselectedCategories={groupUnselectedCategories}
        availablePersonalCategories={metrics.availablePersonalCategories}
        currentPeriodPersonalCategoryAmounts={metrics.currentPeriodPersonalCategoryAmounts}
        hideValues={hideValues}
        formatCurrency={formatCurrency}
        formatCompactValue={formatCompactValue}
        getTrend={metrics.getTrend}
        onSelectIndicator={setSelectedIndicator}
        onOpenPersonalBarConfig={() => setShowPersonalBarConfig(true)}
        onNavigateReservesHistory={() => navigate('/history?category=Aporte%20Reserva')}
        onNavigateInvestmentsHistory={() => navigate('/investments')}
      />

      <DashboardAnalyticsChartsSection
        dailyTrendData={metrics.dailyTrendData}
        chartDataResult={metrics.chartDataResult}
        visibleLines={visibleLines}
        onToggleVisibleLine={handleLegendClick}
        marginsTrendData={metrics.marginsTrendData}
        onOpenMarginConfig={() => {
          setTempOutstanding(String(marginThresholds.outstanding).replace('.', ','));
          setTempExcellent(String(marginThresholds.excellent).replace('.', ','));
          setTempHealthy(String(marginThresholds.healthy).replace('.', ','));
          setTempModerate(String(marginThresholds.moderate).replace('.', ','));
          setTempAttention(String(marginThresholds.attention).replace('.', ','));
          setTempIdealOp(String(marginThresholds.idealOp).replace('.', ','));
          setTempIdealPer(String(marginThresholds.idealPer).replace('.', ','));
          setShowMarginConfig(true);
        }}
        kmComparisonData={metrics.kmComparisonData}
        ignoredSummary={metrics.ignoredSummary}
        showIgnoredInCharts={showIgnoredInCharts}
        onToggleShowIgnored={() => setShowIgnoredInCharts((prev) => !prev)}
        onOpenIgnoredModal={() => setShowIgnoredModal(true)}
        periodLabel={periodLabel}
        onCyclePeriod={cyclePeriod}
        hideValues={hideValues}
        formatCurrency={formatCurrency}
      />

      <DashboardFundamentalIndices
        fundamentalIndexes={metrics.fundamentalIndexes}
        hideValues={hideValues}
        formatCurrency={formatCurrency}
        onOpenHelp={() => setShowFundamentalHelpDialog(true)}
        onSelectIndex={(key) => setSelectedFundamentalIndices(key ? [key] : [])}
      />

      <DashboardChartsGrid
        availableGainsExpensesScales={metrics.availableGainsExpensesScales}
        activeGainsExpensesScale={metrics.activeGainsExpensesScale}
        onSetGainsExpensesScale={setGainsExpensesScale}
        weeklyGainsExpensesData={metrics.weeklyGainsExpensesData}
        pizzariaOrFreteTab={pizzariaOrFreteTab}
        onSetPizzariaOrFreteTab={setPizzariaOrFreteTab}
        weekdayData={metrics.weekdayData}
        totalWeeklyPizzaria={metrics.totalWeeklyPizzaria}
        totalWeeklyFrete={metrics.totalWeeklyFrete}
        totalWeeklyGanhos={metrics.totalWeeklyGanhos}
        totalWeeklyGastos={metrics.totalWeeklyGastos}
        chartTransactionsAdjusted={metrics.chartTransactionsAdjusted}
        incomeData={metrics.incomeData}
        expensesData={metrics.expensesData}
        incomeByCategory={metrics.incomeByCategory}
        pastIncomeByCategory={metrics.pastIncomeByCategory}
        ignoredIncomeByCategory={metrics.ignoredIncomeByCategory}
        expensesByCategory={metrics.expensesByCategory}
        pastExpensesByCategory={metrics.pastExpensesByCategory}
        ignoredExpensesByCategory={metrics.ignoredExpensesByCategory}
        isPersonalOpCategory={metrics.isPersonalOpCategory}
        expenseBudgets={expenseBudgets}
        expenseWindowTotals={metrics.expenseWindowTotals}
        onOpenBudgetModal={handleOpenBudgetModal}
        globalPeriod={globalPeriod}
        periodLabel={periodLabel}
        onCyclePeriod={cyclePeriod}
        ignoredSummary={metrics.ignoredSummary}
        showIgnoredInCharts={showIgnoredInCharts}
        onToggleShowIgnored={() => setShowIgnoredInCharts((prev) => !prev)}
        onOpenIgnoredModal={() => setShowIgnoredModal(true)}
        settings={settings}
        hideValues={hideValues}
        formatCurrency={formatCurrency}
        onNavigate={(path) => navigate(path)}
      />

      <PlatformReconciliationCard
        userId={dashUserId || 'default'}
        transactions={transactions}
        setTransactions={setTransactions}
        incomeCategories={metrics.reconcilableIncomeCategories}
        hideValues={hideValues}
        formatCurrency={formatCurrency}
        defaultExpanded={false}
      />

      <ExecutiveReportModal
        open={showMonthlyReport}
        onOpenChange={setShowMonthlyReport}
        allTransactions={metrics.chartTransactionsAdjusted}
        settings={settings}
        reserves={reserves}
      />

      <IndicatorHistoryModal
        open={selectedIndicator !== null}
        onOpenChange={handleIndicatorModalOpenChange}
        indicator={selectedIndicator}
        onSelectIndicator={setSelectedIndicator}
        historyData={metrics.filteredIndicatorHistoryData}
        allHistoryData={metrics.allIndicatorHistoryData}
        currentPeriodLabel={periodLabel}
        isPeriodFiltered={globalPeriod !== 'all'}
        hideValues={hideValues}
      />

      <DashboardModals
        showWeeklyGoalConfig={showWeeklyGoalConfig}
        setShowWeeklyGoalConfig={setShowWeeklyGoalConfig}
        tempWeeklyGoal={tempWeeklyGoal}
        setTempWeeklyGoal={setTempWeeklyGoal}
        tempWeeklyNetGoal={tempWeeklyNetGoal}
        setTempWeeklyNetGoal={setTempWeeklyNetGoal}
        onSaveWeeklyGoal={handleSaveWeeklyGoal}
        showMarginConfig={showMarginConfig}
        setShowMarginConfig={setShowMarginConfig}
        tempOutstanding={tempOutstanding}
        setTempOutstanding={setTempOutstanding}
        tempExcellent={tempExcellent}
        setTempExcellent={setTempExcellent}
        tempHealthy={tempHealthy}
        setTempHealthy={setTempHealthy}
        tempModerate={tempModerate}
        setTempModerate={setTempModerate}
        tempAttention={tempAttention}
        setTempAttention={setTempAttention}
        tempIdealOp={tempIdealOp}
        setTempIdealOp={setTempIdealOp}
        tempIdealPer={tempIdealPer}
        setTempIdealPer={setTempIdealPer}
        onSaveThresholds={handleSaveThresholds}
        showKmConfig={showKmConfig}
        setShowKmConfig={setShowKmConfig}
        tempTargetOpKm={tempTargetOpKm}
        setTempTargetOpKm={setTempTargetOpKm}
        tempTargetFatKm={tempTargetFatKm}
        setTempTargetFatKm={setTempTargetFatKm}
        tempTargetLucroKm={tempTargetLucroKm}
        setTempTargetLucroKm={setTempTargetLucroKm}
        onSaveKmTargets={handleSaveKmTargets}
        showFundamentalHelpDialog={showFundamentalHelpDialog}
        setShowFundamentalHelpDialog={setShowFundamentalHelpDialog}
        selectedFundamentalIndices={selectedFundamentalIndices}
        setSelectedFundamentalIndices={setSelectedFundamentalIndices}
        fundamentalHistoryTimeframe={fundamentalHistoryTimeframe}
        setFundamentalHistoryTimeframe={setFundamentalHistoryTimeframe}
        fundamentalHistory={
          fundamentalHistoryTimeframe === 'monthly'
            ? metrics.fundamentalMonthlyHistory
            : metrics.fundamentalDailyHistory
        }
        indexMetadata={metrics.indexMetadata}
        periodLabel={periodLabel}
        showIgnoredModal={showIgnoredModal}
        setShowIgnoredModal={setShowIgnoredModal}
        showIgnoredInCharts={showIgnoredInCharts}
        setShowIgnoredInCharts={setShowIgnoredInCharts}
        ignoredSummary={metrics.ignoredSummary}
        globalPeriod={globalPeriod}
        currentStartTime={metrics.currentStartTime}
        currentEndTime={metrics.currentEndTime}
        onRestoreIgnoredItem={handleRestoreIgnoredItem}
        formatCurrency={formatCurrency}
      />

      <PersonalExpenseBarConfigDialog
        open={showPersonalBarConfig}
        onOpenChange={setShowPersonalBarConfig}
        availableCategories={metrics.availablePersonalCategories}
        categoryAmounts={metrics.currentPeriodPersonalCategoryAmounts}
        selectedCategories={personalBarCategories}
        groupOthers={groupUnselectedCategories}
        onSave={handleSavePersonalBarConfig}
        formatCurrency={formatCurrency}
        totalPersonalExpense={metrics.summary.perExpense}
      />

      <BudgetLimitsModal
        open={showBudgetModal}
        onOpenChange={setShowBudgetModal}
        userId={dashUserId || 'default'}
        categories={metrics.allEditableExpenseCategories}
        operationalCategories={settings?.operational_expense_categories || []}
        budgets={expenseBudgets}
        totals={metrics.expenseWindowTotals}
        formatCurrency={formatCurrency}
        hideValues={hideValues}
        focusCategory={budgetFocusCategory}
        onSaved={(next) => setExpenseBudgets(next)}
      />
    </div>
  );
}
