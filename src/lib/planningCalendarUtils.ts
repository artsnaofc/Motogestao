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
}

export interface DailyCashflowProjection {
  balanceByDate: Record<string, DailyCashflowDay>;
  timeline: DailyCashflowDay[];
  lowestPoint: { dateStr: string; closing: number } | null;
  negativeDays: Set<string>;
  openingBalance: number;
  endingBalance: number;
  priorBacklogNet: number;
}

/**
 * Projects cumulative Caixa Livre (bancaLivre) day-by-day across `currentMonth`.
 * - Reserve-funded pending expenses (`isReserveTx`) do not reduce Caixa Livre.
 * - Any real pending cash items prior to `currentMonth` adjust `openingBalance` when viewing the current or future months.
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

  const dailyDeltas: Record<
    string,
    { incomes: number; cashExpenses: number; reserveExpenses: number }
  > = {};

  items.forEach(item => {
    if (item.paymentStatus !== 'pending') return;

    if (item.dateStr < monthStartStr) {
      // Include prior pending backlog only if viewing current or future month
      if (monthStartStr >= todayMonthStartStr) {
        if (!item.isProjectedRecurring || item.dateStr >= todayStr) {
          if (item.kind === 'income') {
            priorBacklogNet += item.amount;
          } else if (!item.isReserveTx) {
            priorBacklogNet -= item.amount;
          }
        }
      }
      return;
    }

    if (item.dateStr > monthEndStr) return;

    if (!dailyDeltas[item.dateStr]) {
      dailyDeltas[item.dateStr] = { incomes: 0, cashExpenses: 0, reserveExpenses: 0 };
    }
    if (item.kind === 'income') {
      dailyDeltas[item.dateStr].incomes += item.amount;
    } else if (item.isReserveTx) {
      dailyDeltas[item.dateStr].reserveExpenses += item.amount;
    } else {
      dailyDeltas[item.dateStr].cashExpenses += item.amount;
    }
  });

  const openingBalance = bancaLivre + priorBacklogNet;
  let running = openingBalance;

  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const balanceByDate: Record<string, DailyCashflowDay> = {};
  const timeline: DailyCashflowDay[] = [];
  const negativeDays = new Set<string>();
  let lowestPoint: { dateStr: string; closing: number } | null = null;

  daysInMonth.forEach(dayDate => {
    const dStr = format(dayDate, 'yyyy-MM-dd');
    const delta = dailyDeltas[dStr] || { incomes: 0, cashExpenses: 0, reserveExpenses: 0 };
    const opening = running;
    const closing = opening + delta.incomes - delta.cashExpenses;
    running = closing;

    const entry: DailyCashflowDay = {
      dateStr: dStr,
      day: dayDate.getDate(),
      opening,
      incomes: delta.incomes,
      cashExpenses: delta.cashExpenses,
      reserveExpenses: delta.reserveExpenses,
      closing,
    };

    balanceByDate[dStr] = entry;
    timeline.push(entry);

    if (closing < 0) {
      negativeDays.add(dStr);
    }
    if (!lowestPoint || closing < lowestPoint.closing) {
      lowestPoint = { dateStr: dStr, closing };
    }
  });

  return {
    balanceByDate,
    timeline,
    lowestPoint,
    negativeDays,
    openingBalance,
    endingBalance: running,
    priorBacklogNet,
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
      ? 'Provisão Recorrente'
      : item.paymentStatus === 'paid'
        ? item.kind === 'income'
          ? 'Recebida'
          : 'Quitada'
        : 'Pendente';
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
