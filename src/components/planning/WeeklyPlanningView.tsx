import React, { useMemo } from 'react';
import {
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addDays,
  subDays,
  format,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Edit2,
  CalendarPlus,
  CheckCircle2,
  Repeat,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NormalizedPlannedItem } from '@/types/planningCalendar';
import { CreditCardConfig, ExpenseBudgetsMap } from '@/lib/planningStorage';
import { DailyCashflowDay } from '@/lib/planningCalendarUtils';
import { CategoryBudgetBars } from '@/components/BudgetProgressComponents';
import {
  computeExpenseWindowTotals,
  getCategoryBudgetStatuses,
} from '@/lib/budgetUtils';
import { Transaction, Reserve, ReserveTransaction } from '@/types';

interface WeeklyPlanningViewProps {
  selectedDayStr: string;
  todayStr: string;
  itemsByDay: Record<string, NormalizedPlannedItem[]>;
  balanceByDate: Record<string, DailyCashflowDay>;
  expenseBudgets: ExpenseBudgetsMap;
  transactions: Transaction[];
  reserveTransactions: ReserveTransaction[];
  reserves: Reserve[];
  cards: CreditCardConfig[];
  getCardById: (cardId: string | null) => CreditCardConfig | null;
  formatCurrency: (val: number) => string;
  hideValues: boolean;
  onSelectDay: (dateStr: string) => void;
  onAddForDay: (dateStr: string) => void;
  onTogglePayItem: (item: NormalizedPlannedItem) => void;
  onRescheduleItem: (item: NormalizedPlannedItem) => void;
  onEditItem: (item: NormalizedPlannedItem) => void;
}

