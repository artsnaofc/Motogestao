import { useEffect, useMemo, useRef, useState } from 'react';
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  eachDayOfInterval,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from '@/lib/toast';
import { getEffectiveUserId } from '../lib/authUtils';
import { cacheManager } from '../lib/cacheManager';
import {
  CARD_BRAND_PRESETS,
  CreditCardBrand,
  CreditCardConfig,
  ExpenseBudgetsMap,
  computeAutoClosingDay,
  computeCardStatementDueDate,
  extractCardTagFromTransaction,
  getCardCycleStatus,
  planningStorage,
} from '../lib/planningStorage';
import {
  buildNextRecurringReserveTransaction,
  buildNextRecurringTransaction,
  calculateNextOccurrence,
  generateUUID,
  getFrequencyLabel,
  hasExistingNextOccurrence,
  isAutoRenewRecurring,
  parseLocalDate,
  stripRecurrenceSuffix,
} from '../lib/recurrenceUtils';
import { syncQueueManager } from '../lib/syncQueue';
import {
  compareByDateTimeAsc,
  getCurrentLocalTimeStr,
  getEffectiveItemTime,
  normalizeTimeStr,
  setRtTimeEntry,
  setTxTimeEntry,
} from '../lib/timeUtils';
import { getTodayLocalDateStr } from '../lib/utils';
import { findMatchingReserveForExpense, isTransferToCashReserveTx } from '../components/reserves/reserveUtils';
import {
  buildMonthSummaryText,
  computeDailyCashflowProjection,
  exportMonthBillsCSV,
  getUrgentPlannedItems,
  isItemInstallment,
} from '../lib/planningCalendarUtils';
import {
  computeRescheduledDate,
  RescheduleChoice,
  RescheduleTarget,
} from '../components/planning/RescheduleModal';
import { computeExpenseWindowTotals } from '../lib/budgetUtils';
import {
  getInvestmentTransactionNetAmount,
  isInvestmentSaleReserveAporte,
} from '../lib/investmentCalculations';
import type {
  CardInvoiceTarget,
  KindFilter,
  MainViewMode,
  NormalizedPlannedItem,
  PendingScopeFilter,
  RightPanelTab,
  StatusFilter,
} from '../types/planningCalendar';
import type {
  InvestmentTransaction,
  RecurrenceFrequency,
  Reserve,
  ReserveTransaction,
  Transaction,
  UserSettings,
} from '../types';

interface UsePlanningDataParams {
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  updateTransaction: (id: string, data: Partial<Transaction>, opts?: { silent?: boolean }) => Promise<void>;
  deleteTransaction: (id: string, opts?: { silent?: boolean }) => Promise<void>;
  reserveTransactions: ReserveTransaction[];
  setReserveTransactions: React.Dispatch<React.SetStateAction<ReserveTransaction[]>>;
  addReserveTransaction: (data: any, opts?: { silent?: boolean }) => Promise<string>;
  updateReserveTransaction: (id: string, data: Partial<ReserveTransaction>, opts?: { silent?: boolean }) => Promise<void>;
  deleteReserveTransaction: (id: string, opts?: { silent?: boolean }) => Promise<void>;
  investmentTransactions: InvestmentTransaction[];
  reserves: Reserve[];
  settings: UserSettings | null;
  hideValues: boolean;
}

