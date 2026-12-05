import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subYears,
} from 'date-fns';
import { Reserve, ReserveTransaction, Transaction } from '../types';
import {
  BudgetPeriod,
  CategoryBudgetRule,
  ExpenseBudgetsMap,
  GLOBAL_EXPENSE_BUDGET_KEY,
} from './planningStorage';
import { parseLocalDate } from './recurrenceUtils';
import { getTodayLocalDateStr } from './utils';

export type BudgetSeverity = 'ok' | 'warning' | 'exceeded';

export interface ExpenseWindowBoundsInfo {
  dayStr: string;
  weekStartStr: string;
  weekEndStr: string;
  monthKey: string;
  monthStartStr: string;
  monthEndStr: string;
  isCustomWeekRange?: boolean;
}

export interface ComputeExpenseWindowOptions {
  referenceDateStr?: string;
  weekStartStr?: string;
  weekEndStr?: string;
  dayStartStr?: string;
  dayEndStr?: string;
  monthStartStr?: string;
  monthEndStr?: string;
  isCustomWeekRange?: boolean;
  includeIgnored?: boolean;
  reserves?: Reserve[];
}

export interface BudgetPeriodStatus {
  category: string;
  period: BudgetPeriod;
  label: string;
  shortLabel: string;
  rangeLabel?: string;
  limit: number;
  spent: number;
  pending: number;
  remaining: number;
  pct: number;
  severity: BudgetSeverity;
}

export interface ExpenseWindowTotals {
  daily: Record<string, number>;
  weekly: Record<string, number>;
  monthly: Record<string, number>;
  dailyPending: Record<string, number>;
  weeklyPending: Record<string, number>;
  monthlyPending: Record<string, number>;
  totalDaily: number;
  totalWeekly: number;
  totalMonthly: number;
  totalDailyPending: number;
  totalWeeklyPending: number;
  totalMonthlyPending: number;
  bounds: ExpenseWindowBoundsInfo;
}

export interface SimulatedBudgetPeriodImpact extends BudgetPeriodStatus {
  addedAmount: number;
  projectedSpent: number;
  projectedRemaining: number;
  projectedPct: number;
  projectedSeverity: BudgetSeverity;
  scope: 'category' | 'global';
}

export const BUDGET_PERIOD_LABELS: Record<BudgetPeriod, { label: string; shortLabel: string; rangeText: string }> = {
  daily: { label: 'Diário', shortLabel: 'Dia', rangeText: 'Hoje' },
  weekly: { label: 'Semanal', shortLabel: 'Sem', rangeText: 'Semana' },
  monthly: { label: 'Mensal', shortLabel: 'Mês', rangeText: 'Mês' },
};

function normalizeCategoryName(cat?: string | null): string {
  return String(cat || '').trim();
}

function normalizeCategoryKey(cat?: string | null): string {
  return normalizeCategoryName(cat).toLowerCase();
}

export function getCategoryRecordAmount(record: Record<string, number>, category: string): number {
  if (!record || !category) return 0;
  if (typeof record[category] === 'number') return record[category];
  const targetNorm = normalizeCategoryKey(category);
  if (!targetNorm) return 0;
  let sum = 0;
  for (const [k, v] of Object.entries(record)) {
    if (normalizeCategoryKey(k) === targetNorm) {
      sum += Number(v) || 0;
    }
  }
  return sum;
}

function isIgnoredNonExpenseCategory(cat?: string | null): boolean {
  const norm = normalizeCategoryKey(cat);
  return (
    norm === 'aporte reserva' ||
    norm === 'resgate reserva' ||
    norm === 'resgate de reserva' ||
    norm === 'resgate' ||
    norm === 'compra de investimentos' ||
    norm === 'investimentos' ||
    norm === 'investimento' ||
    norm === 'investimento na carteira' ||
    norm === 'transferência p/ caixa' ||
    norm === 'transferencia p/ caixa' ||
    norm === 'transferência para o caixa' ||
    norm === 'transferencia para o caixa'
  );
}

