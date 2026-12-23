import { addMonths, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { NormalizedPlannedItem } from '@/types/planningCalendar';
import type { RecurrenceFrequency } from '@/types';
import {
  getFrequencyShortLabel,
  isAutoRenewRecurring,
  stripRecurrenceSuffix,
} from '@/lib/recurrenceUtils';
import { isItemInstallment } from '@/lib/planningCalendarUtils';

export type CardEntryPreset = 'spot' | 'installment' | 'subscription';
export type CardInvoiceTab = 'overview' | 'installments' | 'purchases' | 'subscriptions';
export type CardStatusFilter = 'all' | 'pending' | 'paid';
export type CardInstallmentFilter = 'active' | 'all' | 'completed';
export type CardInstallmentSort = 'next_due' | 'remaining_desc' | 'installment_desc' | 'name_asc';
export type CardPurchaseSort = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc' | 'name_asc';
export type CardItemKind = 'subscription' | 'installment' | 'spot';

export interface CardInstallmentPlan {
  id: string;
  recurrenceGroupId: string | null;
  title: string;
  category: string;
  items: NormalizedPlannedItem[];
  totalCount: number;
  recordedCount: number;
  paidCount: number;
  pendingCount: number;
  overdueCount: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  installmentAmount: number;
  progressPct: number;
  firstMonthKey: string;
  lastMonthKey: string;
  currentMonthItem: NormalizedPlannedItem | null;
  nextPendingItem: NormalizedPlannedItem | null;
  anchorItem: NormalizedPlannedItem;
  status: 'overdue' | 'active' | 'completed';
}

export interface CardSubscriptionGroup {
  id: string;
  recurrenceGroupId: string | null;
  title: string;
  category: string;
  frequency: RecurrenceFrequency;
  frequencyLabel: string;
  frequencyUnit: string;
  amount: number;
  monthlyEquivalent: number;
  annualEquivalent: number;
  anchorItem: NormalizedPlannedItem;
  nextPendingItem: NormalizedPlannedItem | null;
  nextProjectedItem: NormalizedPlannedItem | null;
  currentMonthItem: NormalizedPlannedItem | null;
  historyItems: NormalizedPlannedItem[];
  paidCount: number;
  pendingCount: number;
  totalPaidHistory: number;
  isOverdue: boolean;
}

export interface CardMonthPoint {
  monthDate: Date;
  monthKey: string;
  shortLabel: string;
  yearSuffix: string;
  total: number;
  pending: number;
  realPending: number;
  paid: number;
  count: number;
  isCurrent: boolean;
  isTodayMonth: boolean;
}

export interface CardXRayTotals {
  monthTotal: number;
  monthPending: number;
  monthRealPending: number;
  monthRealPendingCount: number;
  monthRealCount: number;
  monthPaid: number;
  monthProjectedTotal: number;
  monthOverdueCount: number;
  monthOverdueAmount: number;
  nextMonthTotal: number;
  committedAllFuture: number;
  spotMonthTotal: number;
  installmentsMonthTotal: number;
  subscriptionsMonthTotal: number;
  activeInstallmentsCount: number;
  completedInstallmentsCount: number;
  activeInstallmentsRemaining: number;
  activeSubscriptionsCount: number;
  subscriptionsMonthlyEquivalent: number;
  subscriptionsAnnualEquivalent: number;
}

export interface CardXRayData {
  monthKey: string;
  monthItems: NormalizedPlannedItem[];
  monthSpot: NormalizedPlannedItem[];
  monthInstallments: NormalizedPlannedItem[];
  monthSubscriptions: NormalizedPlannedItem[];
  allSpotReal: NormalizedPlannedItem[];
  installmentPlans: CardInstallmentPlan[];
  subscriptions: CardSubscriptionGroup[];
  timelineMonths: CardMonthPoint[];
  monthCategories: string[];
  allSpotCategories: string[];
  totals: CardXRayTotals;
}

export function cleanCardItemTitle(
  description?: string | null,
  category?: string | null,
  removeInstallmentSuffix = false
): string {
  const withoutCardTag = (description || '')
    .replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '')
    .trim();
  const cleaned = removeInstallmentSuffix
    ? stripRecurrenceSuffix(withoutCardTag)
    : withoutCardTag;
  return cleaned || category || 'Lançamento no cartão';
}

