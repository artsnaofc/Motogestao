import React from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  PieChart,
  CalendarClock,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Repeat,
  Clock,
  Copy,
  CalendarPlus,
  Edit2,
  Trash2,
  SlidersHorizontal,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CategoryBudgetBars } from '../BudgetProgressComponents';
import { getCategoryBudgetStatuses } from '../../lib/budgetUtils';
import { isAutoRenewRecurring, getFrequencyShortLabel, parseLocalDate } from '../../lib/recurrenceUtils';
import { CreditCardConfig, ExpenseBudgetsMap } from '../../lib/planningStorage';
import type {
  NormalizedPlannedItem,
  PendingScopeFilter,
  RightPanelTab,
} from '../../types/planningCalendar';
import type { Reserve } from '../../types';

export interface PlanningDayInspectorProps {
  dayInspectorCardRef: React.RefObject<HTMLDivElement>;
  rightPanelTab: RightPanelTab;
  setRightPanelTab: (tab: RightPanelTab) => void;
  selectedDayStr: string;
  todayStr: string;
  viewedMonthLabel: string;
  currentMonthKey: string;
  globalPendingSummary: {
    totalPendingAll: number;
    pendingCount: number;
    overdueAllCount: number;
    overdueAllAmount: number;
  };
  handleSettleAllOverdue: () => void;
  pendingScopeFilter: PendingScopeFilter;
  setPendingScopeFilter: (filter: PendingScopeFilter) => void;
  monthCategoryBreakdown: {
    grandTotal: number;
    rows: Array<{
      category: string;
      total: number;
      count: number;
    }>;
  };
  selectedDaySummary: {
    allSettled: boolean;
    overdueCount: number;
    realPendingCount: number;
    projectedCount: number;
    totalExpenses: number;
    totalIncomes: number;
    paidExpenses: number;
    pendingExpenses: number;
  };
  selectedDayItems: NormalizedPlannedItem[];
  selectedDayPendingExpenses: NormalizedPlannedItem[];
  handleSettleDayPending: () => void;
  handleOpenNewEntry: (type: 'card' | 'bill' | 'income', dateStr?: string, cardId?: string) => void;
  handleTogglePayItem: (item: NormalizedPlannedItem) => void;
  setShiftConfirmTarget: (target: any) => void;
  setDuplicateConfirmTarget: (target: any) => void;
  handleOpenEditItem: (item: NormalizedPlannedItem) => void;
  handleRequestDeleteItem: (item: NormalizedPlannedItem) => void;
  scopedPendingList: NormalizedPlannedItem[];
  getCardById: (id?: string) => CreditCardConfig | undefined;
  jumpToDate: (dateStr: string) => void;
  handleMoveItemToCurrentMonth: (item: NormalizedPlannedItem) => void;
  formatCurrency: (value: number) => string;
  monthItems: NormalizedPlannedItem[];
  dailyCashflow: any;
  expenseBudgets: ExpenseBudgetsMap;
  handleOpenBudgetModal: (category: string | null) => void;
  expenseWindowTotals: any;
  hideValues: boolean;
  reserveLookup: Record<string, Reserve>;
}

