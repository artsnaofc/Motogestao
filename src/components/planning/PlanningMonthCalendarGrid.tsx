import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Eye,
  EyeOff,
  AlertTriangle,
  Plus,
  Sparkles,
  CheckSquare,
  Square,
  CheckCircle2,
  CalendarPlus,
  Copy,
  Repeat,
  Edit2,
  Trash2,
  Layers,
} from 'lucide-react';
import { format, isSameMonth, startOfMonth, addMonths, subMonths, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { WeeklyPlanningView } from './WeeklyPlanningView';
import { CreditCardConfig, ExpenseBudgetsMap } from '../../lib/planningStorage';
import { parseLocalDate, isAutoRenewRecurring, getFrequencyShortLabel, getFrequencyLabel } from '../../lib/recurrenceUtils';
import { getTodayLocalDateStr } from '../../lib/utils';
import type { MainViewMode, NormalizedPlannedItem, RightPanelTab } from '../../types/planningCalendar';
import type { InvestmentTransaction, Reserve, ReserveTransaction, Transaction } from '../../types';

export interface PlanningMonthCalendarGridProps {
  currentMonth: Date;
  navigateToMonth: (date: Date, newSelectedDayStr?: string) => void;
  mainView: MainViewMode;
  showPreciseCalendarValues: boolean;
  setShowPreciseCalendarValues: React.Dispatch<React.SetStateAction<boolean>>;
  showSpotPaidExpenses: boolean;
  setShowSpotPaidExpenses: React.Dispatch<React.SetStateAction<boolean>>;
  setRightPanelTab: (tab: RightPanelTab) => void;
  calendarDays: Date[];
  todayStr: string;
  selectedDayStr: string;
  setSelectedDayStr: (dStr: string) => void;
  rightPanelTab: RightPanelTab;
  itemsByDay: Record<string, NormalizedPlannedItem[]>;
  dailyCashflow: any;
  cards: CreditCardConfig[];
  scrollToDayInspectorOnMobile: () => void;
  handleOpenNewEntry: (type: 'card' | 'bill' | 'income', dateStr?: string, cardId?: string) => void;
  hideValues: boolean;
  formatCurrency: (value: number) => string;
  transactions: Transaction[];
  reserveTransactions: ReserveTransaction[];
  reserves: Reserve[];
  expenseBudgets: ExpenseBudgetsMap;
  getCardById: (id?: string) => CreditCardConfig | undefined;
  handleTogglePayItem: (item: NormalizedPlannedItem) => void;
  setShiftConfirmTarget: (target: any) => void;
  handleOpenEditItem: (item: NormalizedPlannedItem) => void;
  selectedBatchIds: string[];
  setSelectedBatchIds: React.Dispatch<React.SetStateAction<string[]>>;
  handleBatchSettleSelected: () => void;
  handleRequestBatchShiftNextMonth: () => void;
  handleRequestBatchDuplicateNextMonth: () => void;
  monthItems: NormalizedPlannedItem[];
  toggleAllMonthBatch: () => void;
  toggleBatchItem: (id: string) => void;
  reserveLookup: Record<string, Reserve>;
  setDuplicateConfirmTarget: (target: any) => void;
  handleRequestDeleteItem: (item: NormalizedPlannedItem) => void;
  installmentGroups: any[];
  splitInstallments: any;
  handleSettleInstallmentGroup: (groupId: string) => void;
  jumpToDate: (dateStr: string) => void;
  currentMonthKey: string;
}

export function PlanningMonthCalendarGrid({
  currentMonth,
  navigateToMonth,
  mainView,
  showPreciseCalendarValues,
  setShowPreciseCalendarValues,
  showSpotPaidExpenses,
  setShowSpotPaidExpenses,
  setRightPanelTab,
  calendarDays,
  todayStr,
  selectedDayStr,
  setSelectedDayStr,
  rightPanelTab,
  itemsByDay,
  dailyCashflow,
  cards,
  scrollToDayInspectorOnMobile,
  handleOpenNewEntry,
  hideValues,
  formatCurrency,
  transactions,
  reserveTransactions,
  reserves,
  expenseBudgets,
  getCardById,
  handleTogglePayItem,
  setShiftConfirmTarget,
  handleOpenEditItem,
  selectedBatchIds,
  setSelectedBatchIds,
  handleBatchSettleSelected,
  handleRequestBatchShiftNextMonth,
  handleRequestBatchDuplicateNextMonth,
  monthItems,
  toggleAllMonthBatch,
  toggleBatchItem,
  reserveLookup,
  setDuplicateConfirmTarget,
  handleRequestDeleteItem,
  installmentGroups,
  splitInstallments,
  handleSettleInstallmentGroup,
  jumpToDate,
  currentMonthKey,
}: PlanningMonthCalendarGridProps) {
  return (
    <Card className="lg:col-span-2 border border-border/80 rounded-2xl bg-card">
      <CardHeader className="pb-3 border-b border-border/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => navigateToMonth(subMonths(currentMonth, 1))}
              className="h-8 w-8 rounded-xl cursor-pointer"
              title="Mês anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <h2 className="text-sm sm:text-base font-black capitalize text-foreground min-w-[155px] text-center">
              {format(currentMonth, "MMMM 'de' yyyy", { locale: ptBR })}
            </h2>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => navigateToMonth(addMonths(currentMonth, 1))}
              className="h-8 w-8 rounded-xl cursor-pointer"
              title="Próximo mês"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {mainView === 'calendar' && (
              <button
                type="button"
                onClick={() => setShowPreciseCalendarValues(prev => !prev)}
                className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  showPreciseCalendarValues
                    ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                    : 'border-border/70 bg-muted/20 text-muted-foreground hover:text-foreground'
                }`}
                title="Alternar entre valores abreviados ou com centavos exatos nas células"
              >
                <span>{showPreciseCalendarValues ? 'R$ Exato' : 'R$ Resumo'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSpotPaidExpenses(prev => !prev)}
              className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                showSpotPaidExpenses
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-border/70 bg-muted/20 text-muted-foreground hover:text-foreground'
              }`}
              title="Exibir ou ocultar lançamentos avulsos já pagos no dia a dia"
            >
              {showSpotPaidExpenses ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">Avulsos pagos</span>
            </button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                navigateToMonth(startOfMonth(new Date()), getTodayLocalDateStr());
                setRightPanelTab('day');
              }}
              className="h-8 px-3 rounded-xl text-xs font-bold gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Hoje
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-3 sm:p-4">
        {mainView === 'calendar' && (
          <>
            <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
                <div
                  key={d}
                  className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground py-1"
                >
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {calendarDays.map(day => {
                const dStr = format(day, 'yyyy-MM-dd');
                const inMonth = isSameMonth(day, currentMonth);
                const isToday = dStr === todayStr;
                const isSelected = dStr === selectedDayStr && rightPanelTab === 'day';
                const dayItems = itemsByDay[dStr] || [];
                const cashDay = dailyCashflow.balanceByDate[dStr];
                const isNegativeCashRisk = inMonth && dailyCashflow.negativeDays?.has(dStr);

                const incomeTotal = dayItems
                  .filter(i => i.kind === 'income')
                  .reduce((s, i) => s + i.amount, 0);
                const pendingExpenseTotal = dayItems
                  .filter(i => i.kind === 'expense' && i.paymentStatus === 'pending')
                  .reduce((s, i) => s + i.amount, 0);
                const paidExpenseTotal = dayItems
                  .filter(i => i.kind === 'expense' && i.paymentStatus === 'paid' && !i.isProjectedRecurring)
                  .reduce((s, i) => s + i.amount, 0);
                const hasOverdue = dayItems.some(
                  i => !i.isProjectedRecurring && i.kind === 'expense' && i.paymentStatus === 'pending' && dStr < todayStr
                );

                const daysInThisMonth = endOfMonth(day).getDate();
                const cardsClosingThisDay = inMonth
                  ? cards.filter(c => Math.min(c.closingDay, daysInThisMonth) === day.getDate())
                  : [];
                const cardsDueThisDay = inMonth
                  ? cards.filter(c => Math.min(c.dueDay, daysInThisMonth) === day.getDate())
                  : [];

                return (
                  <div
                    key={dStr}
                    onClick={() => {
                      setSelectedDayStr(dStr);
                      if (!inMonth) {
                        navigateToMonth(startOfMonth(day), dStr);
                      }
                      setRightPanelTab('day');
                      scrollToDayInspectorOnMobile();
                    }}
                    className={`group relative min-h-[68px] sm:min-h-[98px] rounded-xl border p-1 sm:p-1.5 flex flex-col justify-between text-left transition-colors cursor-pointer overflow-hidden ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500/40'
                        : isNegativeCashRisk
                          ? 'border-rose-500/40 bg-rose-500/[0.03]'
                          : isToday
                            ? 'border-primary/60 bg-primary/[0.04]'
                            : inMonth
                              ? 'border-border/55 bg-background hover:bg-muted/35'
                              : 'border-border/20 bg-muted/[0.03] opacity-40'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full gap-1">
                      <span
                        className={`text-[11px] font-black leading-none tabular-nums ${
                          isToday
                            ? 'bg-primary text-primary-foreground px-1.5 py-0.5 rounded-md'
                            : 'text-foreground'
                        }`}
                      >
                        {day.getDate()}
                      </span>

                      {/* Card Closing Squares & Due Dots in card color + optional risk icon */}
                      <div className="flex items-center gap-1 flex-wrap justify-end">
                        {isNegativeCashRisk && (
                          <span
                            title={`Saldo previsto negativo: ${formatCurrency(cashDay?.closing || 0)}`}
                            className="text-rose-500 shrink-0"
                          >
                            <AlertTriangle className="w-2.5 h-2.5" />
                          </span>
                        )}
                        {cardsClosingThisDay.map(c => (
                          <span
                            key={`close-${c.id}`}
                            className="w-2 h-2 rounded-[2px] shrink-0"
                            style={{ backgroundColor: c.color }}
                            title={`Fechamento ${c.name} (dia ${c.closingDay})`}
                          />
                        ))}
                        {cardsDueThisDay.map(c => (
                          <span
                            key={`due-${c.id}`}
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: c.color }}
                            title={`Vencimento ${c.name} (dia ${c.dueDay})`}
                          />
                        ))}
                        {inMonth && (
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setSelectedDayStr(dStr);
                              handleOpenNewEntry('bill', dStr);
                            }}
                            className="opacity-0 group-hover:opacity-100 hidden sm:inline-flex items-center justify-center w-4 h-4 rounded bg-muted hover:bg-primary hover:text-primary-foreground text-muted-foreground transition-opacity cursor-pointer"
                            title={`Agendar em ${format(day, 'dd/MM')}`}
                          >
                            <Plus className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-0.5 w-full pt-1">
                      {incomeTotal > 0 && (
                        <div
                          className="text-[9.5px] sm:text-[10px] font-mono tabular-nums font-black text-emerald-600 dark:text-emerald-400 truncate leading-tight"
                          title={`Receitas: +${formatCurrency(incomeTotal)}`}
                        >
                          {hideValues
                            ? '•••'
                            : showPreciseCalendarValues
                              ? `+${formatCurrency(incomeTotal).replace('R$', '').trim()}`
                              : `+${Math.round(incomeTotal)}`}
                        </div>
                      )}
                      {pendingExpenseTotal > 0 && (
                        <div
                          className={`text-[9.5px] sm:text-[10px] font-mono tabular-nums font-black truncate leading-tight ${
                            hasOverdue
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                          title={`Despesas a pagar: -${formatCurrency(pendingExpenseTotal)}`}
                        >
                          {hideValues
                            ? '•••'
                            : showPreciseCalendarValues
                              ? `${hasOverdue ? '! ' : ''}-${formatCurrency(pendingExpenseTotal).replace('R$', '').trim()}`
                              : `${hasOverdue ? '! ' : ''}-${Math.round(pendingExpenseTotal)}`}
                        </div>
                      )}
                      {paidExpenseTotal > 0 && (
                        <div
                          className="text-[9px] font-mono tabular-nums font-semibold text-muted-foreground truncate leading-tight"
                          title={`Despesas quitadas: -${formatCurrency(paidExpenseTotal)}`}
                        >
                          {hideValues
                            ? '•••'
                            : showPreciseCalendarValues
                              ? `✓ -${formatCurrency(paidExpenseTotal).replace('R$', '').trim()}`
                              : `✓ -${Math.round(paidExpenseTotal)}`}
                        </div>
                      )}

                      {dayItems.length > 0 && (
                        <p className="hidden md:block text-[8.5px] font-medium text-muted-foreground/85 truncate leading-tight">
                          {dayItems[0].description.replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').slice(0, 14)}
                          {dayItems.length > 1 ? ` +${dayItems.length - 1}` : ''}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Legend with Card Closing Squares & Due Dots */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-3 border-t border-border/40 text-[10px] text-muted-foreground font-semibold">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-[2px] bg-purple-500 inline-block" />
                  Fechamento Cartão
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-purple-500 inline-block" />
                  Vencimento Cartão
                </span>
                {dailyCashflow.negativeDays?.size > 0 && (
                  <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold">
                    <AlertTriangle className="w-3 h-3" /> Risco saldo negativo
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">
                  + Receita
                </span>
                <span>·</span>
                <span className="text-amber-600 dark:text-amber-400 font-extrabold">
                  - A Pagar
                </span>
                <span>·</span>
                <span className="text-rose-600 dark:text-rose-400 font-extrabold">
                  ! Vencida
                </span>
                <span>·</span>
                <span className="text-muted-foreground font-bold">
                  ✓ Paga
                </span>
              </div>
            </div>
          </>
        )}

        {mainView === 'week' && (
          <WeeklyPlanningView
            selectedDayStr={selectedDayStr}
            todayStr={todayStr}
            itemsByDay={itemsByDay}
            balanceByDate={dailyCashflow.balanceByDate}
            expenseBudgets={expenseBudgets}
            transactions={transactions}
            reserveTransactions={reserveTransactions}
            reserves={reserves}
            cards={cards}
            getCardById={getCardById}
            formatCurrency={formatCurrency}
            hideValues={hideValues}
            onSelectDay={dStr => {
              setSelectedDayStr(dStr);
              const [y, m] = dStr.split('-').map(Number);
              if (y && m && `${y}-${String(m).padStart(2, '0')}` !== currentMonthKey) {
                navigateToMonth(new Date(y, m - 1, 1, 12, 0, 0), dStr);
              }
              setRightPanelTab('day');
            }}
            onAddForDay={dStr => handleOpenNewEntry('bill', dStr)}
            onTogglePayItem={handleTogglePayItem}
            onRescheduleItem={item => setShiftConfirmTarget({ mode: 'single', item })}
            onEditItem={handleOpenEditItem}
          />
        )}

        {mainView === 'list' && (
          <div className="space-y-3">
            {selectedBatchIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10">
                <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {selectedBatchIds.length} selecionado(s)
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleBatchSettleSelected}
                    className="h-7 rounded-lg text-[11px] font-black bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Quitar Selecionadas
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleRequestBatchShiftNextMonth}
                    className="h-7 rounded-lg text-[11px] font-bold cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5 mr-1" /> Mandar p/ Próx. Mês
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleRequestBatchDuplicateNextMonth}
                    className="h-7 rounded-lg text-[11px] font-bold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 mr-1" /> Copiar p/ Próx. Mês/Fatura
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedBatchIds([])}
                    className="h-7 rounded-lg text-[11px] font-bold cursor-pointer"
                  >
                    Limpar
                  </Button>
                </div>
              </div>
            )}

            {monthItems.length === 0 ? (
              <div className="py-12 text-center space-y-2.5">
                <Sparkles className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                <p className="text-xs font-bold text-muted-foreground">
                  Nenhum lançamento encontrado para {format(currentMonth, "MMMM 'de' yyyy", { locale: ptBR })} com os filtros atuais.
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleOpenNewEntry('bill')}
                  className="h-8 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" /> Agendar Conta neste Mês
                </Button>
              </div>
            ) : (
              <div className="border border-border/60 rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 bg-muted/40 border-b border-border/50 text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  <button
                    type="button"
                    onClick={toggleAllMonthBatch}
                    className="inline-flex items-center gap-2 hover:text-foreground cursor-pointer"
                  >
                    {selectedBatchIds.length > 0 &&
                    selectedBatchIds.length === monthItems.filter(i => !i.isProjectedRecurring).length ? (
                      <CheckSquare className="w-3.5 h-3.5 text-primary" />
                    ) : (
                      <Square className="w-3.5 h-3.5" />
                    )}
                    <span>Selecionar Todos</span>
                  </button>
                  <span className="tabular-nums">{monthItems.length} lançamento(s)</span>
                </div>

                <div className="divide-y divide-border/40 max-h-[520px] overflow-y-auto custom-scrollbar">
                  {monthItems.map(item => {
                    const cardObj = getCardById(item.cardId);
                    const isProjected = Boolean(item.isProjectedRecurring);
                    const isOverdue =
                      !isProjected &&
                      item.kind === 'expense' &&
                      item.paymentStatus === 'pending' &&
                      item.dateStr < todayStr;
                    const isChecked = !isProjected && selectedBatchIds.includes(item.id);

                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2.5 text-xs transition-colors ${
                          isProjected
                            ? 'bg-violet-500/[0.04] border-l-2 border-l-violet-500'
                            : isChecked
                              ? 'bg-indigo-500/[0.06]'
                              : 'hover:bg-muted/25'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isProjected ? (
                            <span
                              className="w-4 h-4 flex items-center justify-center text-violet-500 shrink-0"
                              title="Simulação recorrente futura (aguardando quitação do ciclo anterior)"
                            >
                              <Repeat className="w-3.5 h-3.5" />
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleBatchItem(item.id)}
                              className="text-muted-foreground hover:text-primary shrink-0 cursor-pointer"
                            >
                              {isChecked ? (
                                <CheckSquare className="w-4 h-4 text-primary" />
                              ) : (
                                <Square className="w-4 h-4" />
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => jumpToDate(item.dateStr)}
                            className={`font-mono tabular-nums text-[11px] font-black px-1.5 py-0.5 rounded shrink-0 cursor-pointer inline-flex items-center gap-1 ${
                              isProjected
                                ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-dashed border-violet-500/40'
                                : isOverdue
                                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                  : 'bg-muted text-foreground'
                            }`}
                            title="Selecionar dia"
                          >
                            <span>{format(new Date(item.dateStr + 'T12:00:00'), 'dd/MM')}</span>
                            {item.timeStr && (
                              <span className="text-[9.5px] opacity-80 font-bold">· {item.timeStr}</span>
                            )}
                          </button>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {isProjected && (
                                <span className="text-[9px] font-black text-violet-700 dark:text-violet-300 bg-violet-500/15 border border-dashed border-violet-500/45 px-1.5 py-0.2 rounded inline-flex items-center gap-0.5">
                                  ⏳ Simulado
                                </span>
                              )}
                              {cardObj && (
                                <span
                                  className="text-[9px] font-black text-white px-1.5 py-0.2 rounded"
                                  style={{ backgroundColor: cardObj.color }}
                                >
                                  {cardObj.name}
                                </span>
                              )}
                              {item.isReserveTx && (
                                <span className="text-[9px] font-black text-amber-700 dark:text-amber-300 bg-amber-500/15 px-1.5 py-0.2 rounded inline-flex items-center gap-0.5">
                                  🐷 {reserveLookup[item.rawTx?.reserve_id]?.name || 'Reserva'}
                                </span>
                              )}
                              {isAutoRenewRecurring(item.rawTx) && (
                                <span className="text-[9px] font-black text-indigo-700 dark:text-indigo-300 bg-indigo-500/12 px-1.5 py-0.2 rounded inline-flex items-center gap-0.5">
                                  🔄 {getFrequencyShortLabel(item.rawTx?.recurrence_frequency)}
                                </span>
                              )}
                              {item.kind === 'income' && (
                                <span className="text-[9px] font-black text-emerald-700 dark:text-emerald-400 bg-emerald-500/15 px-1.5 py-0.2 rounded">
                                  Receita
                                </span>
                              )}
                              <span className="font-black text-foreground truncate">
                                {item.description}
                              </span>
                            </div>
                            <p className="text-[10.5px] text-muted-foreground font-semibold">
                              {item.category} •{' '}
                              <span
                                className={
                                  isProjected
                                    ? 'text-violet-600 dark:text-violet-400'
                                    : item.paymentStatus === 'paid'
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : isOverdue
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : 'text-amber-600 dark:text-amber-400'
                                }
                              >
                                {isProjected
                                  ? `Simulação automática (vira real ao quitar ${format(parseLocalDate(item.projectedFromItem?.dateStr || item.dateStr), 'dd/MM')})`
                                  : item.paymentStatus === 'paid'
                                    ? item.kind === 'income'
                                      ? 'Recebida'
                                      : 'Quitada'
                                    : isOverdue
                                      ? 'Vencida'
                                      : 'Provisionado'}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pl-6 sm:pl-0">
                          <span
                            className={`font-mono tabular-nums font-black text-xs sm:text-sm ${
                              isProjected
                                ? item.kind === 'income'
                                  ? 'text-teal-600 dark:text-teal-400'
                                  : 'text-violet-600 dark:text-violet-400'
                                : item.kind === 'income'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : item.paymentStatus === 'paid'
                                    ? 'text-muted-foreground line-through'
                                    : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {item.kind === 'income' ? '+' : '-'}
                            {formatCurrency(item.amount)}
                          </span>

                          {isProjected ? (
                            <div className="flex items-center gap-1">
                              {item.projectedFromItem && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => jumpToDate(item.projectedFromItem!.dateStr)}
                                  className="h-7 px-2 rounded-lg text-[10px] font-extrabold border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-300 cursor-pointer"
                                >
                                  Ir p/ atual
                                </Button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleOpenEditItem(item.projectedFromItem || item)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                                title="Editar regra recorrente"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => handleTogglePayItem(item)}
                                className={`h-7 px-2 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                                  item.paymentStatus === 'pending'
                                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                    : 'text-muted-foreground'
                                }`}
                              >
                                {item.paymentStatus === 'pending'
                                  ? item.kind === 'income'
                                    ? 'Receber'
                                    : 'Quitar'
                                  : 'Reabrir'}
                              </Button>
                              <button
                                type="button"
                                onClick={() => setShiftConfirmTarget({ mode: 'single', item })}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-indigo-600 hover:bg-indigo-500/10 cursor-pointer"
                                title={item.isCard ? 'Adiar / Mudar fatura' : 'Reagendar vencimento'}
                              >
                                <CalendarPlus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDuplicateConfirmTarget({ mode: 'single', item })}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                                title={item.isCard ? 'Copiar para próxima fatura (+1 mês)' : 'Copiar para o próximo mês'}
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEditItem(item)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                                title="Editar"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRequestDeleteItem(item)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                                title="Excluir"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {mainView === 'installments' && (
          <div className="space-y-4">
            {installmentGroups.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Repeat className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                <p className="text-xs font-bold text-muted-foreground">
                  Nenhuma compra parcelada ou conta recorrente encontrada.
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Ao lançar compras em 2x+ no cartão ou contas mensais recorrentes, você acompanha o progresso completo aqui.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl border border-border/70 bg-muted/20 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                      Comprometido Mensal Fixo (Assinaturas)
                    </span>
                    <span className="text-sm sm:text-base font-black font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(splitInstallments.fixedMonthlyCommitment)} / mês
                    </span>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                      Saldo Restante em Parcelamentos
                    </span>
                    <span className="text-sm sm:text-base font-black font-mono tabular-nums text-amber-600 dark:text-amber-400">
                      {formatCurrency(splitInstallments.totalInstallmentsRemaining)}
                    </span>
                  </div>
                </div>

                <div className="space-y-5 max-h-[540px] overflow-y-auto pr-1 custom-scrollbar">
                  {splitInstallments.fixedInstallments.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between border-b border-border/50 pb-1.5">
                        <h3 className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-amber-500" />
                          Compras Parceladas ({splitInstallments.fixedInstallments.length})
                        </h3>
                      </div>
                      {splitInstallments.fixedInstallments.map((group: any) => {
                        const cardObj = getCardById(group.cardId);
                        const totalCount = group.items.length;
                        const pct = Math.round((group.paidCount / totalCount) * 100);
                        return (
                          <div
                            key={group.groupId}
                            className="rounded-xl border border-border/70 bg-muted/15 p-3.5 space-y-2.5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="space-y-0.5 min-w-0">
                                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground">
                                  {cardObj && (
                                    <span className="inline-flex items-center gap-1 font-extrabold text-foreground">
                                      <span
                                        className="w-2 h-2 rounded-full"
                                        style={{ backgroundColor: cardObj.color }}
                                      />
                                      {cardObj.name}
                                    </span>
                                  )}
                                  {cardObj && <span aria-hidden="true">·</span>}
                                  <span>{group.category}</span>
                                </div>
                                <p className="text-xs sm:text-sm font-black text-foreground truncate">
                                  {group.title}
                                </p>
                              </div>

                              <div className="text-right shrink-0">
                                <p className="text-xs font-black font-mono tabular-nums text-foreground">
                                  Total: {formatCurrency(group.totalAmount)}
                                </p>
                                <p className="text-[10.5px] font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                                  Falta: {formatCurrency(group.remainingAmount)}
                                </p>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10.5px] font-bold text-muted-foreground tabular-nums">
                                <span>
                                  Progresso: <strong className="text-foreground">{group.paidCount}/{totalCount}</strong> pagas ({pct}%)
                                </span>
                                {group.nextPendingItem ? (
                                  <span>
                                    Próx.:{' '}
                                    <button
                                      type="button"
                                      onClick={() => jumpToDate(group.nextPendingItem!.dateStr)}
                                      className="text-indigo-600 dark:text-indigo-400 hover:underline font-mono cursor-pointer"
                                    >
                                      {format(new Date(group.nextPendingItem.dateStr + 'T12:00:00'), 'dd/MM/yy')}
                                    </button>
                                  </span>
                                ) : (
                                  <span className="text-emerald-600 dark:text-emerald-400 font-black">Concluído</span>
                                )}
                              </div>
                              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-emerald-500 rounded-full transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>

                            {group.pendingCount > 0 && (
                              <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-border/40">
                                {group.nextPendingItem && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleTogglePayItem(group.nextPendingItem!)}
                                    className="h-7 rounded-lg text-[10.5px] font-bold cursor-pointer"
                                  >
                                    Quitar Próxima ({formatCurrency(group.nextPendingItem.amount)})
                                  </Button>
                                )}
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleSettleInstallmentGroup(group.groupId)}
                                  className="h-7 rounded-lg text-[10.5px] font-extrabold border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3 h-3 mr-1" />
                                  Antecipar / Quitar {group.pendingCount} Restantes
                                </Button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {splitInstallments.autoSubscriptions.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between border-b border-border/50 pb-1.5">
                        <h3 className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                          <Repeat className="w-3.5 h-3.5 text-indigo-500" />
                          Contas &amp; Assinaturas Fixas ({splitInstallments.autoSubscriptions.length})
                        </h3>
                      </div>
                      {splitInstallments.autoSubscriptions.map((group: any) => {
                        const cardObj = getCardById(group.cardId);
                        const refItem = group.nextPendingItem || group.items[0];
                        const freqLabel = getFrequencyLabel(refItem?.rawTx?.recurrence_frequency);
                        return (
                          <div
                            key={group.groupId}
                            className="rounded-xl border border-border/70 bg-card p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-muted-foreground">
                                {cardObj && (
                                  <span className="inline-flex items-center gap-1 font-extrabold text-foreground">
                                    <span
                                      className="w-2 h-2 rounded-full"
                                      style={{ backgroundColor: cardObj.color }}
                                    />
                                    {cardObj.name}
                                  </span>
                                )}
                                {cardObj && <span aria-hidden="true">·</span>}
                                <span>{group.category}</span>
                                <span aria-hidden="true">·</span>
                                <span className="text-indigo-600 dark:text-indigo-400 font-bold">{freqLabel}</span>
                              </div>
                              <p className="text-xs sm:text-sm font-black text-foreground truncate">
                                {group.title}
                              </p>
                              {group.nextPendingItem && (
                                <p className="text-[10.5px] text-muted-foreground font-semibold">
                                  Próximo ciclo:{' '}
                                  <button
                                    type="button"
                                    onClick={() => jumpToDate(group.nextPendingItem!.dateStr)}
                                    className="font-mono text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                                  >
                                    {format(new Date(group.nextPendingItem.dateStr + 'T12:00:00'), 'dd/MM/yyyy')}
                                  </button>
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                              <span
                                className={`font-mono tabular-nums font-black text-sm ${
                                  group.kind === 'income'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-foreground'
                                }`}
                              >
                                {group.kind === 'income' ? '+' : ''}
                                {formatCurrency(refItem?.amount || 0)}
                              </span>
                              {group.nextPendingItem && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleTogglePayItem(group.nextPendingItem!)}
                                  className="h-7 px-2.5 rounded-lg text-[10.5px] font-extrabold border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 cursor-pointer"
                                >
                                  {group.kind === 'income' ? 'Receber' : 'Quitar'}
                                </Button>
                              )}
                              {refItem && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditItem(refItem)}
                                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                                  title="Editar regra recorrente"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