export function extractInstallmentNumbers(item: NormalizedPlannedItem): {
  num: number | null;
  total: number | null;
} {
  const raw = item.rawTx || {};
  let num = Number(
    item.installmentNumber ||
      raw.installment_number ||
      raw.installment_index ||
      raw.card_installment_index ||
      0
  );
  let total = Number(
    item.installmentTotal ||
      raw.installment_total ||
      raw.total_installments ||
      raw.recurrence_installments ||
      raw.card_installments ||
      0
  );

  if (!num || !total) {
    const match = (item.description || '').match(/\((\d+)\/(\d+)\)/);
    if (match) {
      if (!num) num = Number(match[1]);
      if (!total) total = Number(match[2]);
    }
  }

  return {
    num: num > 0 ? num : null,
    total: total > 0 ? total : null,
  };
}

export function classifyCardItem(item: NormalizedPlannedItem): CardItemKind {
  if (item.isProjectedRecurring || isAutoRenewRecurring(item.rawTx)) {
    return 'subscription';
  }
  if (isItemInstallment(item)) {
    return 'installment';
  }
  return 'spot';
}

export function toMonthlyEquivalent(amount: number, frequency?: RecurrenceFrequency): number {
  switch (frequency) {
    case 'daily':
      return amount * 30;
    case 'weekly':
      return amount * 4.33;
    case 'biweekly':
      return amount * 2.16;
    case 'bimonthly':
      return amount / 2;
    case 'quarterly':
      return amount / 3;
    case 'semiannual':
      return amount / 6;
    case 'yearly':
      return amount / 12;
    case 'monthly':
    default:
      return amount;
  }
}

export function getFrequencyUnitLabel(frequency?: RecurrenceFrequency): string {
  switch (frequency) {
    case 'daily':
      return '/dia';
    case 'weekly':
      return '/sem';
    case 'biweekly':
      return '/quinz';
    case 'bimonthly':
      return '/bim';
    case 'quarterly':
      return '/trim';
    case 'semiannual':
      return '/semestre';
    case 'yearly':
      return '/ano';
    case 'monthly':
    default:
      return '/mês';
  }
}

export function formatMonthKeyShort(monthKey: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthKey)) return monthKey;
  const [y, m] = monthKey.split('-').map(Number);
  const label = format(new Date(y, m - 1, 1, 12, 0, 0), 'MMM/yy', { locale: ptBR });
  return label.replace('.', '').replace(/^./, ch => ch.toUpperCase());
}

export function formatDateShort(dateStr: string, includeYear = false): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  return format(
    new Date(y, m - 1, d, 12, 0, 0),
    includeYear ? 'dd/MM/yy' : 'dd/MM',
    { locale: ptBR }
  );
}

export function isCardItemOverdue(item: NormalizedPlannedItem, todayStr: string): boolean {
  return !item.isProjectedRecurring && item.paymentStatus === 'pending' && item.dateStr < todayStr;
}

function sumAmounts(list: NormalizedPlannedItem[]): number {
  return list.reduce((acc, item) => acc + item.amount, 0);
}

