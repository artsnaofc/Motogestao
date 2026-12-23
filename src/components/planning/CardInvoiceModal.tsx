import React, { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  CreditCard,
  Edit2,
  FastForward,
  Layers,
  PauseCircle,
  Plus,
  ReceiptText,
  Repeat,
  Search,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import { addMonths, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { CardInvoiceTarget, NormalizedPlannedItem } from '@/types/planningCalendar';
import { CreditCardConfig, getCardCycleStatus } from '@/lib/planningStorage';
import { formatShortCurrency } from '@/lib/planningCalendarUtils';
import {
  buildCardXRayData,
  type CardEntryPreset,
  type CardInstallmentFilter,
  type CardInstallmentPlan,
  type CardInstallmentSort,
  type CardInvoiceTab,
  type CardPurchaseSort,
  type CardStatusFilter,
  type CardSubscriptionGroup,
  cleanCardItemTitle,
  formatDateShort,
  formatMonthKeyShort,
} from './cardInvoiceUtils';
import { CardXRayItemRow } from './CardXRayItemRow';

interface CardInvoiceModalProps {
  card: CreditCardConfig | null;
  cards: CreditCardConfig[];
  hiddenBySubModal?: boolean;
  currentMonth: Date;
  todayStr: string;
  items: NormalizedPlannedItem[];
  hideValues?: boolean;
  formatCurrency: (val: number) => string;
  onClose: () => void;
  onSelectCard: (card: CreditCardConfig) => void;
  onChangeMonth: (nextMonth: Date) => void;
  onEditCard: (card: CreditCardConfig) => void;
  onAddEntry: (
    cardId: string,
    preset: CardEntryPreset,
    invoiceTarget: CardInvoiceTarget
  ) => void;
  onSettleInvoice: (card: CreditCardConfig) => void;
  onDuplicateInvoice: (card: CreditCardConfig) => void;
  onTogglePayItem: (item: NormalizedPlannedItem) => void;
  onRescheduleItem: (item: NormalizedPlannedItem) => void;
  onDuplicateItem: (item: NormalizedPlannedItem) => void;
  onEditItem: (item: NormalizedPlannedItem, initialScope?: 'single' | 'future' | 'all') => void;
  onDeleteItem: (item: NormalizedPlannedItem) => void;
  onSettleInstallmentItems: (items: NormalizedPlannedItem[], label: string) => void;
  onStopRecurringItem: (item: NormalizedPlannedItem) => Promise<void>;
}

const SELECT_BASE_CLASS =
  'h-8 rounded-lg border border-border bg-background px-2 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer max-w-full';

export function CardInvoiceModal({
  card,
  cards,
  hiddenBySubModal = false,
  currentMonth,
  todayStr,
  items,
  hideValues = false,
  formatCurrency,
  onClose,
  onSelectCard,
  onChangeMonth,
  onEditCard,
  onAddEntry,
  onSettleInvoice,
  onDuplicateInvoice,
  onTogglePayItem,
  onRescheduleItem,
  onDuplicateItem,
  onEditItem,
  onDeleteItem,
  onSettleInstallmentItems,
  onStopRecurringItem,
}: CardInvoiceModalProps) {
  const [activeTab, setActiveTab] = useState<CardInvoiceTab>('overview');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<CardStatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [installmentFilter, setInstallmentFilter] = useState<CardInstallmentFilter>('active');
  const [installmentSort, setInstallmentSort] = useState<CardInstallmentSort>('next_due');
  const [expandedPlanIds, setExpandedPlanIds] = useState<Record<string, boolean>>({});

  const [purchaseScope, setPurchaseScope] = useState<'month' | 'all'>('month');
  const [purchaseSort, setPurchaseSort] = useState<CardPurchaseSort>('date_desc');

  const [expandedSubIds, setExpandedSubIds] = useState<Record<string, boolean>>({});
  const [confirmStopSubId, setConfirmStopSubId] = useState<string | null>(null);
  const [stoppingSubId, setStoppingSubId] = useState<string | null>(null);

  const cardId = card?.id ?? null;

  useEffect(() => {
    setSearch('');
    setStatusFilter('all');
    setCategoryFilter('all');
    setExpandedPlanIds({});
    setExpandedSubIds({});
    setConfirmStopSubId(null);
    setStoppingSubId(null);
  }, [cardId]);

  const xray = useMemo(() => {
    if (!card) return null;
    return buildCardXRayData(card.id, items, currentMonth, todayStr);
  }, [card, items, currentMonth, todayStr]);

  const normalizedQuery = search.trim().toLowerCase();
  const hasActiveFilters =
    normalizedQuery.length > 0 || statusFilter !== 'all' || categoryFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setCategoryFilter('all');
  };

  const filterItem = (item: NormalizedPlannedItem) => {
    if (statusFilter === 'pending' && item.paymentStatus !== 'pending') return false;
    if (statusFilter === 'paid' && (item.isProjectedRecurring || item.paymentStatus !== 'paid')) {
      return false;
    }
    if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
    if (normalizedQuery) {
      const hay = `${cleanCardItemTitle(item.description, item.category)} ${item.category}`.toLowerCase();
      if (!hay.includes(normalizedQuery)) return false;
    }
    return true;
  };

  const filteredOverview = useMemo(() => {
    if (!xray) return null;
    const spot = xray.monthSpot.filter(filterItem);
    const installments = xray.monthInstallments.filter(filterItem);
    const subscriptions = xray.monthSubscriptions.filter(filterItem);
    return {
      spot,
      installments,
      subscriptions,
      spotTotal: spot.reduce((s, i) => s + i.amount, 0),
      installmentsTotal: installments.reduce((s, i) => s + i.amount, 0),
      subscriptionsTotal: subscriptions.reduce((s, i) => s + i.amount, 0),
      totalCount: spot.length + installments.length + subscriptions.length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [xray, normalizedQuery, statusFilter, categoryFilter]);

  const filteredPlans = useMemo(() => {
    if (!xray) return [];
    const list = xray.installmentPlans.filter(plan => {
      if (installmentFilter === 'active' && plan.status === 'completed') return false;
      if (installmentFilter === 'completed' && plan.status !== 'completed') return false;
      if (normalizedQuery) {
        const hay = `${plan.title} ${plan.category}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    });

    if (installmentSort === 'remaining_desc') {
      return [...list].sort((a, b) => b.remainingAmount - a.remainingAmount);
    }
    if (installmentSort === 'installment_desc') {
      return [...list].sort((a, b) => b.installmentAmount - a.installmentAmount);
    }
    if (installmentSort === 'name_asc') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
    }
    return list;
  }, [xray, installmentFilter, installmentSort, normalizedQuery]);

  const filteredPurchases = useMemo(() => {
    if (!xray) return [];
    const base = purchaseScope === 'month' ? xray.monthSpot : xray.allSpotReal;
    const list = base.filter(filterItem);
    return [...list].sort((a, b) => {
      switch (purchaseSort) {
        case 'date_asc':
          return a.dateStr.localeCompare(b.dateStr);
        case 'amount_desc':
          return b.amount - a.amount;
        case 'amount_asc':
          return a.amount - b.amount;
        case 'name_asc':
          return cleanCardItemTitle(a.description, a.category).localeCompare(
            cleanCardItemTitle(b.description, b.category),
            'pt-BR'
          );
        case 'date_desc':
        default:
          return b.dateStr.localeCompare(a.dateStr);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [xray, purchaseScope, purchaseSort, normalizedQuery, statusFilter, categoryFilter]);

  const purchaseStats = useMemo(() => {
    const total = filteredPurchases.reduce((s, i) => s + i.amount, 0);
    const pending = filteredPurchases
      .filter(i => i.paymentStatus === 'pending')
      .reduce((s, i) => s + i.amount, 0);
    const catTotals = new Map<string, number>();
    filteredPurchases.forEach(i => {
      const c = i.category || 'Outros';
      catTotals.set(c, (catTotals.get(c) || 0) + i.amount);
    });
    const topCategories = Array.from(catTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name, value]) => ({
        name,
        pct: total > 0 ? Math.round((value / total) * 100) : 0,
      }));
    return { total, pending, topCategories };
  }, [filteredPurchases]);

  const filteredSubscriptions = useMemo(() => {
    if (!xray) return [];
    if (!normalizedQuery) return xray.subscriptions;
    return xray.subscriptions.filter(sub => {
      const hay = `${sub.title} ${sub.category} ${sub.frequencyLabel}`.toLowerCase();
      return hay.includes(normalizedQuery);
    });
  }, [xray, normalizedQuery]);

  if (!card || !xray) return null;

  const { totals } = xray;
  const todayMonthKey = todayStr.slice(0, 7);
  const isTodayMonth = xray.monthKey === todayMonthKey;
  const defaultInvoiceTarget: CardInvoiceTarget = isTodayMonth ? 'auto' : 'viewed_month';

  const rawMonthTitle = format(currentMonth, "MMMM 'de' yyyy", { locale: ptBR });
  const monthTitle = rawMonthTitle.charAt(0).toUpperCase() + rawMonthTitle.slice(1);
  const shortMonthTitle = formatMonthKeyShort(xray.monthKey);
  const nextMonthShort = formatMonthKeyShort(format(addMonths(currentMonth, 1), 'yyyy-MM'));
  const cycle = getCardCycleStatus(card, todayStr);

  const paidPct =
    totals.monthTotal > 0
      ? Math.min(100, Math.round((totals.monthPaid / totals.monthTotal) * 100))
      : 0;

  const rawLimitPct =
    card.limit && card.limit > 0
      ? Math.round((totals.committedAllFuture / card.limit) * 100)
      : 0;
  const clampedLimitPct = Math.min(100, Math.max(0, rawLimitPct));
  const availableLimit =
    card.limit && card.limit > 0 ? Math.max(0, card.limit - totals.committedAllFuture) : 0;
  const limitStatusLabel =
    rawLimitPct > 100
      ? 'Limite excedido'
      : rawLimitPct > 85
        ? 'Uso crítico'
        : rawLimitPct >= 75
          ? 'Uso elevado'
          : null;
  const limitBarColor =
    rawLimitPct > 85 ? '#dc2626' : rawLimitPct >= 75 ? '#d97706' : card.color;

  const maxTimelineTotal = Math.max(1, ...xray.timelineMonths.map(m => m.total));

  const spotShare =
    totals.monthTotal > 0 ? (totals.spotMonthTotal / totals.monthTotal) * 100 : 0;
  const instShare =
    totals.monthTotal > 0 ? (totals.installmentsMonthTotal / totals.monthTotal) * 100 : 0;
  const subShare =
    totals.monthTotal > 0 ? (totals.subscriptionsMonthTotal / totals.monthTotal) * 100 : 0;

  const togglePlanExpanded = (id: string) => {
    setExpandedPlanIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleSubExpanded = (id: string) => {
    setExpandedSubIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleConfirmStopSubscription = async (sub: CardSubscriptionGroup) => {
    setStoppingSubId(sub.id);
    try {
      await onStopRecurringItem(sub.anchorItem);
      setConfirmStopSubId(null);
    } finally {
      setStoppingSubId(null);
    }
  };

  const availableCategories =
    activeTab === 'purchases' && purchaseScope === 'all'
      ? xray.allSpotCategories
      : xray.monthCategories;

  const tabs: Array<{ id: CardInvoiceTab; label: string; count: number }> = [
    { id: 'overview', label: 'Fatura', count: xray.monthItems.length },
    { id: 'installments', label: 'Parcelamentos', count: totals.activeInstallmentsCount },
    { id: 'purchases', label: 'Compras', count: xray.monthSpot.length },
    { id: 'subscriptions', label: 'Assinaturas', count: totals.activeSubscriptionsCount },
  ];

  const renderStatusSegmented = () => (
    <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5 shrink-0">
      {(
        [
          { id: 'all', label: 'Tudo' },
          { id: 'pending', label: 'Em aberto' },
          { id: 'paid', label: 'Quitados' },
        ] as const
      ).map(opt => (
        <button
          key={opt.id}
          type="button"
          onClick={() => setStatusFilter(opt.id)}
          className={`h-7 px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            statusFilter === opt.id
              ? 'bg-background text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );

  const renderOverviewSection = (
    title: string,
    icon: React.ReactNode,
    sectionItems: NormalizedPlannedItem[],
    sectionTotal: number,
    targetTab: CardInvoiceTab,
    viewAllLabel?: string
  ) => {
    if (sectionItems.length === 0) return null;
    return (
      <section className="space-y-1.5 min-w-0">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-border/70">
          <div className="flex items-center gap-1.5 text-xs font-bold text-foreground min-w-0">
            {icon}
            <span className="truncate">{title}</span>
            <span className="text-muted-foreground font-medium tabular-nums">
              ({sectionItems.length})
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {viewAllLabel && (
              <button
                type="button"
                onClick={() => setActiveTab(targetTab)}
                className="text-[11px] font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap"
              >
                {viewAllLabel}
              </button>
            )}
            <span className="font-mono tabular-nums text-xs font-extrabold text-foreground whitespace-nowrap">
              {formatCurrency(sectionTotal)}
            </span>
          </div>
        </div>

        <div className="divide-y divide-border/50">
          {sectionItems.map(item => (
            <CardXRayItemRow
              key={item.id}
              item={item}
              todayStr={todayStr}
              formatCurrency={formatCurrency}
              onTogglePay={onTogglePayItem}
              onEdit={target => onEditItem(target, 'single')}
              onReschedule={onRescheduleItem}
              onDuplicate={onDuplicateItem}
              onDelete={onDeleteItem}
            />
          ))}
        </div>
      </section>
    );
  };

  const renderInstallmentPlan = (plan: CardInstallmentPlan) => {
    const isExpanded = Boolean(expandedPlanIds[plan.id]);
    const isCompleted = plan.status === 'completed';
    const isOverdue = plan.status === 'overdue';
    const pendingItems = plan.items.filter(i => i.paymentStatus === 'pending');
    const canEditAll = Boolean(plan.recurrenceGroupId && plan.recordedCount > 1);
    const barColor = isCompleted ? '#10b981' : isOverdue ? '#dc2626' : card.color;
    const progressText =
      plan.recordedCount === plan.totalCount
        ? `${plan.paidCount}/${plan.totalCount} pagas`
        : `${plan.paidCount} paga(s) · ${plan.recordedCount} de ${plan.totalCount} lançadas`;

    return (
      <div
        key={plan.id}
        className="rounded-xl border border-border/70 bg-card/50 overflow-hidden min-w-0"
      >
        <div className="p-3 sm:p-3.5 space-y-2.5">
          {/* Header clickable to expand */}
          <button
            type="button"
            onClick={() => togglePlanExpanded(plan.id)}
            aria-expanded={isExpanded}
            className="w-full text-left flex flex-col sm:flex-row sm:items-start justify-between gap-2 cursor-pointer group min-w-0"
          >
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <span className="mt-0.5 text-muted-foreground group-hover:text-foreground shrink-0">
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </span>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-start justify-between gap-2 sm:block">
                  <p className="text-sm font-bold text-foreground leading-snug break-words min-w-0">
                    {plan.title}
                  </p>
                  <span className="sm:hidden font-mono tabular-nums text-sm font-extrabold text-foreground whitespace-nowrap shrink-0">
                    {formatCurrency(plan.installmentAmount)}
                    <span className="text-[10px] font-sans font-medium text-muted-foreground">
                      /mês
                    </span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground">
                  <span className="truncate max-w-[140px]">{plan.category}</span>
                  <span aria-hidden="true" className="opacity-50">·</span>
                  <span className="tabular-nums font-medium text-foreground/80">{progressText}</span>
                  <span aria-hidden="true" className="opacity-50">·</span>
                  <span className="tabular-nums">
                    {formatMonthKeyShort(plan.firstMonthKey)} – {formatMonthKeyShort(plan.lastMonthKey)}
                  </span>
                  <span aria-hidden="true" className="opacity-50">·</span>
                  <span
                    className={
                      isCompleted
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : isOverdue
                          ? 'text-rose-600 dark:text-rose-400 font-bold'
                          : 'text-amber-600 dark:text-amber-400 font-semibold'
                    }
                  >
                    {isCompleted
                      ? 'Quitado'
                      : isOverdue
                        ? `${plan.overdueCount} atrasada(s)`
                        : 'Em andamento'}
                  </span>
                </div>
              </div>
            </div>

            <div className="hidden sm:flex flex-col items-end shrink-0 text-right">
              <span className="font-mono tabular-nums text-sm font-extrabold text-foreground whitespace-nowrap">
                {formatCurrency(plan.installmentAmount)}
                <span className="text-[11px] font-sans font-medium text-muted-foreground">/mês</span>
              </span>
              <span className="text-[11px] font-mono tabular-nums text-muted-foreground whitespace-nowrap">
                {isCompleted
                  ? `Total ${formatCurrency(plan.totalAmount)}`
                  : `Falta ${formatCurrency(plan.remainingAmount)}`}
              </span>
            </div>
          </button>

          {/* Progress bar + mobile remaining line */}
          <div className="space-y-1 pl-0 sm:pl-6">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
              <span>
                Pago {formatCurrency(plan.paidAmount)} de {formatCurrency(plan.totalAmount)}
              </span>
              <span className="font-semibold text-foreground/80">
                {isCompleted ? '100%' : `Falta ${formatCurrency(plan.remainingAmount)} (${plan.progressPct}%)`}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${plan.progressPct}%`, backgroundColor: barColor }}
              />
            </div>
          </div>

          {/* Plan-level actions */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pl-0 sm:pl-6 pt-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {plan.nextPendingItem && (
                <button
                  type="button"
                  onClick={() => onTogglePayItem(plan.nextPendingItem!)}
                  className="h-7 px-2.5 rounded-lg border border-emerald-600/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Quitar próx.
                </button>
              )}
              {pendingItems.length > 1 && (
                <button
                  type="button"
                  onClick={() => onSettleInstallmentItems(pendingItems, plan.title)}
                  className="h-7 px-2.5 rounded-lg border border-border bg-background hover:bg-muted text-[11px] font-semibold text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FastForward className="w-3 h-3" />
                  Antecipar ({pendingItems.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => onEditItem(plan.anchorItem, canEditAll ? 'all' : 'single')}
                className="h-7 px-2.5 rounded-lg border border-border bg-background hover:bg-muted text-[11px] font-semibold text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Edit2 className="w-3 h-3" />
                {canEditAll ? 'Editar todas' : 'Editar'}
              </button>
              <button
                type="button"
                onClick={() => onDeleteItem(plan.anchorItem)}
                className="h-7 px-2 rounded-lg text-[11px] font-semibold text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                title="Excluir parcelamento"
              >
                <Trash2 className="w-3 h-3" />
                <span className="hidden sm:inline">Excluir</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => togglePlanExpanded(plan.id)}
              className="text-[11px] font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap ml-auto"
            >
              {isExpanded ? 'Ocultar parcelas' : `Ver ${plan.recordedCount} parcelas`}
            </button>
          </div>
        </div>

        {/* Expanded individual installments */}
        {isExpanded && (
          <div className="border-t border-border/60 bg-muted/20 divide-y divide-border/50">
            {plan.items.map(inst => (
              <CardXRayItemRow
                key={inst.id}
                item={inst}
                todayStr={todayStr}
                formatCurrency={formatCurrency}
                showMonthTag
                compact
                hideCategory
                stripInstallmentFromTitle
                isHighlightedMonth={inst.monthKey === xray.monthKey}
                onTogglePay={onTogglePayItem}
                onEdit={target => onEditItem(target, 'single')}
                onReschedule={onRescheduleItem}
                onDelete={onDeleteItem}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderSubscriptionRow = (sub: CardSubscriptionGroup) => {
    const isExpanded = Boolean(expandedSubIds[sub.id]);
    const isConfirmingStop = confirmStopSubId === sub.id;
    const isStopping = stoppingSubId === sub.id;
    const nextItem = sub.nextPendingItem || sub.nextProjectedItem;
    const nextDateLabel = nextItem
      ? formatDateShort(nextItem.dateStr, true)
      : 'Sem próxima data';
    const nextIsProjected = Boolean(nextItem?.isProjectedRecurring);
    const editScope =
      sub.recurrenceGroupId && sub.historyItems.length > 1 ? 'future' : 'single';

    return (
      <div
        key={sub.id}
        className="rounded-xl border border-border/70 bg-card/50 overflow-hidden min-w-0"
      >
        <div className="p-3 sm:p-3.5 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 min-w-0">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-start justify-between gap-2 sm:block">
                <p className="text-sm font-bold text-foreground leading-snug break-words min-w-0">
                  {sub.title}
                </p>
                <span className="sm:hidden font-mono tabular-nums text-sm font-extrabold text-foreground whitespace-nowrap shrink-0">
                  {formatCurrency(sub.amount)}
                  <span className="text-[10px] font-sans font-medium text-muted-foreground">
                    {sub.frequencyUnit}
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground">
                <span className="truncate max-w-[140px]">{sub.category}</span>
                <span aria-hidden="true" className="opacity-50">·</span>
                <span className="text-violet-600 dark:text-violet-400 font-semibold">
                  {sub.frequencyLabel}
                </span>
                {sub.frequency !== 'monthly' && (
                  <>
                    <span aria-hidden="true" className="opacity-50">·</span>
                    <span className="tabular-nums">
                      ~{formatCurrency(sub.monthlyEquivalent)}/mês
                    </span>
                  </>
                )}
                <span aria-hidden="true" className="opacity-50">·</span>
                <span className="tabular-nums">
                  Próx. {nextDateLabel}
                  {nextIsProjected ? ' (prevista)' : ''}
                </span>
                {sub.isOverdue && (
                  <>
                    <span aria-hidden="true" className="opacity-50">·</span>
                    <span className="text-rose-600 dark:text-rose-400 font-bold">Atrasada</span>
                  </>
                )}
                {sub.paidCount > 0 && (
                  <>
                    <span aria-hidden="true" className="opacity-50">·</span>
                    <span className="tabular-nums">{sub.paidCount} paga(s)</span>
                  </>
                )}
              </div>
            </div>

            <div className="hidden sm:flex flex-col items-end shrink-0 text-right">
              <span className="font-mono tabular-nums text-sm font-extrabold text-foreground whitespace-nowrap">
                {formatCurrency(sub.amount)}
                <span className="text-[11px] font-sans font-medium text-muted-foreground">
                  {sub.frequencyUnit}
                </span>
              </span>
              <span className="text-[11px] font-mono tabular-nums text-muted-foreground whitespace-nowrap">
                {formatCurrency(sub.annualEquivalent)}/ano
              </span>
            </div>
          </div>

          {isConfirmingStop ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs">
              <p className="text-foreground font-medium">
                Encerrar a renovação automática de <strong>{sub.title}</strong>? O histórico pago
                será mantido.
              </p>
              <div className="flex items-center gap-1.5 shrink-0 justify-end">
                <button
                  type="button"
                  disabled={isStopping}
                  onClick={() => setConfirmStopSubId(null)}
                  className="h-7 px-2.5 rounded-lg border border-border bg-background text-[11px] font-semibold text-foreground hover:bg-muted cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isStopping}
                  onClick={() => handleConfirmStopSubscription(sub)}
                  className="h-7 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                >
                  {isStopping ? 'Encerrando...' : 'Confirmar'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {sub.nextPendingItem && (
                  <button
                    type="button"
                    onClick={() => onTogglePayItem(sub.nextPendingItem!)}
                    className="h-7 px-2.5 rounded-lg border border-emerald-600/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Quitar próx.
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onEditItem(sub.anchorItem, editScope)}
                  className="h-7 px-2.5 rounded-lg border border-border bg-background hover:bg-muted text-[11px] font-semibold text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Edit2 className="w-3 h-3" />
                  Editar
                </button>
                {sub.nextPendingItem && (
                  <button
                    type="button"
                    onClick={() => onRescheduleItem(sub.nextPendingItem!)}
                    className="h-7 px-2 rounded-lg text-[11px] font-semibold text-muted-foreground hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-500/10 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                    title="Adiar próxima cobrança"
                  >
                    <CalendarPlus className="w-3 h-3" />
                    <span className="hidden sm:inline">Adiar</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setConfirmStopSubId(sub.id)}
                  className="h-7 px-2 rounded-lg text-[11px] font-semibold text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <PauseCircle className="w-3 h-3" />
                  Encerrar
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteItem(sub.anchorItem)}
                  className="h-7 px-2 rounded-lg text-[11px] font-semibold text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                  title="Excluir assinatura"
                >
                  <Trash2 className="w-3 h-3" />
                  <span className="hidden sm:inline">Excluir</span>
                </button>
              </div>

              {sub.historyItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => toggleSubExpanded(sub.id)}
                  className="text-[11px] font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap ml-auto inline-flex items-center gap-0.5"
                >
                  {isExpanded ? 'Ocultar histórico' : `Histórico (${sub.historyItems.length})`}
                  {isExpanded ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        {isExpanded && (
          <div className="border-t border-border/60 bg-muted/20 divide-y divide-border/50">
            {sub.historyItems.map(hist => (
              <CardXRayItemRow
                key={hist.id}
                item={hist}
                todayStr={todayStr}
                formatCurrency={formatCurrency}
                includeYear
                showMonthTag
                compact
                hideCategory
                stripInstallmentFromTitle
                isHighlightedMonth={hist.monthKey === xray.monthKey}
                onTogglePay={onTogglePayItem}
                onEdit={target => onEditItem(target, 'single')}
                onReschedule={onRescheduleItem}
                onDelete={onDeleteItem}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <Dialog
      open={card !== null && !hiddenBySubModal}
      onOpenChange={open => {
        if (!open && !hiddenBySubModal) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-4xl w-[calc(100%-1rem)] sm:w-[calc(100%-2rem)] max-w-[calc(100%-1rem)] rounded-2xl p-0 sm:p-0 gap-0 flex flex-col overflow-hidden bg-popover"
      >
        {/* Top brand stripe */}
        <div className="h-1 w-full shrink-0" style={{ backgroundColor: card.color }} />

        {/* Compact fixed header */}
        <div className="px-4 sm:px-6 pt-3 pb-3 border-b border-border/60 shrink-0 space-y-2.5">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: card.color }}
              >
                <CreditCard className="w-4 h-4" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  {cards.length > 1 ? (
                    <div className="relative inline-flex items-center min-w-0 max-w-full">
                      <DialogTitle className="sr-only">
                        Raio-X do cartão {card.name}
                      </DialogTitle>
                      <select
                        aria-label="Trocar cartão"
                        value={card.id}
                        onChange={e => {
                          const next = cards.find(c => c.id === e.target.value);
                          if (next) onSelectCard(next);
                        }}
                        className="appearance-none bg-transparent pr-6 text-base sm:text-lg font-black text-foreground truncate focus:outline-none cursor-pointer max-w-full"
                      >
                        {cards.map(c => (
                          <option key={c.id} value={c.id} className="bg-popover text-foreground">
                            Raio-X · {c.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-muted-foreground pointer-events-none absolute right-0.5" />
                    </div>
                  ) : (
                    <DialogTitle className="text-base sm:text-lg font-black text-foreground truncate">
                      Raio-X · {card.name}
                    </DialogTitle>
                  )}
                </div>

                <DialogDescription className="text-[11px] sm:text-xs text-muted-foreground truncate">
                  Fecha dia {card.closingDay} · Vence dia {card.dueDay} ·{' '}
                  {cycle.isBestPurchaseWindow
                    ? 'Aberta p/ próximo mês'
                    : `Fecha em ${cycle.daysUntilClosing}d`}
                </DialogDescription>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onEditCard(card)}
                className="h-8 px-2 sm:px-2.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Configurar cartão"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Configurar</span>
              </button>
              <DialogClose
                render={
                  <button
                    type="button"
                    className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                    aria-label="Fechar"
                  />
                }
              >
                <X className="w-4 h-4" />
              </DialogClose>
            </div>
          </div>

          {/* Month navigation row */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={() => onChangeMonth(addMonths(currentMonth, -1))}
                className="w-7 h-7 rounded-lg border border-border bg-background hover:bg-muted inline-flex items-center justify-center text-foreground transition-colors cursor-pointer shrink-0"
                aria-label="Mês anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs sm:text-sm font-bold text-foreground truncate min-w-[126px] sm:min-w-[154px] text-center">
                {monthTitle}
              </span>
              <button
                type="button"
                onClick={() => onChangeMonth(addMonths(currentMonth, 1))}
                className="w-7 h-7 rounded-lg border border-border bg-background hover:bg-muted inline-flex items-center justify-center text-foreground transition-colors cursor-pointer shrink-0"
                aria-label="Próximo mês"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              {!isTodayMonth && (
                <button
                  type="button"
                  onClick={() => onChangeMonth(new Date(todayStr + 'T12:00:00'))}
                  className="ml-1 h-7 px-2 rounded-lg text-[11px] font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Mês atual
                </button>
              )}
            </div>

            {/* Desktop quick-add buttons */}
            <div className="hidden sm:flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onAddEntry(card.id, 'spot', defaultInvoiceTarget)}
                className="h-7 px-2.5 rounded-lg border border-border bg-background hover:bg-muted text-[11px] font-bold text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3 h-3" /> Compra
              </button>
              <button
                type="button"
                onClick={() => onAddEntry(card.id, 'installment', defaultInvoiceTarget)}
                className="h-7 px-2.5 rounded-lg border border-border bg-background hover:bg-muted text-[11px] font-bold text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3 h-3" /> Parcelado
              </button>
              <button
                type="button"
                onClick={() => onAddEntry(card.id, 'subscription', defaultInvoiceTarget)}
                className="h-7 px-2.5 rounded-lg border border-border bg-background hover:bg-muted text-[11px] font-bold text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3 h-3" /> Assinatura
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 sm:px-6 py-4 space-y-4 custom-scrollbar min-w-0">
          {/* Mobile quick-add strip */}
          <div className="grid grid-cols-3 gap-1.5 sm:hidden">
            <button
              type="button"
              onClick={() => onAddEntry(card.id, 'spot', defaultInvoiceTarget)}
              className="h-8 px-2 rounded-lg border border-border bg-background hover:bg-muted text-[11px] font-bold text-foreground inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3 h-3 shrink-0" /> Compra
            </button>
            <button
              type="button"
              onClick={() => onAddEntry(card.id, 'installment', defaultInvoiceTarget)}
              className="h-8 px-2 rounded-lg border border-border bg-background hover:bg-muted text-[11px] font-bold text-foreground inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3 h-3 shrink-0" /> Parcelado
            </button>
            <button
              type="button"
              onClick={() => onAddEntry(card.id, 'subscription', defaultInvoiceTarget)}
              className="h-8 px-2 rounded-lg border border-border bg-background hover:bg-muted text-[11px] font-bold text-foreground inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3 h-3 shrink-0" /> Assinatura
            </button>
          </div>

          {/* 4-column flat KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-3 gap-x-4 pb-3.5 border-b border-border/60">
            <div className="min-w-0">
              <span className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground block truncate">
                Fatura {shortMonthTitle}
              </span>
              <span className="text-lg sm:text-xl font-black font-mono tabular-nums text-foreground block truncate">
                {formatCurrency(totals.monthTotal)}
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums block truncate">
                {xray.monthItems.length} {xray.monthItems.length === 1 ? 'item' : 'itens'}
                {totals.monthProjectedTotal > 0
                  ? ` · ${formatShortCurrency(totals.monthProjectedTotal, hideValues)} prev.`
                  : ''}
              </span>
            </div>

            <div className="min-w-0 sm:pl-4 sm:border-l sm:border-border/50">
              <span className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground block truncate">
                Em aberto
              </span>
              <span
                className={`text-lg sm:text-xl font-black font-mono tabular-nums block truncate ${
                  totals.monthPending > 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {formatCurrency(totals.monthPending)}
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums block truncate">
                {totals.monthRealPendingCount > 0
                  ? `${totals.monthRealPendingCount} a pagar`
                  : totals.monthPending > 0
                    ? 'Somente projeções'
                    : 'Tudo em dia'}
              </span>
            </div>

            <div className="min-w-0 sm:pl-4 sm:border-l sm:border-border/50">
              <span className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground block truncate">
                Quitada
              </span>
              <span className="text-lg sm:text-xl font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400 block truncate">
                {formatCurrency(totals.monthPaid)}
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums block truncate">
                {totals.monthTotal > 0 ? `${paidPct}% da fatura` : 'Sem cobranças'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onChangeMonth(addMonths(currentMonth, 1))}
              className="text-left min-w-0 sm:pl-4 sm:border-l sm:border-border/50 group cursor-pointer"
            >
              <span className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground block truncate">
                Próxima ({nextMonthShort})
              </span>
              <span className="text-lg sm:text-xl font-black font-mono tabular-nums text-foreground block truncate">
                {formatCurrency(totals.nextMonthTotal)}
              </span>
              <span className="text-[11px] font-semibold text-primary group-hover:underline block truncate">
                Abrir fatura →
              </span>
            </button>
          </div>

          {/* Limit bar + composition + 6-month interactive timeline */}
          <div className="space-y-3.5">
            {card.limit && card.limit > 0 && (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] tabular-nums">
                  <span className="text-muted-foreground font-medium">
                    Limite comprometido ·{' '}
                    <strong className="text-foreground">{rawLimitPct}%</strong>
                    {limitStatusLabel && (
                      <span
                        className={`ml-1.5 font-bold ${
                          rawLimitPct > 85
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        · {limitStatusLabel}
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-foreground font-semibold">
                    {formatCurrency(totals.committedAllFuture)} / {formatCurrency(card.limit)}
                    <span className="text-muted-foreground font-sans font-normal ml-1.5">
                      · Disp. {formatCurrency(availableLimit)}
                    </span>
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${clampedLimitPct}%`, backgroundColor: limitBarColor }}
                  />
                </div>
              </div>
            )}

            {/* 6-month invoice mini timeline */}
            <div className="grid grid-cols-6 gap-1 sm:gap-1.5">
              {xray.timelineMonths.map(pt => {
                const heightPct =
                  pt.total > 0 ? Math.max(14, Math.round((pt.total / maxTimelineTotal) * 100)) : 6;
                return (
                  <button
                    key={pt.monthKey}
                    type="button"
                    onClick={() => onChangeMonth(pt.monthDate)}
                    className={`rounded-lg px-1.5 py-2 flex flex-col items-center gap-1 transition-colors cursor-pointer min-w-0 ${
                      pt.isCurrent
                        ? 'bg-muted/80 ring-1 ring-border'
                        : 'hover:bg-muted/40'
                    }`}
                    title={`${pt.shortLabel}/${pt.yearSuffix}: ${formatCurrency(pt.total)}`}
                  >
                    <div className="h-7 w-full flex items-end justify-center">
                      <div
                        className="w-full max-w-[28px] rounded-t-sm transition-all"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor: pt.isCurrent
                            ? card.color
                            : pt.total > 0
                              ? 'currentColor'
                              : 'transparent',
                          opacity: pt.isCurrent ? 1 : 0.18,
                          minHeight: pt.total > 0 ? '4px' : '2px',
                        }}
                      />
                    </div>
                    <span
                      className={`text-[10.5px] leading-none whitespace-nowrap ${
                        pt.isCurrent
                          ? 'font-bold text-foreground'
                          : 'font-medium text-muted-foreground'
                      }`}
                    >
                      {pt.shortLabel}
                      {pt.isTodayMonth ? '·' : ''}
                    </span>
                    <span
                      className={`text-[9.5px] sm:text-[10px] font-mono tabular-nums leading-none truncate max-w-full ${
                        pt.total > 0
                          ? pt.isCurrent
                            ? 'font-bold text-foreground'
                            : 'text-muted-foreground'
                          : 'text-muted-foreground/50'
                      }`}
                    >
                      {pt.total > 0 ? formatShortCurrency(pt.total, hideValues) : '—'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Composition breakdown (shown when current month has charges) */}
            {totals.monthTotal > 0 && (
              <div className="space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden flex gap-0.5">
                  {spotShare > 0 && (
                    <div
                      className="h-full bg-sky-500 transition-all"
                      style={{ width: `${spotShare}%` }}
                    />
                  )}
                  {instShare > 0 && (
                    <div
                      className="h-full bg-amber-500 transition-all"
                      style={{ width: `${instShare}%` }}
                    />
                  )}
                  {subShare > 0 && (
                    <div
                      className="h-full bg-violet-500 transition-all"
                      style={{ width: `${subShare}%` }}
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground tabular-nums">
                  <button
                    type="button"
                    onClick={() => setActiveTab('purchases')}
                    className="inline-flex items-center gap-1.5 hover:text-foreground cursor-pointer"
                  >
                    <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" />
                    À vista:{' '}
                    <strong className="font-mono text-foreground">
                      {formatCurrency(totals.spotMonthTotal)}
                    </strong>
                    <span>({Math.round(spotShare)}%)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('installments')}
                    className="inline-flex items-center gap-1.5 hover:text-foreground cursor-pointer"
                  >
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                    Parcelamentos:{' '}
                    <strong className="font-mono text-foreground">
                      {formatCurrency(totals.installmentsMonthTotal)}
                    </strong>
                    <span>({Math.round(instShare)}%)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('subscriptions')}
                    className="inline-flex items-center gap-1.5 hover:text-foreground cursor-pointer"
                  >
                    <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />
                    Assinaturas:{' '}
                    <strong className="font-mono text-foreground">
                      {formatCurrency(totals.subscriptionsMonthTotal)}
                    </strong>
                    <span>({Math.round(subShare)}%)</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 4-tab underline navigation */}
          <div className="border-b border-border flex items-center gap-1 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            {tabs.map(tab => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setCategoryFilter('all');
                  }}
                  className={`relative px-3 py-2 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 border-b-2 -mb-px ${
                    isActive
                      ? 'text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                  style={isActive ? { borderBottomColor: card.color } : undefined}
                >
                  {tab.label}
                  <span
                    className={`ml-1.5 text-[11px] tabular-nums ${
                      isActive ? 'text-foreground/80' : 'text-muted-foreground/75'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: FATURA (OVERVIEW) */}
          {activeTab === 'overview' && filteredOverview && (
            <div className="space-y-4 min-w-0">
              {totals.monthOverdueCount > 0 && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    {totals.monthOverdueCount}{' '}
                    {totals.monthOverdueCount === 1 ? 'lançamento vencido' : 'lançamentos vencidos'}{' '}
                    nesta fatura totalizando{' '}
                    <strong className="font-mono tabular-nums">
                      {formatCurrency(totals.monthOverdueAmount)}
                    </strong>
                    .
                  </span>
                </div>
              )}

              {xray.monthItems.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      placeholder="Buscar na fatura..."
                      className="h-8 pl-8 pr-7 text-xs rounded-lg"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                        aria-label="Limpar busca"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  {renderStatusSegmented()}
                  {availableCategories.length > 1 && (
                    <select
                      aria-label="Filtrar por categoria"
                      value={categoryFilter}
                      onChange={e => setCategoryFilter(e.target.value)}
                      className={SELECT_BASE_CLASS}
                    >
                      <option value="all">Todas categorias</option>
                      {availableCategories.map(cat => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {xray.monthItems.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-3 rounded-xl border border-dashed border-border">
                  <CreditCard className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-foreground">
                      Nenhum lançamento em {shortMonthTitle}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Registre uma compra à vista, um parcelamento ou uma assinatura neste cartão.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onAddEntry(card.id, 'spot', defaultInvoiceTarget)}
                      className="h-8 rounded-lg text-xs font-semibold cursor-pointer gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Registrar compra
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onAddEntry(card.id, 'installment', defaultInvoiceTarget)}
                      className="h-8 rounded-lg text-xs font-semibold cursor-pointer gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Lançar parcelamento
                    </Button>
                  </div>
                </div>
              ) : filteredOverview.totalCount === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Nenhum lançamento encontrado com os filtros atuais.
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="text-xs font-bold text-primary hover:underline cursor-pointer"
                    >
                      Limpar filtros
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-5">
                  {renderOverviewSection(
                    'Compras à vista',
                    <ReceiptText className="w-3.5 h-3.5 text-sky-500 shrink-0" />,
                    filteredOverview.spot,
                    filteredOverview.spotTotal,
                    'purchases',
                    xray.allSpotReal.length > xray.monthSpot.length ? 'Ver histórico →' : undefined
                  )}
                  {renderOverviewSection(
                    'Parcelamentos',
                    <Layers className="w-3.5 h-3.5 text-amber-500 shrink-0" />,
                    filteredOverview.installments,
                    filteredOverview.installmentsTotal,
                    'installments',
                    'Gerenciar todos →'
                  )}
                  {renderOverviewSection(
                    'Assinaturas e recorrentes',
                    <Repeat className="w-3.5 h-3.5 text-violet-500 shrink-0" />,
                    filteredOverview.subscriptions,
                    filteredOverview.subscriptionsTotal,
                    'subscriptions',
                    'Gerenciar todas →'
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PARCELAMENTOS */}
          {activeTab === 'installments' && (
            <div className="space-y-3.5 min-w-0">
              {/* Summary line */}
              <div className="grid grid-cols-3 gap-3 rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <span className="text-[10.5px] font-semibold text-muted-foreground block truncate">
                    Restante total
                  </span>
                  <span className="font-mono tabular-nums font-black text-sm sm:text-base text-foreground block truncate">
                    {formatCurrency(totals.activeInstallmentsRemaining)}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-[10.5px] font-semibold text-muted-foreground block truncate">
                    Em {shortMonthTitle}
                  </span>
                  <span className="font-mono tabular-nums font-black text-sm sm:text-base text-foreground block truncate">
                    {formatCurrency(totals.installmentsMonthTotal)}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-[10.5px] font-semibold text-muted-foreground block truncate">
                    Planos ativos
                  </span>
                  <span className="font-mono tabular-nums font-black text-sm sm:text-base text-foreground block truncate">
                    {totals.activeInstallmentsCount}
                    {totals.completedInstallmentsCount > 0 && (
                      <span className="text-[11px] font-sans font-normal text-muted-foreground ml-1">
                        ({totals.completedInstallmentsCount} quit.)
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {xray.installmentPlans.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[170px]">
                    <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      placeholder="Buscar parcelamento..."
                      className="h-8 pl-8 pr-7 text-xs rounded-lg"
                    />
                  </div>
                  <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5 shrink-0">
                    {(
                      [
                        { id: 'active', label: `Ativos (${totals.activeInstallmentsCount})` },
                        { id: 'all', label: `Todos (${xray.installmentPlans.length})` },
                        {
                          id: 'completed',
                          label: `Quitados (${totals.completedInstallmentsCount})`,
                        },
                      ] as const
                    ).map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setInstallmentFilter(opt.id)}
                        className={`h-7 px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          installmentFilter === opt.id
                            ? 'bg-background text-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <select
                    aria-label="Ordenar parcelamentos"
                    value={installmentSort}
                    onChange={e => setInstallmentSort(e.target.value as CardInstallmentSort)}
                    className={SELECT_BASE_CLASS}
                  >
                    <option value="next_due">Próx. vencimento</option>
                    <option value="remaining_desc">Maior restante</option>
                    <option value="installment_desc">Maior parcela</option>
                    <option value="name_asc">Nome (A–Z)</option>
                  </select>
                </div>
              )}

              {xray.installmentPlans.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-3 rounded-xl border border-dashed border-border">
                  <Layers className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-foreground">
                      Nenhum parcelamento neste cartão
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Acompanhe parcelas pagas, saldo restante e antecipe cobranças em um só lugar.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onAddEntry(card.id, 'installment', defaultInvoiceTarget)}
                    className="h-8 rounded-lg text-xs font-semibold cursor-pointer gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Lançar parcelamento
                  </Button>
                </div>
              ) : filteredPlans.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Nenhum parcelamento corresponde ao filtro selecionado.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setInstallmentFilter('all');
                    }}
                    className="text-xs font-bold text-primary hover:underline cursor-pointer"
                  >
                    Mostrar todos os parcelamentos
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">{filteredPlans.map(renderInstallmentPlan)}</div>
              )}
            </div>
          )}

          {/* TAB 3: COMPRAS */}
          {activeTab === 'purchases' && (
            <div className="space-y-3 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setPurchaseScope('month');
                      setCategoryFilter('all');
                    }}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      purchaseScope === 'month'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {shortMonthTitle} ({xray.monthSpot.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPurchaseScope('all');
                      setCategoryFilter('all');
                    }}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      purchaseScope === 'all'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Todos os meses ({xray.allSpotReal.length})
                  </button>
                </div>

                <div className="relative flex-1 min-w-[160px]">
                  <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Buscar compra..."
                    className="h-8 pl-8 pr-7 text-xs rounded-lg"
                  />
                </div>

                {renderStatusSegmented()}

                {availableCategories.length > 1 && (
                  <select
                    aria-label="Filtrar compras por categoria"
                    value={categoryFilter}
                    onChange={e => setCategoryFilter(e.target.value)}
                    className={SELECT_BASE_CLASS}
                  >
                    <option value="all">Todas categorias</option>
                    {availableCategories.map(cat => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                )}

                <select
                  aria-label="Ordenar compras"
                  value={purchaseSort}
                  onChange={e => setPurchaseSort(e.target.value as CardPurchaseSort)}
                  className={SELECT_BASE_CLASS}
                >
                  <option value="date_desc">Mais recentes</option>
                  <option value="date_asc">Mais antigas</option>
                  <option value="amount_desc">Maior valor</option>
                  <option value="amount_asc">Menor valor</option>
                  <option value="name_asc">Nome (A–Z)</option>
                </select>
              </div>

              {filteredPurchases.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground pb-1 tabular-nums">
                  <span>
                    <strong className="text-foreground">{filteredPurchases.length}</strong>{' '}
                    {filteredPurchases.length === 1 ? 'compra' : 'compras'} · Total{' '}
                    <strong className="font-mono text-foreground">
                      {formatCurrency(purchaseStats.total)}
                    </strong>
                    {purchaseStats.pending > 0 && (
                      <>
                        {' '}
                        · Em aberto{' '}
                        <strong className="font-mono text-amber-600 dark:text-amber-400">
                          {formatCurrency(purchaseStats.pending)}
                        </strong>
                      </>
                    )}
                  </span>
                  {purchaseStats.topCategories.length > 1 && (
                    <span className="truncate">
                      {purchaseStats.topCategories
                        .map(c => `${c.name} ${c.pct}%`)
                        .join(' · ')}
                    </span>
                  )}
                </div>
              )}

              {filteredPurchases.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-3 rounded-xl border border-dashed border-border">
                  <ReceiptText className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                  <p className="text-xs font-semibold text-muted-foreground">
                    {hasActiveFilters
                      ? 'Nenhuma compra encontrada com os filtros atuais.'
                      : purchaseScope === 'month'
                        ? `Nenhuma compra à vista registrada em ${shortMonthTitle}.`
                        : 'Nenhuma compra à vista registrada neste cartão.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {hasActiveFilters && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={resetFilters}
                        className="h-8 rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        Limpar filtros
                      </Button>
                    )}
                    {!hasActiveFilters &&
                      purchaseScope === 'month' &&
                      xray.allSpotReal.length > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setPurchaseScope('all')}
                          className="h-8 rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Ver todos os meses ({xray.allSpotReal.length})
                        </Button>
                      )}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onAddEntry(card.id, 'spot', defaultInvoiceTarget)}
                      className="h-8 rounded-lg text-xs font-semibold cursor-pointer gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Nova compra
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-border/50 border-y border-border/60">
                  {filteredPurchases.map(item => (
                    <CardXRayItemRow
                      key={item.id}
                      item={item}
                      todayStr={todayStr}
                      formatCurrency={formatCurrency}
                      includeYear={purchaseScope === 'all'}
                      showMonthTag={purchaseScope === 'all'}
                      onTogglePay={onTogglePayItem}
                      onEdit={target => onEditItem(target, 'single')}
                      onReschedule={onRescheduleItem}
                      onDuplicate={onDuplicateItem}
                      onDelete={onDeleteItem}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ASSINATURAS */}
          {activeTab === 'subscriptions' && (
            <div className="space-y-3.5 min-w-0">
              <div className="grid grid-cols-3 gap-3 rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <span className="text-[10.5px] font-semibold text-muted-foreground block truncate">
                    Média mensal
                  </span>
                  <span className="font-mono tabular-nums font-black text-sm sm:text-base text-foreground block truncate">
                    {formatCurrency(totals.subscriptionsMonthlyEquivalent)}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-[10.5px] font-semibold text-muted-foreground block truncate">
                    Projeção anual
                  </span>
                  <span className="font-mono tabular-nums font-black text-sm sm:text-base text-foreground block truncate">
                    {formatCurrency(totals.subscriptionsAnnualEquivalent)}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="text-[10.5px] font-semibold text-muted-foreground block truncate">
                    Ativas
                  </span>
                  <span className="font-mono tabular-nums font-black text-sm sm:text-base text-foreground block truncate">
                    {totals.activeSubscriptionsCount}
                  </span>
                </div>
              </div>

              {xray.subscriptions.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      placeholder="Buscar assinatura..."
                      className="h-8 pl-8 pr-7 text-xs rounded-lg"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onAddEntry(card.id, 'subscription', defaultInvoiceTarget)}
                    className="h-8 rounded-lg text-xs font-bold gap-1 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> Nova assinatura
                  </Button>
                </div>
              )}

              {xray.subscriptions.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-3 rounded-xl border border-dashed border-border">
                  <Repeat className="w-8 h-8 text-muted-foreground/40 mx-auto" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-foreground">
                      Nenhuma assinatura ativa neste cartão
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Cadastre cobranças recorrentes para prever o impacto mensal e anual da fatura.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onAddEntry(card.id, 'subscription', defaultInvoiceTarget)}
                    className="h-8 rounded-lg text-xs font-semibold cursor-pointer gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar assinatura
                  </Button>
                </div>
              ) : filteredSubscriptions.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Nenhuma assinatura encontrada para "{search}".
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="text-xs font-bold text-primary hover:underline cursor-pointer"
                  >
                    Limpar busca
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">{filteredSubscriptions.map(renderSubscriptionRow)}</div>
              )}
            </div>
          )}
        </div>

        {/* Fixed compact footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-border/60 bg-muted/15 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            {totals.monthRealCount > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onDuplicateInvoice(card)}
                className="h-9 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Copiar fatura p/ {nextMonthShort}</span>
                <span className="sm:hidden">Copiar fatura</span>
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {totals.monthRealPendingCount > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={() => onSettleInvoice(card)}
                className="h-9 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Quitar fatura ({formatCurrency(totals.monthRealPending)})
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="h-9 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Fechar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
