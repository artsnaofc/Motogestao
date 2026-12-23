import React from 'react';
import {
  CalendarRange,
  CreditCard,
  Plus,
  AlertTriangle,
  X,
  Search,
  Download,
  ClipboardCopy,
  LayoutGrid,
  CalendarDays,
  ListChecks,
  Repeat,
} from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/lib/toast';
import { useData } from '../contexts/DataContext';
import { usePlanningData } from '../hooks/usePlanningData';
import { PlanningFluxCard } from '../components/planning/PlanningFluxCard';
import { PlanningCardsSection } from '../components/planning/PlanningCardsSection';
import { PlanningMonthCalendarGrid } from '../components/planning/PlanningMonthCalendarGrid';
import { PlanningDayInspector } from '../components/planning/PlanningDayInspector';
import { PlanningModals } from '../components/planning/PlanningModals';
import { exportMonthBillsCSV } from '../lib/planningCalendarUtils';

export function PlanningCalendar() {
  const {
    transactions,
    setTransactions,
    updateTransaction,
    deleteTransaction,
    reserveTransactions,
    setReserveTransactions,
    addReserveTransaction,
    updateReserveTransaction,
    deleteReserveTransaction,
    investmentTransactions,
    reserves,
    settings,
    hideValues,
  } = useData();

  const planning = usePlanningData({
    transactions,
    setTransactions,
    updateTransaction,
    deleteTransaction,
    reserveTransactions,
    setReserveTransactions,
    addReserveTransaction,
    updateReserveTransaction,
    deleteReserveTransaction,
    investmentTransactions,
    reserves,
    settings,
    hideValues,
  });

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto p-3 sm:p-4 md:p-6 space-y-3.5 sm:space-y-4 animate-fade-in">
      {/* Clean Header (2 focused actions) */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <CalendarRange className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground leading-tight truncate">
              Calendário Financeiro
            </h1>
            <p className="text-xs text-muted-foreground font-medium truncate">
              Faturas, parcelas, contas agendadas e projeção de caixa
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => planning.handleOpenNewCard(false)}
            className="h-9 px-3 rounded-xl text-xs font-bold gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <CreditCard className="w-3.5 h-3.5 text-purple-500 shrink-0" />
            <span>+ Cartão</span>
          </Button>
          <Button
            type="button"
            onClick={() => planning.handleOpenNewEntry(planning.cards.length > 0 ? 'card' : 'bill')}
            className="h-9 px-3.5 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Novo Lançamento</span>
          </Button>
        </div>
      </header>

      {/* Redesigned Summary + Cash Flow ("Fluxo") Card */}
      <PlanningFluxCard
        bancaLivre={planning.bancaLivre}
        monthCoveragePct={planning.monthCoveragePct}
        viewedMonthLabel={planning.viewedMonthLabel}
        monthSummary={planning.monthSummary}
        globalPendingSummary={planning.globalPendingSummary}
        dailyCashflow={planning.dailyCashflow}
        includeSimulatedInFlux={planning.includeSimulatedInFlux}
        setIncludeSimulatedInFlux={planning.setIncludeSimulatedInFlux}
        showCashflowChart={planning.showCashflowChart}
        setShowCashflowChart={planning.setShowCashflowChart}
        selectedDayStr={planning.selectedDayStr}
        todayStr={planning.todayStr}
        formatCurrency={planning.formatCurrency}
        onJumpToDate={dStr => {
          planning.setSelectedDayStr(dStr);
          planning.setRightPanelTab('day');
          planning.scrollToDayInspectorOnMobile();
        }}
        onOpenPendingTab={() => {
          planning.setRightPanelTab('pending');
          planning.scrollToDayInspectorOnMobile();
        }}
      />

      {/* Slim 1-Line Urgent Strip */}
      {planning.urgentItems.allUrgent.length > 0 && !planning.dismissedUrgentBanner && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl border border-rose-500/35 bg-rose-500/[0.05] text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <p className="font-semibold text-foreground truncate">
              <strong className="font-black">Urgentes:</strong>{' '}
              {planning.urgentItems.overdue.length > 0 ? `${planning.urgentItems.overdue.length} vencida(s)` : ''}
              {planning.urgentItems.overdue.length > 0 &&
              planning.urgentItems.dueToday.length + planning.urgentItems.dueNext3Days.length > 0
                ? ' · '
                : ''}
              {planning.urgentItems.dueToday.length + planning.urgentItems.dueNext3Days.length > 0
                ? `${planning.urgentItems.dueToday.length + planning.urgentItems.dueNext3Days.length} nos próx. 3 dias`
                : ''}{' '}
              <span className="font-mono font-black text-rose-600 dark:text-rose-400">
                ({planning.formatCurrency(planning.urgentItems.overdueAmount + planning.urgentItems.dueSoonAmount)})
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {planning.urgentItems.overdue.length > 0 ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={planning.handleSettleAllOverdue}
                className="h-7 px-2.5 rounded-lg text-[11px] font-extrabold border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer whitespace-nowrap"
              >
                Quitar Vencidas ({planning.formatCurrency(planning.urgentItems.overdueAmount)})
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => planning.jumpToDate(planning.urgentItems.allUrgent[0].dateStr)}
                className="h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                Ver Próxima ({format(new Date(planning.urgentItems.allUrgent[0].dateStr + 'T12:00:00'), 'dd/MM')})
              </Button>
            )}
            <button
              type="button"
              onClick={() => planning.setDismissedUrgentBanner(true)}
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              title="Ocultar aviso"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Sleek Collapsible Credit Cards Strip */}
      <PlanningCardsSection
        cards={planning.cards}
        cardsExpanded={planning.cardsExpanded}
        setCardsExpanded={planning.setCardsExpanded}
        filterCardId={planning.filterCardId}
        setFilterCardId={planning.setFilterCardId}
        cardInvoices={planning.cardInvoices}
        todayStr={planning.todayStr}
        viewedMonthLabel={planning.viewedMonthLabel}
        nextMonthLabel={planning.nextMonthLabel}
        formatCurrency={planning.formatCurrency}
        handleOpenNewCard={planning.handleOpenNewCard}
        handleOpenEditCard={planning.handleOpenEditCard}
        handleOpenNewEntry={planning.handleOpenNewEntry}
        setDeleteCardTarget={planning.setDeleteCardTarget}
        setInvoiceInspectCard={planning.setInvoiceInspectCard}
        handleSettleCardInvoice={planning.handleSettleCardInvoice}
      />

      {/* Unified Filter & View Toolbar */}
      <div className="space-y-2 p-2.5 sm:p-3 rounded-2xl border border-border/80 bg-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={planning.searchQuery}
                onChange={e => planning.setSearchQuery(e.target.value)}
                placeholder="Buscar conta, cartão ou categoria..."
                className="h-8 pl-8 pr-7 rounded-xl text-xs font-medium"
              />
              {planning.searchQuery && (
                <button
                  type="button"
                  onClick={() => planning.setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  exportMonthBillsCSV(planning.monthItems, planning.currentMonth, planning.cardLookup);
                  toast.success(`CSV de ${planning.viewedMonthLabel} exportado!`);
                }}
                className="h-8 px-2.5 rounded-xl text-[11px] font-bold gap-1 cursor-pointer whitespace-nowrap"
                title="Exportar lançamentos deste mês em CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">CSV</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={planning.handleCopyMonthSummary}
                className="h-8 px-2.5 rounded-xl text-[11px] font-bold gap-1 cursor-pointer whitespace-nowrap"
                title="Copiar resumo do mês"
              >
                <ClipboardCopy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Copiar</span>
              </Button>
            </div>
          </div>

          {/* 4-Mode View Switcher */}
          <div className="grid grid-cols-4 gap-1 p-1 bg-muted/50 rounded-xl border border-border/50 shrink-0">
            <button
              type="button"
              onClick={() => planning.setMainView('calendar')}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-black inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                planning.mainView === 'calendar'
                  ? 'bg-card text-foreground border border-border/60'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutGrid className="w-3 h-3 shrink-0" />
              <span>Mês</span>
            </button>
            <button
              type="button"
              onClick={() => planning.setMainView('week')}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-black inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                planning.mainView === 'week'
                  ? 'bg-card text-foreground border border-border/60'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <CalendarDays className="w-3 h-3 shrink-0" />
              <span>Semana</span>
            </button>
            <button
              type="button"
              onClick={() => planning.setMainView('list')}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-black inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                planning.mainView === 'list'
                  ? 'bg-card text-foreground border border-border/60'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <ListChecks className="w-3 h-3 shrink-0" />
              <span>Lista ({planning.monthItems.length})</span>
            </button>
            <button
              type="button"
              onClick={() => planning.setMainView('installments')}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-black inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                planning.mainView === 'installments'
                  ? 'bg-card text-foreground border border-border/60'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Repeat className="w-3 h-3 shrink-0" />
              <span>Parcelas</span>
            </button>
          </div>
        </div>

        {/* Single Clean Row of Quick Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-1.5 border-t border-border/40">
          <button
            type="button"
            onClick={() => {
              planning.setKindFilter('all');
              planning.setStatusFilter('all');
              planning.setFilterCardId('all');
            }}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              planning.isQuickPresetAll
                ? 'bg-foreground text-background'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Tudo
          </button>
          <button
            type="button"
            onClick={() => planning.setStatusFilter(planning.statusFilter === 'pending' ? 'all' : 'pending')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              planning.statusFilter === 'pending'
                ? 'bg-amber-500 text-zinc-950'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Pendentes
          </button>
          <button
            type="button"
            onClick={() => planning.setStatusFilter(planning.statusFilter === 'overdue' ? 'all' : 'overdue')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              planning.statusFilter === 'overdue'
                ? 'bg-rose-600 text-white'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Vencidas ({planning.globalPendingSummary.overdueAllCount})
          </button>
          <button
            type="button"
            onClick={() => planning.setStatusFilter(planning.statusFilter === 'next7' ? 'all' : 'next7')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              planning.statusFilter === 'next7'
                ? 'bg-indigo-600 text-white'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Próx. 7d
          </button>
          <button
            type="button"
            onClick={() => planning.setStatusFilter(planning.statusFilter === 'paid' ? 'all' : 'paid')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              planning.statusFilter === 'paid'
                ? 'bg-slate-600 text-white'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Quitados
          </button>
          <span className="h-4 w-px bg-border/70 shrink-0 mx-0.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => planning.setKindFilter(planning.kindFilter === 'cards' ? 'all' : 'cards')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              planning.kindFilter === 'cards'
                ? 'bg-purple-600 text-white'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Cartões
          </button>
          <button
            type="button"
            onClick={() => planning.setKindFilter(planning.kindFilter === 'bills' ? 'all' : 'bills')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              planning.kindFilter === 'bills'
                ? 'bg-amber-600 text-white'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Contas
          </button>
          <button
            type="button"
            onClick={() => planning.setKindFilter(planning.kindFilter === 'incomes' ? 'all' : 'incomes')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              planning.kindFilter === 'incomes'
                ? 'bg-emerald-600 text-white'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Receitas
          </button>
        </div>
      </div>

      {/* Main Split: Calendar/Week/List/Installments + Day/Pending/Categories Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <PlanningMonthCalendarGrid
          currentMonth={planning.currentMonth}
          navigateToMonth={planning.navigateToMonth}
          mainView={planning.mainView}
          showPreciseCalendarValues={planning.showPreciseCalendarValues}
          setShowPreciseCalendarValues={planning.setShowPreciseCalendarValues}
          showSpotPaidExpenses={planning.showSpotPaidExpenses}
          setShowSpotPaidExpenses={planning.setShowSpotPaidExpenses}
          setRightPanelTab={planning.setRightPanelTab}
          calendarDays={planning.calendarDays}
          todayStr={planning.todayStr}
          selectedDayStr={planning.selectedDayStr}
          setSelectedDayStr={planning.setSelectedDayStr}
          rightPanelTab={planning.rightPanelTab}
          itemsByDay={planning.itemsByDay}
          dailyCashflow={planning.dailyCashflow}
          cards={planning.cards}
          scrollToDayInspectorOnMobile={planning.scrollToDayInspectorOnMobile}
          handleOpenNewEntry={planning.handleOpenNewEntry}
          hideValues={hideValues}
          formatCurrency={planning.formatCurrency}
          transactions={transactions}
          reserveTransactions={reserveTransactions}
          reserves={reserves}
          expenseBudgets={planning.expenseBudgets}
          getCardById={planning.getCardById}
          handleTogglePayItem={planning.handleTogglePayItem}
          setShiftConfirmTarget={planning.setShiftConfirmTarget}
          handleOpenEditItem={planning.handleOpenEditItem}
          selectedBatchIds={planning.selectedBatchIds}
          setSelectedBatchIds={planning.setSelectedBatchIds}
          handleBatchSettleSelected={planning.handleBatchSettleSelected}
          handleRequestBatchShiftNextMonth={planning.handleRequestBatchShiftNextMonth}
          handleRequestBatchDuplicateNextMonth={planning.handleRequestBatchDuplicateNextMonth}
          monthItems={planning.monthItems}
          toggleAllMonthBatch={planning.toggleAllMonthBatch}
          toggleBatchItem={planning.toggleBatchItem}
          reserveLookup={planning.reserveLookup}
          setDuplicateConfirmTarget={planning.setDuplicateConfirmTarget}
          handleRequestDeleteItem={planning.handleRequestDeleteItem}
          installmentGroups={planning.installmentGroups}
          splitInstallments={planning.splitInstallments}
          handleSettleInstallmentGroup={planning.handleSettleInstallmentGroup}
          jumpToDate={planning.jumpToDate}
          currentMonthKey={planning.currentMonthKey}
        />

        <PlanningDayInspector
          dayInspectorCardRef={planning.dayInspectorCardRef}
          rightPanelTab={planning.rightPanelTab}
          setRightPanelTab={planning.setRightPanelTab}
          selectedDayStr={planning.selectedDayStr}
          todayStr={planning.todayStr}
          viewedMonthLabel={planning.viewedMonthLabel}
          currentMonthKey={planning.currentMonthKey}
          globalPendingSummary={planning.globalPendingSummary}
          handleSettleAllOverdue={planning.handleSettleAllOverdue}
          pendingScopeFilter={planning.pendingScopeFilter}
          setPendingScopeFilter={planning.setPendingScopeFilter}
          monthCategoryBreakdown={planning.monthCategoryBreakdown}
          selectedDaySummary={planning.selectedDaySummary}
          selectedDayItems={planning.selectedDayItems}
          selectedDayPendingExpenses={planning.selectedDayPendingExpenses}
          handleSettleDayPending={planning.handleSettleDayPending}
          handleOpenNewEntry={planning.handleOpenNewEntry}
          handleTogglePayItem={planning.handleTogglePayItem}
          setShiftConfirmTarget={planning.setShiftConfirmTarget}
          setDuplicateConfirmTarget={planning.setDuplicateConfirmTarget}
          handleOpenEditItem={planning.handleOpenEditItem}
          handleRequestDeleteItem={planning.handleRequestDeleteItem}
          scopedPendingList={planning.scopedPendingList}
          getCardById={planning.getCardById}
          jumpToDate={planning.jumpToDate}
          handleMoveItemToCurrentMonth={planning.handleMoveItemToCurrentMonth}
          formatCurrency={planning.formatCurrency}
          monthItems={planning.monthItems}
          dailyCashflow={planning.dailyCashflow}
          expenseBudgets={planning.expenseBudgets}
          handleOpenBudgetModal={planning.handleOpenBudgetModal}
          expenseWindowTotals={planning.expenseWindowTotals}
          hideValues={hideValues}
          reserveLookup={planning.reserveLookup}
        />
      </div>

      {/* All Dialogs & Modals */}
      <PlanningModals
        showCardModal={planning.showCardModal}
        setShowCardModal={planning.setShowCardModal}
        editingCard={planning.editingCard}
        cardBrand={planning.cardBrand}
        setCardBrand={planning.setCardBrand}
        cardName={planning.cardName}
        setCardName={planning.setCardName}
        cardColor={planning.cardColor}
        setCardColor={planning.setCardColor}
        cardDueDay={planning.cardDueDay}
        setCardDueDay={planning.setCardDueDay}
        cardClosingDay={planning.cardClosingDay}
        setCardClosingDay={planning.setCardClosingDay}
        cardAutoClosing={planning.cardAutoClosing}
        setCardAutoClosing={planning.setCardAutoClosing}
        cardLimit={planning.cardLimit}
        setCardLimit={planning.setCardLimit}
        reopenEntryAfterCard={planning.reopenEntryAfterCard}
        setReopenEntryAfterCard={planning.setReopenEntryAfterCard}
        handleSaveCard={planning.handleSaveCard}
        showEntryModal={planning.showEntryModal}
        setShowEntryModal={planning.setShowEntryModal}
        entryMode={planning.entryMode}
        setEntryMode={planning.setEntryMode}
        expenseCategories={planning.expenseCategories}
        incomeCategories={planning.incomeCategories}
        cards={planning.cards}
        selectedCardId={planning.selectedCardId}
        setSelectedCardId={planning.setSelectedCardId}
        selectedCardObj={planning.selectedCardObj}
        cardInvoiceTarget={planning.cardInvoiceTarget}
        setCardInvoiceTarget={planning.setCardInvoiceTarget}
        viewedMonthLabel={planning.viewedMonthLabel}
        nextMonthLabel={planning.nextMonthLabel}
        entryDate={planning.entryDate}
        setEntryDate={planning.setEntryDate}
        entryTime={planning.entryTime}
        setEntryTime={planning.setEntryTime}
        entryCategory={planning.entryCategory}
        setEntryCategory={planning.setEntryCategory}
        cardRepeatAuto={planning.cardRepeatAuto}
        setCardRepeatAuto={planning.setCardRepeatAuto}
        amountInputType={planning.amountInputType}
        setAmountInputType={planning.setAmountInputType}
        entryAmount={planning.entryAmount}
        setEntryAmount={planning.setEntryAmount}
        installments={planning.installments}
        setInstallments={planning.setInstallments}
        billFrequency={planning.billFrequency}
        setBillFrequency={planning.setBillFrequency}
        cardPreview={planning.cardPreview}
        formatCurrency={planning.formatCurrency}
        activeReserves={planning.activeReserves}
        billUseReserve={planning.billUseReserve}
        setBillUseReserve={planning.setBillUseReserve}
        billReserveId={planning.billReserveId}
        setBillReserveId={planning.setBillReserveId}
        billRepeat={planning.billRepeat}
        setBillRepeat={planning.setBillRepeat}
        billRecurrenceMode={planning.billRecurrenceMode}
        setBillRecurrenceMode={planning.setBillRecurrenceMode}
        billRepeatCount={planning.billRepeatCount}
        setBillRepeatCount={planning.setBillRepeatCount}
        entryDescription={planning.entryDescription}
        setEntryDescription={planning.setEntryDescription}
        savingEntry={planning.savingEntry}
        handleSaveEntry={planning.handleSaveEntry}
        handleOpenNewCard={planning.handleOpenNewCard}
        handleOpenEditCard={planning.handleOpenEditCard}
        handleOpenNewEntry={planning.handleOpenNewEntry}
        editingItem={planning.editingItem}
        setEditingItem={planning.setEditingItem}
        editingGroupSiblings={planning.editingGroupSiblings}
        editScope={planning.editScope}
        setEditScope={planning.setEditScope}
        editAmount={planning.editAmount}
        setEditAmount={planning.setEditAmount}
        editDate={planning.editDate}
        setEditDate={planning.setEditDate}
        editTime={planning.editTime}
        setEditTime={planning.setEditTime}
        editCategory={planning.editCategory}
        setEditCategory={planning.setEditCategory}
        editStatus={planning.editStatus}
        setEditStatus={planning.setEditStatus}
        editCardId={planning.editCardId}
        setEditCardId={planning.setEditCardId}
        editOriginalDate={planning.editOriginalDate}
        currentMonthKey={planning.currentMonthKey}
        nextMonthKey={planning.nextMonthKey}
        editUseReserve={planning.editUseReserve}
        setEditUseReserve={planning.setEditUseReserve}
        editReserveId={planning.editReserveId}
        setEditReserveId={planning.setEditReserveId}
        editIsRecurring={planning.editIsRecurring}
        setEditIsRecurring={planning.setEditIsRecurring}
        editRecurrenceMode={planning.editRecurrenceMode}
        setEditRecurrenceMode={planning.setEditRecurrenceMode}
        editRecurrenceFrequency={planning.editRecurrenceFrequency}
        setEditRecurrenceFrequency={planning.setEditRecurrenceFrequency}
        editInstallmentCount={planning.editInstallmentCount}
        setEditInstallmentCount={planning.setEditInstallmentCount}
        editInstallmentAmountMode={planning.editInstallmentAmountMode}
        setEditInstallmentAmountMode={planning.setEditInstallmentAmountMode}
        editDescription={planning.editDescription}
        setEditDescription={planning.setEditDescription}
        savingEdit={planning.savingEdit}
        handleSaveEditItem={planning.handleSaveEditItem}
        deleteTargetItem={planning.deleteTargetItem}
        setDeleteTargetItem={planning.setDeleteTargetItem}
        confirmingDelete={planning.confirmingDelete}
        handleConfirmDeleteItem={planning.handleConfirmDeleteItem}
        handleConfirmDeleteGroup={planning.handleConfirmDeleteGroup}
        deleteCardTarget={planning.deleteCardTarget}
        setDeleteCardTarget={planning.setDeleteCardTarget}
        handleDeleteCard={planning.handleDeleteCard}
        settleInvoiceModal={planning.settleInvoiceModal}
        setSettleInvoiceModal={planning.setSettleInvoiceModal}
        settlingInvoice={planning.settlingInvoice}
        settleInvoiceDate={planning.settleInvoiceDate}
        setSettleInvoiceDate={planning.setSettleInvoiceDate}
        settleInvoiceTime={planning.settleInvoiceTime}
        setSettleInvoiceTime={planning.setSettleInvoiceTime}
        settleInvoiceReserveId={planning.settleInvoiceReserveId}
        setSettleInvoiceReserveId={planning.setSettleInvoiceReserveId}
        handleConfirmSettleCardInvoice={planning.handleConfirmSettleCardInvoice}
        payConfirmTarget={planning.payConfirmTarget}
        setPayConfirmTarget={planning.setPayConfirmTarget}
        confirmingPay={planning.confirmingPay}
        payConfirmDate={planning.payConfirmDate}
        setPayConfirmDate={planning.setPayConfirmDate}
        payConfirmTime={planning.payConfirmTime}
        setPayConfirmTime={planning.setPayConfirmTime}
        payConfirmReserveId={planning.payConfirmReserveId}
        setPayConfirmReserveId={planning.setPayConfirmReserveId}
        handleConfirmPayToggle={planning.handleConfirmPayToggle}
        duplicateConfirmTarget={planning.duplicateConfirmTarget}
        setDuplicateConfirmTarget={planning.setDuplicateConfirmTarget}
        confirmingDuplicate={planning.confirmingDuplicate}
        handleConfirmDuplicateNextMonth={planning.handleConfirmDuplicateNextMonth}
        shiftConfirmTarget={planning.shiftConfirmTarget}
        setShiftConfirmTarget={planning.setShiftConfirmTarget}
        confirmingShift={planning.confirmingShift}
        handleConfirmReschedule={planning.handleConfirmReschedule}
        invoiceInspectCard={planning.invoiceInspectCard}
        setInvoiceInspectCard={planning.setInvoiceInspectCard}
        currentMonth={planning.currentMonth}
        todayStr={planning.todayStr}
        calendarPlannedItems={planning.calendarPlannedItems}
        cardInvoices={planning.cardInvoices}
        handleSettleCardInvoice={planning.handleSettleCardInvoice}
        handleRequestDuplicateCardInvoice={planning.handleRequestDuplicateCardInvoice}
        handleTogglePayItem={planning.handleTogglePayItem}
        handleOpenEditItem={planning.handleOpenEditItem}
        handleRequestDeleteItem={planning.handleRequestDeleteItem}
        handleSettleInstallmentItems={planning.handleSettleInstallmentItems}
        handleStopRecurringItem={planning.handleStopRecurringItem}
        navigateToMonth={planning.navigateToMonth}
        showBudgetModal={planning.showBudgetModal}
        setShowBudgetModal={planning.setShowBudgetModal}
        budgetModalCategory={planning.budgetModalCategory}
        setBudgetModalCategory={planning.setBudgetModalCategory}
        userId={planning.userId}
        allBudgetCategories={planning.allBudgetCategories}
        settings={settings}
        expenseBudgets={planning.expenseBudgets}
        setExpenseBudgets={planning.setExpenseBudgets}
        expenseWindowTotals={planning.expenseWindowTotals}
        hideValues={hideValues}
        getCardById={planning.getCardById}
        reserveLookup={planning.reserveLookup}
      />
    </div>
  );
}
export default PlanningCalendar;