export function usePlanningData({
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
}: UsePlanningDataParams) {
  const [userId, setUserId] = useState<string>('');
  const [cards, setCards] = useState<CreditCardConfig[]>([]);
  const [txCardMap, setTxCardMap] = useState<Record<string, string>>({});
  const [expenseBudgets, setExpenseBudgets] = useState<ExpenseBudgetsMap>({});

  const [currentMonth, setCurrentMonth] = useState<Date>(() => startOfMonth(new Date()));
  const [selectedDayStr, setSelectedDayStr] = useState<string>(() => getTodayLocalDateStr());
  const [mainView, setMainView] = useState<MainViewMode>('calendar');
  const [rightPanelTab, setRightPanelTab] = useState<RightPanelTab>('day');
  const [showSpotPaidExpenses, setShowSpotPaidExpenses] = useState<boolean>(false);
  const [cardsExpanded, setCardsExpanded] = useState<boolean>(false);
  const [showCashflowChart, setShowCashflowChart] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('planning_show_cashflow_v2');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [includeSimulatedInFlux, setIncludeSimulatedInFlux] = useState<boolean>(true);
  const [dismissedUrgentBanner, setDismissedUrgentBanner] = useState<boolean>(false);
  const [showPreciseCalendarValues, setShowPreciseCalendarValues] = useState<boolean>(false);
  const [invoiceInspectCard, setInvoiceInspectCard] = useState<CreditCardConfig | null>(null);

  // Filters & Search
  const [filterCardId, setFilterCardId] = useState<string>('all');
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [pendingScopeFilter, setPendingScopeFilter] = useState<PendingScopeFilter>('all');
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);

  // Card Manager Dialog
  const [showCardModal, setShowCardModal] = useState(false);
  const [reopenEntryAfterCard, setReopenEntryAfterCard] = useState(false);
  const [editingCard, setEditingCard] = useState<CreditCardConfig | null>(null);
  const [cardName, setCardName] = useState('');
  const [cardBrand, setCardBrand] = useState<CreditCardBrand>('nubank');
  const [cardColor, setCardColor] = useState('#820ad1');
  const [cardClosingDay, setCardClosingDay] = useState('5');
  const [cardDueDay, setCardDueDay] = useState('12');
  const [cardAutoClosing, setCardAutoClosing] = useState(true);
  const [cardLimit, setCardLimit] = useState('');

  // Entry Dialog
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [entryMode, setEntryMode] = useState<'card' | 'bill' | 'income'>('card');
  const [selectedCardId, setSelectedCardId] = useState<string>('');
  const [cardInvoiceTarget, setCardInvoiceTarget] = useState<CardInvoiceTarget>('auto');
  const [cardRepeatAuto, setCardRepeatAuto] = useState<boolean>(false);
  const [entryDate, setEntryDate] = useState<string>(getTodayLocalDateStr());
  const [entryTime, setEntryTime] = useState<string>(() => getCurrentLocalTimeStr());
  const [entryAmount, setEntryAmount] = useState<string>('');
  const [amountInputType, setAmountInputType] = useState<'total' | 'installment'>('total');
  const [installments, setInstallments] = useState<string>('1');
  const [entryCategory, setEntryCategory] = useState<string>('Outras Despesas');
  const [entryDescription, setEntryDescription] = useState<string>('');
  const [billRepeat, setBillRepeat] = useState<boolean>(false);
  const [billRecurrenceMode, setBillRecurrenceMode] = useState<'auto' | 'fixed'>('auto');
  const [billFrequency, setBillFrequency] = useState<RecurrenceFrequency>('monthly');
  const [billRepeatCount, setBillRepeatCount] = useState<string>('6');
  const [billUseReserve, setBillUseReserve] = useState<boolean>(false);
  const [billReserveId, setBillReserveId] = useState<string>('');
  const [savingEntry, setSavingEntry] = useState(false);

  // Edit Existing Planned Item Dialog
  const [editingItem, setEditingItem] = useState<NormalizedPlannedItem | null>(null);
  const [editAmount, setEditAmount] = useState<string>('');
  const [editDate, setEditDate] = useState<string>('');
  const [editTime, setEditTime] = useState<string>('');
  const [editCategory, setEditCategory] = useState<string>('');
  const [editDescription, setEditDescription] = useState<string>('');
  const [editStatus, setEditStatus] = useState<'paid' | 'pending'>('pending');
  const [editCardId, setEditCardId] = useState<string>('__none__');
  const [editIsRecurring, setEditIsRecurring] = useState<boolean>(false);
  const [editRecurrenceMode, setEditRecurrenceMode] = useState<'auto' | 'fixed'>('auto');
  const [editRecurrenceFrequency, setEditRecurrenceFrequency] = useState<RecurrenceFrequency>('monthly');
  const [editInstallmentCount, setEditInstallmentCount] = useState<string>('6');
  const [editInstallmentAmountMode, setEditInstallmentAmountMode] = useState<'installment' | 'total'>('installment');
  const [editScope, setEditScope] = useState<'single' | 'future' | 'all'>('single');
  const [editUseReserve, setEditUseReserve] = useState<boolean>(false);
  const [editReserveId, setEditReserveId] = useState<string>('');
  const [editOriginalDate, setEditOriginalDate] = useState<string>('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Settle Card Invoice Modal
  const [settleInvoiceModal, setSettleInvoiceModal] = useState<{
    card: CreditCardConfig;
    pendingItems: NormalizedPlannedItem[];
    totalPending: number;
  } | null>(null);
  const [settleInvoiceDate, setSettleInvoiceDate] = useState<string>(getTodayLocalDateStr());
  const [settleInvoiceTime, setSettleInvoiceTime] = useState<string>(() => getCurrentLocalTimeStr());
  const [settleInvoiceReserveId, setSettleInvoiceReserveId] = useState<string>('__cash__');
  const [settlingInvoice, setSettlingInvoice] = useState<boolean>(false);

  // Delete Confirmation Dialog
  const [deleteTargetItem, setDeleteTargetItem] = useState<NormalizedPlannedItem | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteCardTarget, setDeleteCardTarget] = useState<CreditCardConfig | null>(null);

  // Settle / Reopen Confirmation Dialog
  const [payConfirmTarget, setPayConfirmTarget] = useState<
    | { mode: 'single'; item: NormalizedPlannedItem }
    | {
        mode: 'batch';
        title: string;
        subtitle: string;
        items: NormalizedPlannedItem[];
        successMsg: string;
        clearSelection?: boolean;
      }
    | null
  >(null);
  const [payConfirmDate, setPayConfirmDate] = useState<string>(getTodayLocalDateStr());
  const [payConfirmTime, setPayConfirmTime] = useState<string>(() => getCurrentLocalTimeStr());
  const [payConfirmReserveId, setPayConfirmReserveId] = useState<string>('__cash__');
  const [confirmingPay, setConfirmingPay] = useState(false);

  // Shift / Reschedule Dialog
  const [shiftConfirmTarget, setShiftConfirmTarget] = useState<RescheduleTarget>(null);
  const [confirmingShift, setConfirmingShift] = useState(false);

  // Duplicate Dialog
  const [duplicateConfirmTarget, setDuplicateConfirmTarget] = useState<
    | { mode: 'single'; item: NormalizedPlannedItem }
    | {
        mode: 'batch';
        items: NormalizedPlannedItem[];
        card?: CreditCardConfig;
        title: string;
        subtitle: string;
        clearSelection?: boolean;
      }
    | null
  >(null);
  const [confirmingDuplicate, setConfirmingDuplicate] = useState(false);

  // Multi-period Expense Budget Modal
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [budgetModalCategory, setBudgetModalCategory] = useState<string | null>(null);
  const dayInspectorCardRef = useRef<HTMLDivElement>(null);

  const scrollToDayInspectorOnMobile = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        dayInspectorCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  useEffect(() => {
    let activeUid = '';
    const hydrateFromStorage = (uid: string) => {
      const loadedCards = planningStorage.getCards(uid);
      setCards(loadedCards);
      setTxCardMap(planningStorage.getTxCardMap(uid));
      setExpenseBudgets(planningStorage.getExpenseBudgets(uid));
      if (loadedCards.length > 0) {
        setSelectedCardId(prev => prev || loadedCards[0].id);
      }
    };

    getEffectiveUserId().then(uid => {
      const effectiveUid = uid || 'default';
      activeUid = effectiveUid;
      setUserId(effectiveUid);
      hydrateFromStorage(effectiveUid);
    });

    const handleSync = (e: Event) => {
      const detailUid = (e as CustomEvent)?.detail?.userId;
      const targetUid = detailUid || activeUid;
      if (targetUid) {
        hydrateFromStorage(targetUid);
      }
    };

    window.addEventListener('planning_data_synced', handleSync);
    return () => window.removeEventListener('planning_data_synced', handleSync);
  }, []);

  const expenseCategories = useMemo(() => {
    return (
      settings?.expense_categories || [
        'Combustível',
        'Manutenção',
        'Alimentação',
        'Plano de Internet',
        'Equipamento',
        'Trabalho',
        'Cartão de Crédito',
        'Outras Despesas',
        'Outros',
      ]
    );
  }, [settings]);

  const incomeCategories = useMemo(() => {
    return (
      settings?.income_categories || [
        'iFood',
        'Uber',
        '99Moto',
        'Pizzaria',
        'Frete do Dia',
        'Particular',
        'Gorjeta',
        'Outras Receitas',
        'Outros',
      ]
    );
  }, [settings]);

  const activeReserves = useMemo(() => {
    return (reserves || []).filter(r => r.status !== 'inactive');
  }, [reserves]);

  const reserveLookup = useMemo(() => {
    const map: Record<string, (typeof activeReserves)[number]> = {};
    (reserves || []).forEach(r => {
      map[r.id] = r;
    });
    return map;
  }, [reserves]);

  const suggestedBillReserve = useMemo(() => {
    if (entryMode !== 'bill' || !entryCategory) return null;
    return findMatchingReserveForExpense(entryCategory, activeReserves);
  }, [entryMode, entryCategory, activeReserves]);

  useEffect(() => {
    if (entryMode !== 'bill') return;
    if (suggestedBillReserve) {
      setBillReserveId(suggestedBillReserve.id);
    } else if (!billReserveId || !activeReserves.some(r => r.id === billReserveId)) {
      setBillReserveId(activeReserves[0]?.id || '');
    }
  }, [entryMode, suggestedBillReserve?.id, activeReserves, billReserveId]);

  const formatCurrency = (val: number) => {
    if (hideValues) return 'R$ •••••';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const todayStr = getTodayLocalDateStr();
  const todayMonthKey = todayStr.slice(0, 7);
  const currentMonthKey = format(currentMonth, 'yyyy-MM');
  const nextMonthKey = format(addMonths(currentMonth, 1), 'yyyy-MM');

  const navigateToMonth = (targetMonth: Date, preferredDayStr?: string) => {
    const mStart = startOfMonth(targetMonth);
    const mKey = format(mStart, 'yyyy-MM');
    setCurrentMonth(mStart);
    setSelectedBatchIds([]);
    if (preferredDayStr && preferredDayStr.slice(0, 7) === mKey) {
      setSelectedDayStr(preferredDayStr);
    } else if (mKey === todayMonthKey) {
      setSelectedDayStr(todayStr);
    } else {
      setSelectedDayStr(`${mKey}-01`);
    }
  };

  const bancaLivre = useMemo(() => {
    let rawNet = 0;
    (transactions || []).forEach(t => {
      if (t.payment_status === 'pending') return;
      const amount = Number(t.amount) || 0;
      if (
        t.category === 'Aporte Reserva' ||
        t.category === 'Resgate Reserva' ||
        t.category === 'Resgate de Reserva' ||
        (t as any).isReserveTx ||
        (t as any).isReserveAporte ||
        isTransferToCashReserveTx(t)
      ) {
        return;
      }
      if (t.type === 'income') rawNet += amount;
      else rawNet -= amount;
    });

    (investmentTransactions || []).forEach(tx => {
      if (tx.reserve_id) return;
      if ((tx as any).payment_status === 'pending') return;
      const amount = getInvestmentTransactionNetAmount(tx);
      if (tx.operation === 'buy') rawNet -= amount;
      else rawNet += amount;
    });

    (reserveTransactions || []).forEach(rt => {
      if (rt.payment_status === 'pending') return;
      if (rt.type === 'rendimento') {
        rawNet += Number(rt.amount) || 0;
      } else if (rt.type === 'utilizacao') {
        const cat = (rt.category || '').toLowerCase().trim();
        const isPureResgateToCash =
          !rt.linked_investment_id &&
          (isTransferToCashReserveTx(rt) ||
            !cat ||
            cat === 'resgate' ||
            cat === 'resgate reserva' ||
            cat === 'resgate de reserva' ||
            cat === 'outros');
        if (!isPureResgateToCash) {
          rawNet -= Number(rt.amount) || 0;
        }
      } else if (rt.type === 'aporte') {
        if (isInvestmentSaleReserveAporte(rt)) {
          rawNet += Number(rt.amount) || 0;
        }
      }
    });

    const totalInReserves = (reserves || []).reduce((sum, r) => sum + (r.saldo_atual || 0), 0);
    return (settings?.initial_balance || 0) + rawNet - totalInReserves;
  }, [transactions, investmentTransactions, reserveTransactions, reserves, settings?.initial_balance]);

  const plannedItems = useMemo(() => {
    const items: NormalizedPlannedItem[] = [];

    (transactions || []).forEach(t => {
      if (
        t.category === 'Aporte Reserva' ||
        t.category === 'Resgate Reserva' ||
        t.category === 'Resgate de Reserva' ||
        isTransferToCashReserveTx(t)
      ) {
        return;
      }
      const status: 'paid' | 'pending' = t.payment_status === 'pending' ? 'pending' : 'paid';
      const dueStr = (status === 'paid'
        ? (t.payment_date || t.due_date || t.date || '')
        : (t.due_date || t.date || '')
      ).split('T')[0];
      if (!dueStr) return;

      if (t.type === 'income') {
        const isPlannedIncome =
          status === 'pending' ||
          Boolean(t.is_recurring) ||
          Boolean(t.recurrence_group_id) ||
          Boolean(t.due_date && t.date && t.due_date !== t.date);

        if (!isPlannedIncome) {
          if (!showSpotPaidExpenses || dueStr.slice(0, 7) !== currentMonthKey) {
            return;
          }
        }

        items.push({
          id: t.id,
          kind: 'income',
          dateStr: dueStr,
          timeStr: getEffectiveItemTime(t),
          monthKey: dueStr.slice(0, 7),
          amount: Number(t.amount) || 0,
          category: t.category || 'Receita',
          description: t.description || t.category || 'Receita Prevista',
          paymentStatus: status,
          isCard: false,
          cardId: null,
          isReserveTx: false,
          recurrenceGroupId: t.recurrence_group_id,
          installmentNumber: t.installment_number,
          installmentTotal: t.installment_total,
          rawTx: t,
        });
        return;
      }

      if (t.type !== 'expense') return;

      const cardId = extractCardTagFromTransaction(t, txCardMap, cards);
      const isCard = Boolean(
        cardId ||
          t.description?.toLowerCase().includes('[cartão') ||
          t.description?.toLowerCase().includes('[cartao')
      );

      const isPlannedOrCard =
        status === 'pending' ||
        isCard ||
        Boolean(t.is_recurring) ||
        Boolean(t.recurrence_group_id) ||
        Boolean(t.installment_number) ||
        Boolean(t.due_date && t.date && t.due_date !== t.date);

      if (!isPlannedOrCard) {
        if (!showSpotPaidExpenses || dueStr.slice(0, 7) !== currentMonthKey) {
          return;
        }
      }

      items.push({
        id: t.id,
        kind: 'expense',
        dateStr: dueStr,
        timeStr: getEffectiveItemTime(t),
        monthKey: dueStr.slice(0, 7),
        amount: Number(t.amount) || 0,
        category: t.category || 'Outros',
        description: t.description || t.category || 'Despesa',
        paymentStatus: status,
        isCard,
        cardId,
        isReserveTx: false,
        recurrenceGroupId: t.recurrence_group_id,
        installmentNumber: t.installment_number,
        installmentTotal: t.installment_total,
        rawTx: t,
      });
    });

    (reserveTransactions || []).forEach(rt => {
      if (rt.type !== 'utilizacao') return;
      const status: 'paid' | 'pending' = rt.payment_status === 'pending' ? 'pending' : 'paid';
      const dueStr = (status === 'paid'
        ? (rt.payment_date || rt.due_date || rt.date || '')
        : (rt.due_date || rt.date || '')
      ).split('T')[0];
      if (!dueStr) return;
      const cardId = extractCardTagFromTransaction(rt as any, txCardMap, cards);
      const isCard = Boolean(
        cardId ||
          rt.description?.toLowerCase().includes('[cartão') ||
          rt.description?.toLowerCase().includes('[cartao')
      );
      const isPlanned =
        status === 'pending' ||
        isCard ||
        Boolean(rt.is_recurring) ||
        Boolean(rt.recurrence_group_id) ||
        Boolean(rt.due_date && rt.date && rt.due_date !== rt.date);

      if (!isPlanned) {
        if (!showSpotPaidExpenses || dueStr.slice(0, 7) !== currentMonthKey) {
          return;
        }
      }

      items.push({
        id: rt.id,
        kind: 'expense',
        dateStr: dueStr,
        timeStr: getEffectiveItemTime(rt),
        monthKey: dueStr.slice(0, 7),
        amount: Number(rt.amount) || 0,
        category: rt.category || 'Reserva',
        description: rt.description || rt.category || 'Uso de Reserva',
        paymentStatus: status,
        isCard,
        cardId,
        isReserveTx: true,
        recurrenceGroupId: rt.recurrence_group_id,
        installmentNumber: rt.installment_number,
        installmentTotal: rt.installment_total,
        rawTx: rt,
      });
    });

    return items.sort((a, b) =>
      compareByDateTimeAsc(
        { id: a.id, date: a.dateStr, time: a.timeStr, created_at: a.rawTx?.created_at },
        { id: b.id, date: b.dateStr, time: b.timeStr, created_at: b.rawTx?.created_at }
      )
    );
  }, [transactions, reserveTransactions, cards, txCardMap, currentMonthKey, showSpotPaidExpenses]);

  const cardLookup = useMemo(() => {
    const map: Record<string, CreditCardConfig> = {};
    cards.forEach(c => {
      map[c.id] = c;
    });
    return map;
  }, [cards]);

  const projectedRecurringItems = useMemo(() => {
    const groups: Record<string, NormalizedPlannedItem[]> = {};
    plannedItems.forEach(item => {
      if (!isAutoRenewRecurring(item.rawTx)) return;
      const gKey = item.recurrenceGroupId || item.id;
      if (!groups[gKey]) groups[gKey] = [];
      groups[gKey].push(item);
    });

    const minHorizon = addMonths(new Date(), 12);
    const viewedHorizon = endOfWeek(endOfMonth(addMonths(currentMonth, 4)), { weekStartsOn: 0 });
    const horizonEnd = viewedHorizon > minHorizon ? viewedHorizon : minHorizon;
    const horizonEndStr = format(horizonEnd, 'yyyy-MM-dd');

    const projected: NormalizedPlannedItem[] = [];

    Object.entries(groups).forEach(([gKey, groupItems]) => {
      const sortedDesc = [...groupItems].sort((a, b) => b.dateStr.localeCompare(a.dateStr));
      const pendingDesc = sortedDesc.filter(i => i.paymentStatus === 'pending');
      const anchor = pendingDesc[0] || sortedDesc[0];
      if (!anchor || !isAutoRenewRecurring(anchor.rawTx)) return;

      const freq = (anchor.rawTx?.recurrence_frequency as RecurrenceFrequency) || 'monthly';
      const existingDates = new Set(groupItems.map(i => i.dateStr));
      const existingMonths = new Set(groupItems.map(i => i.monthKey));
      const useMonthDedupe = !['daily', 'weekly', 'biweekly'].includes(freq);
      const anchorCard = anchor.cardId ? cardLookup[anchor.cardId] : null;

      for (let step = 1; step <= 120; step++) {
        let nextDateStr = calculateNextOccurrence(anchor.dateStr, freq, step);
        if (anchorCard && freq === 'monthly') {
          const [ny, nm] = nextDateStr.split('-').map(Number);
          if (ny && nm) {
            const maxDay = endOfMonth(new Date(ny, nm - 1, 1, 12, 0, 0)).getDate();
            const targetDay = Math.min(anchorCard.dueDay, maxDay);
            nextDateStr = `${ny}-${String(nm).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;
          }
        }

        if (nextDateStr > horizonEndStr) break;

        const nextMonthK = nextDateStr.slice(0, 7);
        if (existingDates.has(nextDateStr)) continue;
        if (useMonthDedupe && existingMonths.has(nextMonthK)) continue;

        existingDates.add(nextDateStr);
        existingMonths.add(nextMonthK);

        projected.push({
          id: `proj_${anchor.id}_${nextDateStr}`,
          kind: anchor.kind,
          dateStr: nextDateStr,
          timeStr: anchor.timeStr || null,
          monthKey: nextMonthK,
          amount: anchor.amount,
          category: anchor.category,
          description: anchor.description,
          paymentStatus: 'pending',
          isCard: anchor.isCard,
          cardId: anchor.cardId,
          isReserveTx: anchor.isReserveTx,
          recurrenceGroupId: gKey,
          installmentNumber: (anchor.installmentNumber || 1) + step,
          installmentTotal: null,
          rawTx: anchor.rawTx,
          isProjectedRecurring: true,
          projectedFromItem: anchor,
        });
      }
    });

    return projected;
  }, [plannedItems, currentMonth, cardLookup]);

  const calendarPlannedItems = useMemo(() => {
    return [...plannedItems, ...projectedRecurringItems].sort((a, b) =>
      compareByDateTimeAsc(
        { id: a.id, date: a.dateStr, time: a.timeStr, created_at: a.rawTx?.created_at },
        { id: b.id, date: b.dateStr, time: b.timeStr, created_at: b.rawTx?.created_at }
      )
    );
  }, [plannedItems, projectedRecurringItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const next7CutoffStr = format(addDays(new Date(todayStr + 'T12:00:00'), 7), 'yyyy-MM-dd');
    return calendarPlannedItems.filter(item => {
      if (filterCardId === 'no_card' && item.isCard) return false;
      if (filterCardId !== 'all' && filterCardId !== 'no_card' && item.cardId !== filterCardId) {
        return false;
      }

      if (kindFilter === 'cards' && !item.isCard) return false;
      if (kindFilter === 'bills' && (item.isCard || item.kind !== 'expense')) return false;
      if (kindFilter === 'incomes' && item.kind !== 'income') return false;

      if (statusFilter === 'pending' && item.paymentStatus !== 'pending') return false;
      if (statusFilter === 'paid' && item.paymentStatus !== 'paid') return false;
      if (
        statusFilter === 'overdue' &&
        (item.isProjectedRecurring || !(item.paymentStatus === 'pending' && item.dateStr < todayStr))
      ) {
        return false;
      }
      if (
        statusFilter === 'next7' &&
        (item.isProjectedRecurring ||
          item.paymentStatus !== 'pending' ||
          item.dateStr < todayStr ||
          item.dateStr > next7CutoffStr)
      ) {
        return false;
      }

      if (q) {
        const cName = item.cardId ? (cardLookup[item.cardId]?.name || '') : '';
        const haystack = `${item.description} ${item.category} ${cName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [calendarPlannedItems, filterCardId, kindFilter, statusFilter, searchQuery, todayStr, cardLookup]);

  const monthItems = useMemo(() => {
    return filteredItems.filter(item => item.monthKey === currentMonthKey);
  }, [filteredItems, currentMonthKey]);

  const monthSummary = useMemo(() => {
    let cardsPending = 0;
    let cashCardsPending = 0;
    let realCashCardsPending = 0;
    let simulatedCashCardsPending = 0;
    let cardsPaid = 0;

    let cashBillsPending = 0;
    let realCashBillsPending = 0;
    let simulatedCashBillsPending = 0;
    let reserveBillsPending = 0;
    let billsPaid = 0;

    let incomesPending = 0;
    let realIncomesPending = 0;
    let simulatedIncomesPending = 0;
    let incomesPaid = 0;
    let projectedCount = 0;

    calendarPlannedItems
      .filter(item => {
        if (item.monthKey !== currentMonthKey) return false;
        if (filterCardId === 'no_card') return !item.isCard;
        if (filterCardId !== 'all') return item.cardId === filterCardId;
        return true;
      })
      .forEach(item => {
        const isSimulated = Boolean(item.isProjectedRecurring);
        if (isSimulated) projectedCount += 1;

        if (item.kind === 'income') {
          if (item.paymentStatus === 'pending') {
            incomesPending += item.amount;
            if (isSimulated) simulatedIncomesPending += item.amount;
            else realIncomesPending += item.amount;
          } else {
            incomesPaid += item.amount;
          }
        } else if (item.isCard) {
          if (item.paymentStatus === 'pending') {
            cardsPending += item.amount;
            if (!item.isReserveTx) {
              cashCardsPending += item.amount;
              if (isSimulated) simulatedCashCardsPending += item.amount;
              else realCashCardsPending += item.amount;
            }
          } else {
            cardsPaid += item.amount;
          }
        } else {
          if (item.paymentStatus === 'pending') {
            if (item.isReserveTx) {
              reserveBillsPending += item.amount;
            } else {
              cashBillsPending += item.amount;
              if (isSimulated) simulatedCashBillsPending += item.amount;
              else realCashBillsPending += item.amount;
            }
          } else {
            billsPaid += item.amount;
          }
        }
      });

    const billsPending = cashBillsPending + reserveBillsPending;
    const totalPending = cardsPending + billsPending;
    const cashPendingTotal = cashCardsPending + cashBillsPending;
    const realCashPending = realCashCardsPending + realCashBillsPending;
    const simulatedCashPending = simulatedCashCardsPending + simulatedCashBillsPending;
    const totalPaid = cardsPaid + billsPaid;
    const projectedBalanceAfterMonth = bancaLivre + incomesPending - cashPendingTotal;
    const projectedBalanceRealOnly = bancaLivre + realIncomesPending - realCashPending;

    return {
      cardsTotal: cardsPending + cardsPaid,
      cardsPending,
      billsPending,
      cashBillsPending,
      reserveBillsPending,
      totalPending,
      cashPendingTotal,
      realCashPending,
      simulatedCashPending,
      totalPaid,
      incomesPending,
      realIncomesPending,
      simulatedIncomesPending,
      incomesPaid,
      projectedBalanceAfterMonth,
      projectedBalanceRealOnly,
      projectedCount,
    };
  }, [calendarPlannedItems, currentMonthKey, filterCardId, bancaLivre]);

  const cashflowScopeItems = useMemo(() => {
    return calendarPlannedItems.filter(item => {
      if (filterCardId === 'no_card') return !item.isCard;
      if (filterCardId !== 'all') return item.cardId === filterCardId;
      return true;
    });
  }, [calendarPlannedItems, filterCardId]);

  const dailyCashflow = useMemo(
    () => computeDailyCashflowProjection(cashflowScopeItems, currentMonth, bancaLivre, todayStr),
    [cashflowScopeItems, currentMonth, bancaLivre, todayStr]
  );

  const urgentItems = useMemo(
    () => getUrgentPlannedItems(plannedItems, todayStr, 3),
    [plannedItems, todayStr]
  );

  const globalPendingExpenseItems = useMemo(() => {
    return filteredItems.filter(
      item => !item.isProjectedRecurring && item.kind === 'expense' && item.paymentStatus === 'pending'
    );
  }, [filteredItems]);

  const globalPendingItemsAllKinds = useMemo(() => {
    return filteredItems.filter(item => !item.isProjectedRecurring && item.paymentStatus === 'pending');
  }, [filteredItems]);

  const scopedPendingList = useMemo(() => {
    return globalPendingItemsAllKinds.filter(item => {
      if (pendingScopeFilter === 'overdue') return item.dateStr < todayStr;
      if (pendingScopeFilter === 'current_month') return item.monthKey === currentMonthKey;
      if (pendingScopeFilter === 'future') return item.monthKey > currentMonthKey;
      return true;
    });
  }, [globalPendingItemsAllKinds, pendingScopeFilter, todayStr, currentMonthKey]);

  const globalPendingSummary = useMemo(() => {
    let totalPendingAll = 0;
    let totalPendingCardsAll = 0;
    let totalPendingBillsAll = 0;
    let totalPendingIncomesAll = 0;
    let overdueAllAmount = 0;
    let overdueAllCount = 0;

    plannedItems.forEach(item => {
      if (item.paymentStatus !== 'pending') return;
      if (filterCardId === 'no_card' && item.isCard) return;
      if (filterCardId !== 'all' && filterCardId !== 'no_card' && item.cardId !== filterCardId) return;

      if (item.kind === 'income') {
        totalPendingIncomesAll += item.amount;
        return;
      }

      totalPendingAll += item.amount;
      if (item.isCard) totalPendingCardsAll += item.amount;
      else totalPendingBillsAll += item.amount;

      if (item.dateStr < todayStr) {
        overdueAllAmount += item.amount;
        overdueAllCount += 1;
      }
    });

    return {
      totalPendingAll,
      totalPendingCardsAll,
      totalPendingBillsAll,
      totalPendingIncomesAll,
      overdueAllAmount,
      overdueAllCount,
      pendingCount: globalPendingExpenseItems.length,
    };
  }, [plannedItems, filterCardId, todayStr, globalPendingExpenseItems.length]);

  const cardInvoices = useMemo(() => {
    const map: Record<
      string,
      {
        currentMonthTotal: number;
        currentMonthPending: number;
        currentMonthPaid: number;
        currentMonthPendingIds: string[];
        nextMonthTotal: number;
        nextMonthPending: number;
        totalCommittedAllFuture: number;
      }
    > = {};

    cards.forEach(c => {
      map[c.id] = {
        currentMonthTotal: 0,
        currentMonthPending: 0,
        currentMonthPaid: 0,
        currentMonthPendingIds: [],
        nextMonthTotal: 0,
        nextMonthPending: 0,
        totalCommittedAllFuture: 0,
      };
    });

    calendarPlannedItems.forEach(item => {
      if (item.kind !== 'expense' || !item.cardId || !map[item.cardId]) return;
      const bucket = map[item.cardId];
      if (item.monthKey === currentMonthKey) {
        bucket.currentMonthTotal += item.amount;
        if (item.paymentStatus === 'pending') {
          bucket.currentMonthPending += item.amount;
          if (!item.isProjectedRecurring) {
            bucket.currentMonthPendingIds.push(item.id);
          }
        } else {
          bucket.currentMonthPaid += item.amount;
        }
      }
      if (item.monthKey === nextMonthKey) {
        bucket.nextMonthTotal += item.amount;
        if (item.paymentStatus === 'pending') {
          bucket.nextMonthPending += item.amount;
        }
      }
      if (!item.isProjectedRecurring && item.paymentStatus === 'pending') {
        bucket.totalCommittedAllFuture += item.amount;
      }
    });

    return map;
  }, [cards, calendarPlannedItems, currentMonthKey, nextMonthKey]);

  const installmentGroups = useMemo(() => {
    const groups: Record<
      string,
      {
        groupId: string;
        title: string;
        category: string;
        kind: 'expense' | 'income';
        cardId: string | null;
        items: NormalizedPlannedItem[];
        totalAmount: number;
        paidCount: number;
        pendingCount: number;
        remainingAmount: number;
        nextPendingItem: NormalizedPlannedItem | null;
      }
    > = {};

    plannedItems.forEach(item => {
      if (!item.recurrenceGroupId) return;
      if (filterCardId === 'no_card' && item.isCard) return;
      if (filterCardId !== 'all' && filterCardId !== 'no_card' && item.cardId !== filterCardId) return;

      const gid = item.recurrenceGroupId;
      if (!groups[gid]) {
        const cleanTitle = item.description
          .replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '')
          .replace(/\s*\(\d+\/\d+\)\s*$/, '')
          .trim();
        groups[gid] = {
          groupId: gid,
          title: cleanTitle || item.category,
          category: item.category,
          kind: item.kind,
          cardId: item.cardId,
          items: [],
          totalAmount: 0,
          paidCount: 0,
          pendingCount: 0,
          remainingAmount: 0,
          nextPendingItem: null,
        };
      }
      const g = groups[gid];
      g.items.push(item);
      g.totalAmount += item.amount;
      if (item.paymentStatus === 'paid') {
        g.paidCount += 1;
      } else {
        g.pendingCount += 1;
        g.remainingAmount += item.amount;
        if (!g.nextPendingItem || item.dateStr < g.nextPendingItem.dateStr) {
          g.nextPendingItem = item;
        }
      }
    });

    return Object.values(groups)
      .filter(g => g.items.length > 1 || g.items.some(i => isAutoRenewRecurring(i.rawTx)))
      .sort((a, b) => {
        if (a.pendingCount > 0 && b.pendingCount === 0) return -1;
        if (a.pendingCount === 0 && b.pendingCount > 0) return 1;
        const da = a.nextPendingItem?.dateStr || a.items[0]?.dateStr || '';
        const db = b.nextPendingItem?.dateStr || b.items[0]?.dateStr || '';
        return da.localeCompare(db);
      });
  }, [plannedItems, filterCardId]);

  const splitInstallments = useMemo(() => {
    const fixedInstallments: typeof installmentGroups = [];
    const autoSubscriptions: typeof installmentGroups = [];
    let fixedMonthlyCommitment = 0;
    let totalInstallmentsRemaining = 0;

    installmentGroups.forEach(group => {
      const hasAutoRenew = group.items.some(i => isAutoRenewRecurring(i.rawTx));
      const hasInstallmentShape = group.items.some(i => isItemInstallment(i));
      if (hasAutoRenew && !hasInstallmentShape) {
        autoSubscriptions.push(group);
        const refItem = group.nextPendingItem || group.items[0];
        if (refItem && refItem.kind === 'expense') {
          const freq = (refItem.rawTx?.recurrence_frequency as RecurrenceFrequency) || 'monthly';
          if (freq === 'weekly') fixedMonthlyCommitment += refItem.amount * 4.33;
          else if (freq === 'biweekly') fixedMonthlyCommitment += refItem.amount * 2.16;
          else if (freq === 'bimonthly') fixedMonthlyCommitment += refItem.amount / 2;
          else if (freq === 'quarterly') fixedMonthlyCommitment += refItem.amount / 3;
          else if (freq === 'semiannual') fixedMonthlyCommitment += refItem.amount / 6;
          else if (freq === 'yearly') fixedMonthlyCommitment += refItem.amount / 12;
          else fixedMonthlyCommitment += refItem.amount;
        }
      } else {
        fixedInstallments.push(group);
        if (group.kind === 'expense') {
          totalInstallmentsRemaining += group.remainingAmount;
        }
      }
    });

    return {
      fixedInstallments,
      autoSubscriptions,
      fixedMonthlyCommitment,
      totalInstallmentsRemaining,
    };
  }, [installmentGroups]);

  const monthCategoryBreakdown = useMemo(() => {
    const map: Record<string, { category: string; total: number; pending: number; paid: number; count: number }> = {};
    let grandTotal = 0;

    monthItems
      .filter(i => i.kind === 'expense')
      .forEach(item => {
        const cat = item.category || 'Outros';
        if (!map[cat]) map[cat] = { category: cat, total: 0, pending: 0, paid: 0, count: 0 };
        map[cat].total += item.amount;
        map[cat].count += 1;
        if (item.paymentStatus === 'pending') map[cat].pending += item.amount;
        else map[cat].paid += item.amount;
        grandTotal += item.amount;
      });

    return {
      grandTotal,
      rows: Object.values(map).sort((a, b) => b.total - a.total),
    };
  }, [monthItems]);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [currentMonth]);

  const itemsByDay = useMemo(() => {
    const map: Record<string, NormalizedPlannedItem[]> = {};
    filteredItems.forEach(item => {
      if (!map[item.dateStr]) map[item.dateStr] = [];
      map[item.dateStr].push(item);
    });
    return map;
  }, [filteredItems]);

  const selectedDayItems = itemsByDay[selectedDayStr] || [];
  const selectedDayPendingExpenses = useMemo(
    () =>
      selectedDayItems.filter(
        i => !i.isProjectedRecurring && i.kind === 'expense' && i.paymentStatus === 'pending'
      ),
    [selectedDayItems]
  );

  const selectedDaySummary = useMemo(() => {
    let totalExpenses = 0;
    let paidExpenses = 0;
    let pendingExpenses = 0;
    let totalIncomes = 0;
    let paidIncomes = 0;
    let pendingIncomes = 0;
    let overdueCount = 0;
    let projectedCount = 0;

    selectedDayItems.forEach(item => {
      if (item.isProjectedRecurring) projectedCount += 1;
      if (item.kind === 'income') {
        totalIncomes += item.amount;
        if (item.paymentStatus === 'paid') paidIncomes += item.amount;
        else pendingIncomes += item.amount;
      } else {
        totalExpenses += item.amount;
        if (item.paymentStatus === 'paid') paidExpenses += item.amount;
        else {
          pendingExpenses += item.amount;
          if (!item.isProjectedRecurring && item.dateStr < todayStr) overdueCount += 1;
        }
      }
    });

    const realPendingCount = selectedDayItems.filter(
      i => !i.isProjectedRecurring && i.paymentStatus === 'pending'
    ).length;
    const pendingCount = selectedDayItems.filter(i => i.paymentStatus === 'pending').length;
    const allSettled =
      selectedDayItems.length > 0 && realPendingCount === 0 && projectedCount === 0;
    const netDay = totalIncomes - totalExpenses;

    return {
      totalExpenses,
      paidExpenses,
      pendingExpenses,
      totalIncomes,
      paidIncomes,
      pendingIncomes,
      overdueCount,
      pendingCount,
      realPendingCount,
      projectedCount,
      allSettled,
      netDay,
    };
  }, [selectedDayItems, todayStr]);

  // Card Manager handlers
  const handleOpenNewCard = (fromEntryModal = false) => {
    setReopenEntryAfterCard(fromEntryModal);
    setEditingCard(null);
    setCardName('');
    setCardBrand('nubank');
    setCardColor('#820ad1');
    setCardDueDay('12');
    setCardAutoClosing(true);
    setCardClosingDay(String(computeAutoClosingDay(12, 'nubank')));
    setCardLimit('');
    setShowCardModal(true);
  };

  const handleOpenEditCard = (card: CreditCardConfig) => {
    setReopenEntryAfterCard(false);
    setEditingCard(card);
    setCardName(card.name);
    setCardBrand(card.brand);
    setCardColor(card.color);
    setCardClosingDay(String(card.closingDay));
    setCardDueDay(String(card.dueDay));
    setCardAutoClosing(card.closingDay === computeAutoClosingDay(card.dueDay, card.brand));
    setCardLimit(card.limit ? String(card.limit) : '');
    setShowCardModal(true);
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveUid = userId || (await getEffectiveUserId()) || 'default';
    if (!cardName.trim()) {
      toast.error('Informe o nome do cartão.');
      return;
    }

    const due = Math.max(1, Math.min(31, Number(cardDueDay) || 12));
    const closing = cardAutoClosing
      ? computeAutoClosingDay(due, cardBrand)
      : Math.max(1, Math.min(31, Number(cardClosingDay) || computeAutoClosingDay(due, cardBrand)));
    const parsedLimit = Number(cardLimit);
    const limitVal = !isNaN(parsedLimit) && parsedLimit > 0 ? parsedLimit : undefined;

    let nextCards: CreditCardConfig[];
    if (editingCard) {
      nextCards = cards.map(c =>
        c.id === editingCard.id
          ? {
              ...c,
              name: cardName.trim(),
              brand: cardBrand,
              color: cardColor,
              closingDay: closing,
              dueDay: due,
              limit: limitVal,
            }
          : c
      );
      const updatedCard = nextCards.find(c => c.id === editingCard.id) || null;
      if (updatedCard && invoiceInspectCard?.id === editingCard.id) {
        setInvoiceInspectCard(updatedCard);
      }
      toast.success('Cartão atualizado!');
    } else {
      const newCard: CreditCardConfig = {
        id: generateUUID(),
        name: cardName.trim(),
        brand: cardBrand,
        color: cardColor,
        closingDay: closing,
        dueDay: due,
        limit: limitVal,
        createdAt: new Date().toISOString(),
      };
      nextCards = [...cards, newCard];
      setSelectedCardId(newCard.id);
      toast.success(`Cartão "${newCard.name}" adicionado!`);
    }

    setUserId(effectiveUid);
    setCards(nextCards);
    planningStorage.saveCards(effectiveUid, nextCards);
    setShowCardModal(false);
    if (reopenEntryAfterCard) {
      setReopenEntryAfterCard(false);
      setEntryMode('card');
      setShowEntryModal(true);
    }
  };

  const handleDeleteCard = async (cardId: string) => {
    const effectiveUid = userId || (await getEffectiveUserId()) || 'default';
    const nextCards = cards.filter(c => c.id !== cardId);
    setCards(nextCards);
    planningStorage.saveCards(effectiveUid, nextCards);
    if (filterCardId === cardId) setFilterCardId('all');
    if (selectedCardId === cardId) setSelectedCardId(nextCards[0]?.id || '');
    if (invoiceInspectCard?.id === cardId) setInvoiceInspectCard(null);
    toast.success('Cartão removido.');
    setDeleteCardTarget(null);
  };

  // Entry Manager handlers
  const handleOpenNewEntry = (
    mode: 'card' | 'bill' | 'income' = 'card',
    defaultDate?: string,
    prefillCardId?: string,
    options?: {
      preset?: 'spot' | 'installment' | 'subscription';
      invoiceTarget?: CardInvoiceTarget;
    }
  ) => {
    const preset = mode === 'card' ? options?.preset : undefined;
    setEntryMode(mode);
    setEntryDate(defaultDate || selectedDayStr || getTodayLocalDateStr());
    setEntryTime(getCurrentLocalTimeStr());
    setEntryAmount('');
    setAmountInputType('total');
    setInstallments(preset === 'installment' ? '2' : '1');
    setEntryDescription('');
    setCardRepeatAuto(preset === 'subscription');
    setCardInvoiceTarget(mode === 'card' && options?.invoiceTarget ? options.invoiceTarget : 'auto');
    setBillRepeat(false);
    setBillRecurrenceMode('auto');
    setBillFrequency('monthly');
    setBillRepeatCount('6');
    setBillUseReserve(false);
    if (prefillCardId && cards.some(c => c.id === prefillCardId)) {
      setSelectedCardId(prefillCardId);
    } else if (cards.length > 0 && !selectedCardId) {
      setSelectedCardId(cards[0].id);
    }
    if (mode === 'income') {
      setEntryCategory(incomeCategories[0] || 'Outras Receitas');
    } else {
      setEntryCategory(mode === 'card' ? 'Cartão de Crédito' : expenseCategories[0] || 'Outras Despesas');
    }
    setShowEntryModal(true);
  };

  const selectedCardObj = cards.find(c => c.id === selectedCardId) || cards[0];

  const cardPreview = useMemo(() => {
    if (entryMode !== 'card' || !selectedCardObj) return null;
    const nInst = Math.max(1, Math.min(48, Number(installments) || 1));
    const parsedAmt = Number(entryAmount);
    const rawVal = !isNaN(parsedAmt) && parsedAmt > 0 ? parsedAmt : 0;
    const isPerInstallment = amountInputType === 'installment' && nInst > 1;
    const totalPurchase = isPerInstallment ? rawVal * nInst : rawVal;
    const perInstallment = isPerInstallment ? rawVal : totalPurchase / nInst;

    const opts = {
      forceFirstStatementMonthKey:
        cardInvoiceTarget === 'viewed_month'
          ? currentMonthKey
          : cardInvoiceTarget === 'next_month'
            ? nextMonthKey
            : undefined,
    };

    const first = computeCardStatementDueDate(
      entryDate,
      selectedCardObj.closingDay,
      selectedCardObj.dueDay,
      1,
      opts
    );
    const last = computeCardStatementDueDate(
      entryDate,
      selectedCardObj.closingDay,
      selectedCardObj.dueDay,
      nInst,
      opts
    );

    const autoFirst = computeCardStatementDueDate(
      entryDate,
      selectedCardObj.closingDay,
      selectedCardObj.dueDay,
      1
    );
    const isAutoInDifferentMonthThanViewed = autoFirst.statementMonthKey !== currentMonthKey;
    const nextRecurringDate = cardRepeatAuto
      ? calculateNextOccurrence(first.statementDueDate, billFrequency, 1)
      : null;

    return {
      nInst,
      totalPurchase,
      perInstallment,
      first,
      last,
      isAutoInDifferentMonthThanViewed,
      nextRecurringDate,
    };
  }, [
    entryMode,
    selectedCardObj,
    installments,
    entryAmount,
    amountInputType,
    cardInvoiceTarget,
    currentMonthKey,
    nextMonthKey,
    entryDate,
    cardRepeatAuto,
    billFrequency,
  ]);

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveUid = userId || (await getEffectiveUserId()) || 'default';
    const parsedAmt = Number(entryAmount);
    if (isNaN(parsedAmt) || parsedAmt <= 0) {
      toast.error('Informe um valor válido maior que zero.');
      return;
    }

    setSavingEntry(true);
    try {
      const chosenTime = normalizeTimeStr(entryTime) || getCurrentLocalTimeStr();
      const rawVal = parsedAmt;
      const batch: Transaction[] = [];

      if (entryMode === 'card') {
        if (!selectedCardObj) {
          toast.error('Cadastre ou selecione um cartão primeiro.');
          setSavingEntry(false);
          return;
        }

        const isAuto = cardRepeatAuto;
        const nInst = isAuto ? 1 : Math.max(1, Math.min(48, Number(installments) || 1));
        const isPerInstallment = !isAuto && amountInputType === 'installment' && nInst > 1;
        const totalPurchase = isPerInstallment ? rawVal * nInst : rawVal;
        const baseInstAmt = Math.floor((totalPurchase / nInst) * 100) / 100;
        const remainderCents = Math.round((totalPurchase - baseInstAmt * nInst) * 100) / 100;
        const groupId = nInst > 1 || isAuto ? generateUUID() : null;
        const labelDesc = entryDescription.trim() || entryCategory || 'Compra no cartão';

        const opts = {
          forceFirstStatementMonthKey:
            cardInvoiceTarget === 'viewed_month'
              ? currentMonthKey
              : cardInvoiceTarget === 'next_month'
                ? nextMonthKey
                : undefined,
        };

        const batchIds: string[] = [];

        if (isAuto) {
          const { statementDueDate } = computeCardStatementDueDate(
            entryDate,
            selectedCardObj.closingDay,
            selectedCardObj.dueDay,
            1,
            opts
          );

          if (billUseReserve) {
            const targetRes = activeReserves.find(r => r.id === billReserveId) || activeReserves[0];
            if (!targetRes) {
              toast.error('Selecione uma reserva válida.');
              setSavingEntry(false);
              return;
            }

            const rtId = await addReserveTransaction(
              {
                reserve_id: targetRes.id,
                type: 'utilizacao',
                amount: rawVal,
                date: statementDueDate,
                time: chosenTime,
                due_date: statementDueDate,
                category: entryCategory,
                description: `[Cartão ${selectedCardObj.name}] ${labelDesc}`,
                payment_status: 'pending',
                payment_date: null,
                is_recurring: true,
                recurrence_frequency: billFrequency,
                recurrence_installments: null,
                recurrence_group_id: groupId,
                installment_number: 1,
                installment_total: null,
                installment_index: 1,
                total_installments: null,
              },
              { silent: true }
            );
            if (rtId) {
              planningStorage.linkTxsToCard(effectiveUid, [rtId], selectedCardObj.id);
              setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
            }
          } else {
            const instId = generateUUID();
            const payload: Transaction = {
              id: instId,
              user_id: effectiveUid,
              type: 'expense',
              amount: rawVal,
              date: statementDueDate,
              time: chosenTime,
              due_date: statementDueDate,
              category: entryCategory,
              description: `[Cartão ${selectedCardObj.name}] ${labelDesc}`,
              payment_status: 'pending',
              payment_date: null,
              is_recurring: true,
              recurrence_frequency: billFrequency,
              recurrence_installments: null,
              recurrence_group_id: groupId,
              installment_number: 1,
              installment_total: null,
              card_id: selectedCardObj.id,
              card_name: selectedCardObj.name,
              created_at: new Date().toISOString(),
            };
            batch.push(payload);
            setTxTimeEntry(effectiveUid, instId, chosenTime);
            syncQueueManager.enqueue('transactions', 'insert', instId, payload);
            planningStorage.linkTxsToCard(effectiveUid, [instId], selectedCardObj.id);
            setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
          }

          const [y, m] = statementDueDate.split('-').map(Number);
          navigateToMonth(new Date(y, m - 1, 1, 12, 0, 0), statementDueDate);
          setRightPanelTab('day');
          toast.success(
            `Assinatura recorrente (${getFrequencyLabel(billFrequency)}) agendada na fatura do ${selectedCardObj.name}!`
          );
          setShowEntryModal(false);
          return;
        }

        if (billUseReserve) {
          const targetRes = activeReserves.find(r => r.id === billReserveId) || activeReserves[0];
          if (!targetRes) {
            toast.error('Selecione uma reserva válida.');
            setSavingEntry(false);
            return;
          }

          let firstDue = '';
          for (let i = 1; i <= nInst; i++) {
            const { statementDueDate } = computeCardStatementDueDate(
              entryDate,
              selectedCardObj.closingDay,
              selectedCardObj.dueDay,
              i,
              opts
            );
            if (i === 1) firstDue = statementDueDate;
            const instAmt =
              i === 1 ? Math.round((baseInstAmt + remainderCents) * 100) / 100 : baseInstAmt;
            const parcelSuffix = nInst > 1 ? ` (${i}/${nInst})` : '';
            const rtId = await addReserveTransaction(
              {
                reserve_id: targetRes.id,
                type: 'utilizacao',
                amount: instAmt,
                date: statementDueDate,
                time: chosenTime,
                due_date: statementDueDate,
                category: entryCategory,
                description: `[Cartão ${selectedCardObj.name}] ${labelDesc}${parcelSuffix}`,
                payment_status: 'pending',
                payment_date: null,
                is_recurring: nInst > 1,
                recurrence_frequency: nInst > 1 ? 'monthly' : undefined,
                recurrence_installments: nInst > 1 ? nInst : null,
                recurrence_group_id: groupId,
                installment_number: nInst > 1 ? i : null,
                installment_total: nInst > 1 ? nInst : null,
                installment_index: nInst > 1 ? i : null,
                total_installments: nInst > 1 ? nInst : null,
              },
              { silent: true }
            );
            if (rtId) batchIds.push(rtId);
          }

          if (batchIds.length > 0) {
            planningStorage.linkTxsToCard(effectiveUid, batchIds, selectedCardObj.id);
            setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
          }

          if (firstDue) {
            const [y, m] = firstDue.split('-').map(Number);
            navigateToMonth(new Date(y, m - 1, 1, 12, 0, 0), firstDue);
            setRightPanelTab('day');
          }

          const firstMonthLabel = firstDue
            ? format(new Date(firstDue + 'T12:00:00'), "MMM/yyyy", { locale: ptBR })
            : '';
          toast.success(
            nInst > 1
              ? `Compra ${nInst}x lançada na fatura de ${firstMonthLabel} (${selectedCardObj.name} • Reserva ${targetRes.name})!`
              : `Compra lançada na fatura de ${firstMonthLabel} (${selectedCardObj.name} • Reserva ${targetRes.name})!`
          );
          setShowEntryModal(false);
          return;
        }

        for (let i = 1; i <= nInst; i++) {
          const { statementDueDate } = computeCardStatementDueDate(
            entryDate,
            selectedCardObj.closingDay,
            selectedCardObj.dueDay,
            i,
            opts
          );
          const instId = generateUUID();
          batchIds.push(instId);
          const instAmt =
            i === 1 ? Math.round((baseInstAmt + remainderCents) * 100) / 100 : baseInstAmt;
          const parcelSuffix = nInst > 1 ? ` (${i}/${nInst})` : '';
          const payload: Transaction = {
            id: instId,
            user_id: effectiveUid,
            type: 'expense',
            amount: instAmt,
            date: statementDueDate,
            time: chosenTime,
            due_date: statementDueDate,
            category: entryCategory,
            description: `[Cartão ${selectedCardObj.name}] ${labelDesc}${parcelSuffix}`,
            payment_status: 'pending',
            payment_date: null,
            is_recurring: nInst > 1,
            recurrence_frequency: nInst > 1 ? 'monthly' : undefined,
            recurrence_installments: nInst > 1 ? nInst : null,
            recurrence_group_id: groupId,
            installment_number: nInst > 1 ? i : null,
            installment_total: nInst > 1 ? nInst : null,
            card_id: selectedCardObj.id,
            card_name: selectedCardObj.name,
            card_installments: nInst,
            card_installment_index: i,
            created_at: new Date().toISOString(),
          };
          batch.push(payload);
          setTxTimeEntry(effectiveUid, instId, chosenTime);
          syncQueueManager.enqueue('transactions', 'insert', instId, payload);
        }

        planningStorage.linkTxsToCard(effectiveUid, batchIds, selectedCardObj.id);
        setTxCardMap(planningStorage.getTxCardMap(effectiveUid));

        const firstDue = batch[0]?.date;
        if (firstDue) {
          const [y, m] = firstDue.split('-').map(Number);
          navigateToMonth(new Date(y, m - 1, 1, 12, 0, 0), firstDue);
          setRightPanelTab('day');
        }

        const firstMonthLabel = firstDue
          ? format(new Date(firstDue + 'T12:00:00'), "MMM/yyyy", { locale: ptBR })
          : '';
        toast.success(
          nInst > 1
            ? `Compra ${nInst}x lançada na fatura de ${firstMonthLabel} (${selectedCardObj.name})!`
            : `Compra lançada na fatura de ${firstMonthLabel} (${selectedCardObj.name})!`
        );
      } else {
        const isIncomeMode = entryMode === 'income';
        const isAutoRenew = billRepeat && billRecurrenceMode === 'auto';
        const nInst = billRepeat && billRecurrenceMode === 'fixed'
          ? Math.max(2, Math.min(36, Number(billRepeatCount) || 6))
          : 1;
        const groupId = billRepeat ? generateUUID() : null;
        const labelDesc =
          entryDescription.trim() ||
          entryCategory ||
          (isIncomeMode ? 'Receita prevista' : 'Conta agendada');

        if (!isIncomeMode && billUseReserve) {
          const targetRes = activeReserves.find(r => r.id === billReserveId) || activeReserves[0];
          if (!targetRes) {
            toast.error('Selecione uma reserva válida para pagar esta conta.');
            setSavingEntry(false);
            return;
          }

          for (let i = 1; i <= nInst; i++) {
            const instDate =
              i === 1 ? entryDate : calculateNextOccurrence(entryDate, billFrequency, i - 1);
            const parcelSuffix = !isAutoRenew && nInst > 1 ? ` (${i}/${nInst})` : '';
            await addReserveTransaction(
              {
                reserve_id: targetRes.id,
                type: 'utilizacao',
                amount: rawVal,
                date: instDate,
                time: chosenTime,
                due_date: instDate,
                category: entryCategory,
                description: `${labelDesc}${parcelSuffix}`,
                payment_status: 'pending',
                payment_date: null,
                is_recurring: billRepeat,
                recurrence_frequency: billRepeat ? billFrequency : undefined,
                recurrence_installments: billRepeat && !isAutoRenew ? nInst : null,
                recurrence_group_id: groupId,
                installment_number: billRepeat ? i : null,
                installment_total: billRepeat && !isAutoRenew ? nInst : null,
                installment_index: billRepeat ? i : null,
                total_installments: billRepeat && !isAutoRenew ? nInst : null,
              },
              { silent: true }
            );
          }

          const [y, m] = entryDate.split('-').map(Number);
          navigateToMonth(new Date(y, m - 1, 1, 12, 0, 0), entryDate);
          setRightPanelTab('day');
          toast.success(
            isAutoRenew
              ? `Conta recorrente (${getFrequencyLabel(billFrequency)}) agendada na reserva "${targetRes.name}"!`
              : nInst > 1
                ? `${nInst} contas agendadas na reserva "${targetRes.name}"!`
                : `Conta agendada para pagar com a reserva "${targetRes.name}"!`
          );
          setShowEntryModal(false);
          return;
        }

        for (let i = 1; i <= nInst; i++) {
          const instDate =
            i === 1 ? entryDate : calculateNextOccurrence(entryDate, billFrequency, i - 1);
          const instId = generateUUID();
          const parcelSuffix = !isAutoRenew && nInst > 1 ? ` (${i}/${nInst})` : '';
          const payload: Transaction = {
            id: instId,
            user_id: effectiveUid,
            type: isIncomeMode ? 'income' : 'expense',
            amount: rawVal,
            date: instDate,
            time: chosenTime,
            due_date: instDate,
            category: entryCategory,
            description: `${labelDesc}${parcelSuffix}`,
            payment_status: 'pending',
            payment_date: null,
            is_recurring: billRepeat,
            recurrence_frequency: billRepeat ? billFrequency : undefined,
            recurrence_installments: billRepeat && !isAutoRenew ? nInst : null,
            recurrence_group_id: groupId,
            installment_number: billRepeat ? i : null,
            installment_total: billRepeat && !isAutoRenew ? nInst : null,
            installment_index: billRepeat ? i : null,
            total_installments: billRepeat && !isAutoRenew ? nInst : null,
            created_at: new Date().toISOString(),
          };
          batch.push(payload);
          setTxTimeEntry(effectiveUid, instId, chosenTime);
          syncQueueManager.enqueue('transactions', 'insert', instId, payload);
        }

        const [y, m] = entryDate.split('-').map(Number);
        navigateToMonth(new Date(y, m - 1, 1, 12, 0, 0), entryDate);
        setRightPanelTab('day');
        toast.success(
          isIncomeMode
            ? isAutoRenew
              ? `Receita recorrente (${getFrequencyLabel(billFrequency)}) agendada!`
              : nInst > 1
                ? `${nInst} receitas recorrentes agendadas!`
                : 'Receita prevista agendada no calendário!'
            : isAutoRenew
              ? `Conta recorrente (${getFrequencyLabel(billFrequency)}) agendada! Próxima será gerada ao quitar.`
              : nInst > 1
                ? `${nInst} contas recorrentes agendadas!`
                : 'Conta agendada no calendário!'
        );
      }

      setTransactions(prev => {
        const next = [...batch, ...prev];
        cacheManager.set(`transactions_${effectiveUid}`, next, undefined, 'transactions');
        cacheManager.set('last_known_transactions', next, undefined, 'transactions');
        return next;
      });
      setShowEntryModal(false);
    } catch {
      toast.error('Erro ao salvar lançamento.');
    } finally {
      setSavingEntry(false);
    }
  };

  const handleTogglePayItem = (item: NormalizedPlannedItem) => {
    setPayConfirmDate(
      item.paymentStatus === 'pending'
        ? getTodayLocalDateStr()
        : item.rawTx?.payment_date || item.dateStr
    );
    setPayConfirmTime(
      item.paymentStatus === 'pending'
        ? getCurrentLocalTimeStr()
        : (item.timeStr || getEffectiveItemTime(item.rawTx) || '')
    );
    setPayConfirmReserveId(
      item.isReserveTx && item.rawTx?.reserve_id ? item.rawTx.reserve_id : '__cash__'
    );
    setPayConfirmTarget({ mode: 'single', item });
  };

  const handleConfirmPayToggle = async () => {
    if (!payConfirmTarget || confirmingPay) return;
    const effectiveUid = userId || (await getEffectiveUserId()) || 'default';
    const chosenPayDate = payConfirmDate || getTodayLocalDateStr();
    const chosenPayTime = normalizeTimeStr(payConfirmTime) || getCurrentLocalTimeStr();
    setConfirmingPay(true);

    try {
      if (payConfirmTarget.mode === 'batch') {
        for (const item of payConfirmTarget.items) {
          if (item.isReserveTx) {
            await updateReserveTransaction(
              item.id,
              { payment_status: 'paid', payment_date: chosenPayDate, time: chosenPayTime },
              { silent: true }
            );
          } else {
            await updateTransaction(
              item.id,
              { payment_status: 'paid', payment_date: chosenPayDate, time: chosenPayTime },
              { silent: true }
            );
          }
        }
        if (payConfirmTarget.clearSelection) {
          setSelectedBatchIds([]);
        }
        toast.success(payConfirmTarget.successMsg);
        setPayConfirmTarget(null);
        return;
      }

      const { item } = payConfirmTarget;
      const newStatus = item.paymentStatus === 'pending' ? 'paid' : 'pending';
      const newPayDate = newStatus === 'paid' ? chosenPayDate : null;
      const effectiveItemTime = newStatus === 'paid' ? chosenPayTime : (item.timeStr || null);
      const raw = item.rawTx || {};

      if (newStatus === 'paid' && item.kind === 'expense') {
        const useReserve = payConfirmReserveId !== '__cash__';
        const targetRes = useReserve
          ? activeReserves.find(r => r.id === payConfirmReserveId) || activeReserves[0]
          : null;
        const linkedCard = item.cardId ? getCardById(item.cardId) : null;
        const cleanDesc = (item.description || item.category || 'Despesa')
          .replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '')
          .trim();
        const taggedDesc = linkedCard ? `[Cartão ${linkedCard.name}] ${cleanDesc}` : cleanDesc;

        if (useReserve && targetRes) {
          if (item.isReserveTx) {
            await updateReserveTransaction(
              item.id,
              {
                reserve_id: targetRes.id,
                payment_status: 'paid',
                payment_date: newPayDate,
                time: chosenPayTime,
              },
              { silent: true }
            );
          } else {
            const newRtId = await addReserveTransaction(
              {
                reserve_id: targetRes.id,
                type: 'utilizacao',
                amount: item.amount,
                date: item.dateStr,
                time: chosenPayTime,
                due_date: item.dateStr,
                category: item.category,
                description: taggedDesc,
                payment_status: 'paid',
                payment_date: newPayDate,
                vehicle_id: raw.vehicle_id || undefined,
                ignore_in_charts: Boolean(raw.ignore_in_charts),
                is_recurring: Boolean(raw.is_recurring),
                recurrence_frequency: raw.recurrence_frequency,
                recurrence_installments: raw.recurrence_installments ?? null,
                recurrence_group_id: raw.recurrence_group_id ?? null,
                installment_number: raw.installment_number ?? null,
                installment_total: raw.installment_total ?? null,
                installment_index: raw.installment_index ?? raw.installment_number ?? null,
                total_installments: raw.total_installments ?? raw.installment_total ?? null,
              },
              { silent: true }
            );
            if (newRtId && linkedCard) {
              planningStorage.linkTxsToCard(effectiveUid, [newRtId], linkedCard.id);
            }
            if (isAutoRenewRecurring(raw) && raw.recurrence_group_id) {
              const nextDate = calculateNextOccurrence(
                item.dateStr,
                (raw.recurrence_frequency as RecurrenceFrequency) || 'monthly',
                1
              );
              const nextRtSource: any = {
                ...raw,
                id: newRtId || item.id,
                reserve_id: targetRes.id,
                type: 'utilizacao',
                date: item.dateStr,
                time: item.timeStr || chosenPayTime,
                due_date: item.dateStr,
                description: taggedDesc,
              };
              if (!hasExistingNextOccurrence(reserveTransactions, nextRtSource, raw.recurrence_group_id, nextDate)) {
                const nextRt = buildNextRecurringReserveTransaction(
                  nextRtSource,
                  nextDate,
                  raw.recurrence_group_id,
                  effectiveUid
                );
                setRtTimeEntry(effectiveUid, nextRt.id, nextRt.time);
                setReserveTransactions(prev => {
                  const nextState = [nextRt, ...prev];
                  cacheManager.set(`reserve_transactions_${effectiveUid}`, nextState, undefined, 'reserves');
                  return nextState;
                });
                syncQueueManager.enqueue('reserve_transactions', 'insert', nextRt.id, nextRt);
              }
            }
            planningStorage.unlinkTxFromCard(effectiveUid, item.id);
            await deleteTransaction(item.id, { silent: true });
            setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
          }
          toast.success(`Conta quitada na reserva "${targetRes.name}"!`);
          setPayConfirmTarget(null);
          return;
        }

        if (!useReserve && item.isReserveTx) {
          const newTxId = generateUUID();
          const newTxPayload: Transaction = {
            id: newTxId,
            user_id: effectiveUid,
            type: 'expense',
            amount: item.amount,
            date: item.dateStr,
            time: chosenPayTime,
            due_date: item.dateStr,
            category: item.category,
            description: taggedDesc,
            payment_status: 'paid',
            payment_date: newPayDate,
            card_id: linkedCard ? linkedCard.id : null,
            card_name: linkedCard ? linkedCard.name : null,
            vehicle_id: raw.vehicle_id || null,
            ignore_in_charts: Boolean(raw.ignore_in_charts),
            is_recurring: Boolean(raw.is_recurring),
            recurrence_frequency: raw.recurrence_frequency,
            recurrence_installments: raw.recurrence_installments ?? null,
            recurrence_group_id: raw.recurrence_group_id ?? null,
            installment_number: raw.installment_number ?? null,
            installment_total: raw.installment_total ?? null,
            installment_index: raw.installment_index ?? raw.installment_number ?? null,
            total_installments: raw.total_installments ?? raw.installment_total ?? null,
            created_at: new Date().toISOString(),
          };
          const extraBatch: Transaction[] = [newTxPayload];
          setTxTimeEntry(effectiveUid, newTxId, chosenPayTime);
          if (isAutoRenewRecurring(raw) && raw.recurrence_group_id) {
            const nextDate = calculateNextOccurrence(
              item.dateStr,
              (raw.recurrence_frequency as RecurrenceFrequency) || 'monthly',
              1
            );
            if (!hasExistingNextOccurrence(transactions, newTxPayload, raw.recurrence_group_id, nextDate)) {
              const nextTx = buildNextRecurringTransaction(
                { ...newTxPayload, time: item.timeStr || chosenPayTime },
                nextDate,
                raw.recurrence_group_id,
                effectiveUid
              );
              extraBatch.push(nextTx);
              setTxTimeEntry(effectiveUid, nextTx.id, nextTx.time);
              syncQueueManager.enqueue('transactions', 'insert', nextTx.id, nextTx);
            }
          }
          syncQueueManager.enqueue('transactions', 'insert', newTxId, newTxPayload);
          setTransactions(prev => {
            const next = [...extraBatch, ...prev];
            cacheManager.set(`transactions_${effectiveUid}`, next, undefined, 'transactions');
            cacheManager.set('last_known_transactions', next, undefined, 'transactions');
            return next;
          });
          planningStorage.unlinkTxFromCard(effectiveUid, item.id);
          if (linkedCard) {
            planningStorage.linkTxsToCard(effectiveUid, [newTxId], linkedCard.id);
          }
          setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
          await deleteReserveTransaction(item.id, { silent: true });
          toast.success('Conta quitada no Caixa Livre!');
          setPayConfirmTarget(null);
          return;
        }
      }

      if (item.isReserveTx) {
        await updateReserveTransaction(
          item.id,
          {
            payment_status: newStatus,
            payment_date: newPayDate,
            ...(newStatus === 'paid' ? { time: effectiveItemTime } : {}),
          },
          { silent: true }
        );
        toast.success(newStatus === 'paid' ? 'Conta da reserva quitada!' : 'Conta reaberta como pendente.');
      } else {
        await updateTransaction(
          item.id,
          {
            payment_status: newStatus,
            payment_date: newPayDate,
            ...(newStatus === 'paid' ? { time: effectiveItemTime } : {}),
          },
          { silent: true }
        );
        if (item.kind === 'income') {
          toast.success(newStatus === 'paid' ? 'Receita confirmada no caixa!' : 'Receita reaberta como prevista.');
        } else {
          toast.success(newStatus === 'paid' ? 'Conta quitada!' : 'Conta reaberta como pendente.');
        }
      }
      setPayConfirmTarget(null);
    } catch {
      toast.error('Erro ao atualizar status.');
    } finally {
      setConfirmingPay(false);
    }
  };

  const handleConfirmReschedule = async (choice: RescheduleChoice) => {
    if (!shiftConfirmTarget || confirmingShift) return;
    setConfirmingShift(true);
    try {
      const targets =
        shiftConfirmTarget.mode === 'single' ? [shiftConfirmTarget.item] : shiftConfirmTarget.items;

      for (const item of targets) {
        const nextDate = computeRescheduledDate(item.dateStr, choice);
        if (item.isReserveTx) {
          await updateReserveTransaction(
            item.id,
            { date: nextDate, due_date: nextDate },
            { silent: true }
          );
        } else {
          await updateTransaction(
            item.id,
            { date: nextDate, due_date: nextDate },
            { silent: true }
          );
        }
      }

      if (shiftConfirmTarget.mode === 'single') {
        const nextDate = computeRescheduledDate(shiftConfirmTarget.item.dateStr, choice);
        const label = format(new Date(nextDate + 'T12:00:00'), 'dd/MM/yyyy');
        toast.success(
          shiftConfirmTarget.item.isCard
            ? `Reagendado para ${format(new Date(nextDate + 'T12:00:00'), 'MMM/yyyy', { locale: ptBR })} (${label})!`
            : `Vencimento alterado para ${label}!`
        );
      } else {
        setSelectedBatchIds([]);
        toast.success(`${targets.length} lançamento(s) reagendado(s) com sucesso!`);
      }
      setShiftConfirmTarget(null);
    } catch {
      toast.error('Erro ao reagendar lançamento(s).');
    } finally {
      setConfirmingShift(false);
    }
  };

  const handleMoveItemToCurrentMonth = async (item: NormalizedPlannedItem) => {
    const targetYear = currentMonth.getFullYear();
    const targetMonthIdx = currentMonth.getMonth();
    const maxDay = endOfMonth(currentMonth).getDate();
    const origDay = Number(item.dateStr.split('-')[2]) || 1;
    const clampedDay = Math.max(1, Math.min(origDay, maxDay));
    const targetDate = `${targetYear}-${String(targetMonthIdx + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;

    try {
      if (item.isReserveTx) {
        await updateReserveTransaction(item.id, {
          date: targetDate,
          due_date: targetDate,
        });
      } else {
        await updateTransaction(
          item.id,
          { date: targetDate, due_date: targetDate },
          { silent: true }
        );
      }
      toast.success(`Movido para ${format(new Date(targetDate + 'T12:00:00'), 'dd/MM/yyyy')}!`);
    } catch {
      toast.error('Erro ao mover para este mês.');
    }
  };

  const handleDuplicateItemNextMonth = async (
    item: NormalizedPlannedItem,
    opts?: { silent?: boolean }
  ) => {
    const effectiveUid = userId || (await getEffectiveUserId()) || 'default';
    const nextDate = calculateNextOccurrence(item.dateStr, 'monthly', 1);
    const raw = item.rawTx || {};
    const linkedCard = item.cardId ? cardLookup[item.cardId] || null : null;
    const baseCleanDesc = (item.description || item.category || 'Lançamento')
      .replace(/\s*\(\d+\/\d+\)\s*$/, '')
      .replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '')
      .trim();
    const finalDesc = linkedCard ? `[Cartão ${linkedCard.name}] ${baseCleanDesc}` : baseCleanDesc;

    if (item.isReserveTx) {
      const targetResId = raw.reserve_id || activeReserves[0]?.id;
      if (!targetResId) {
        if (!opts?.silent) toast.error('Reserva de origem não encontrada para copiar.');
        return;
      }
      const newRtId = await addReserveTransaction(
        {
          reserve_id: targetResId,
          type: 'utilizacao',
          amount: item.amount,
          date: nextDate,
          time: item.timeStr || null,
          due_date: nextDate,
          category: item.category,
          description: finalDesc,
          payment_status: 'pending',
          payment_date: null,
          vehicle_id: raw.vehicle_id || undefined,
          ignore_in_charts: Boolean(raw.ignore_in_charts),
        },
        { silent: true }
      );
      if (newRtId && linkedCard) {
        planningStorage.linkTxsToCard(effectiveUid, [newRtId], linkedCard.id);
        setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
      }
    } else {
      const newId = generateUUID();
      const dupTime = item.timeStr || null;
      const payload: Transaction = {
        id: newId,
        user_id: effectiveUid,
        type: item.kind,
        amount: item.amount,
        date: nextDate,
        time: dupTime,
        due_date: nextDate,
        category: item.category,
        description: finalDesc,
        payment_status: 'pending',
        payment_date: null,
        card_id: linkedCard ? linkedCard.id : null,
        card_name: linkedCard ? linkedCard.name : null,
        vehicle_id: raw.vehicle_id || null,
        ignore_in_charts: Boolean(raw.ignore_in_charts),
        created_at: new Date().toISOString(),
      };
      setTxTimeEntry(effectiveUid, newId, dupTime);
      syncQueueManager.enqueue('transactions', 'insert', newId, payload);
      if (linkedCard) {
        planningStorage.linkTxsToCard(effectiveUid, [newId], linkedCard.id);
        setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
      }
      setTransactions(prev => {
        const next = [payload, ...prev];
        cacheManager.set(`transactions_${effectiveUid}`, next, undefined, 'transactions');
        cacheManager.set('last_known_transactions', next, undefined, 'transactions');
        return next;
      });
    }

    if (!opts?.silent) {
      toast.success(
        linkedCard
          ? `Copiado para a fatura de ${format(new Date(nextDate + 'T12:00:00'), 'dd/MM/yyyy')} (${linkedCard.name})!`
          : `Copiado para ${format(new Date(nextDate + 'T12:00:00'), 'dd/MM/yyyy')}!`
      );
    }
  };

  const handleRequestDuplicateCardInvoice = (card: CreditCardConfig) => {
    const invoiceItems = plannedItems.filter(
      item =>
        item.kind === 'expense' &&
        item.cardId === card.id &&
        item.monthKey === currentMonthKey
    );
    if (invoiceItems.length === 0) return;
    setDuplicateConfirmTarget({
      mode: 'batch',
      items: invoiceItems,
      card,
      title: `Copiar Fatura (${card.name}) para Próxima Fatura?`,
      subtitle: `Será criada uma cópia pendente de cada item de ${format(currentMonth, 'MMM/yy', { locale: ptBR })} na fatura de ${format(addMonths(currentMonth, 1), 'MMM/yy', { locale: ptBR })}, mantendo a fatura atual intacta.`,
    });
  };

  const handleRequestBatchDuplicateNextMonth = () => {
    const targets = monthItems.filter(i => selectedBatchIds.includes(i.id));
    if (targets.length === 0) return;
    setDuplicateConfirmTarget({
      mode: 'batch',
      items: targets,
      title: `Copiar ${targets.length} Lançamento(s) para o Próximo Mês?`,
      subtitle: `Será criada uma nova cópia pendente no próximo mês/fatura para cada item selecionado, mantendo os originais intactos.`,
      clearSelection: true,
    });
  };

  const handleConfirmDuplicateNextMonth = async () => {
    if (!duplicateConfirmTarget || confirmingDuplicate) return;
    setConfirmingDuplicate(true);
    try {
      if (duplicateConfirmTarget.mode === 'single') {
        await handleDuplicateItemNextMonth(duplicateConfirmTarget.item);
      } else {
        for (const item of duplicateConfirmTarget.items) {
          await handleDuplicateItemNextMonth(item, { silent: true });
        }
        if (duplicateConfirmTarget.clearSelection) {
          setSelectedBatchIds([]);
        }
        toast.success(
          duplicateConfirmTarget.card
            ? `${duplicateConfirmTarget.items.length} item(ns) da fatura do ${duplicateConfirmTarget.card.name} copiado(s) para ${format(addMonths(currentMonth, 1), 'MMM/yy', { locale: ptBR })}!`
            : `${duplicateConfirmTarget.items.length} lançamento(s) copiado(s) para o próximo mês!`
        );
      }
      setDuplicateConfirmTarget(null);
    } catch {
      toast.error('Erro ao copiar lançamento para a próxima fatura/mês.');
    } finally {
      setConfirmingDuplicate(false);
    }
  };

  const handleSettleDayPending = () => {
    if (selectedDayPendingExpenses.length === 0) return;
    setPayConfirmDate(getTodayLocalDateStr());
    setPayConfirmTime(getCurrentLocalTimeStr());
    setPayConfirmReserveId('__cash__');
    setPayConfirmTarget({
      mode: 'batch',
      title: `Quitar ${selectedDayPendingExpenses.length} Conta(s) do Dia?`,
      subtitle: `Dia ${format(new Date(selectedDayStr + 'T12:00:00'), "dd 'de' MMMM", { locale: ptBR })}`,
      items: selectedDayPendingExpenses,
      successMsg: `${selectedDayPendingExpenses.length} contas do dia quitadas!`,
    });
  };

  const handleSettleAllOverdue = () => {
    const overdueItems = globalPendingExpenseItems.filter(i => i.dateStr < todayStr);
    if (overdueItems.length === 0) return;
    setPayConfirmDate(getTodayLocalDateStr());
    setPayConfirmTime(getCurrentLocalTimeStr());
    setPayConfirmReserveId('__cash__');
    setPayConfirmTarget({
      mode: 'batch',
      title: `Quitar ${overdueItems.length} Conta(s) Vencida(s)?`,
      subtitle: 'Todas as despesas pendentes com vencimento anterior a hoje serão quitadas.',
      items: overdueItems,
      successMsg: `${overdueItems.length} contas vencidas quitadas!`,
    });
  };

  const handleBatchSettleSelected = () => {
    const targets = monthItems.filter(i => selectedBatchIds.includes(i.id) && i.paymentStatus === 'pending');
    if (targets.length === 0) return;
    setPayConfirmDate(getTodayLocalDateStr());
    setPayConfirmTime(getCurrentLocalTimeStr());
    setPayConfirmReserveId('__cash__');
    setPayConfirmTarget({
      mode: 'batch',
      title: `Quitar ${targets.length} Lançamento(s) Selecionado(s)?`,
      subtitle: 'Os itens selecionados pendentes serão marcados como quitados/recebidos.',
      items: targets,
      successMsg: `${targets.length} lançamento(s) quitado(s)!`,
      clearSelection: true,
    });
  };

  const handleRequestBatchShiftNextMonth = () => {
    const targets = monthItems.filter(i => selectedBatchIds.includes(i.id));
    if (targets.length === 0) return;
    setShiftConfirmTarget({ mode: 'batch', items: targets, deltaMonths: 1 });
  };

  const handleSettleCardInvoice = (card: CreditCardConfig) => {
    const pendingItems = plannedItems.filter(
      item =>
        item.kind === 'expense' &&
        item.cardId === card.id &&
        item.monthKey === currentMonthKey &&
        item.paymentStatus === 'pending'
    );
    if (pendingItems.length === 0) return;

    const totalPending = pendingItems.reduce((sum, item) => sum + item.amount, 0);
    const firstReserveId = pendingItems[0]?.rawTx?.reserve_id;
    const allSameReserve =
      pendingItems.every(i => i.isReserveTx && i.rawTx?.reserve_id === firstReserveId) &&
      Boolean(firstReserveId);

    setSettleInvoiceModal({ card, pendingItems, totalPending });
    setSettleInvoiceDate(getTodayLocalDateStr());
    setSettleInvoiceTime(getCurrentLocalTimeStr());
    setSettleInvoiceReserveId(allSameReserve && firstReserveId ? firstReserveId : '__cash__');
  };

  const handleConfirmSettleCardInvoice = async () => {
    if (!settleInvoiceModal || settlingInvoice) return;
    const { card, pendingItems } = settleInvoiceModal;
    if (pendingItems.length === 0) return;

    const effectiveUid = userId || (await getEffectiveUserId()) || 'default';
    const payDate = settleInvoiceDate || getTodayLocalDateStr();
    const payTime = normalizeTimeStr(settleInvoiceTime) || getCurrentLocalTimeStr();
    const useReserve = settleInvoiceReserveId !== '__cash__';
    const targetRes = useReserve
      ? activeReserves.find(r => r.id === settleInvoiceReserveId) || activeReserves[0]
      : null;

    if (useReserve && !targetRes) {
      toast.error('Selecione uma reserva válida para quitar a fatura.');
      return;
    }

    setSettlingInvoice(true);
    try {
      for (const item of pendingItems) {
        const raw = item.rawTx || {};
        const cleanDesc = (item.description || item.category || 'Compra no cartão')
          .replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '')
          .trim();
        const cardTaggedDesc = `[Cartão ${card.name}] ${cleanDesc}`;

        if (useReserve && targetRes) {
          if (item.isReserveTx) {
            await updateReserveTransaction(
              item.id,
              {
                reserve_id: targetRes.id,
                description: cardTaggedDesc,
                payment_status: 'paid',
                payment_date: payDate,
                time: payTime,
              },
              { silent: true }
            );
            planningStorage.linkTxsToCard(effectiveUid, [item.id], card.id);
          } else {
            const newRtId = await addReserveTransaction(
              {
                reserve_id: targetRes.id,
                type: 'utilizacao',
                amount: item.amount,
                date: item.dateStr,
                time: payTime,
                due_date: item.dateStr,
                category: item.category,
                description: cardTaggedDesc,
                payment_status: 'paid',
                payment_date: payDate,
                vehicle_id: raw.vehicle_id || undefined,
                ignore_in_charts: Boolean(raw.ignore_in_charts),
                is_recurring: Boolean(raw.is_recurring),
                recurrence_frequency: raw.recurrence_frequency,
                recurrence_installments: raw.recurrence_installments ?? null,
                recurrence_group_id: raw.recurrence_group_id ?? null,
                installment_number: raw.installment_number ?? null,
                installment_total: raw.installment_total ?? null,
                installment_index: raw.installment_index ?? raw.installment_number ?? null,
                total_installments: raw.total_installments ?? raw.installment_total ?? null,
              },
              { silent: true }
            );
            if (newRtId) {
              planningStorage.linkTxsToCard(effectiveUid, [newRtId], card.id);
            }
            if (isAutoRenewRecurring(raw) && raw.recurrence_group_id) {
              const nextDate = calculateNextOccurrence(
                item.dateStr,
                (raw.recurrence_frequency as RecurrenceFrequency) || 'monthly',
                1
              );
              const nextRtSource: any = {
                ...raw,
                id: newRtId || item.id,
                reserve_id: targetRes.id,
                type: 'utilizacao',
                date: item.dateStr,
                time: item.timeStr || payTime,
                due_date: item.dateStr,
                description: cardTaggedDesc,
              };
              if (!hasExistingNextOccurrence(reserveTransactions, nextRtSource, raw.recurrence_group_id, nextDate)) {
                const nextRt = buildNextRecurringReserveTransaction(
                  nextRtSource,
                  nextDate,
                  raw.recurrence_group_id,
                  effectiveUid
                );
                setRtTimeEntry(effectiveUid, nextRt.id, nextRt.time);
                setReserveTransactions(prev => {
                  const nextState = [nextRt, ...prev];
                  cacheManager.set(`reserve_transactions_${effectiveUid}`, nextState, undefined, 'reserves');
                  return nextState;
                });
                syncQueueManager.enqueue('reserve_transactions', 'insert', nextRt.id, nextRt);
                planningStorage.linkTxsToCard(effectiveUid, [nextRt.id], card.id);
              }
            }
            planningStorage.unlinkTxFromCard(effectiveUid, item.id);
            await deleteTransaction(item.id, { silent: true });
          }
        } else {
          if (item.isReserveTx) {
            const newTxId = generateUUID();
            const newTxPayload: Transaction = {
              id: newTxId,
              user_id: effectiveUid,
              type: 'expense',
              amount: item.amount,
              date: item.dateStr,
              time: payTime,
              due_date: item.dateStr,
              category: item.category,
              description: cardTaggedDesc,
              payment_status: 'paid',
              payment_date: payDate,
              card_id: card.id,
              card_name: card.name,
              vehicle_id: raw.vehicle_id || null,
              ignore_in_charts: Boolean(raw.ignore_in_charts),
              is_recurring: Boolean(raw.is_recurring),
              recurrence_frequency: raw.recurrence_frequency,
              recurrence_installments: raw.recurrence_installments ?? null,
              recurrence_group_id: raw.recurrence_group_id ?? null,
              installment_number: raw.installment_number ?? null,
              installment_total: raw.installment_total ?? null,
              installment_index: raw.installment_index ?? raw.installment_number ?? null,
              total_installments: raw.total_installments ?? raw.installment_total ?? null,
              created_at: new Date().toISOString(),
            };
            const extraBatch: Transaction[] = [newTxPayload];
            const cardLinkIds: string[] = [newTxId];
            setTxTimeEntry(effectiveUid, newTxId, payTime);
            if (isAutoRenewRecurring(raw) && raw.recurrence_group_id) {
              const nextDate = calculateNextOccurrence(
                item.dateStr,
                (raw.recurrence_frequency as RecurrenceFrequency) || 'monthly',
                1
              );
              if (!hasExistingNextOccurrence(transactions, newTxPayload, raw.recurrence_group_id, nextDate)) {
                const nextTx = buildNextRecurringTransaction(
                  { ...newTxPayload, time: item.timeStr || payTime },
                  nextDate,
                  raw.recurrence_group_id,
                  effectiveUid
                );
                extraBatch.push(nextTx);
                cardLinkIds.push(nextTx.id);
                setTxTimeEntry(effectiveUid, nextTx.id, nextTx.time);
                syncQueueManager.enqueue('transactions', 'insert', nextTx.id, nextTx);
              }
            }
            syncQueueManager.enqueue('transactions', 'insert', newTxId, newTxPayload);
            setTransactions(prev => {
              const next = [...extraBatch, ...prev];
              cacheManager.set(`transactions_${effectiveUid}`, next, undefined, 'transactions');
              cacheManager.set('last_known_transactions', next, undefined, 'transactions');
              return next;
            });
            planningStorage.linkTxsToCard(effectiveUid, cardLinkIds, card.id);
            planningStorage.unlinkTxFromCard(effectiveUid, item.id);
            await deleteReserveTransaction(item.id, { silent: true });
          } else {
            await updateTransaction(
              item.id,
              { payment_status: 'paid', payment_date: payDate, time: payTime },
              { silent: true }
            );
          }
        }
      }

      setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
      toast.success(
        useReserve && targetRes
          ? `Fatura do ${card.name} quitada com a reserva "${targetRes.name}" (${pendingItems.length} itens)!`
          : `Fatura do ${card.name} quitada no Caixa Livre (${pendingItems.length} itens)!`
      );
      setSettleInvoiceModal(null);
    } catch {
      toast.error('Erro ao quitar fatura do cartão.');
    } finally {
      setSettlingInvoice(false);
    }
  };

  const handleSettleInstallmentItems = (items: NormalizedPlannedItem[], label?: string) => {
    const targets = items.filter(p => !p.isProjectedRecurring && p.paymentStatus === 'pending');
    if (targets.length === 0) return;
    setPayConfirmDate(getTodayLocalDateStr());
    setPayConfirmTime(getCurrentLocalTimeStr());
    setPayConfirmReserveId('__cash__');
    setPayConfirmTarget({
      mode: 'batch',
      title: `Antecipar / Quitar ${targets.length} Parcela(s) Restante(s)?`,
      subtitle: label
        ? `Todas as parcelas pendentes de "${label}" serão marcadas como pagas.`
        : 'Todas as parcelas pendentes deste grupo serão marcadas como pagas.',
      items: targets,
      successMsg: `${targets.length} parcela(s) quitada(s) com sucesso!`,
    });
  };

  const handleSettleInstallmentGroup = (groupId: string) => {
    const targets = plannedItems.filter(
      p => p.recurrenceGroupId === groupId && p.paymentStatus === 'pending'
    );
    handleSettleInstallmentItems(targets);
  };

  const handleStopRecurringItem = async (item: NormalizedPlannedItem) => {
    const baseItem = item.projectedFromItem || item;
    if (!baseItem || baseItem.isProjectedRecurring) return;
    const gid = baseItem.recurrenceGroupId;
    const groupTargets = gid
      ? plannedItems.filter(
          p =>
            p.recurrenceGroupId === gid &&
            (Boolean(p.rawTx?.is_recurring) || isAutoRenewRecurring(p.rawTx))
        )
      : [];
    const targets = groupTargets.length > 0 ? groupTargets : [baseItem];
    try {
      for (const target of targets) {
        if (target.isReserveTx) {
          await updateReserveTransaction(target.id, { is_recurring: false }, { silent: true });
        } else {
          await updateTransaction(target.id, { is_recurring: false }, { silent: true });
        }
      }
      toast.success('Renovação automática encerrada. O histórico foi mantido.');
    } catch {
      toast.error('Erro ao encerrar renovação automática.');
    }
  };

  const editingGroupSiblings = useMemo(() => {
    if (!editingItem?.recurrenceGroupId) return [];
    const gid = editingItem.recurrenceGroupId;
    return plannedItems
      .filter(p => p.recurrenceGroupId === gid)
      .sort((a, b) => {
        const ia = Number(a.installmentNumber || a.rawTx?.installment_number || a.rawTx?.installment_index || 0);
        const ib = Number(b.installmentNumber || b.rawTx?.installment_number || b.rawTx?.installment_index || 0);
        if (ia !== ib && ia > 0 && ib > 0) return ia - ib;
        return a.dateStr.localeCompare(b.dateStr);
      });
  }, [editingItem, plannedItems]);

  const handleOpenEditItem = (
    item: NormalizedPlannedItem,
    initialScope: 'single' | 'future' | 'all' = 'single'
  ) => {
    setEditingItem(item);
    setEditAmount(String(item.amount));
    setEditDate(item.dateStr);
    setEditTime(item.timeStr || getEffectiveItemTime(item.rawTx) || '');
    setEditOriginalDate(item.dateStr);
    setEditCategory(item.category);
    setEditDescription((item.description || '').replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim());
    setEditStatus(item.paymentStatus);
    setEditCardId(item.cardId || '__none__');

    const raw = item.rawTx || {};
    const isRec = Boolean(raw.is_recurring);
    const isAuto = isAutoRenewRecurring(raw);
    const existingTotal = Number(raw.installment_total || raw.recurrence_installments || raw.total_installments || 0);
    setEditIsRecurring(isRec);
    setEditRecurrenceMode(isRec ? (isAuto ? 'auto' : 'fixed') : 'auto');
    setEditRecurrenceFrequency((raw.recurrence_frequency as RecurrenceFrequency) || 'monthly');
    setEditInstallmentCount(existingTotal > 1 ? String(existingTotal) : '6');
    setEditInstallmentAmountMode('installment');
    setEditScope(item.recurrenceGroupId ? initialScope : 'single');

    setEditUseReserve(item.isReserveTx);
    if (item.isReserveTx && raw.reserve_id) {
      setEditReserveId(raw.reserve_id);
    } else {
      const matchRes = item.kind === 'expense' ? findMatchingReserveForExpense(item.category, activeReserves) : null;
      setEditReserveId(matchRes?.id || activeReserves[0]?.id || '');
    }
  };

  const handleSaveEditItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || savingEdit) return;
    const parsedAmt = Number(editAmount);
    if (isNaN(parsedAmt) || parsedAmt <= 0) {
      toast.error('Informe um valor maior que zero.');
      return;
    }
    const effectiveUid = userId || (await getEffectiveUserId()) || 'default';
    setSavingEdit(true);
    try {
      const raw = editingItem.rawTx || {};
      const hasMultiGroup = editingGroupSiblings.length > 1;
      const shouldAutoRenew = editIsRecurring && editRecurrenceMode === 'auto';
      const isConvertingSingleToFixed =
        editIsRecurring && editRecurrenceMode === 'fixed' && !hasMultiGroup;

      const existingGroupId = raw.recurrence_group_id || (editIsRecurring ? generateUUID() : null);
      const existingInstNum = raw.installment_number || raw.installment_index || 1;
      const existingInstTotal = raw.installment_total || raw.recurrence_installments || raw.total_installments || null;
      const payDateVal = editStatus === 'paid' ? (raw.payment_date || getTodayLocalDateStr()) : null;

      const chosenCard =
        editingItem.kind === 'expense' && editCardId !== '__none__'
          ? cards.find(c => c.id === editCardId) || null
          : null;
      const targetUseReserve = editingItem.kind === 'expense' && editUseReserve;
      const targetRes = targetUseReserve
        ? activeReserves.find(r => r.id === editReserveId) || activeReserves[0]
        : null;

      if (targetUseReserve && !targetRes) {
        toast.error('Selecione uma reserva válida.');
        setSavingEdit(false);
        return;
      }

      const rawBaseDesc =
        (editDescription.trim() || editCategory).replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim() || editCategory;
      const cleanBaseDescNoSuffix = stripRecurrenceSuffix(rawBaseDesc) || editCategory;
      const chosenEditTime = normalizeTimeStr(editTime) || null;

      const persistSingleEditTarget = async (
        targetItem: NormalizedPlannedItem,
        opts: {
          amount: number;
          date: string;
          time?: string | null;
          description: string;
          status: 'paid' | 'pending';
          payDate: string | null;
          recPatch: Partial<Transaction>;
        }
      ) => {
        const tRaw = targetItem.rawTx || {};
        const finalCardTaggedDesc = chosenCard
          ? `[Cartão ${chosenCard.name}] ${opts.description}`
          : opts.description;

        if (!targetItem.isReserveTx && targetUseReserve && targetRes) {
          const newRtId = await addReserveTransaction(
            {
              reserve_id: targetRes.id,
              type: 'utilizacao',
              amount: opts.amount,
              date: opts.date,
              time: opts.time ?? null,
              due_date: opts.date,
              category: editCategory,
              description: finalCardTaggedDesc,
              payment_status: opts.status,
              payment_date: opts.payDate,
              vehicle_id: tRaw.vehicle_id || undefined,
              ignore_in_charts: Boolean(tRaw.ignore_in_charts),
              is_recurring: Boolean(opts.recPatch.is_recurring),
              recurrence_frequency: opts.recPatch.recurrence_frequency,
              recurrence_installments: opts.recPatch.recurrence_installments ?? null,
              recurrence_group_id: opts.recPatch.recurrence_group_id ?? null,
              installment_number: opts.recPatch.installment_number ?? null,
              installment_total: opts.recPatch.installment_total ?? null,
              installment_index: opts.recPatch.installment_number ?? null,
              total_installments: opts.recPatch.installment_total ?? null,
            },
            { silent: true }
          );
          if (newRtId && chosenCard) {
            planningStorage.linkTxsToCard(effectiveUid, [newRtId], chosenCard.id);
          }
          planningStorage.unlinkTxFromCard(effectiveUid, targetItem.id);
          await deleteTransaction(targetItem.id, { silent: true });
        } else if (targetItem.isReserveTx && !targetUseReserve) {
          const newTxId = generateUUID();
          const newTxPayload: Transaction = {
            id: newTxId,
            user_id: effectiveUid,
            type: targetItem.kind,
            amount: opts.amount,
            date: opts.date,
            time: opts.time ?? null,
            due_date: opts.date,
            category: editCategory,
            description: finalCardTaggedDesc,
            payment_status: opts.status,
            payment_date: opts.payDate,
            card_id: chosenCard ? chosenCard.id : null,
            card_name: chosenCard ? chosenCard.name : null,
            vehicle_id: tRaw.vehicle_id || null,
            ignore_in_charts: Boolean(tRaw.ignore_in_charts),
            is_recurring: Boolean(opts.recPatch.is_recurring),
            recurrence_frequency: opts.recPatch.recurrence_frequency,
            recurrence_installments: opts.recPatch.recurrence_installments ?? null,
            recurrence_group_id: opts.recPatch.recurrence_group_id ?? null,
            installment_number: opts.recPatch.installment_number ?? null,
            installment_total: opts.recPatch.installment_total ?? null,
            installment_index: opts.recPatch.installment_number ?? null,
            total_installments: opts.recPatch.installment_total ?? null,
            created_at: new Date().toISOString(),
          };
          setTxTimeEntry(effectiveUid, newTxId, opts.time ?? null);
          syncQueueManager.enqueue('transactions', 'insert', newTxId, newTxPayload);
          setTransactions(prev => {
            const next = [newTxPayload, ...prev];
            cacheManager.set(`transactions_${effectiveUid}`, next, undefined, 'transactions');
            cacheManager.set('last_known_transactions', next, undefined, 'transactions');
            return next;
          });
          if (chosenCard) {
            planningStorage.linkTxsToCard(effectiveUid, [newTxId], chosenCard.id);
          }
          planningStorage.unlinkTxFromCard(effectiveUid, targetItem.id);
          await deleteReserveTransaction(targetItem.id, { silent: true });
        } else if (targetItem.isReserveTx) {
          await updateReserveTransaction(
            targetItem.id,
            {
              amount: opts.amount,
              date: opts.date,
              time: opts.time ?? null,
              due_date: opts.date,
              category: editCategory,
              description: finalCardTaggedDesc,
              payment_status: opts.status,
              payment_date: opts.payDate,
              reserve_id: targetRes ? targetRes.id : tRaw.reserve_id,
              ...(opts.recPatch as unknown as Partial<ReserveTransaction>),
            },
            { silent: true }
          );
          if (chosenCard) {
            planningStorage.linkTxsToCard(effectiveUid, [targetItem.id], chosenCard.id);
          } else {
            planningStorage.unlinkTxFromCard(effectiveUid, targetItem.id);
          }
        } else {
          await updateTransaction(
            targetItem.id,
            {
              amount: opts.amount,
              date: opts.date,
              time: opts.time ?? null,
              due_date: opts.date,
              category: editCategory,
              description: finalCardTaggedDesc,
              payment_status: opts.status,
              payment_date: opts.payDate,
              card_id: chosenCard ? chosenCard.id : null,
              card_name: chosenCard ? chosenCard.name : null,
              ...opts.recPatch,
            },
            { silent: true }
          );
          if (chosenCard) {
            planningStorage.linkTxsToCard(effectiveUid, [targetItem.id], chosenCard.id);
          } else {
            planningStorage.unlinkTxFromCard(effectiveUid, targetItem.id);
          }
        }
      };

      if (!hasMultiGroup && !isConvertingSingleToFixed) {
        await persistSingleEditTarget(editingItem, {
          amount: parsedAmt,
          date: editDate,
          time: chosenEditTime,
          description: cleanBaseDescNoSuffix,
          status: editStatus,
          payDate: payDateVal,
          recPatch: {
            is_recurring: editIsRecurring,
            recurrence_frequency: editIsRecurring ? editRecurrenceFrequency : undefined,
            recurrence_group_id: existingGroupId,
            installment_number: shouldAutoRenew ? 1 : existingInstNum,
            installment_total: shouldAutoRenew ? null : existingInstTotal,
          },
        });
        toast.success('Lançamento atualizado!');
      } else if (isConvertingSingleToFixed) {
        const nInst = Math.max(2, Math.min(36, Number(editInstallmentCount) || 6));
        const totalVal = editInstallmentAmountMode === 'total' ? parsedAmt : parsedAmt * nInst;
        const baseInstAmt = Math.floor((totalVal / nInst) * 100) / 100;
        const remainderCents = Math.round((totalVal - baseInstAmt * nInst) * 100) / 100;
        const newGroupId = generateUUID();

        await persistSingleEditTarget(editingItem, {
          amount: Math.round((baseInstAmt + remainderCents) * 100) / 100,
          date: editDate,
          time: chosenEditTime,
          description: `${cleanBaseDescNoSuffix} (1/${nInst})`,
          status: editStatus,
          payDate: payDateVal,
          recPatch: {
            is_recurring: true,
            recurrence_frequency: editRecurrenceFrequency,
            recurrence_installments: nInst,
            recurrence_group_id: newGroupId,
            installment_number: 1,
            installment_total: nInst,
          },
        });

        for (let i = 2; i <= nInst; i++) {
          const nextDate = calculateNextOccurrence(editDate, editRecurrenceFrequency, i - 1);
          const finalParcelDesc = chosenCard
            ? `[Cartão ${chosenCard.name}] ${cleanBaseDescNoSuffix} (${i}/${nInst})`
            : `${cleanBaseDescNoSuffix} (${i}/${nInst})`;

          if (targetUseReserve && targetRes) {
            const extraRtId = await addReserveTransaction(
              {
                reserve_id: targetRes.id,
                type: 'utilizacao',
                amount: baseInstAmt,
                date: nextDate,
                time: chosenEditTime,
                due_date: nextDate,
                category: editCategory,
                description: finalParcelDesc,
                payment_status: 'pending',
                payment_date: null,
                is_recurring: true,
                recurrence_frequency: editRecurrenceFrequency,
                recurrence_installments: nInst,
                recurrence_group_id: newGroupId,
                installment_number: i,
                installment_total: nInst,
                installment_index: i,
                total_installments: nInst,
              },
              { silent: true }
            );
            if (extraRtId && chosenCard) {
              planningStorage.linkTxsToCard(effectiveUid, [extraRtId], chosenCard.id);
            }
          } else {
            const extraTxId = generateUUID();
            const payload: Transaction = {
              id: extraTxId,
              user_id: effectiveUid,
              type: editingItem.kind,
              amount: baseInstAmt,
              date: nextDate,
              time: chosenEditTime,
              due_date: nextDate,
              category: editCategory,
              description: finalParcelDesc,
              payment_status: 'pending',
              payment_date: null,
              card_id: chosenCard ? chosenCard.id : null,
              card_name: chosenCard ? chosenCard.name : null,
              is_recurring: true,
              recurrence_frequency: editRecurrenceFrequency,
              recurrence_installments: nInst,
              recurrence_group_id: newGroupId,
              installment_number: i,
              installment_total: nInst,
              created_at: new Date().toISOString(),
            };
            setTxTimeEntry(effectiveUid, extraTxId, chosenEditTime);
            syncQueueManager.enqueue('transactions', 'insert', extraTxId, payload);
            if (chosenCard) {
              planningStorage.linkTxsToCard(effectiveUid, [extraTxId], chosenCard.id);
            }
            setTransactions(prev => {
              const next = [payload, ...prev];
              cacheManager.set(`transactions_${effectiveUid}`, next, undefined, 'transactions');
              cacheManager.set('last_known_transactions', next, undefined, 'transactions');
              return next;
            });
          }
        }
        toast.success(`Convertido para parcelamento fixo em ${nInst}x com sucesso!`);
      } else {
        const sortedSiblings = editingGroupSiblings;
        const currentIdx = sortedSiblings.findIndex(s => s.id === editingItem.id);
        const targetSiblings =
          editScope === 'single'
            ? [editingItem]
            : editScope === 'future'
              ? sortedSiblings.slice(currentIdx >= 0 ? currentIdx : 0)
              : sortedSiblings;

        const dateShiftDays =
          editScope !== 'single' && editOriginalDate && editDate !== editOriginalDate
            ? Math.round(
                (new Date(editDate + 'T12:00:00').getTime() -
                  new Date(editOriginalDate + 'T12:00:00').getTime()) /
                  (1000 * 60 * 60 * 24)
              )
            : 0;

        for (const sibling of targetSiblings) {
          const isCurrentItem = sibling.id === editingItem.id;
          const sibRaw = sibling.rawTx || {};
          const sibNum = sibling.installmentNumber || sibRaw.installment_number || sibRaw.installment_index || null;
          const sibTot = sibling.installmentTotal || sibRaw.installment_total || sibRaw.total_installments || null;
          const sibSuffix = sibNum && sibTot ? ` (${sibNum}/${sibTot})` : '';

          let shiftedDate = sibling.dateStr;
          if (!isCurrentItem && dateShiftDays !== 0) {
            shiftedDate = format(
              addDays(new Date(sibling.dateStr + 'T12:00:00'), dateShiftDays),
              'yyyy-MM-dd'
            );
          } else if (isCurrentItem) {
            shiftedDate = editDate;
          }

          await persistSingleEditTarget(sibling, {
            amount: parsedAmt,
            date: shiftedDate,
            time: isCurrentItem ? chosenEditTime : (sibling.timeStr || null),
            description: `${cleanBaseDescNoSuffix}${sibSuffix}`,
            status: isCurrentItem ? editStatus : sibling.paymentStatus,
            payDate: isCurrentItem ? payDateVal : (sibRaw.payment_date || null),
            recPatch: {
              is_recurring: editIsRecurring,
              recurrence_frequency: editIsRecurring ? editRecurrenceFrequency : undefined,
              recurrence_group_id: existingGroupId,
              installment_number: sibNum,
              installment_total: sibTot,
            },
          });
        }
        toast.success(`${targetSiblings.length} lançamento(s) do grupo atualizado(s)!`);
      }

      setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
      setEditingItem(null);
    } catch {
      toast.error('Erro ao atualizar lançamento.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleRequestDeleteItem = (item: NormalizedPlannedItem) => {
    setDeleteTargetItem(item);
  };

  const handleConfirmDeleteItem = async () => {
    if (!deleteTargetItem || confirmingDelete) return;
    const effectiveUid = userId || (await getEffectiveUserId()) || 'default';
    setConfirmingDelete(true);
    try {
      if (deleteTargetItem.isReserveTx) {
        await deleteReserveTransaction(deleteTargetItem.id, { silent: true });
      } else {
        await deleteTransaction(deleteTargetItem.id, { silent: true });
      }
      planningStorage.unlinkTxFromCard(effectiveUid, deleteTargetItem.id);
      setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
      toast.success('Lançamento removido.');
      setDeleteTargetItem(null);
    } catch {
      toast.error('Erro ao excluir lançamento.');
    } finally {
      setConfirmingDelete(false);
    }
  };

  const handleConfirmDeleteGroup = async () => {
    if (!deleteTargetItem?.recurrenceGroupId || confirmingDelete) return;
    const gid = deleteTargetItem.recurrenceGroupId;
    const targets = plannedItems.filter(p => p.recurrenceGroupId === gid);
    const effectiveUid = userId || (await getEffectiveUserId()) || 'default';
    setConfirmingDelete(true);
    try {
      for (const item of targets) {
        if (item.isReserveTx) {
          await deleteReserveTransaction(item.id, { silent: true });
        } else {
          await deleteTransaction(item.id, { silent: true });
        }
        planningStorage.unlinkTxFromCard(effectiveUid, item.id);
      }
      setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
      toast.success(`${targets.length} lançamento(s) do grupo removido(s)!`);
      setDeleteTargetItem(null);
    } catch {
      toast.error('Erro ao remover parcelas do grupo.');
    } finally {
      setConfirmingDelete(false);
    }
  };

  const jumpToDate = (dateStr: string) => {
    const [y, m] = dateStr.split('-').map(Number);
    if (y && m) {
      navigateToMonth(new Date(y, m - 1, 1, 12, 0, 0), dateStr);
    } else {
      setSelectedDayStr(dateStr);
    }
    setRightPanelTab('day');
  };

  const getCardById = (cardId: string | null) => (cardId ? cardLookup[cardId] || null : null);

  const toggleBatchItem = (id: string) => {
    setSelectedBatchIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const toggleAllMonthBatch = () => {
    const selectable = monthItems.filter(i => !i.isProjectedRecurring);
    if (selectedBatchIds.length === selectable.length && selectable.length > 0) {
      setSelectedBatchIds([]);
    } else {
      setSelectedBatchIds(selectable.map(i => i.id));
    }
  };

  const viewedMonthLabel = format(currentMonth, 'MMM/yy', { locale: ptBR });
  const nextMonthLabel = format(addMonths(currentMonth, 1), 'MMM/yy', { locale: ptBR });

  const monthCoveragePct = useMemo(() => {
    if (monthSummary.totalPending <= 0) return 100;
    const available = Math.max(0, bancaLivre + monthSummary.incomesPending);
    return Math.min(100, Math.round((available / monthSummary.totalPending) * 100));
  }, [bancaLivre, monthSummary.incomesPending, monthSummary.totalPending]);

  const handleCopyMonthSummary = async () => {
    try {
      const text = buildMonthSummaryText(monthItems, currentMonth, monthSummary, cardLookup);
      await navigator.clipboard.writeText(text);
      toast.success('Resumo do mês copiado para a área de transferência!');
    } catch {
      toast.error('Não foi possível copiar o resumo automaticamente.');
    }
  };

  const expenseWindowTotals = useMemo(
    () =>
      computeExpenseWindowTotals(transactions, reserveTransactions, {
        referenceDateStr: selectedDayStr || todayStr,
        reserves,
      }),
    [transactions, reserveTransactions, selectedDayStr, todayStr, reserves]
  );

  const allBudgetCategories = useMemo(() => {
    const set = new Set<string>([
      ...expenseCategories,
      ...(settings?.operational_expense_categories || []),
      ...Object.keys(expenseBudgets).filter(k => k !== '__ALL__'),
    ]);
    return Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [expenseCategories, settings?.operational_expense_categories, expenseBudgets]);

  const handleOpenBudgetModal = (focusCat: string | null = null) => {
    setBudgetModalCategory(focusCat);
    setShowBudgetModal(true);
  };

  const isQuickPresetAll =
    kindFilter === 'all' && statusFilter === 'all' && filterCardId === 'all';

  return {
    userId,
    cards,
    txCardMap,
    expenseBudgets,
    setExpenseBudgets,
    currentMonth,
    setCurrentMonth,
    selectedDayStr,
    setSelectedDayStr,
    mainView,
    setMainView,
    rightPanelTab,
    setRightPanelTab,
    showSpotPaidExpenses,
    setShowSpotPaidExpenses,
    cardsExpanded,
    setCardsExpanded,
    showCashflowChart,
    setShowCashflowChart,
    includeSimulatedInFlux,
    setIncludeSimulatedInFlux,
    dismissedUrgentBanner,
    setDismissedUrgentBanner,
    showPreciseCalendarValues,
    setShowPreciseCalendarValues,
    invoiceInspectCard,
    setInvoiceInspectCard,
    filterCardId,
    setFilterCardId,
    kindFilter,
    setKindFilter,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    pendingScopeFilter,
    setPendingScopeFilter,
    selectedBatchIds,
    setSelectedBatchIds,
    showCardModal,
    setShowCardModal,
    reopenEntryAfterCard,
    setReopenEntryAfterCard,
    editingCard,
    cardName,
    setCardName,
    cardBrand,
    setCardBrand,
    cardColor,
    setCardColor,
    cardClosingDay,
    setCardClosingDay,
    cardDueDay,
    setCardDueDay,
    cardAutoClosing,
    setCardAutoClosing,
    cardLimit,
    setCardLimit,
    handleOpenNewCard,
    handleOpenEditCard,
    handleSaveCard,
    handleDeleteCard,
    showEntryModal,
    setShowEntryModal,
    entryMode,
    setEntryMode,
    selectedCardId,
    setSelectedCardId,
    cardInvoiceTarget,
    setCardInvoiceTarget,
    cardRepeatAuto,
    setCardRepeatAuto,
    entryDate,
    setEntryDate,
    entryTime,
    setEntryTime,
    entryAmount,
    setEntryAmount,
    amountInputType,
    setAmountInputType,
    installments,
    setInstallments,
    entryCategory,
    setEntryCategory,
    entryDescription,
    setEntryDescription,
    billRepeat,
    setBillRepeat,
    billRecurrenceMode,
    setBillRecurrenceMode,
    billFrequency,
    setBillFrequency,
    billRepeatCount,
    setBillRepeatCount,
    billUseReserve,
    setBillUseReserve,
    billReserveId,
    setBillReserveId,
    savingEntry,
    handleOpenNewEntry,
    selectedCardObj,
    cardPreview,
    handleSaveEntry,
    editingItem,
    setEditingItem,
    editAmount,
    setEditAmount,
    editDate,
    setEditDate,
    editTime,
    setEditTime,
    editCategory,
    setEditCategory,
    editDescription,
    setEditDescription,
    editStatus,
    setEditStatus,
    editCardId,
    setEditCardId,
    editIsRecurring,
    setEditIsRecurring,
    editRecurrenceMode,
    setEditRecurrenceMode,
    editRecurrenceFrequency,
    setEditRecurrenceFrequency,
    editInstallmentCount,
    setEditInstallmentCount,
    editInstallmentAmountMode,
    setEditInstallmentAmountMode,
    editScope,
    setEditScope,
    editUseReserve,
    setEditUseReserve,
    editReserveId,
    setEditReserveId,
    editOriginalDate,
    savingEdit,
    editingGroupSiblings,
    handleOpenEditItem,
    handleSaveEditItem,
    settleInvoiceModal,
    setSettleInvoiceModal,
    settleInvoiceDate,
    setSettleInvoiceDate,
    settleInvoiceTime,
    setSettleInvoiceTime,
    settleInvoiceReserveId,
    setSettleInvoiceReserveId,
    settlingInvoice,
    handleSettleCardInvoice,
    handleConfirmSettleCardInvoice,
    handleSettleInstallmentGroup,
    handleSettleInstallmentItems,
    handleStopRecurringItem,
    deleteTargetItem,
    setDeleteTargetItem,
    confirmingDelete,
    deleteCardTarget,
    setDeleteCardTarget,
    handleRequestDeleteItem,
    handleConfirmDeleteItem,
    handleConfirmDeleteGroup,
    payConfirmTarget,
    setPayConfirmTarget,
    payConfirmDate,
    setPayConfirmDate,
    payConfirmTime,
    setPayConfirmTime,
    payConfirmReserveId,
    setPayConfirmReserveId,
    confirmingPay,
    handleTogglePayItem,
    handleConfirmPayToggle,
    handleSettleDayPending,
    handleSettleAllOverdue,
    handleBatchSettleSelected,
    shiftConfirmTarget,
    setShiftConfirmTarget,
    confirmingShift,
    handleConfirmReschedule,
    handleMoveItemToCurrentMonth,
    handleRequestBatchShiftNextMonth,
    duplicateConfirmTarget,
    setDuplicateConfirmTarget,
    confirmingDuplicate,
    handleDuplicateItemNextMonth,
    handleRequestDuplicateCardInvoice,
    handleRequestBatchDuplicateNextMonth,
    handleConfirmDuplicateNextMonth,
    showBudgetModal,
    setShowBudgetModal,
    budgetModalCategory,
    setBudgetModalCategory,
    allBudgetCategories,
    expenseWindowTotals,
    handleOpenBudgetModal,
    dayInspectorCardRef,
    scrollToDayInspectorOnMobile,
    expenseCategories,
    incomeCategories,
    activeReserves,
    reserveLookup,
    cardLookup,
    formatCurrency,
    todayStr,
    todayMonthKey,
    currentMonthKey,
    nextMonthKey,
    navigateToMonth,
    bancaLivre,
    plannedItems,
    projectedRecurringItems,
    calendarPlannedItems,
    filteredItems,
    monthItems,
    monthSummary,
    cashflowScopeItems,
    dailyCashflow,
    urgentItems,
    globalPendingExpenseItems,
    globalPendingItemsAllKinds,
    scopedPendingList,
    globalPendingSummary,
    cardInvoices,
    installmentGroups,
    splitInstallments,
    monthCategoryBreakdown,
    calendarDays,
    itemsByDay,
    selectedDayItems,
    selectedDayPendingExpenses,
    selectedDaySummary,
    jumpToDate,
    getCardById,
    toggleBatchItem,
    toggleAllMonthBatch,
    viewedMonthLabel,
    nextMonthLabel,
    monthCoveragePct,
    handleCopyMonthSummary,
    isQuickPresetAll,
  };
}
