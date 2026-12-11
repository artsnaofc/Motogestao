import { format, startOfMonth, endOfMonth, eachDayOfInterval, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { NormalizedPlannedItem } from '../types/planningCalendar';
import { CreditCardConfig } from './planningStorage';
import { isAutoRenewRecurring } from './recurrenceUtils';

export interface DailyCashflowDay {
  dateStr: string;
  day: number;
  opening: number;
  incomes: number;
  cashExpenses: number;
  reserveExpenses: number;
  closing: number;
  // Separated Real (Provisionado no app) vs Simulated (Recorrência futura)
  realIncomes: number;
  simulatedIncomes: number;
  realCashExpenses: number;
  simulatedCashExpenses: number;
  realOpening: number;
  realClosing: number;
}

export interface DailyCashflowProjection {
  balanceByDate: Record<string, DailyCashflowDay>;
  timeline: DailyCashflowDay[];
  lowestPoint: { dateStr: string; closing: number } | null;
  lowestRealPoint: { dateStr: string; closing: number } | null;
  peakPoint: { dateStr: string; closing: number } | null;
  peakRealPoint: { dateStr: string; closing: number } | null;
  negativeDays: Set<string>;
  negativeDaysRealOnly: Set<string>;
  openingBalance: number;
  openingBalanceRealOnly: number;
  endingBalance: number;
  endingBalanceRealOnly: number;
  priorBacklogNet: number;
  priorBacklogRealNet: number;
  totalIncomesInMonth: number;
  totalRealIncomesInMonth: number;
  totalSimulatedIncomesInMonth: number;
  totalCashExpensesInMonth: number;
  totalRealCashExpensesInMonth: number;
  totalSimulatedCashExpensesInMonth: number;
  totalReserveExpensesInMonth: number;
}

/**
 * Projects cumulative Caixa Livre (bancaLivre) day-by-day across `currentMonth`.
 * - Tracks BOTH Provisionado (real saved items) and Simulado (future virtual recurring projections).
 * - Reserve-funded pending expenses (`isReserveTx`) do not reduce Caixa Livre.
 * - Any pending cash items prior to `currentMonth` adjust `openingBalance` when viewing the current or future months.
 */
export function computeDailyCashflowProjection(
  items: NormalizedPlannedItem[],
  currentMonth: Date,
  bancaLivre: number,
  todayStr: string
): DailyCashflowProjection {
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const monthStartStr = format(monthStart, 'yyyy-MM-dd');
  const monthEndStr = format(monthEnd, 'yyyy-MM-dd');
  const todayMonthStartStr = `${todayStr.slice(0, 7)}-01`;

  let priorBacklogNet = 0;
  let priorBacklogRealNet = 0;

  let totalIncomesInMonth = 0;
  let totalRealIncomesInMonth = 0;
  let totalSimulatedIncomesInMonth = 0;
  let totalCashExpensesInMonth = 0;
  let totalRealCashExpensesInMonth = 0;
  let totalSimulatedCashExpensesInMonth = 0;
  let totalReserveExpensesInMonth = 0;

  const dailyDeltas: Record<
    string,
    {
      incomes: number;
      cashExpenses: number;
      reserveExpenses: number;
      realIncomes: number;
      simulatedIncomes: number;
      realCashExpenses: number;
      simulatedCashExpenses: number;
    }
  > = {};

  items.forEach(item => {
    if (item.paymentStatus !== 'pending') return;
    const isSimulated = Boolean(item.isProjectedRecurring);

    if (item.dateStr < monthStartStr) {
      // Include prior pending backlog only if viewing current or future month
      if (monthStartStr >= todayMonthStartStr) {
        if (!isSimulated || item.dateStr >= todayStr) {
          if (item.kind === 'income') {
            priorBacklogNet += item.amount;
            if (!isSimulated) priorBacklogRealNet += item.amount;
          } else if (!item.isReserveTx) {
            priorBacklogNet -= item.amount;
            if (!isSimulated) priorBacklogRealNet -= item.amount;
          }
        }
      }
      return;
    }

    if (item.dateStr > monthEndStr) return;

    if (!dailyDeltas[item.dateStr]) {
      dailyDeltas[item.dateStr] = {
        incomes: 0,
        cashExpenses: 0,
        reserveExpenses: 0,
        realIncomes: 0,
        simulatedIncomes: 0,
        realCashExpenses: 0,
        simulatedCashExpenses: 0,
      };
    }

    const bucket = dailyDeltas[item.dateStr];
    if (item.kind === 'income') {
      bucket.incomes += item.amount;
      totalIncomesInMonth += item.amount;
      if (isSimulated) {
        bucket.simulatedIncomes += item.amount;
        totalSimulatedIncomesInMonth += item.amount;
      } else {
        bucket.realIncomes += item.amount;
        totalRealIncomesInMonth += item.amount;
      }
    } else if (item.isReserveTx) {
      bucket.reserveExpenses += item.amount;
      totalReserveExpensesInMonth += item.amount;
    } else {
      bucket.cashExpenses += item.amount;
      totalCashExpensesInMonth += item.amount;
      if (isSimulated) {
        bucket.simulatedCashExpenses += item.amount;
        totalSimulatedCashExpensesInMonth += item.amount;
      } else {
        bucket.realCashExpenses += item.amount;
        totalRealCashExpensesInMonth += item.amount;
      }
    }
  });

  const openingBalance = bancaLivre + priorBacklogNet;
  const openingBalanceRealOnly = bancaLivre + priorBacklogRealNet;
  let running = openingBalance;
  let runningReal = openingBalanceRealOnly;

  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const balanceByDate: Record<string, DailyCashflowDay> = {};
  const timeline: DailyCashflowDay[] = [];
  const negativeDays = new Set<string>();
  const negativeDaysRealOnly = new Set<string>();
  let lowestPoint: { dateStr: string; closing: number } | null = null;
  let lowestRealPoint: { dateStr: string; closing: number } | null = null;
  let peakPoint: { dateStr: string; closing: number } | null = null;
  let peakRealPoint: { dateStr: string; closing: number } | null = null;

  daysInMonth.forEach(dayDate => {
    const dStr = format(dayDate, 'yyyy-MM-dd');
    const delta = dailyDeltas[dStr] || {
      incomes: 0,
      cashExpenses: 0,
      reserveExpenses: 0,
      realIncomes: 0,
      simulatedIncomes: 0,
      realCashExpenses: 0,
      simulatedCashExpenses: 0,
    };
    const opening = running;
    const closing = opening + delta.incomes - delta.cashExpenses;
    running = closing;

    const realOpening = runningReal;
    const realClosing = realOpening + delta.realIncomes - delta.realCashExpenses;
    runningReal = realClosing;

    const entry: DailyCashflowDay = {
      dateStr: dStr,
      day: dayDate.getDate(),
      opening,
      incomes: delta.incomes,
      cashExpenses: delta.cashExpenses,
      reserveExpenses: delta.reserveExpenses,
      closing,
      realIncomes: delta.realIncomes,
      simulatedIncomes: delta.simulatedIncomes,
      realCashExpenses: delta.realCashExpenses,
      simulatedCashExpenses: delta.simulatedCashExpenses,
      realOpening,
      realClosing,
    };

    balanceByDate[dStr] = entry;
    timeline.push(entry);

    if (closing < 0) negativeDays.add(dStr);
    if (realClosing < 0) negativeDaysRealOnly.add(dStr);

    if (!lowestPoint || closing < lowestPoint.closing) {
      lowestPoint = { dateStr: dStr, closing };
    }
    if (!lowestRealPoint || realClosing < lowestRealPoint.closing) {
      lowestRealPoint = { dateStr: dStr, closing: realClosing };
    }
    if (!peakPoint || closing > peakPoint.closing) {
      peakPoint = { dateStr: dStr, closing };
    }
    if (!peakRealPoint || realClosing > peakRealPoint.closing) {
      peakRealPoint = { dateStr: dStr, closing: realClosing };
    }
  });

  return {
    balanceByDate,
    timeline,
    lowestPoint,
    lowestRealPoint,
    peakPoint,
    peakRealPoint,
    negativeDays,
    negativeDaysRealOnly,
    openingBalance,
    openingBalanceRealOnly,
    endingBalance: running,
    endingBalanceRealOnly: runningReal,
    priorBacklogNet,
    priorBacklogRealNet,
    totalIncomesInMonth,
    totalRealIncomesInMonth,
    totalSimulatedIncomesInMonth,
    totalCashExpensesInMonth,
    totalRealCashExpensesInMonth,
    totalSimulatedCashExpensesInMonth,
    totalReserveExpensesInMonth,
  };
}

export interface UrgentItemsSummary {
  overdue: NormalizedPlannedItem[];
  dueToday: NormalizedPlannedItem[];
  dueNext3Days: NormalizedPlannedItem[];
  allUrgent: NormalizedPlannedItem[];
  overdueAmount: number;
  dueSoonAmount: number;
}

export function getUrgentPlannedItems(
  plannedItems: NormalizedPlannedItem[],
  todayStr: string,
  daysAhead = 3
): UrgentItemsSummary {
  const todayDate = new Date(todayStr + 'T12:00:00');
  const cutoffStr = format(addDays(todayDate, daysAhead), 'yyyy-MM-dd');

  const overdue: NormalizedPlannedItem[] = [];
  const dueToday: NormalizedPlannedItem[] = [];
  const dueNext3Days: NormalizedPlannedItem[] = [];

  plannedItems.forEach(item => {
    if (item.isProjectedRecurring || item.paymentStatus !== 'pending' || item.kind !== 'expense') {
      return;
    }
    if (item.dateStr < todayStr) {
      overdue.push(item);
    } else if (item.dateStr === todayStr) {
      dueToday.push(item);
    } else if (item.dateStr <= cutoffStr) {
      dueNext3Days.push(item);
    }
  });

  const overdueAmount = overdue.reduce((s, i) => s + i.amount, 0);
  const dueSoonAmount = [...dueToday, ...dueNext3Days].reduce((s, i) => s + i.amount, 0);

  return {
    overdue,
    dueToday,
    dueNext3Days,
    allUrgent: [...overdue, ...dueToday, ...dueNext3Days],
    overdueAmount,
    dueSoonAmount,
  };
}

export function isItemInstallment(item: NormalizedPlannedItem): boolean {
  if (isAutoRenewRecurring(item.rawTx) || item.isProjectedRecurring) return false;
  const total = Number(
    item.installmentTotal ||
      item.rawTx?.installment_total ||
      item.rawTx?.total_installments ||
      item.rawTx?.recurrence_installments ||
      0
  );
  if (total > 1) return true;
  return /\(\d+\/\d+\)/.test(item.description || '');
}

export function formatCurrencyBRL(val: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
}

export function formatShortCurrency(val: number, hideValues = false): string {
  if (hideValues) return '•••';
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 10000) {
    return `${sign}R$ ${(abs / 1000).toFixed(1).replace('.', ',')}k`;
  }
  const hasCents = Math.round(abs * 100) % 100 !== 0;
  return `${sign}R$ ${abs.toLocaleString('pt-BR', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  })}`;
}