export function buildCardXRayData(
  cardId: string,
  allItems: NormalizedPlannedItem[],
  currentMonth: Date,
  todayStr: string
): CardXRayData {
  const monthKey = format(currentMonth, 'yyyy-MM');
  const nextMonthKey = format(addMonths(currentMonth, 1), 'yyyy-MM');
  const todayMonthKey = todayStr.slice(0, 7);

  const cardItemsAll = allItems.filter(
    item => item.kind === 'expense' && item.cardId === cardId
  );

  const monthItems: NormalizedPlannedItem[] = [];
  const monthSpot: NormalizedPlannedItem[] = [];
  const monthInstallments: NormalizedPlannedItem[] = [];
  const monthSubscriptions: NormalizedPlannedItem[] = [];
  const allSpotReal: NormalizedPlannedItem[] = [];

  const installmentBuckets = new Map<
    string,
    { recurrenceGroupId: string | null; items: NormalizedPlannedItem[] }
  >();
  const subscriptionRealBuckets = new Map<
    string,
    { recurrenceGroupId: string | null; items: NormalizedPlannedItem[] }
  >();
  const subscriptionProjectedBuckets = new Map<string, NormalizedPlannedItem[]>();

  const monthAggMap = new Map<
    string,
    { total: number; pending: number; realPending: number; paid: number; count: number }
  >();

  let committedAllFuture = 0;
  let monthProjectedTotal = 0;
  let monthOverdueCount = 0;
  let monthOverdueAmount = 0;

  for (const item of cardItemsAll) {
    const isProjected = Boolean(item.isProjectedRecurring);
    const kind = classifyCardItem(item);

    // Aggregate per month for timeline & next month
    let bucket = monthAggMap.get(item.monthKey);
    if (!bucket) {
      bucket = { total: 0, pending: 0, realPending: 0, paid: 0, count: 0 };
      monthAggMap.set(item.monthKey, bucket);
    }
    bucket.total += item.amount;
    bucket.count += 1;
    if (item.paymentStatus === 'pending') {
      bucket.pending += item.amount;
      if (!isProjected) bucket.realPending += item.amount;
    } else {
      bucket.paid += item.amount;
    }

    if (!isProjected && item.paymentStatus === 'pending') {
      committedAllFuture += item.amount;
    }

    if (item.monthKey === monthKey) {
      monthItems.push(item);
      if (isProjected) monthProjectedTotal += item.amount;
      if (isCardItemOverdue(item, todayStr)) {
        monthOverdueCount += 1;
        monthOverdueAmount += item.amount;
      }
      if (kind === 'subscription') monthSubscriptions.push(item);
      else if (kind === 'installment') monthInstallments.push(item);
      else monthSpot.push(item);
    }

    if (isProjected) {
      const anchor = item.projectedFromItem;
      const key = item.recurrenceGroupId || anchor?.recurrenceGroupId || anchor?.id || item.id;
      const list = subscriptionProjectedBuckets.get(key) || [];
      list.push(item);
      subscriptionProjectedBuckets.set(key, list);
      continue;
    }

    if (kind === 'subscription') {
      const key = item.recurrenceGroupId || item.id;
      const existing = subscriptionRealBuckets.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        subscriptionRealBuckets.set(key, {
          recurrenceGroupId: item.recurrenceGroupId || null,
          items: [item],
        });
      }
    } else if (kind === 'installment') {
      const { total } = extractInstallmentNumbers(item);
      const baseTitle = cleanCardItemTitle(item.description, item.category, true);
      const key = item.recurrenceGroupId
        ? `grp_${item.recurrenceGroupId}`
        : `leg_${baseTitle.toLowerCase()}__${total || 0}`;
      const existing = installmentBuckets.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        installmentBuckets.set(key, {
          recurrenceGroupId: item.recurrenceGroupId || null,
          items: [item],
        });
      }
    } else {
      allSpotReal.push(item);
    }
  }

  // Build installment plans
  const installmentPlans: CardInstallmentPlan[] = [];
  let activeInstallmentsCount = 0;
  let completedInstallmentsCount = 0;
  let activeInstallmentsRemaining = 0;

  installmentBuckets.forEach(({ recurrenceGroupId, items: rawGroupItems }, key) => {
    const items = [...rawGroupItems].sort((a, b) => {
      const na = extractInstallmentNumbers(a).num || 0;
      const nb = extractInstallmentNumbers(b).num || 0;
      if (na > 0 && nb > 0 && na !== nb) return na - nb;
      return a.dateStr.localeCompare(b.dateStr);
    });

    let declaredTotal = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let overdueCount = 0;
    let totalAmount = 0;
    let paidAmount = 0;
    let remainingAmount = 0;
    let currentMonthItem: NormalizedPlannedItem | null = null;
    let nextPendingItem: NormalizedPlannedItem | null = null;

    for (const item of items) {
      const { total } = extractInstallmentNumbers(item);
      if (total && total > declaredTotal) declaredTotal = total;
      totalAmount += item.amount;
      if (item.monthKey === monthKey && !currentMonthItem) {
        currentMonthItem = item;
      }
      if (item.paymentStatus === 'paid') {
        paidCount += 1;
        paidAmount += item.amount;
      } else {
        pendingCount += 1;
        remainingAmount += item.amount;
        if (!nextPendingItem || item.dateStr < nextPendingItem.dateStr) {
          nextPendingItem = item;
        }
        if (isCardItemOverdue(item, todayStr)) {
          overdueCount += 1;
        }
      }
    }

    const recordedCount = items.length;
    const totalCount = Math.max(declaredTotal, recordedCount);
    const anchorItem = currentMonthItem || nextPendingItem || items[items.length - 1];
    const title = cleanCardItemTitle(anchorItem.description, anchorItem.category, true);
    const status: CardInstallmentPlan['status'] =
      pendingCount === 0 ? 'completed' : overdueCount > 0 ? 'overdue' : 'active';
    const progressPct =
      recordedCount > 0 ? Math.min(100, Math.round((paidCount / recordedCount) * 100)) : 0;

    if (status === 'completed') {
      completedInstallmentsCount += 1;
    } else {
      activeInstallmentsCount += 1;
      activeInstallmentsRemaining += remainingAmount;
    }

    const sortedByDate = [...items].sort((a, b) => a.dateStr.localeCompare(b.dateStr));

    installmentPlans.push({
      id: key,
      recurrenceGroupId,
      title,
      category: anchorItem.category || 'Cartão de Crédito',
      items,
      totalCount,
      recordedCount,
      paidCount,
      pendingCount,
      overdueCount,
      totalAmount,
      paidAmount,
      remainingAmount,
      installmentAmount: (nextPendingItem || currentMonthItem || anchorItem).amount,
      progressPct,
      firstMonthKey: sortedByDate[0].monthKey,
      lastMonthKey: sortedByDate[sortedByDate.length - 1].monthKey,
      currentMonthItem,
      nextPendingItem,
      anchorItem,
      status,
    });
  });

  installmentPlans.sort((a, b) => {
    const rank = (s: CardInstallmentPlan['status']) =>
      s === 'overdue' ? 0 : s === 'active' ? 1 : 2;
    if (rank(a.status) !== rank(b.status)) return rank(a.status) - rank(b.status);
    if (Boolean(a.currentMonthItem) !== Boolean(b.currentMonthItem)) {
      return a.currentMonthItem ? -1 : 1;
    }
    const da = a.nextPendingItem?.dateStr || a.items[a.items.length - 1]?.dateStr || '';
    const db = b.nextPendingItem?.dateStr || b.items[b.items.length - 1]?.dateStr || '';
    return da.localeCompare(db);
  });

  // Build subscriptions
  const subscriptions: CardSubscriptionGroup[] = [];
  let subscriptionsMonthlyEquivalent = 0;
  let subscriptionsAnnualEquivalent = 0;

  subscriptionRealBuckets.forEach(({ recurrenceGroupId, items: rawItems }, key) => {
    const historyItems = [...rawItems].sort((a, b) => b.dateStr.localeCompare(a.dateStr));
    const pendingAsc = [...rawItems]
      .filter(i => i.paymentStatus === 'pending')
      .sort((a, b) => a.dateStr.localeCompare(b.dateStr));
    const paidItems = rawItems.filter(i => i.paymentStatus === 'paid');

    const anchorItem = pendingAsc[pendingAsc.length - 1] || historyItems[0];
    const nextPendingItem = pendingAsc[0] || null;
    const projectedList = [...(subscriptionProjectedBuckets.get(key) || [])].sort((a, b) =>
      a.dateStr.localeCompare(b.dateStr)
    );
    const nextProjectedItem = projectedList[0] || null;

    const currentMonthItem =
      rawItems.find(i => i.monthKey === monthKey) ||
      projectedList.find(i => i.monthKey === monthKey) ||
      null;

    const frequency = (anchorItem.rawTx?.recurrence_frequency as RecurrenceFrequency) || 'monthly';
    const monthlyEquivalent = toMonthlyEquivalent(anchorItem.amount, frequency);
    const annualEquivalent = monthlyEquivalent * 12;
    subscriptionsMonthlyEquivalent += monthlyEquivalent;
    subscriptionsAnnualEquivalent += annualEquivalent;

    subscriptions.push({
      id: key,
      recurrenceGroupId,
      title: cleanCardItemTitle(anchorItem.description, anchorItem.category, true),
      category: anchorItem.category || 'Assinaturas',
      frequency,
      frequencyLabel: getFrequencyShortLabel(frequency),
      frequencyUnit: getFrequencyUnitLabel(frequency),
      amount: anchorItem.amount,
      monthlyEquivalent,
      annualEquivalent,
      anchorItem,
      nextPendingItem,
      nextProjectedItem,
      currentMonthItem,
      historyItems,
      paidCount: paidItems.length,
      pendingCount: pendingAsc.length,
      totalPaidHistory: sumAmounts(paidItems),
      isOverdue: Boolean(nextPendingItem && isCardItemOverdue(nextPendingItem, todayStr)),
    });
  });

  subscriptions.sort((a, b) => {
    if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
    const aHasCurrent = Boolean(a.currentMonthItem);
    const bHasCurrent = Boolean(b.currentMonthItem);
    if (aHasCurrent !== bHasCurrent) return aHasCurrent ? -1 : 1;
    if (b.monthlyEquivalent !== a.monthlyEquivalent) {
      return b.monthlyEquivalent - a.monthlyEquivalent;
    }
    return a.title.localeCompare(b.title, 'pt-BR');
  });

  // Sort spot items descending by date by default
  allSpotReal.sort((a, b) => b.dateStr.localeCompare(a.dateStr));

  // Build 6-month timeline (-1m to +4m)
  const timelineMonths: CardMonthPoint[] = [];
  for (let offset = -1; offset <= 4; offset++) {
    const mDate = addMonths(currentMonth, offset);
    const mKey = format(mDate, 'yyyy-MM');
    const agg = monthAggMap.get(mKey);
    const rawShort = format(mDate, 'MMM', { locale: ptBR }).replace('.', '');
    timelineMonths.push({
      monthDate: mDate,
      monthKey: mKey,
      shortLabel: rawShort.charAt(0).toUpperCase() + rawShort.slice(1),
      yearSuffix: format(mDate, 'yy'),
      total: agg?.total || 0,
      pending: agg?.pending || 0,
      realPending: agg?.realPending || 0,
      paid: agg?.paid || 0,
      count: agg?.count || 0,
      isCurrent: mKey === monthKey,
      isTodayMonth: mKey === todayMonthKey,
    });
  }

  const currentAgg = monthAggMap.get(monthKey);
  const nextAgg = monthAggMap.get(nextMonthKey);
  const monthRealPendingCount = monthItems.filter(
    i => !i.isProjectedRecurring && i.paymentStatus === 'pending'
  ).length;
  const monthRealCount = monthItems.filter(i => !i.isProjectedRecurring).length;

  const uniqueSorted = (vals: string[]) =>
    Array.from(new Set(vals.filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR'));

  return {
    monthKey,
    monthItems,
    monthSpot,
    monthInstallments,
    monthSubscriptions,
    allSpotReal,
    installmentPlans,
    subscriptions,
    timelineMonths,
    monthCategories: uniqueSorted(monthItems.map(i => i.category)),
    allSpotCategories: uniqueSorted(allSpotReal.map(i => i.category)),
    totals: {
      monthTotal: currentAgg?.total || 0,
      monthPending: currentAgg?.pending || 0,
      monthRealPending: currentAgg?.realPending || 0,
      monthRealPendingCount,
      monthRealCount,
      monthPaid: currentAgg?.paid || 0,
      monthProjectedTotal,
      monthOverdueCount,
      monthOverdueAmount,
      nextMonthTotal: nextAgg?.total || 0,
      committedAllFuture,
      spotMonthTotal: sumAmounts(monthSpot),
      installmentsMonthTotal: sumAmounts(monthInstallments),
      subscriptionsMonthTotal: sumAmounts(monthSubscriptions),
      activeInstallmentsCount,
      completedInstallmentsCount,
      activeInstallmentsRemaining,
      activeSubscriptionsCount: subscriptions.length,
      subscriptionsMonthlyEquivalent,
      subscriptionsAnnualEquivalent,
    },
  };
}