export function PlanningDayInspector({
  dayInspectorCardRef,
  rightPanelTab,
  setRightPanelTab,
  selectedDayStr,
  todayStr,
  viewedMonthLabel,
  currentMonthKey,
  globalPendingSummary,
  handleSettleAllOverdue,
  pendingScopeFilter,
  setPendingScopeFilter,
  monthCategoryBreakdown,
  selectedDaySummary,
  selectedDayItems,
  selectedDayPendingExpenses,
  handleSettleDayPending,
  handleOpenNewEntry,
  handleTogglePayItem,
  setShiftConfirmTarget,
  setDuplicateConfirmTarget,
  handleOpenEditItem,
  handleRequestDeleteItem,
  scopedPendingList,
  getCardById,
  jumpToDate,
  handleMoveItemToCurrentMonth,
  formatCurrency,
  monthItems,
  dailyCashflow,
  expenseBudgets,
  handleOpenBudgetModal,
  expenseWindowTotals,
  hideValues,
  reserveLookup,
}: PlanningDayInspectorProps) {
  const selectedDateObj = new Date(selectedDayStr + 'T12:00:00');

  return (
    <Card ref={dayInspectorCardRef} className="border border-border/80 rounded-2xl bg-card flex flex-col scroll-mt-4">
      <CardHeader className="pb-3 border-b border-border/40 space-y-3">
        <div className="grid grid-cols-3 gap-1 p-1 bg-muted/50 rounded-xl border border-border/50">
          <button
            type="button"
            onClick={() => setRightPanelTab('day')}
            className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
              rightPanelTab === 'day'
                ? 'bg-card text-foreground border border-border/60'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Dia {format(selectedDateObj, 'dd/MM')}
          </button>
          <button
            type="button"
            onClick={() => setRightPanelTab('pending')}
            className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer flex items-center justify-center gap-1 ${
              rightPanelTab === 'pending'
                ? 'bg-card text-foreground border border-border/60'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <span>Pendentes</span>
            <span
              className={`px-1 rounded text-[9.5px] font-mono tabular-nums font-black ${
                globalPendingSummary.overdueAllCount > 0
                  ? 'bg-rose-500 text-white'
                  : 'bg-amber-500/20 text-amber-700 dark:text-amber-400'
              }`}
            >
              {globalPendingSummary.pendingCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setRightPanelTab('categories')}
            className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer flex items-center justify-center gap-1 ${
              rightPanelTab === 'categories'
                ? 'bg-card text-foreground border border-border/60'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <PieChart className="w-3 h-3" />
            <span>Categ.</span>
          </button>
        </div>

        {rightPanelTab === 'day' && (
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="text-xs sm:text-sm font-black uppercase tracking-wider text-foreground">
                Dia {format(selectedDateObj, "dd 'de' MMMM", { locale: ptBR })}
              </CardTitle>
              <CardDescription className="text-[11px] capitalize">
                {format(selectedDateObj, 'EEEE', { locale: ptBR })}
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => handleOpenNewEntry('bill', selectedDayStr)}
              className="h-8 rounded-xl text-[11px] font-black cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Agendar Dia
            </Button>
          </div>
        )}

        {rightPanelTab === 'pending' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-xs sm:text-sm font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                  <CalendarClock className="w-4 h-4 text-amber-500" />
                  Todas as Pendências
                </CardTitle>
                <CardDescription className="text-[11px] tabular-nums">
                  A pagar: <strong className="text-foreground font-mono">{formatCurrency(globalPendingSummary.totalPendingAll)}</strong>
                </CardDescription>
              </div>
              {globalPendingSummary.overdueAllCount > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleSettleAllOverdue}
                  className="h-7 px-2 rounded-lg text-[10px] font-extrabold border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer shrink-0"
                >
                  Quitar Vencidas
                </Button>
              )}
            </div>

            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { key: 'all', label: 'Todas' },
                  { key: 'overdue', label: 'Vencidas' },
                  { key: 'current_month', label: 'Este Mês' },
                  { key: 'future', label: 'Futuras' },
                ] as { key: PendingScopeFilter; label: string }[]
              ).map(opt => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPendingScopeFilter(opt.key)}
                  className={`py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors ${
                    pendingScopeFilter === opt.key
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {rightPanelTab === 'categories' && (
          <div>
            <CardTitle className="text-xs sm:text-sm font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4 text-indigo-500" />
              Gastos por Categoria ({viewedMonthLabel})
            </CardTitle>
            <CardDescription className="text-[11px] tabular-nums">
              Total previsto no mês: <strong className="font-mono text-foreground">{formatCurrency(monthCategoryBreakdown.grandTotal)}</strong>
            </CardDescription>
          </div>
        )}
      </CardHeader>

      <CardContent className="p-4 flex-1 flex flex-col justify-between space-y-4">
        {rightPanelTab === 'day' && (
          <>
            {selectedDayItems.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <p className="text-xs font-bold text-muted-foreground">
                  Nenhum lançamento previsto para este dia.
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleOpenNewEntry('bill', selectedDayStr)}
                  className="rounded-xl text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" /> Agendar Lançamento
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div
                  className={`rounded-xl border p-3 space-y-2 ${
                    selectedDaySummary.allSettled
                      ? 'border-sky-500/35 bg-sky-500/[0.05]'
                      : selectedDaySummary.overdueCount > 0
                        ? 'border-rose-500/35 bg-rose-500/[0.05]'
                        : 'border-border/70 bg-muted/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider ${
                        selectedDaySummary.allSettled
                          ? 'text-sky-600 dark:text-sky-400'
                          : selectedDaySummary.overdueCount > 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : selectedDaySummary.realPendingCount === 0 && selectedDaySummary.projectedCount > 0
                              ? 'text-violet-600 dark:text-violet-400'
                              : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {selectedDaySummary.allSettled ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Tudo quitado no dia
                        </>
                      ) : selectedDaySummary.overdueCount > 0 ? (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5" /> {selectedDaySummary.realPendingCount} pendência(s) em atraso
                        </>
                      ) : selectedDaySummary.realPendingCount === 0 && selectedDaySummary.projectedCount > 0 ? (
                        <>
                          <Repeat className="w-3.5 h-3.5" /> {selectedDaySummary.projectedCount} provisão(ões) recorrente(s)
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5" /> {selectedDaySummary.realPendingCount} de {selectedDayItems.length - selectedDaySummary.projectedCount} pendente(s)
                          {selectedDaySummary.projectedCount > 0 ? ` + ${selectedDaySummary.projectedCount} prov.` : ''}
                        </>
                      )}
                    </span>
                    <span className="text-[10px] font-bold text-muted-foreground tabular-nums">
                      {selectedDayItems.length} {selectedDayItems.length === 1 ? 'lançamento' : 'lançamentos'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-3 pt-1 border-t border-border/40">
                    {selectedDaySummary.totalExpenses > 0 && (
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                          Total Saídas do Dia
                        </span>
                        <span className="text-base font-black font-mono tabular-nums text-rose-600 dark:text-rose-400">
                          -{formatCurrency(selectedDaySummary.totalExpenses)}
                        </span>
                      </div>
                    )}

                    {selectedDaySummary.totalIncomes > 0 && (
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                          Total Entradas
                        </span>
                        <span className="text-base font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          +{formatCurrency(selectedDaySummary.totalIncomes)}
                        </span>
                      </div>
                    )}

                    <div className="text-right ml-auto space-y-0.5 text-[10.5px] font-bold tabular-nums">
                      {selectedDaySummary.paidExpenses > 0 && (
                        <p className="text-slate-600 dark:text-slate-300 font-mono">
                          Quitado: -{formatCurrency(selectedDaySummary.paidExpenses)}
                        </p>
                      )}
                      {selectedDaySummary.pendingExpenses > 0 && (
                        <p className="text-amber-600 dark:text-amber-400 font-mono">
                          A pagar: -{formatCurrency(selectedDaySummary.pendingExpenses)}
                        </p>
                      )}
                      {dailyCashflow.balanceByDate[selectedDayStr] && (
                        <p
                          className={`font-mono font-black ${
                            dailyCashflow.balanceByDate[selectedDayStr].closing >= 0
                              ? 'text-indigo-600 dark:text-indigo-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          Caixa fim do dia: {formatCurrency(dailyCashflow.balanceByDate[selectedDayStr].closing)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {selectedDayPendingExpenses.length > 1 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleSettleDayPending}
                    className="w-full h-8 rounded-xl text-[11px] font-extrabold border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                    Quitar Todas do Dia ({formatCurrency(selectedDayPendingExpenses.reduce((s, i) => s + i.amount, 0))})
                  </Button>
                )}

                <div className="rounded-xl border border-border/70 bg-card divide-y divide-border/50 max-h-[390px] overflow-y-auto custom-scrollbar">
                  {selectedDayItems.map(item => {
                    const cardObj = getCardById(item.cardId);
                    const isProjected = Boolean(item.isProjectedRecurring);
                    const isOverdue =
                      !isProjected &&
                      item.kind === 'expense' &&
                      item.paymentStatus === 'pending' &&
                      item.dateStr < todayStr;
                    const isPaid = !isProjected && item.paymentStatus === 'paid';

                    return (
                      <div
                        key={item.id}
                        className={`p-3 transition-colors hover:bg-muted/25 ${
                          isProjected ? 'bg-violet-500/[0.03]' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap text-[10.5px] text-muted-foreground font-medium">
                              {isProjected && (
                                <>
                                  <span className="text-violet-600 dark:text-violet-400 font-bold">
                                    Simulado
                                  </span>
                                  <span aria-hidden="true">·</span>
                                </>
                              )}
                              {cardObj && (
                                <>
                                  <span className="inline-flex items-center gap-1 font-bold text-foreground">
                                    <span
                                      className="w-2 h-2 rounded-full shrink-0"
                                      style={{ backgroundColor: cardObj.color }}
                                    />
                                    <span>{cardObj.name}</span>
                                  </span>
                                  <span aria-hidden="true">·</span>
                                </>
                              )}
                              <span className="truncate">{item.category}</span>
                              {item.isReserveTx && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-amber-600 dark:text-amber-400 font-semibold">
                                    Reserva {reserveLookup[item.rawTx?.reserve_id]?.name || ''}
                                  </span>
                                </>
                              )}
                              {isAutoRenewRecurring(item.rawTx) && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                                    {getFrequencyShortLabel(item.rawTx?.recurrence_frequency)}
                                  </span>
                                </>
                              )}
                              {item.timeStr && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">{item.timeStr}</span>
                                </>
                              )}
                              {!isProjected && item.installmentNumber && item.installmentTotal && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">
                                    {item.installmentNumber}/{item.installmentTotal}
                                  </span>
                                </>
                              )}
                            </div>

                            <p
                              className={`text-xs font-bold text-foreground leading-snug break-words ${
                                isPaid ? 'line-through opacity-65' : ''
                              }`}
                            >
                              {item.description.replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '')}
                            </p>

                            {isProjected && item.projectedFromItem && (
                              <p className="text-[10px] text-violet-600 dark:text-violet-400 font-medium leading-snug">
                                Simulação automática — só vira real ao quitar{' '}
                                <strong>{format(parseLocalDate(item.projectedFromItem.dateStr), 'dd/MM/yyyy')}</strong>
                              </p>
                            )}
                          </div>

                          <div className="text-right shrink-0 space-y-0.5">
                            <span
                              className={`block text-sm font-black font-mono tabular-nums ${
                                isProjected
                                  ? item.kind === 'income'
                                    ? 'text-teal-600 dark:text-teal-400'
                                    : 'text-violet-600 dark:text-violet-400'
                                  : item.kind === 'income'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : isPaid
                                      ? 'text-muted-foreground'
                                      : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {item.kind === 'income' ? '+' : '-'}
                              {formatCurrency(item.amount)}
                            </span>
                            <span
                              className={`block text-[10px] font-bold ${
                                isProjected
                                  ? 'text-violet-600 dark:text-violet-400'
                                  : item.kind === 'income'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : isPaid
                                      ? 'text-muted-foreground'
                                      : isOverdue
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              {isProjected
                                ? 'Simulado'
                                : isPaid
                                  ? item.kind === 'income'
                                    ? 'Recebida'
                                    : 'Quitado'
                                  : isOverdue
                                    ? 'Vencida'
                                    : item.kind === 'income'
                                      ? 'Provisionado'
                                      : 'Provisionado'}
                            </span>
                          </div>
                        </div>

                        {isProjected ? (
                          <div className="flex items-center justify-between gap-2 pt-2 mt-2 border-t border-dashed border-border/50">
                            {item.projectedFromItem && (
                              <button
                                type="button"
                                onClick={() => jumpToDate(item.projectedFromItem!.dateStr)}
                                className="text-[10.5px] font-bold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
                              >
                                Ir p/ conta atual ({format(parseLocalDate(item.projectedFromItem.dateStr), 'dd/MM')})
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOpenEditItem(item.projectedFromItem || item)}
                              className="px-2 py-1 rounded-lg text-[10.5px] font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors inline-flex items-center gap-1 cursor-pointer ml-auto"
                              title="Editar recorrência"
                            >
                              <Edit2 className="w-3 h-3" /> Editar regra
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2 pt-2 mt-2 border-t border-border/35">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => handleTogglePayItem(item)}
                              className={`h-7 px-2.5 rounded-lg text-[10.5px] font-extrabold cursor-pointer ${
                                item.paymentStatus === 'pending'
                                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'
                                  : 'text-muted-foreground hover:text-foreground'
                              }`}
                            >
                              {item.paymentStatus === 'pending'
                                ? item.kind === 'income'
                                  ? 'Confirmar'
                                  : 'Quitar'
                                : 'Reabrir'}
                            </Button>

                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => setShiftConfirmTarget({ mode: 'single', item })}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                                title={item.isCard ? 'Adiar / Mudar fatura' : 'Reagendar vencimento'}
                              >
                                <CalendarPlus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDuplicateConfirmTarget({ mode: 'single', item })}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                                title={item.isCard ? 'Copiar para próxima fatura (+1 mês)' : 'Copiar para o próximo mês'}
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEditItem(item)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                                title="Editar"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRequestDeleteItem(item)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                title="Excluir"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-border/40 space-y-1 text-[11px] text-muted-foreground font-semibold tabular-nums">
              {selectedDaySummary.totalIncomes > 0 && (
                <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Receitas do dia:</span>
                  <span className="font-mono font-black">
                    +{formatCurrency(selectedDaySummary.totalIncomes)}
                  </span>
                </div>
              )}
              {selectedDaySummary.totalExpenses > 0 && (
                <div className="flex items-center justify-between text-rose-600 dark:text-rose-400">
                  <span>Despesas do dia:</span>
                  <span className="font-mono font-black">
                    -{formatCurrency(selectedDaySummary.totalExpenses)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span>Despesas no mês ({viewedMonthLabel}):</span>
                <span className="font-mono font-bold text-foreground">
                  {formatCurrency(monthItems.filter(i => i.kind === 'expense').reduce((s, i) => s + i.amount, 0))}
                </span>
              </div>
              <div className="flex items-center justify-between text-[10.5px]">
                <span>Total Pendente (Geral):</span>
                <span className="font-mono font-black text-indigo-600 dark:text-indigo-400">
                  {formatCurrency(globalPendingSummary.totalPendingAll)}
                </span>
              </div>
            </div>
          </>
        )}

        {rightPanelTab === 'pending' && (
          <>
            {scopedPendingList.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500/50 mx-auto" />
                <p className="text-xs font-bold text-muted-foreground">
                  Nenhuma pendência neste filtro! Tudo em dia.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-border/70 bg-card divide-y divide-border/50 max-h-[430px] overflow-y-auto custom-scrollbar">
                {scopedPendingList.map(item => {
                  const cardObj = getCardById(item.cardId);
                  const isOverdue = item.kind === 'expense' && item.dateStr < todayStr;
                  const isInOtherMonth = item.monthKey !== currentMonthKey;

                  return (
                    <div
                      key={item.id}
                      className={`p-3 space-y-1.5 transition-colors hover:bg-muted/20 ${
                        isOverdue ? 'bg-rose-500/[0.03]' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap text-[10.5px] text-muted-foreground font-medium">
                            <button
                              type="button"
                              onClick={() => jumpToDate(item.dateStr)}
                              className={`font-mono tabular-nums font-bold hover:underline cursor-pointer ${
                                isOverdue ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'
                              }`}
                              title="Ir para esta data no calendário"
                            >
                              {format(new Date(item.dateStr + 'T12:00:00'), 'dd/MM/yy')}
                              {item.timeStr ? ` · ${item.timeStr}` : ''}
                            </button>
                            {cardObj && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 font-bold text-foreground">
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: cardObj.color }}
                                  />
                                  {cardObj.name}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{item.category}</span>
                          </div>
                          <p className="text-xs font-bold text-foreground mt-0.5 break-words">
                            {item.description.replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '')}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-black font-mono tabular-nums shrink-0 ${
                            item.kind === 'income'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {item.kind === 'income' ? '+' : '-'}
                          {formatCurrency(item.amount)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1 pt-1.5 border-t border-border/35">
                        <span
                          className={`text-[10px] font-bold ${
                            isOverdue
                              ? 'text-rose-600 dark:text-rose-400'
                              : item.kind === 'income'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {isOverdue
                            ? 'Vencida'
                            : item.kind === 'income'
                              ? 'A receber'
                              : 'A vencer'}
                        </span>
                        <div className="flex items-center gap-1">
                          {isInOtherMonth && (
                            <button
                              type="button"
                              onClick={() => handleMoveItemToCurrentMonth(item)}
                              className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 text-[9.5px] font-bold cursor-pointer"
                              title={`Trazer para ${viewedMonthLabel}`}
                            >
                              Trazer p/ {viewedMonthLabel}
                            </button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleTogglePayItem(item)}
                            className="h-6 px-2 rounded-lg text-[10px] font-extrabold border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 cursor-pointer"
                          >
                            {item.kind === 'income' ? 'Receber' : 'Quitar'}
                          </Button>
                          <button
                            type="button"
                            onClick={() => setDuplicateConfirmTarget({ mode: 'single', item })}
                            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                            title={item.isCard ? 'Copiar para próxima fatura (+1 mês)' : 'Copiar para o próximo mês'}
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditItem(item)}
                            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                            title="Editar"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRequestDeleteItem(item)}
                            className="p-1 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            title="Excluir"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-3 border-t border-border/40 flex items-center justify-between text-[11px] font-semibold text-muted-foreground tabular-nums">
              <span>{scopedPendingList.length} exibida(s)</span>
              <span className="font-mono font-black text-indigo-600 dark:text-indigo-400">
                Total Despesas: {formatCurrency(globalPendingSummary.totalPendingAll)}
              </span>
            </div>
          </>
        )}

        {rightPanelTab === 'categories' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Despesas &amp; Tetos
              </span>
              <button
                type="button"
                onClick={() => handleOpenBudgetModal(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border/70 bg-muted/30 hover:bg-muted text-[10.5px] font-extrabold text-foreground transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3 text-indigo-500" />
                <span>Configurar Tetos</span>
              </button>
            </div>

            {monthCategoryBreakdown.rows.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <PieChart className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                <p className="text-xs font-bold text-muted-foreground">
                  Sem despesas registradas em {viewedMonthLabel}.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[440px] overflow-y-auto pr-1 custom-scrollbar">
                {monthCategoryBreakdown.rows.map(row => {
                  const sharePct =
                    monthCategoryBreakdown.grandTotal > 0
                      ? Math.round((row.total / monthCategoryBreakdown.grandTotal) * 100)
                      : 0;
                  const rule = expenseBudgets[row.category] || {};
                  const budgetLimit = rule.monthly || 0;
                  const budgetPct =
                    budgetLimit > 0 ? Math.min(100, Math.round((row.total / budgetLimit) * 100)) : 0;
                  const overBudget = budgetLimit > 0 && row.total > budgetLimit;
                  const dailyWeeklyStatuses = getCategoryBudgetStatuses(
                    row.category,
                    expenseBudgets,
                    expenseWindowTotals
                  ).filter(s => s.period !== 'monthly');
                  const hasAnyCap = Boolean(rule.daily || rule.weekly || rule.monthly);

                  return (
                    <div
                      key={row.category}
                      className="rounded-xl border border-border/60 bg-muted/15 p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-foreground truncate">
                          {row.category}{' '}
                          <span className="text-[10px] font-semibold text-muted-foreground tabular-nums">
                            ({sharePct}%)
                          </span>
                        </span>
                        <span className="text-xs font-black font-mono tabular-nums text-foreground">
                          {formatCurrency(row.total)}
                        </span>
                      </div>

                      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            overBudget ? 'bg-rose-500' : 'bg-indigo-500'
                          }`}
                          style={{ width: `${budgetLimit > 0 ? budgetPct : sharePct}%` }}
                        />
                      </div>

                      {dailyWeeklyStatuses.length > 0 && (
                        <div className="pt-0.5">
                          <CategoryBudgetBars
                            statuses={dailyWeeklyStatuses}
                            formatCurrency={formatCurrency}
                            hideValues={hideValues}
                            compact
                          />
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[10px] font-semibold text-muted-foreground tabular-nums">
                        <span>
                          {budgetLimit > 0 ? (
                            <span className={overBudget ? 'text-rose-600 dark:text-rose-400 font-bold' : ''}>
                              Teto mês: {formatCurrency(budgetLimit)} ({budgetPct}%)
                            </span>
                          ) : (
                            `${row.count} ${row.count === 1 ? 'conta' : 'contas'}`
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenBudgetModal(row.category)}
                          className="text-indigo-600 dark:text-indigo-400 font-extrabold hover:underline cursor-pointer"
                        >
                          {hasAnyCap ? 'Alterar Tetos' : '+ Definir Teto'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
