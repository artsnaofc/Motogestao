import React, { useMemo, useRef, useState } from 'react';
import {
  BarChart2,
  CalendarClock,
  CheckSquare,
  Download,
  EyeOff,
  Layers,
  SlidersHorizontal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useData } from '../contexts/DataContext';
import { useVehicles } from '../contexts/VehiclesContext';
import { getEffectiveUserId } from '../lib/authUtils';
import {
  planningStorage,
  CreditCardConfig,
  ExpenseBudgetsMap,
} from '../lib/planningStorage';
import {
  computeExpenseWindowTotals,
  getAllConfiguredBudgetStatuses,
  resolveBudgetWindowOptionsForPeriod,
} from '../lib/budgetUtils';
import { isTransferToCashTx, useHistoryFilters } from '../hooks/useHistoryFilters';
import { useHistoryMetrics } from '../hooks/useHistoryMetrics';
import { useHistoryMutations } from '../hooks/useHistoryMutations';
import { HistoryStatsRow } from '../components/history/HistoryStatsRow';
import { HistoryPeriodNavigator } from '../components/history/HistoryPeriodNavigator';
import { HistoryFiltersCard } from '../components/history/HistoryFiltersCard';
import { HistoryBillsAgenda } from '../components/history/HistoryBillsAgenda';
import { HistoryDailyGroupList } from '../components/history/HistoryDailyGroupList';
import { HistoryEditSheet } from '../components/history/HistoryEditSheet';
import { HistoryModals } from '../components/history/HistoryModals';
import { ExecutiveReportModal } from '../components/ExecutiveReportModal';
import { BudgetLimitsModal } from '../components/BudgetLimitsModal';
import { BudgetOverviewPanel } from '../components/BudgetProgressComponents';