function isAssetPurchaseReserveTx(rt: any): boolean {
  const cat = normalizeCategoryKey(rt?.category);
  const desc = String(rt?.description || '').toLowerCase().trim();
  return Boolean(
    rt?.linked_investment_id ||
      rt?.originalCategory === 'Investimentos' ||
      cat === 'investimentos' ||
      cat === 'investimento' ||
      cat === 'investimento na carteira' ||
      desc.includes('investiment') ||
      desc.includes('compra de ativo') ||
      desc.includes('compra ativo')
  );
}

function isTransferToCashReserveTx(rt: any): boolean {
  const cat = normalizeCategoryKey(rt?.category);
  const desc = String(rt?.description || '').toLowerCase().trim();
  if (
    cat === 'resgate' ||
    cat === 'resgate reserva' ||
    cat === 'resgate de reserva' ||
    cat === 'transferência p/ caixa' ||
    cat === 'transferencia p/ caixa' ||
    cat === 'transferência para o caixa' ||
    cat === 'transferencia para o caixa'
  ) {
    return true;
  }
  if (
    desc.includes('transferência para o caixa') ||
    desc.includes('transferencia para o caixa') ||
    desc.includes('p/ o caixa') ||
    desc.includes('para o caixa')
  ) {
    return true;
  }
  return false;
}

export function formatShortDateBR(dateStr?: string | null): string {
  if (!dateStr) return '--/--';
  const clean = String(dateStr).split('T')[0];
  const parts = clean.split('-');
  if (parts.length !== 3) return clean;
  return `${parts[2]}/${parts[1]}`;
}

export function formatBudgetRangeLabel(period: BudgetPeriod, bounds?: ExpenseWindowBoundsInfo): string {
  if (!bounds) return BUDGET_PERIOD_LABELS[period].rangeText;
  if (period === 'daily') {
    const todayStr = getTodayLocalDateStr();
    return bounds.dayStr === todayStr ? `Hoje (${formatShortDateBR(bounds.dayStr)})` : formatShortDateBR(bounds.dayStr);
  }
  if (period === 'weekly') {
    return `${formatShortDateBR(bounds.weekStartStr)}–${formatShortDateBR(bounds.weekEndStr)}`;
  }
  const [y, m] = bounds.monthKey.split('-');
  return y && m ? `${m}/${y}` : bounds.monthKey;
}

export function getPeriodWindowBounds(
  referenceOrOptions?: string | ComputeExpenseWindowOptions
): ExpenseWindowBoundsInfo {
  const opts: ComputeExpenseWindowOptions =
    typeof referenceOrOptions === 'string'
      ? { referenceDateStr: referenceOrOptions }
      : (referenceOrOptions || {});

  const dayStr = ((opts.dayStartStr || opts.referenceDateStr || getTodayLocalDateStr()) as string).split('T')[0];
  const refDate = parseLocalDate(dayStr);

  const weekStartStr = (
    opts.weekStartStr || format(startOfWeek(refDate, { weekStartsOn: 1 }), 'yyyy-MM-dd')
  ).split('T')[0];
  const weekEndStr = (
    opts.weekEndStr || format(endOfWeek(refDate, { weekStartsOn: 1 }), 'yyyy-MM-dd')
  ).split('T')[0];

  const monthStartStr = (
    opts.monthStartStr || format(startOfMonth(refDate), 'yyyy-MM-dd')
  ).split('T')[0];
  const monthEndStr = (
    opts.monthEndStr || format(endOfMonth(refDate), 'yyyy-MM-dd')
  ).split('T')[0];
  const monthKey = monthStartStr.slice(0, 7);

  return {
    dayStr,
    weekStartStr: weekStartStr <= weekEndStr ? weekStartStr : weekEndStr,
    weekEndStr: weekStartStr <= weekEndStr ? weekEndStr : weekStartStr,
    monthKey,
    monthStartStr: monthStartStr <= monthEndStr ? monthStartStr : monthEndStr,
    monthEndStr: monthStartStr <= monthEndStr ? monthEndStr : monthStartStr,
    isCustomWeekRange: Boolean(opts.isCustomWeekRange),
  };
}

/**
 * Resolve o intervalo exato (diário, semanal e mensal) para os tetos com base no período selecionado no filtro global.
 */