export function WeeklyPlanningView({
  selectedDayStr,
  todayStr,
  itemsByDay,
  balanceByDate,
  expenseBudgets,
  transactions,
  reserveTransactions,
  reserves,
  cards,
  getCardById,
  formatCurrency,
  hideValues,
  onSelectDay,
  onAddForDay,
  onTogglePayItem,
  onRescheduleItem,
  onEditItem,
}: WeeklyPlanningViewProps) {
  const anchorDate = useMemo(
    () => new Date((selectedDayStr || todayStr) + 'T12:00:00'),
    [selectedDayStr, todayStr]
  );

  // Monday -> Sunday week convention across the app
  const weekStart = useMemo(() => startOfWeek(anchorDate, { weekStartsOn: 1 }), [anchorDate]);
  const weekEnd = useMemo(() => endOfWeek(anchorDate, { weekStartsOn: 1 }), [anchorDate]);
  const weekDays = useMemo(
    () => eachDayOfInterval({ start: weekStart, end: weekEnd }),
    [weekStart, weekEnd]
  );

  const weekSummary = useMemo(() => {
    let incomes = 0;
    let expenses = 0;
    let pendingExpenses = 0;
    let lowestClosing: number | null = null;

    weekDays.forEach(d => {
      const dStr = format(d, 'yyyy-MM-dd');
      const dayItems = itemsByDay[dStr] || [];
      dayItems.forEach(item => {
        if (item.kind === 'income') incomes += item.amount;
        else {
          expenses += item.amount;
          if (item.paymentStatus === 'pending') pendingExpenses += item.amount;
        }
      });
      const bal = balanceByDate[dStr]?.closing;
      if (typeof bal === 'number' && (lowestClosing === null || bal < lowestClosing)) {
        lowestClosing = bal;
      }
    });

    return {
      incomes,
      expenses,
      pendingExpenses,
      net: incomes - expenses,
      lowestClosing,
    };
  }, [weekDays, itemsByDay, balanceByDate]);

  // Weekly budget statuses aligned to the viewed week
  const weeklyBudgetStatuses = useMemo(() => {
    const windowTotals = computeExpenseWindowTotals(transactions, reserveTransactions, {
      referenceDateStr: format(weekStart, 'yyyy-MM-dd'),
      reserves,
    });
    const cats = Object.keys(expenseBudgets)
      .filter(c => Number(expenseBudgets[c]?.weekly || 0) > 0)
      .sort((a, b) => (a === '__ALL__' ? -1 : b === '__ALL__' ? 1 : a.localeCompare(b)));
    const list: ReturnType<typeof getCategoryBudgetStatuses> = [];
    cats.forEach(cat => {
      const statuses = getCategoryBudgetStatuses(cat, expenseBudgets, windowTotals).filter(
        s => s.period === 'weekly'
      );
      list.push(...statuses);
    });
    return list.slice(0, 6);
  }, [transactions, reserveTransactions, weekStart, reserves, expenseBudgets]);

  const weekLabel = `${format(weekStart, 'dd/MM')} – ${format(weekEnd, "dd/MM/yyyy")}`;

  return (
    <div className="space-y-3.5">
      {/* Week Header Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/50">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => onSelectDay(format(subDays(weekStart, 7), 'yyyy-MM-dd'))}
            className="h-8 w-8 rounded-xl cursor-pointer"
            title="Semana anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-xs sm:text-sm font-black text-foreground px-2 tabular-nums">
            Semana · {weekLabel}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => onSelectDay(format(addDays(weekStart, 7), 'yyyy-MM-dd'))}
            className="h-8 w-8 rounded-xl cursor-pointer"
            title="Próxima semana"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onSelectDay(todayStr)}
          className="h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer"
        >
          Semana Atual
        </Button>
      </div>

      {/* Week Financial Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl border border-border/70 bg-muted/20 text-xs">
        <div>
          <span className="text-[10px] font-bold uppercase text-muted-foreground block">
            Entradas Semana
          </span>
          <span className="font-mono tabular-nums font-black text-emerald-600 dark:text-emerald-400">
            +{formatCurrency(weekSummary.incomes)}
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase text-muted-foreground block">
            Saídas Semana
          </span>
          <span className="font-mono tabular-nums font-black text-rose-600 dark:text-rose-400">
            -{formatCurrency(weekSummary.expenses)}
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase text-muted-foreground block">
            Pendente Semana
          </span>
          <span className="font-mono tabular-nums font-black text-amber-600 dark:text-amber-400">
            {formatCurrency(weekSummary.pendingExpenses)}
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase text-muted-foreground block">
            Saldo Líquido
          </span>
          <span
            className={`font-mono tabular-nums font-black ${
              weekSummary.net >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {weekSummary.net >= 0 ? '+' : ''}
            {formatCurrency(weekSummary.net)}
          </span>
        </div>
      </div>

      {weeklyBudgetStatuses.length > 0 && (
        <div className="rounded-xl border border-border/60 bg-muted/10 p-2.5 space-y-2">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
            Tetos Semanais desta Semana
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {weeklyBudgetStatuses.map(st => (
              <div key={`${st.category}_${st.period}`} className="space-y-1">
                <span className="text-[10.5px] font-extrabold text-foreground/90 block truncate">
                  {st.category === '__ALL__' ? 'Teto Geral' : st.category}
                </span>
                <CategoryBudgetBars
                  statuses={[st]}
                  formatCurrency={formatCurrency}
                  hideValues={hideValues}
                  compact
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7 Days Stack */}
      <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1 custom-scrollbar">
        {weekDays.map(day => {
          const dStr = format(day, 'yyyy-MM-dd');
          const dayItems = itemsByDay[dStr] || [];
          const isToday = dStr === todayStr;
          const isSelected = dStr === selectedDayStr;
          const cashflowDay = balanceByDate[dStr];
          const isNegativeBal = typeof cashflowDay?.closing === 'number' && cashflowDay.closing < 0;

          const dayInMonth = day.getDate();
          const monthDays = new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate();
          const cardsDueToday = cards.filter(c => Math.min(c.dueDay, monthDays) === dayInMonth);
          const cardsClosingToday = cards.filter(
            c => Math.min(c.closingDay, monthDays) === dayInMonth
          );

          return (
            <div
              key={dStr}
              onClick={() => onSelectDay(dStr)}
              className={`rounded-xl border p-3 transition-colors cursor-pointer space-y-2 ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-500/[0.05]'
                  : isToday
                    ? 'border-primary/50 bg-primary/[0.03]'
                    : 'border-border/70 bg-card hover:bg-muted/20'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-xs font-black capitalize tabular-nums ${
                      isToday ? 'text-primary' : 'text-foreground'
                    }`}
                  >
                    {format(day, 'EEE · dd/MM', { locale: ptBR })}
                    {isToday ? ' (Hoje)' : ''}
                  </span>
                  {cardsClosingToday.map(c => (
                    <span
                      key={`wk-close-${c.id}`}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-muted-foreground"
                    >
                      <span
                        className="w-2 h-2 rounded-[2px] shrink-0"
                        style={{ backgroundColor: c.color }}
                      />
                      Fecha {c.name}
                    </span>
                  ))}
                  {cardsDueToday.map(c => (
                    <span
                      key={`wk-due-${c.id}`}
                      className="inline-flex items-center gap-1 text-[10px] font-extrabold text-foreground"
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: c.color }}
                      />
                      Vence {c.name}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2.5 ml-auto">
                  {cashflowDay && (
                    <span
                      className={`text-[11px] font-mono tabular-nums font-bold flex items-center gap-1 ${
                        isNegativeBal
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-muted-foreground'
                      }`}
                      title="Saldo projetado no fim deste dia"
                    >
                      {isNegativeBal && <AlertTriangle className="w-3 h-3" />}
                      Saldo dia: {formatCurrency(cashflowDay.closing)}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      onAddForDay(dStr);
                    }}
                    className="h-7 px-2 rounded-lg border border-border/70 bg-muted/30 hover:bg-primary hover:text-primary-foreground text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3 h-3" /> Agendar
                  </button>
                </div>
              </div>

              {dayItems.length === 0 ? (
                <p className="text-[11px] text-muted-foreground/80 font-medium">
                  Sem contas ou receitas agendadas neste dia.
                </p>
              ) : (
                <div
                  className="divide-y divide-border/40 border-t border-border/40 pt-1.5 space-y-1"
                  onClick={e => e.stopPropagation()}
                >
                  {dayItems.map(item => {
                    const cardObj = getCardById(item.cardId);
                    const isProjected = Boolean(item.isProjectedRecurring);
                    const isPaid = !isProjected && item.paymentStatus === 'paid';
                    const isOverdue =
                      !isProjected &&
                      item.kind === 'expense' &&
                      item.paymentStatus === 'pending' &&
                      dStr < todayStr;
                    const cleanDesc = (item.description || item.category)
                      .replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '')
                      .trim();

                    return (
                      <div
                        key={item.id}
                        className="pt-1.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0 flex-1 flex items-center gap-2">
                          <span className="font-mono tabular-nums text-[10.5px] font-bold text-muted-foreground w-10 shrink-0">
                            {item.timeStr || '--:--'}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[10.5px] text-muted-foreground font-semibold truncate">
                              {cardObj && (
                                <span className="inline-flex items-center gap-1 text-foreground font-bold shrink-0">
                                  <span
                                    className="w-2 h-2 rounded-full"
                                    style={{ backgroundColor: cardObj.color }}
                                  />
                                  {cardObj.name}
                                </span>
                              )}
                              {cardObj && <span aria-hidden="true">·</span>}
                              <span className="truncate">{item.category}</span>
                              {isProjected && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-violet-600 dark:text-violet-400 font-bold inline-flex items-center gap-0.5">
                                    <Repeat className="w-2.5 h-2.5" /> Provisão
                                  </span>
                                </>
                              )}
                              {isOverdue && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-rose-600 dark:text-rose-400 font-extrabold">
                                    Vencida
                                  </span>
                                </>
                              )}
                            </div>
                            <p
                              className={`font-bold text-foreground truncate ${
                                isPaid ? 'line-through opacity-65' : ''
                              }`}
                            >
                              {cleanDesc}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`font-mono tabular-nums font-black text-xs ${
                              item.kind === 'income'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : isPaid
                                  ? 'text-muted-foreground'
                                  : isOverdue
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-foreground'
                            }`}
                          >
                            {item.kind === 'income' ? '+' : '-'}
                            {formatCurrency(item.amount)}
                          </span>

                          {!isProjected ? (
                            <>
                              <button
                                type="button"
                                onClick={() => onTogglePayItem(item)}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                  isPaid
                                    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                                    : 'text-muted-foreground hover:text-emerald-600 hover:bg-emerald-500/10'
                                }`}
                                title={isPaid ? 'Reabrir' : 'Quitar'}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onRescheduleItem(item)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-indigo-600 hover:bg-indigo-500/10 cursor-pointer"
                                title="Reagendar"
                              >
                                <CalendarPlus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditItem(item)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                                title="Editar"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onEditItem(item.projectedFromItem || item)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                              title="Editar regra recorrente"
                            >
                              <Clock className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