export function History() {
  const {
    transactions,
    setTransactions,
    updateTransaction,
    deleteTransaction,
    settings,
    loading,
    refreshData,
    globalPeriod,
    setGlobalPeriod,
    customDateRange,
    setCustomDateRange,
    hideValues,
    reserves,
    reserveTransactions,
    setReserveTransactions,
    investmentTransactions,
    addReserveTransaction,
    deleteReserveTransaction,
    updateReserveTransaction,
    quotes,
    dividends,
    deleteInvestmentTransaction,
    deleteDividend,
  } = useData();

  const { vehicles } = useVehicles();

  const [historyUserId, setHistoryUserId] = useState<string>('');
  const [cards, setCards] = useState<CreditCardConfig[]>([]);
  const [txCardMap, setTxCardMap] = useState<Record<string, string>>({});
  const [expenseBudgets, setExpenseBudgets] = useState<ExpenseBudgetsMap>({});
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [budgetFocusCategory, setBudgetFocusCategory] = useState<string | null>(null);
  const [showBudgetsPanel, setShowBudgetsPanel] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showIgnoredModal, setShowIgnoredModal] = useState(false);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleGroupsCount, setVisibleGroupsCount] = useState(10);
  const [groupByType, setGroupByType] = useState<boolean>(true);
  const [collapsedSubGroups, setCollapsedSubGroups] = useState<Record<string, boolean>>({});
  const hasHighlightedRef = useRef<string | null>(null);

  React.useEffect(() => {
    let activeUid = '';
    const hydratePlanning = (uid: string) => {
      setCards(planningStorage.getCards(uid));
      setTxCardMap(planningStorage.getTxCardMap(uid));
      setExpenseBudgets(planningStorage.getExpenseBudgets(uid));
    };
    getEffectiveUserId().then(uid => {
      const effectiveUid = uid || 'default';
      activeUid = effectiveUid;
      setHistoryUserId(effectiveUid);
      hydratePlanning(effectiveUid);
    });
    const handleSync = (e: Event) => {
      const detailUid = (e as CustomEvent)?.detail?.userId;
      const targetUid = detailUid || activeUid || 'default';
      hydratePlanning(targetUid);
    };
    window.addEventListener('planning_data_synced', handleSync);
    return () => window.removeEventListener('planning_data_synced', handleSync);
  }, []);

  const allBudgetCategories = useMemo(() => {
    const set = new Set<string>([
      ...(settings?.operational_expense_categories || ['Combustível', 'Pedágio', 'Manutenção']),
      ...(settings?.personal_expense_categories || [
        'Alimentação',
        'Plano de Internet',
        'Equipamento',
        'Moradia',
        'Lazer',
        'Saúde',
        'Transporte Pessoal',
        'Outras Despesas',
      ]),
      ...(settings?.expense_categories || []),
      ...Object.keys(expenseBudgets).filter(k => k !== '__ALL__'),
    ]);
    set.delete('Aporte Reserva');
    set.delete('Compra de Investimentos');
    return Array.from(set)
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [
    settings?.operational_expense_categories,
    settings?.personal_expense_categories,
    settings?.expense_categories,
    expenseBudgets,
  ]);

  const handleOpenBudgetModal = (focusCat: string | null = null) => {
    setBudgetFocusCategory(focusCat);
    setShowBudgetModal(true);
  };

  const filters = useHistoryFilters({
    transactions,
    reserveTransactions,
    reserves,
    investmentTransactions,
    dividends,
    cards,
    txCardMap,
    settings,
    globalPeriod,
    setGlobalPeriod,
    customDateRange,
    setCustomDateRange,
  });

  const highlightId = filters.searchParams.get('highlight');

  const expenseWindowTotals = useMemo(
    () =>
      computeExpenseWindowTotals(
        transactions,
        reserveTransactions,
        resolveBudgetWindowOptionsForPeriod(globalPeriod, customDateRange, {
          includeIgnored: !filters.hideIgnored,
          reserves,
        })
      ),
    [transactions, reserveTransactions, globalPeriod, customDateRange, filters.hideIgnored, reserves]
  );

  const budgetSummaryMeta = useMemo(
    () => getAllConfiguredBudgetStatuses(expenseBudgets, expenseWindowTotals),
    [expenseBudgets, expenseWindowTotals]
  );

  const metrics = useHistoryMetrics({
    transactions,
    reserveTransactions,
    reserves,
    investmentTransactions,
    dividends,
    quotes,
    settings,
    periodFiltered: filters.periodFiltered,
    filteredTransactions: filters.filteredTransactions,
    hideValues,
  });

  const mutations = useHistoryMutations({
    historyUserId,
    transactions,
    setTransactions,
    reserveTransactions,
    setReserveTransactions,
    reserves,
    cards,
    txCardMap,
    setTxCardMap,
    settings,
    pendingSeriesMap: filters.pendingSeriesMap,
    filteredTransactions: filters.filteredTransactions,
    refreshData,
    updateTransaction,
    deleteTransaction,
    addReserveTransaction,
    updateReserveTransaction,
    deleteReserveTransaction,
    deleteInvestmentTransaction,
    deleteDividend,
  });

  React.useEffect(() => {
    setVisibleGroupsCount(10);
  }, [
    filters.searchTerm,
    filters.filterType,
    filters.filterCategory,
    filters.filterStatus,
    filters.minAmount,
    filters.maxAmount,
    filters.sortBy,
    filters.includeCash,
    filters.includeReserves,
    filters.includeInvestments,
    filters.filterReserveId,
    filters.filterTicker,
    globalPeriod,
    filters.hideIgnored,
  ]);

  React.useEffect(() => {
    if (highlightId && !loading && transactions.length > 0 && hasHighlightedRef.current !== highlightId) {
      const existsInTxs = transactions.some(t => t.id === highlightId);
      const existsInVirtual = (reserveTransactions || []).some(rt => rt.id === highlightId);

      if (existsInTxs || existsInVirtual) {
        hasHighlightedRef.current = highlightId;
        setExpandedId(highlightId);

        const isCurrentlyVisible = filters.filteredTransactions.some(t => t.id === highlightId);
        if (!isCurrentlyVisible) {
          setGlobalPeriod('all');
          filters.setFilterType('all');
          filters.setFilterCategory('all');
          filters.setMinAmount('');
          filters.setMaxAmount('');
          filters.setSearchTerm('');
        }

        setTimeout(() => {
          const el = document.getElementById(`transaction-${highlightId}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 400);
      }
    }
  }, [highlightId, loading, transactions, reserveTransactions, filters.filteredTransactions, setGlobalPeriod]);

  const isSubGroupCollapsed = (dateKey: string, sgKey: string, stateMap = collapsedSubGroups) => {
    const fullKey = `${dateKey}-${sgKey}`;
    if (fullKey in stateMap) return stateMap[fullKey];
    return sgKey === 'reserves' || sgKey === 'investments';
  };

  const toggleSubGroup = (dateKey: string, sgKey: string) => {
    const fullKey = `${dateKey}-${sgKey}`;
    setCollapsedSubGroups(prev => {
      const isCurrentlyCollapsed = isSubGroupCollapsed(dateKey, sgKey, prev);
      return { ...prev, [fullKey]: !isCurrentlyCollapsed };
    });
  };

  const expenseCategories = settings?.expense_categories || [
    'Combustível',
    'Manutenção',
    'Alimentação',
    'Plano de Internet',
    'Equipamento',
    'Outras Despesas',
    'Outros',
  ];
  const incomeCategories = settings?.income_categories || [
    'iFood',
    'Uber',
    '99Moto',
    'Particular',
    'Gorjeta',
    'Frete do Dia',
    'Pizzaria',
    'Outros',
  ];

  return (
    <div className="flex-1 w-full max-w-5xl mx-auto p-3 sm:p-4 md:p-8 space-y-5 sm:space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 border-b border-border/60 pb-4 sm:pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              Extrato Financeiro
            </h1>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-primary/10 text-primary uppercase tracking-wider">
              {filters.filteredTransactions.length} itens
            </span>
          </div>
          <p className="text-muted-foreground text-xs sm:text-sm font-medium mt-0.5">
            Gerencie, consulte, filtre e exporte seu histórico completo com precisão real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowIgnoredModal(true)}
            className={`h-9 px-3 text-xs font-bold rounded-xl flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              filters.hideIgnored
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300 shadow-xs'
                : filters.ignoredSummary.allCount > 0
                  ? 'border-amber-500/35 bg-amber-500/5 text-amber-600 dark:text-amber-400 hover:bg-amber-500/15'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted/40'
            }`}
            title="Ver e gerenciar lançamentos marcados como ignorados nos gráficos"
          >
            <EyeOff className="w-3.5 h-3.5 shrink-0" />
            <span>Ignorados</span>
            <span
              className={`px-1.5 py-0.2 rounded-md text-[10px] font-black font-mono tabular-nums ${
                filters.hideIgnored
                  ? 'bg-amber-500 text-zinc-950'
                  : filters.ignoredSummary.allCount > 0
                    ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                    : 'bg-muted text-muted-foreground'
              }`}
            >
              {filters.ignoredSummary.allCount}
            </span>
          </Button>

          <Button
            variant={showBudgetsPanel ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              const hasConfigured =
                budgetSummaryMeta.globalStatuses.length > 0 || budgetSummaryMeta.categoryEntries.length > 0;
              if (!hasConfigured) {
                handleOpenBudgetModal(null);
              } else {
                setShowBudgetsPanel(prev => !prev);
              }
            }}
            className={`h-9 px-3 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer ${
              showBudgetsPanel
                ? 'bg-primary text-primary-foreground shadow-xs'
                : budgetSummaryMeta.exceededCount > 0
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20'
                  : budgetSummaryMeta.alertCount > 0
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20'
                    : 'border-border bg-card text-foreground hover:bg-muted/40'
            }`}
            title="Ver e configurar tetos diário, semanal e mensal de despesas"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Tetos</span>
            {(budgetSummaryMeta.exceededCount > 0 || budgetSummaryMeta.alertCount > 0) && (
              <span
                className={`px-1.5 py-0.2 rounded-md text-[10px] font-black font-mono ${
                  showBudgetsPanel ? 'bg-white/20 text-white' : 'bg-current/15 text-current'
                }`}
              >
                {budgetSummaryMeta.exceededCount + budgetSummaryMeta.alertCount}
              </span>
            )}
          </Button>

          <Button
            variant={filters.showBillsAgenda ? 'default' : 'outline'}
            size="sm"
            onClick={() => filters.setShowBillsAgenda(prev => !prev)}
            className={`h-9 px-3 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer ${
              filters.showBillsAgenda
                ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs'
                : filters.billsAgendaData.overdue.length > 0
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20'
                  : 'border-amber-500/30 bg-amber-500/5 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>Agenda a Pagar</span>
            {filters.billsAgendaData.totalCount > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-md text-[10px] font-black font-mono ${
                  filters.showBillsAgenda ? 'bg-white/20 text-white' : 'bg-amber-500/20 text-current'
                }`}
              >
                {filters.billsAgendaData.totalCount}
              </span>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowReportModal(true)}
            className="h-9 px-3 text-xs font-bold rounded-xl flex items-center gap-1.5 border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 shadow-xs cursor-pointer"
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>Relatório Executivo</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={metrics.handleExportCSV}
            className="h-9 px-3 text-xs font-bold rounded-xl flex items-center gap-1.5 border-emerald-500/30 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Baixar CSV</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setGroupByType(!groupByType)}
            className={`h-9 px-3 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              groupByType
                ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shadow-xs font-extrabold'
                : 'border-border bg-card text-muted-foreground'
            }`}
            title={groupByType ? 'Modo Agrupado por Tipo de Lançamento' : 'Modo Lista Simples'}
          >
            <Layers className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden sm:inline">{groupByType ? 'Agrupado por Tipo' : 'Lista Simples'}</span>
          </Button>

          <Button
            variant={mutations.selectMode ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              mutations.setSelectMode(!mutations.selectMode);
              if (mutations.selectMode) mutations.setSelectedIds(new Set());
            }}
            className={`h-9 px-3 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              mutations.selectMode ? 'bg-indigo-600 text-white shadow-xs' : 'border-border bg-card'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>{mutations.selectMode ? 'Sair da Seleção' : 'Selecionar'}</span>
          </Button>
        </div>
      </header>

      {(showBudgetsPanel || budgetSummaryMeta.exceededCount > 0) && (
        <BudgetOverviewPanel
          budgets={expenseBudgets}
          totals={expenseWindowTotals}
          formatCurrency={metrics.formatCurrency}
          hideValues={hideValues}
          onOpenConfig={(focusCat) => handleOpenBudgetModal(focusCat ?? null)}
          defaultExpanded={showBudgetsPanel}
          title="Tetos de Despesas nos Lançamentos"
        />
      )}

      <HistoryStatsRow
        summaries={metrics.summaries}
        ignoredAllCount={filters.ignoredSummary.allCount}
        pctBanca={metrics.pctBanca}
        pctReserva={metrics.pctReserva}
        pctInvestimento={metrics.pctInvestimento}
        totalInvestmentEquity={metrics.totalInvestmentEquity}
        avgDailyEarnings={metrics.avgDailyEarnings}
        raceCount={metrics.raceCount}
        pctOp={metrics.pctOp}
        pctPer={metrics.pctPer}
        formatCompactValue={metrics.formatCompactValue}
      />

      <HistoryPeriodNavigator
        activePeriodRangeInfo={filters.activePeriodRangeInfo}
        globalPeriod={globalPeriod}
        setGlobalPeriod={setGlobalPeriod}
        filterStatus={filters.filterStatus}
        setFilterStatus={filters.setFilterStatus}
        setShowFuture={filters.setShowFuture}
        setSortBy={filters.setSortBy}
        futureCount={filters.futureSummary.futureCount}
        handleStepPeriod={filters.handleStepPeriod}
        availableMonthsTimeline={filters.availableMonthsTimeline}
        handleSelectMonthFromTimeline={filters.handleSelectMonthFromTimeline}
        customDateRange={customDateRange}
        setCustomDateRange={setCustomDateRange}
      />

      <HistoryFiltersCard
        searchTerm={filters.searchTerm}
        setSearchTerm={filters.setSearchTerm}
        searchAllPeriods={filters.searchAllPeriods}
        setSearchAllPeriods={filters.setSearchAllPeriods}
        showFuture={filters.showFuture}
        setShowFuture={filters.setShowFuture}
        handleToggleShowFuture={filters.handleToggleShowFuture}
        futureCount={filters.futureSummary.futureCount}
        ignoredCount={filters.ignoredSummary.allCount}
        hideIgnored={filters.hideIgnored}
        setHideIgnored={filters.setHideIgnored}
        showAdvanced={filters.showAdvanced}
        setShowAdvanced={filters.setShowAdvanced}
        activeFiltersCount={filters.activeFiltersCount}
        clearAllFilters={filters.clearAllFilters}
        activeQuickChip={filters.activeQuickChip}
        setActiveQuickChip={filters.setActiveQuickChip}
        handleQuickChipClick={filters.handleQuickChipClick}
        pendingSummary={filters.pendingSummary}
        filterPaymentStatus={filters.filterPaymentStatus}
        handlePaymentStatusChange={filters.handlePaymentStatusChange}
        filterType={filters.filterType}
        setFilterType={filters.setFilterType}
        filterCategory={filters.filterCategory}
        setFilterCategory={filters.setFilterCategory}
        uniqueCategories={filters.uniqueCategories}
        filterStatus={filters.filterStatus}
        setFilterStatus={filters.setFilterStatus}
        sortBy={filters.sortBy}
        setSortBy={filters.setSortBy}
        includeCash={filters.includeCash}
        setIncludeCash={filters.setIncludeCash}
        includeReserves={filters.includeReserves}
        setIncludeReserves={filters.setIncludeReserves}
        includeInvestments={filters.includeInvestments}
        setIncludeInvestments={filters.setIncludeInvestments}
        minAmount={filters.minAmount}
        setMinAmount={filters.setMinAmount}
        maxAmount={filters.maxAmount}
        setMaxAmount={filters.setMaxAmount}
        filteredTotals={filters.filteredTotals}
        formatCompactValue={metrics.formatCompactValue}
        onOpenIgnoredModal={() => setShowIgnoredModal(true)}
      />

      <HistoryBillsAgenda
        pendingSummary={filters.pendingSummary}
        filterPaymentStatus={filters.filterPaymentStatus}
        showBillsAgenda={filters.showBillsAgenda}
        setShowBillsAgenda={filters.setShowBillsAgenda}
        handleQuickChipClick={filters.handleQuickChipClick}
        billsAgendaData={filters.billsAgendaData}
        agendaFilterBucket={filters.agendaFilterBucket}
        setAgendaFilterBucket={filters.setAgendaFilterBucket}
        pendingSeriesMap={filters.pendingSeriesMap}
        instantSettlingId={mutations.instantSettlingId}
        handleOpenSettleSeries={mutations.handleOpenSettleSeries}
        handleInstantSettle={mutations.handleInstantSettle}
        formatCurrency={metrics.formatCurrency}
      />

      <HistoryDailyGroupList
        loading={loading}
        groupedTransactions={filters.groupedTransactions}
        visibleGroupsCount={visibleGroupsCount}
        onShowMoreGroups={() => setVisibleGroupsCount(prev => prev + 10)}
        groupByType={groupByType}
        isSubGroupCollapsed={(dateKey, sgKey) => isSubGroupCollapsed(dateKey, sgKey)}
        onToggleSubGroup={toggleSubGroup}
        settings={settings}
        reserves={reserves}
        reserveTransactions={reserveTransactions || []}
        quotes={quotes}
        dividends={dividends}
        cards={cards}
        txCardMap={txCardMap}
        expenseBudgets={expenseBudgets}
        expenseWindowTotals={expenseWindowTotals}
        hideValues={hideValues}
        selectMode={mutations.selectMode}
        selectedIds={mutations.selectedIds}
        expandedId={expandedId}
        highlightId={highlightId}
        isTransferToCashTx={isTransferToCashTx}
        isInvestmentManagedTx={mutations.isInvestmentManagedTx}
        calculateFuel={metrics.calculateFuel}
        getTransactionReserveContributions={metrics.getTransactionReserveContributions}
        getPatrimonioAtDate={metrics.getPatrimonioAtDate}
        getBancaAtDate={metrics.getBancaAtDate}
        formatCurrency={metrics.formatCurrency}
        formatCompactValue={metrics.formatCompactValue}
        onToggleSelectId={mutations.toggleSelectId}
        onToggleExpand={(id) => setExpandedId(prev => (prev === id ? null : id))}
        onClearHighlight={() => {
          filters.searchParams.delete('highlight');
          filters.setSearchParams(filters.searchParams, { replace: true });
        }}
        onOpenSettle={mutations.handleOpenSettle}
        onOpenSettleSeries={mutations.handleOpenSettleSeries}
        onOpenEdit={mutations.openEdit}
        onAskDelete={mutations.askDelete}
        onToggleIgnoreInCharts={mutations.handleToggleIgnoreInCharts}
        onOpenBudgetModal={handleOpenBudgetModal}
      />

      <HistoryEditSheet
        editItem={mutations.editItem}
        setEditItem={mutations.setEditItem}
        editIsReserve={mutations.editIsReserve}
        handleEditSubmit={mutations.handleEditSubmit}
        editReserveTxType={mutations.editReserveTxType}
        setEditReserveTxType={mutations.setEditReserveTxType}
        setEditReserveCategory={mutations.setEditReserveCategory}
        editReserveId={mutations.editReserveId}
        setEditReserveId={mutations.setEditReserveId}
        editReserveCategory={mutations.editReserveCategory}
        reserves={reserves}
        selectedReserve={mutations.selectedReserve}
        activeReservesList={mutations.activeReservesList}
        editGroupSiblings={mutations.editGroupSiblings}
        editApplyScope={mutations.editApplyScope}
        setEditApplyScope={mutations.setEditApplyScope}
        editAmount={mutations.editAmount}
        setEditAmount={mutations.setEditAmount}
        editDate={mutations.editDate}
        setEditDate={mutations.setEditDate}
        editTime={mutations.editTime}
        setEditTime={mutations.setEditTime}
        editCustomSecondaryDate={mutations.editCustomSecondaryDate}
        setEditCustomSecondaryDate={mutations.setEditCustomSecondaryDate}
        editPaymentStatus={mutations.editPaymentStatus}
        setEditPaymentStatus={mutations.setEditPaymentStatus}
        editPaymentDate={mutations.editPaymentDate}
        setEditPaymentDate={mutations.setEditPaymentDate}
        editDueDate={mutations.editDueDate}
        setEditDueDate={mutations.setEditDueDate}
        vehicles={vehicles}
        editVehicleId={mutations.editVehicleId}
        setEditVehicleId={mutations.setEditVehicleId}
        settings={settings}
        expenseCategories={expenseCategories}
        incomeCategories={incomeCategories}
        editDesc={mutations.editDesc}
        setEditDesc={mutations.setEditDesc}
        editUseReserve={mutations.editUseReserve}
        setEditUseReserve={mutations.setEditUseReserve}
        cards={cards}
        editCardId={mutations.editCardId}
        setEditCardId={mutations.setEditCardId}
        editOriginalDate={mutations.editOriginalDate}
        editIsRecurring={mutations.editIsRecurring}
        setEditIsRecurring={mutations.setEditIsRecurring}
        editRecurrenceMode={mutations.editRecurrenceMode}
        setEditRecurrenceMode={mutations.setEditRecurrenceMode}
        editRecurrenceFrequency={mutations.editRecurrenceFrequency}
        setEditRecurrenceFrequency={mutations.setEditRecurrenceFrequency}
        editRecurrenceInstallments={mutations.editRecurrenceInstallments}
        setEditRecurrenceInstallments={mutations.setEditRecurrenceInstallments}
        editRecurrenceAmountMode={mutations.editRecurrenceAmountMode}
        setEditRecurrenceAmountMode={mutations.setEditRecurrenceAmountMode}
        editGenerateFuture={mutations.editGenerateFuture}
        setEditGenerateFuture={mutations.setEditGenerateFuture}
        editIgnoreInCharts={mutations.editIgnoreInCharts}
        setEditIgnoreInCharts={mutations.setEditIgnoreInCharts}
        editType={mutations.editType}
        setEditType={mutations.setEditType}
        editCategory={mutations.editCategory}
        setEditCategory={mutations.setEditCategory}
        isEditCategoryVehicleRelated={mutations.isEditCategoryVehicleRelated}
        editDeliveries={mutations.editDeliveries}
        setEditDeliveries={mutations.setEditDeliveries}
        editOutOfNeighborhood={mutations.editOutOfNeighborhood}
        setEditOutOfNeighborhood={mutations.setEditOutOfNeighborhood}
        editStartKm={mutations.editStartKm}
        setEditStartKm={mutations.setEditStartKm}
        editEndKm={mutations.editEndKm}
        setEditEndKm={mutations.setEditEndKm}
        saving={mutations.saving}
        formatCurrency={metrics.formatCurrency}
      />

      <HistoryModals
        settleItem={mutations.settleItem}
        setSettleItem={mutations.setSettleItem}
        settlePaymentDate={mutations.settlePaymentDate}
        setSettlePaymentDate={mutations.setSettlePaymentDate}
        settlePaymentTime={mutations.settlePaymentTime}
        setSettlePaymentTime={mutations.setSettlePaymentTime}
        settleReserveId={mutations.settleReserveId}
        setSettleReserveId={mutations.setSettleReserveId}
        isSettling={mutations.isSettling}
        handleConfirmSettle={mutations.handleConfirmSettle}
        reserves={reserves}
        settleSeriesItem={mutations.settleSeriesItem}
        setSettleSeriesItem={mutations.setSettleSeriesItem}
        pendingSeriesMap={filters.pendingSeriesMap}
        settleSeriesCount={mutations.settleSeriesCount}
        setSettleSeriesCount={mutations.setSettleSeriesCount}
        settleSeriesDate={mutations.settleSeriesDate}
        setSettleSeriesDate={mutations.setSettleSeriesDate}
        isSettlingSeries={mutations.isSettlingSeries}
        handleConfirmSettleSeries={mutations.handleConfirmSettleSeries}
        deleteConfirmId={mutations.deleteConfirmId}
        setDeleteConfirmId={mutations.setDeleteConfirmId}
        isDeleting={mutations.isDeleting}
        handleExecuteDelete={mutations.handleExecuteDelete}
        selectMode={mutations.selectMode}
        setSelectMode={mutations.setSelectMode}
        selectedIds={mutations.selectedIds}
        setSelectedIds={mutations.setSelectedIds}
        filteredTransactionsCount={filters.filteredTransactions.length}
        selectedTotals={mutations.selectedTotals}
        selectAllFiltered={mutations.selectAllFiltered}
        handleBatchDelete={mutations.handleBatchDelete}
        formatCurrency={metrics.formatCurrency}
        showIgnoredModal={showIgnoredModal}
        setShowIgnoredModal={setShowIgnoredModal}
        ignoredSummary={filters.ignoredSummary}
        hideIgnored={filters.hideIgnored}
        setHideIgnored={filters.setHideIgnored}
        onToggleIgnoreInCharts={mutations.handleToggleIgnoreInCharts}
      />

      <ExecutiveReportModal
        open={showReportModal}
        onOpenChange={setShowReportModal}
        allTransactions={filters.allTransactions}
        settings={settings}
        reserves={reserves}
      />

      <BudgetLimitsModal
        open={showBudgetModal}
        onOpenChange={setShowBudgetModal}
        userId={historyUserId || 'default'}
        categories={allBudgetCategories}
        operationalCategories={settings?.operational_expense_categories || []}
        budgets={expenseBudgets}
        totals={expenseWindowTotals}
        formatCurrency={metrics.formatCurrency}
        hideValues={hideValues}
        focusCategory={budgetFocusCategory}
        onSaved={(next) => setExpenseBudgets(next)}
      />
    </div>
  );
}