export function resolveBudgetWindowOptionsForPeriod(
  globalPeriod: string,
  customDateRange?: { start?: string; end?: string } | null,
  extra?: { includeIgnored?: boolean; reserves?: Reserve[] }
): ComputeExpenseWindowOptions {
  const todayStr = getTodayLocalDateStr();
  const todayDate = parseLocalDate(todayStr);

  const baseExtra = {
    includeIgnored: Boolean(extra?.includeIgnored),
    reserves: extra?.reserves,
  };

  if (globalPeriod === 'yesterday') {
    const yStr = format(subDays(todayDate, 1), 'yyyy-MM-dd');
    return { ...baseExtra, referenceDateStr: yStr };
  }

  if (globalPeriod === 'week') {
    const wStart = format(startOfWeek(todayDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const wEnd = format(endOfWeek(todayDate, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    return {
      ...baseExtra,
      referenceDateStr: todayStr,
      weekStartStr: wStart,
      weekEndStr: wEnd,
      isCustomWeekRange: false,
    };
  }

  if (globalPeriod === 'last7Days') {
    const wStart = format(subDays(todayDate, 6), 'yyyy-MM-dd');
    return {
      ...baseExtra,
      referenceDateStr: todayStr,
      weekStartStr: wStart,
      weekEndStr: todayStr,
      isCustomWeekRange: true,
    };
  }

  if (globalPeriod === 'lastMonth' || globalPeriod === 'last_month') {
    const lastM = subMonths(todayDate, 1);
    const mStart = format(startOfMonth(lastM), 'yyyy-MM-dd');
    const mEnd = format(endOfMonth(lastM), 'yyyy-MM-dd');
    return {
      ...baseExtra,
      referenceDateStr: mEnd,
      monthStartStr: mStart,
      monthEndStr: mEnd,
    };
  }

  if (globalPeriod === 'nextMonth' || globalPeriod === 'next_month') {
    const nextM = addMonths(todayDate, 1);
    const mStart = format(startOfMonth(nextM), 'yyyy-MM-dd');
    const mEnd = format(endOfMonth(nextM), 'yyyy-MM-dd');
    return {
      ...baseExtra,
      referenceDateStr: mStart,
      monthStartStr: mStart,
      monthEndStr: mEnd,
    };
  }

  if (globalPeriod === 'lastYear') {
    const lastY = subYears(todayDate, 1);
    const endYStr = format(endOfYear(lastY), 'yyyy-MM-dd');
    return {
      ...baseExtra,
      referenceDateStr: endYStr,
    };
  }

  if (globalPeriod === 'future') {
    const tomorrowStr = format(addDays(todayDate, 1), 'yyyy-MM-dd');
    return {
      ...baseExtra,
      referenceDateStr: tomorrowStr,
    };
  }

  if (globalPeriod === 'custom' && customDateRange?.start && customDateRange?.end) {
    const rawS = customDateRange.start.split('T')[0];
    const rawE = customDateRange.end.split('T')[0];
    if (rawS && rawE) {
      const sStr = rawS <= rawE ? rawS : rawE;
      const eStr = rawS <= rawE ? rawE : rawS;
      const sDate = parseLocalDate(sStr);
      const eDate = parseLocalDate(eStr);
      const spanDays = differenceInCalendarDays(eDate, sDate) + 1;
      const containsToday = todayStr >= sStr && todayStr <= eStr;
      const refStr = spanDays === 1 ? sStr : containsToday ? todayStr : eStr;

      if (spanDays >= 2 && spanDays <= 7) {
        return {
          ...baseExtra,
          referenceDateStr: refStr,
          weekStartStr: sStr,
          weekEndStr: eStr,
          isCustomWeekRange: true,
        };
      }

      return {
        ...baseExtra,
        referenceDateStr: refStr,
      };
    }
  }

  // today, month, last30Days, last90Days, last3Months, thisYear, next30Days, all
  return {
    ...baseExtra,
    referenceDateStr: todayStr,
  };
}

export function computeExpenseWindowTotals(
  transactions: Transaction[] = [],
  reserveTransactions: ReserveTransaction[] = [],
  referenceOrOptions?: string | ComputeExpenseWindowOptions
): ExpenseWindowTotals {
  const opts: ComputeExpenseWindowOptions =
    typeof referenceOrOptions === 'string'
      ? { referenceDateStr: referenceOrOptions }
      : (referenceOrOptions || {});

  const bounds = getPeriodWindowBounds(opts);
  const { dayStr, weekStartStr, weekEndStr, monthStartStr, monthEndStr } = bounds;
  const dayEndStr = (opts.dayEndStr || dayStr).split('T')[0];
  const dayStartStr = (opts.dayStartStr || dayStr).split('T')[0];
  const includeIgnored = Boolean(opts.includeIgnored);

  const reserveMap = new Map<string, Reserve>();
  (opts.reserves || []).forEach(r => {
    if (r?.id) reserveMap.set(r.id, r);
  });

  const daily: Record<string, number> = {};
  const weekly: Record<string, number> = {};
  const monthly: Record<string, number> = {};
  const dailyPending: Record<string, number> = {};
  const weeklyPending: Record<string, number> = {};
  const monthlyPending: Record<string, number> = {};

  // Preserves first seen original casing per normalized key so categories merge consistently
  const canonicalCategoryByNorm = new Map<string, string>();
  const resolveCanonicalCategory = (rawCat: string): string => {
    const trimmed = normalizeCategoryName(rawCat) || 'Outros';
    const norm = trimmed.toLowerCase();
    const existing = canonicalCategoryByNorm.get(norm);
    if (existing) return existing;
    canonicalCategoryByNorm.set(norm, trimmed);
    return trimmed;
  };

  let totalDaily = 0;
  let totalWeekly = 0;
  let totalMonthly = 0;
  let totalDailyPending = 0;
  let totalWeeklyPending = 0;
  let totalMonthlyPending = 0;

  const accumulate = (rawCat: string, dateVal: string, amount: number, isPending: boolean) => {
    if (!dateVal || !isFinite(amount) || amount <= 0) return;
    const cat = resolveCanonicalCategory(rawCat);
    const isDay = dateVal >= dayStartStr && dateVal <= dayEndStr;
    const isWeek = dateVal >= weekStartStr && dateVal <= weekEndStr;
    const isMonth = dateVal >= monthStartStr && dateVal <= monthEndStr;

    if (isPending) {
      if (isDay) {
        dailyPending[cat] = (dailyPending[cat] || 0) + amount;
        totalDailyPending += amount;
      }
      if (isWeek) {
        weeklyPending[cat] = (weeklyPending[cat] || 0) + amount;
        totalWeeklyPending += amount;
      }
      if (isMonth) {
        monthlyPending[cat] = (monthlyPending[cat] || 0) + amount;
        totalMonthlyPending += amount;
      }
    } else {
      if (isDay) {
        daily[cat] = (daily[cat] || 0) + amount;
        totalDaily += amount;
      }
      if (isWeek) {
        weekly[cat] = (weekly[cat] || 0) + amount;
        totalWeekly += amount;
      }
      if (isMonth) {
        monthly[cat] = (monthly[cat] || 0) + amount;
        totalMonthly += amount;
      }
    }
  };

  const txIdSet = new Set<string>();

  (transactions || []).forEach(t => {
    if (t?.id) txIdSet.add(t.id);
    if (t.type !== 'expense') return;
    if ((t as any).is_investment_tx || (t as any).isInvestmentTx) return;
    if (!includeIgnored && Boolean((t as any).ignore_in_charts)) return;
    if (isIgnoredNonExpenseCategory(t.category)) return;
    const isPending = t.payment_status === 'pending';
    const effectiveDate = isPending
      ? (t.due_date || t.date || '').split('T')[0]
      : (t.payment_date || t.date || '').split('T')[0];
    const cat = normalizeCategoryName(t.category) || 'Outros';
    accumulate(cat, effectiveDate, Number(t.amount) || 0, isPending);
  });

  (reserveTransactions || []).forEach(rt => {
    if (rt.type !== 'utilizacao') return;
    if (!includeIgnored && Boolean(rt.ignore_in_charts)) return;
    if (rt.transaction_id && txIdSet.has(rt.transaction_id)) return;
    if (isAssetPurchaseReserveTx(rt)) return;
    if (isTransferToCashReserveTx(rt)) return;

    const matchedRes = rt.reserve_id ? reserveMap.get(rt.reserve_id) : undefined;
    const rawCat = normalizeCategoryName(rt.category);
    const resolvedCat = rawCat || normalizeCategoryName(matchedRes?.default_use_category);
    const catNorm = resolvedCat.toLowerCase();

    if (!catNorm || isIgnoredNonExpenseCategory(resolvedCat) || catNorm === 'outros') {
      return;
    }

    const isPending = rt.payment_status === 'pending';
    const effectiveDate = isPending
      ? (rt.due_date || rt.date || '').split('T')[0]
      : (rt.payment_date || rt.date || '').split('T')[0];
    accumulate(resolvedCat, effectiveDate, Number(rt.amount) || 0, isPending);
  });

  return {
    daily,
    weekly,
    monthly,
    dailyPending,
    weeklyPending,
    monthlyPending,
    totalDaily,
    totalWeekly,
    totalMonthly,
    totalDailyPending,
    totalWeeklyPending,
    totalMonthlyPending,
    bounds,
  };
}

export function getBudgetSeverity(pct: number): BudgetSeverity {
  if (pct >= 100) return 'exceeded';
  if (pct >= 80) return 'warning';
  return 'ok';
}

export function buildPeriodStatus(
  category: string,
  period: BudgetPeriod,
  limit: number,
  spent: number,
  pending = 0,
  bounds?: ExpenseWindowBoundsInfo
): BudgetPeriodStatus {
  const safeLimit = Math.max(0, limit);
  const safeSpent = Math.max(0, spent);
  const pct = safeLimit > 0 ? (safeSpent / safeLimit) * 100 : 0;
  const remaining = safeLimit - safeSpent;
  return {
    category,
    period,
    label: BUDGET_PERIOD_LABELS[period].label,
    shortLabel: BUDGET_PERIOD_LABELS[period].shortLabel,
    rangeLabel: formatBudgetRangeLabel(period, bounds),
    limit: safeLimit,
    spent: safeSpent,
    pending: Math.max(0, pending),
    remaining,
    pct,
    severity: getBudgetSeverity(pct),
  };
}

export function getCategoryBudgetStatuses(
  category: string,
  budgets: ExpenseBudgetsMap,
  totals: ExpenseWindowTotals
): BudgetPeriodStatus[] {
  let rule: CategoryBudgetRule | undefined = budgets[category];
  if (!rule && category) {
    const targetNorm = normalizeCategoryKey(category);
    const matchedKey = Object.keys(budgets || {}).find(k => normalizeCategoryKey(k) === targetNorm);
    if (matchedKey) rule = budgets[matchedKey];
  }
  if (!rule) return [];

  const isGlobal = category === GLOBAL_EXPENSE_BUDGET_KEY;
  const periods: BudgetPeriod[] = ['daily', 'weekly', 'monthly'];
  const list: BudgetPeriodStatus[] = [];

  periods.forEach(period => {
    const limit = rule![period];
    if (!limit || limit <= 0) return;

    const spent = isGlobal
      ? period === 'daily'
        ? totals.totalDaily
        : period === 'weekly'
          ? totals.totalWeekly
          : totals.totalMonthly
      : period === 'daily'
        ? getCategoryRecordAmount(totals.daily, category)
        : period === 'weekly'
          ? getCategoryRecordAmount(totals.weekly, category)
          : getCategoryRecordAmount(totals.monthly, category);

    const pending = isGlobal
      ? period === 'daily'
        ? totals.totalDailyPending
        : period === 'weekly'
          ? totals.totalWeeklyPending
          : totals.totalMonthlyPending
      : period === 'daily'
        ? getCategoryRecordAmount(totals.dailyPending, category)
        : period === 'weekly'
          ? getCategoryRecordAmount(totals.weeklyPending, category)
          : getCategoryRecordAmount(totals.monthlyPending, category);

    list.push(buildPeriodStatus(category, period, limit, spent, pending, totals.bounds));
  });

  return list;
}

export function getMostCriticalBudgetStatus(statuses: BudgetPeriodStatus[]): BudgetPeriodStatus | null {
  if (!statuses || statuses.length === 0) return null;
  return [...statuses].sort((a, b) => b.pct - a.pct)[0];
}

export function getAllConfiguredBudgetStatuses(
  budgets: ExpenseBudgetsMap,
  totals: ExpenseWindowTotals
): {
  globalStatuses: BudgetPeriodStatus[];
  categoryEntries: Array<{
    category: string;
    statuses: BudgetPeriodStatus[];
    mostCritical: BudgetPeriodStatus;
  }>;
  alertCount: number;
  exceededCount: number;
} {
  const globalStatuses = getCategoryBudgetStatuses(GLOBAL_EXPENSE_BUDGET_KEY, budgets, totals);
  const categoryEntries: Array<{
    category: string;
    statuses: BudgetPeriodStatus[];
    mostCritical: BudgetPeriodStatus;
  }> = [];

  Object.keys(budgets || {}).forEach(cat => {
    if (cat === GLOBAL_EXPENSE_BUDGET_KEY) return;
    const statuses = getCategoryBudgetStatuses(cat, budgets, totals);
    const mostCritical = getMostCriticalBudgetStatus(statuses);
    if (statuses.length > 0 && mostCritical) {
      categoryEntries.push({ category: cat, statuses, mostCritical });
    }
  });

  categoryEntries.sort((a, b) => b.mostCritical.pct - a.mostCritical.pct);

  const allStatuses = [...globalStatuses, ...categoryEntries.flatMap(e => e.statuses)];
  const alertCount = allStatuses.filter(s => s.severity === 'warning').length;
  const exceededCount = allStatuses.filter(s => s.severity === 'exceeded').length;

  return { globalStatuses, categoryEntries, alertCount, exceededCount };
}

export function simulateExpenseBudgetImpact(params: {
  category: string;
  extraAmount: number;
  dateStr?: string;
  isPending?: boolean;
  budgets: ExpenseBudgetsMap;
  transactions: Transaction[];
  reserveTransactions?: ReserveTransaction[];
  reserves?: Reserve[];
}): SimulatedBudgetPeriodImpact[] {
  const {
    category,
    extraAmount,
    dateStr,
    isPending = false,
    budgets,
    transactions,
    reserveTransactions = [],
    reserves,
  } = params;

  const refTotals = computeExpenseWindowTotals(transactions, reserveTransactions, {
    referenceDateStr: dateStr,
    reserves,
  });
  const results: SimulatedBudgetPeriodImpact[] = [];
  const safeExtra = isFinite(extraAmount) && extraAmount > 0 ? extraAmount : 0;

  const pushStatuses = (targetKey: string, scope: 'category' | 'global') => {
    const statuses = getCategoryBudgetStatuses(targetKey, budgets, refTotals);
    statuses.forEach(st => {
      const effectiveBefore = isPending ? st.spent + st.pending : st.spent;
      const projectedSpent = effectiveBefore + safeExtra;
      const projectedRemaining = st.limit - projectedSpent;
      const projectedPct = st.limit > 0 ? (projectedSpent / st.limit) * 100 : 0;
      results.push({
        ...st,
        addedAmount: safeExtra,
        projectedSpent,
        projectedRemaining,
        projectedPct,
        projectedSeverity: getBudgetSeverity(projectedPct),
        scope,
      });
    });
  };

  if (category) {
    pushStatuses(category, 'category');
  }
  pushStatuses(GLOBAL_EXPENSE_BUDGET_KEY, 'global');

  return results;
}

export function getBudgetSeverityStyles(severity: BudgetSeverity) {
  if (severity === 'exceeded') {
    return {
      bar: 'bg-rose-500',
      text: 'text-rose-600 dark:text-rose-400',
      badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
      surface: 'bg-rose-500/[0.06] border-rose-500/30',
      dot: 'bg-rose-500',
    };
  }
  if (severity === 'warning') {
    return {
      bar: 'bg-amber-500',
      text: 'text-amber-600 dark:text-amber-400',
      badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
      surface: 'bg-amber-500/[0.06] border-amber-500/30',
      dot: 'bg-amber-500',
    };
  }
  return {
    bar: 'bg-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
    badge: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    surface: 'bg-emerald-500/[0.05] border-emerald-500/25',
    dot: 'bg-emerald-500',
  };
}