export function exportMonthBillsCSV(
  items: NormalizedPlannedItem[],
  currentMonth: Date,
  cardLookup: Record<string, CreditCardConfig>
): void {
  const monthSlug = format(currentMonth, 'yyyy-MM');
  const headers = ['Data', 'Hora', 'Tipo', 'Status', 'Categoria', 'Descrição', 'Cartão', 'Origem', 'Valor (R$)'];

  const escapeCell = (v: string | number) => {
    const str = String(v ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = items.map(item => {
    const cardName = item.cardId ? (cardLookup[item.cardId]?.name || '') : '';
    const tipo = item.kind === 'income' ? 'Receita' : item.isCard ? 'Cartão' : 'Despesa';
    const status = item.isProjectedRecurring
      ? 'Simulação Recorrente'
      : item.paymentStatus === 'paid'
        ? item.kind === 'income'
          ? 'Recebida'
          : 'Quitada'
        : 'Provisionado';
    const origem = item.isReserveTx ? 'Reserva' : 'Caixa Livre';
    const cleanDesc = (item.description || '').replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim();
    const signedAmount = (item.kind === 'income' ? item.amount : -item.amount)
      .toFixed(2)
      .replace('.', ',');

    return [
      format(new Date(item.dateStr + 'T12:00:00'), 'dd/MM/yyyy'),
      item.timeStr || '',
      tipo,
      status,
      item.category,
      cleanDesc,
      cardName,
      origem,
      signedAmount,
    ]
      .map(escapeCell)
      .join(';');
  });

  const csvContent = '\uFEFF' + [headers.map(escapeCell).join(';'), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `calendario-contas-${monthSlug}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildMonthSummaryText(
  items: NormalizedPlannedItem[],
  currentMonth: Date,
  summary: {
    incomesPending: number;
    incomesPaid: number;
    totalPending: number;
    totalPaid: number;
    cardsPending: number;
    billsPending: number;
    projectedBalanceAfterMonth: number;
  },
  cardLookup: Record<string, CreditCardConfig>
): string {
  const monthLabel = format(currentMonth, "MMMM 'de' yyyy", { locale: ptBR });
  const lines: string[] = [
    `📅 Resumo Financeiro — ${monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}`,
    '',
    `• A pagar no mês: ${formatCurrencyBRL(summary.totalPending)} (Cartões: ${formatCurrencyBRL(summary.cardsPending)} | Contas: ${formatCurrencyBRL(summary.billsPending)})`,
    `• Já quitado no mês: ${formatCurrencyBRL(summary.totalPaid)}`,
    `• Receitas previstas pendentes: ${formatCurrencyBRL(summary.incomesPending)}`,
    `• Saldo final projetado: ${formatCurrencyBRL(summary.projectedBalanceAfterMonth)}`,
  ];

  const pendingExpenses = items.filter(i => i.kind === 'expense' && i.paymentStatus === 'pending');
  if (pendingExpenses.length > 0) {
    lines.push('', `⏳ Contas e Faturas Pendentes (${pendingExpenses.length}):`);
    pendingExpenses.slice(0, 25).forEach(item => {
      const cardName = item.cardId ? cardLookup[item.cardId]?.name : null;
      const cleanDesc = (item.description || item.category)
        .replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '')
        .trim();
      const d = format(new Date(item.dateStr + 'T12:00:00'), 'dd/MM');
      const time = item.timeStr ? ` ${item.timeStr}` : '';
      lines.push(
        `- ${d}${time} · ${cleanDesc}${cardName ? ` (${cardName})` : ''}: ${formatCurrencyBRL(item.amount)}`
      );
    });
    if (pendingExpenses.length > 25) {
      lines.push(`... e mais ${pendingExpenses.length - 25} item(ns).`);
    }
  }

  return lines.join('\n');
}
