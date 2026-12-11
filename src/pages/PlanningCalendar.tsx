import React, { useMemo, useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CurrencyInput } from '../components/CurrencyInput';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useData } from '../contexts/DataContext';
import { Transaction, RecurrenceFrequency } from '../types';
import {
  planningStorage,
  CreditCardConfig,
  CreditCardBrand,
  CARD_BRAND_PRESETS,
  computeAutoClosingDay,
  getBankClosingOffsetDays,
  computeCardStatementDueDate,
  extractCardTagFromTransaction,
  getCardCycleStatus,
  ExpenseBudgetsMap,
} from '../lib/planningStorage';
import { computeExpenseWindowTotals, getCategoryBudgetStatuses } from '../lib/budgetUtils';
import { BudgetLimitsModal } from '../components/BudgetLimitsModal';
import { CategoryBudgetBars } from '../components/BudgetProgressComponents';
import {
  getInvestmentTransactionNetAmount,
  isInvestmentSaleReserveAporte,
} from '../lib/investmentCalculations';
import {
  calculateNextOccurrence,
  generateUUID,
  isAutoRenewRecurring,
  getFrequencyLabel,
  getFrequencyShortLabel,
  hasExistingNextOccurrence,
  buildNextRecurringTransaction,
  buildNextRecurringReserveTransaction,
  stripRecurrenceSuffix,
  parseLocalDate,
} from '../lib/recurrenceUtils';
import { findMatchingReserveForExpense } from '../components/reserves/reserveUtils';
import { getTodayLocalDateStr } from '../lib/utils';
import {
  getCurrentLocalTimeStr,
  getEffectiveItemTime,
  normalizeTimeStr,
  compareByDateTimeAsc,
  setTxTimeEntry,
  setRtTimeEntry,
} from '../lib/timeUtils';
import { getEffectiveUserId } from '../lib/authUtils';
import { syncQueueManager } from '../lib/syncQueue';
import { cacheManager } from '../lib/cacheManager';
import { toast } from '@/lib/toast';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addMonths,
  subMonths,
  addDays,
  isSameMonth,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  CalendarRange,
  CreditCard,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Trash2,
  Edit2,
  Wallet,
  RotateCcw,
  Sparkles,
  CalendarClock,
  Layers,
  Eye,
  EyeOff,
  Search,
  ListChecks,
  LayoutGrid,
  Repeat,
  ArrowUpRight,
  CalendarPlus,
  Copy,
  TrendingUp,
  TrendingDown,
  PieChart,
  CheckSquare,
  Square,
  SlidersHorizontal,
  ArrowRight,
  X,
  PiggyBank,
  Download,
  ClipboardCopy,
  FileSearch,
  CalendarDays,
  Info,
} from 'lucide-react';
import {
  NormalizedPlannedItem,
  MainViewMode,
  RightPanelTab,
  KindFilter,
  StatusFilter,
  PendingScopeFilter,
  CardInvoiceTarget,
} from '../types/planningCalendar';
import {
  computeDailyCashflowProjection,
  getUrgentPlannedItems,
  isItemInstallment,
  exportMonthBillsCSV,
  buildMonthSummaryText,
} from '../lib/planningCalendarUtils';
import {
  RescheduleModal,
  RescheduleTarget,
  RescheduleChoice,
  computeRescheduledDate,
} from '../components/planning/RescheduleModal';
import { CardInvoiceModal } from '../components/planning/CardInvoiceModal';
import { WeeklyPlanningView } from '../components/planning/WeeklyPlanningView';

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
  const [mobileDayDrawerOpen, setMobileDayDrawerOpen] = useState<boolean>(false);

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

  // Purchase / Planned Bill / Planned Income Dialog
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

  // Settle Card Invoice Modal (Caixa Livre vs Reserva)
  const [settleInvoiceModal, setSettleInvoiceModal] = useState<{
    card: CreditCardConfig;
    pendingItems: NormalizedPlannedItem[];
    totalPending: number;
  } | null>(null);
  const [settleInvoiceDate, setSettleInvoiceDate] = useState<string>(getTodayLocalDateStr());
  const [settleInvoiceTime, setSettleInvoiceTime] = useState<string>(() => getCurrentLocalTimeStr());
  const [settleInvoiceReserveId, setSettleInvoiceReserveId] = useState<string>('__cash__');
  const [settlingInvoice, setSettlingInvoice] = useState<boolean>(false);

  // Delete Confirmation Dialog (Single Item or Parcel Group)
  const [deleteTargetItem, setDeleteTargetItem] = useState<NormalizedPlannedItem | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteCardTarget, setDeleteCardTarget] = useState<CreditCardConfig | null>(null);

  // Settle / Reopen Confirmation Dialog (Single or Batch)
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

  // Confirm Shift / Reschedule Dialog
  const [shiftConfirmTarget, setShiftConfirmTarget] = useState<RescheduleTarget>(null);
  const [confirmingShift, setConfirmingShift] = useState(false);

  // Confirm Duplicate to Next Invoice / Next Month Dialog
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
  }, [entryMode, suggestedBillReserve?.id, activeReserves]);

  const formatCurrency = (val: number) => {
    if (hideValues) return 'R$ •••••';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const todayStr = getTodayLocalDateStr();
  const todayMonthKey = todayStr.slice(0, 7);
  const currentMonthKey = format(currentMonth, 'yyyy-MM');
  const nextMonthKey = format(addMonths(currentMonth, 1), 'yyyy-MM');

  // Helper to navigate month while ALWAYS keeping selectedDayStr inside the newly viewed month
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

  // Real current Caixa Livre (bancaLivre), aligned 100% with Dashboard & History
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
        (t as any).isReserveAporte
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
          (!cat || cat === 'resgate' || cat === 'resgate reserva' || cat === 'resgate de reserva' || cat === 'outros');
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

  // Normalize ALL planned expenses, credit card items, reserve utilizations, AND planned incomes
  const plannedItems = useMemo(() => {
    const items: NormalizedPlannedItem[] = [];

    (transactions || []).forEach(t => {
      if (
        t.category === 'Aporte Reserva' ||
        t.category === 'Resgate Reserva' ||
        t.category === 'Resgate de Reserva'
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

  // Virtual future provisions for active auto-renewing recurring accounts (visible across future calendar months
  // without creating real DB records until the prior cycle is paid/settled)
  const projectedRecurringItems = useMemo(() => {
    const groups: Record<string, NormalizedPlannedItem[]> = {};
    plannedItems.forEach(item => {
      if (!isAutoRenewRecurring(item.rawTx)) return;
      const gKey = item.recurrenceGroupId || item.id;
      if (!groups[gKey]) groups[gKey] = [];
      groups[gKey].push(item);
    });

    const minHorizon = addMonths(new Date(), 12);
    const viewedHorizon = endOfWeek(endOfMonth(addMonths(currentMonth, 1)), { weekStartsOn: 0 });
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
        // Preserve exact card dueDay even if anchor landed in February / shorter month
        if (anchorCard && freq === 'monthly') {
          const [ny, nm] = nextDateStr.split('-').map(Number);
          if (ny && nm) {
            const maxDay = endOfMonth(new Date(ny, nm - 1, 1, 12, 0, 0)).getDate();
            const targetDay = Math.min(anchorCard.dueDay, maxDay);
            nextDateStr = `${ny}-${String(nm).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;
          }
        }

        if (nextDateStr > horizonEndStr) break;

        const nextMonthKey = nextDateStr.slice(0, 7);
        if (existingDates.has(nextDateStr)) continue;
        if (useMonthDedupe && existingMonths.has(nextMonthKey)) continue;

        existingDates.add(nextDateStr);
        existingMonths.add(nextMonthKey);

        projected.push({
          id: `proj_${anchor.id}_${nextDateStr}`,
          kind: anchor.kind,
          dateStr: nextDateStr,
          timeStr: anchor.timeStr || null,
          monthKey: nextMonthKey,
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

    // Use calendar items filtered by card (separating real saved entries vs virtual recurring simulations)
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

  // Global Pending Summary (Only REAL generated obligations across all months, never virtual provisions)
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

  // Per-card invoice summaries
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

  // Installment & Recurrence Groups Summary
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

  // Month Expense Breakdown by Category (vs Budgets)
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

  // Calendar grid days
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
    if (selectedCardId === cardId) setSelectedCardId(nextCards[0]?.id || '');
    if (filterCardId === cardId) setFilterCardId('all');
    setDeleteCardTarget(null);
    toast.success('Cartão removido das configurações.');
  };

  // Preview card installment dates live
  const selectedCardObj = useMemo(
    () => cards.find(c => c.id === selectedCardId) || null,
    [cards, selectedCardId]
  );

  const forcedMonthKeyForCard = useMemo(() => {
    if (cardInvoiceTarget === 'viewed_month') return currentMonthKey;
    if (cardInvoiceTarget === 'next_month') return nextMonthKey;
    return null;
  }, [cardInvoiceTarget, currentMonthKey, nextMonthKey]);

  const cardPreview = useMemo(() => {
    if (entryMode !== 'card' || !selectedCardObj) return null;
    const nInst = cardRepeatAuto ? 1 : Math.max(1, Math.min(24, Number(installments) || 1));
    const rawVal = Number(entryAmount) || 0;
    const perInstallment =
      cardRepeatAuto || amountInputType === 'installment' ? rawVal : Math.round((rawVal / nInst) * 100) / 100;
    const totalPurchase =
      cardRepeatAuto || amountInputType === 'total' ? rawVal : Math.round(rawVal * nInst * 100) / 100;

    const autoFirst = computeCardStatementDueDate(
      entryDate,
      selectedCardObj.closingDay,
      selectedCardObj.dueDay,
      1
    );

    const opts = forcedMonthKeyForCard
      ? { forceFirstStatementMonthKey: forcedMonthKeyForCard }
      : undefined;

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
    const nextRecurringDate = cardRepeatAuto
      ? calculateNextOccurrence(first.statementDueDate, billFrequency, 1)
      : null;

    return {
      nInst,
      perInstallment,
      totalPurchase,
      first,
      last,
      autoFirst,
      nextRecurringDate,
      isAutoInDifferentMonthThanViewed: autoFirst.statementMonthKey !== currentMonthKey,
    };
  }, [
    entryMode,
    selectedCardObj,
    cardRepeatAuto,
    billFrequency,
    installments,
    entryAmount,
    amountInputType,
    entryDate,
    forcedMonthKeyForCard,
    currentMonthKey,
  ]);

  // Smart default date when opening entry modal (never inherits stale selectedDayStr from another month)
  const handleOpenNewEntry = (
    mode: 'card' | 'bill' | 'income',
    presetDateStr?: string,
    presetCardId?: string
  ) => {
    setEntryMode(mode);

    let resolvedDate = presetDateStr;
    if (!resolvedDate) {
      if (selectedDayStr && selectedDayStr.slice(0, 7) === currentMonthKey) {
        resolvedDate = selectedDayStr;
      } else if (currentMonthKey === todayMonthKey) {
        resolvedDate = todayStr;
      } else {
        resolvedDate = `${currentMonthKey}-01`;
      }
    }
    setEntryDate(resolvedDate);
    setEntryTime(getCurrentLocalTimeStr());

    // If user clicked directly on a day inside the viewed month for a card purchase,
    // keep invoice target 'auto' by default so card rules apply, OR if they're launching for a past/closed month let them switch with 1 click
    setCardInvoiceTarget('auto');
    setCardRepeatAuto(false);
    setEntryAmount('');
    setAmountInputType('total');
    setInstallments('1');

    if (mode === 'income') {
      setEntryCategory(incomeCategories[0] || 'Outras Receitas');
    } else if (mode === 'card') {
      setEntryCategory(
        (expenseCategories.find(c => c.toLowerCase().includes('cart')) as string) ||
          expenseCategories[0] ||
          'Outras Despesas'
      );
    } else {
      setEntryCategory(expenseCategories[0] || 'Outras Despesas');
    }

    setEntryDescription('');
    setBillRepeat(false);
    setBillRecurrenceMode('auto');
    setBillFrequency('monthly');
    setBillRepeatCount('6');
    setBillUseReserve(false);
    const matchingRes = mode !== 'income'
      ? findMatchingReserveForExpense(expenseCategories[0] || '', activeReserves)
      : null;
    setBillReserveId(matchingRes?.id || activeReserves[0]?.id || '');

    if (mode === 'card') {
      if (presetCardId && cards.some(c => c.id === presetCardId)) {
        setSelectedCardId(presetCardId);
      } else if (cards.length > 0 && (!selectedCardId || !cards.some(c => c.id === selectedCardId))) {
        setSelectedCardId(cards[0].id);
      }
    }

    setShowEntryModal(true);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingEntry) return;
    const effectiveUid = userId || (await getEffectiveUserId()) || 'default';

    const rawVal = Number(entryAmount);
    if (isNaN(rawVal) || rawVal <= 0) {
      toast.error('Informe um valor maior que zero.');
      return;
    }

    setSavingEntry(true);
    try {
      const chosenTime = normalizeTimeStr(entryTime) || null;
      const batch: Transaction[] = [];

      if (entryMode === 'card') {
        if (!selectedCardObj) {
          toast.error('Cadastre ou selecione um cartão de crédito.');
          setSavingEntry(false);
          return;
        }
        const labelDesc = entryDescription.trim() || entryCategory || 'Compra no cartão';
        const opts = forcedMonthKeyForCard
          ? { forceFirstStatementMonthKey: forcedMonthKeyForCard }
          : undefined;

        if (cardRepeatAuto) {
          const { statementDueDate } = computeCardStatementDueDate(
            entryDate,
            selectedCardObj.closingDay,
            selectedCardObj.dueDay,
            1,
            opts
          );
          const groupId = generateUUID();

          if (billUseReserve) {
            const targetRes = activeReserves.find(r => r.id === billReserveId) || activeReserves[0];
            if (!targetRes) {
              toast.error('Selecione uma reserva válida para esta compra.');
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
            const [y, m] = statementDueDate.split('-').map(Number);
            navigateToMonth(new Date(y, m - 1, 1, 12, 0, 0), statementDueDate);
            setRightPanelTab('day');
            const firstMonthLabel = format(new Date(statementDueDate + 'T12:00:00'), 'MMM/yyyy', { locale: ptBR });
            toast.success(
              `Recorrência (${getFrequencyLabel(billFrequency)}) lançada na fatura de ${firstMonthLabel} (${selectedCardObj.name} • Reserva ${targetRes.name})!`
            );
            setShowEntryModal(false);
            return;
          }

          const recId = generateUUID();
          const payload: Transaction = {
            id: recId,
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
            installment_index: 1,
            total_installments: null,
            card_id: selectedCardObj.id,
            card_name: selectedCardObj.name,
            card_installments: 1,
            card_installment_index: 1,
            created_at: new Date().toISOString(),
          };
          batch.push(payload);
          setTxTimeEntry(effectiveUid, recId, chosenTime);
          syncQueueManager.enqueue('transactions', 'insert', recId, payload);
          planningStorage.linkTxsToCard(effectiveUid, [recId], selectedCardObj.id);
          setTxCardMap(planningStorage.getTxCardMap(effectiveUid));

          const [y, m] = statementDueDate.split('-').map(Number);
          navigateToMonth(new Date(y, m - 1, 1, 12, 0, 0), statementDueDate);
          setRightPanelTab('day');
          const firstMonthLabel = format(new Date(statementDueDate + 'T12:00:00'), 'MMM/yyyy', { locale: ptBR });
          toast.success(
            `Recorrência (${getFrequencyLabel(billFrequency)}) lançada na fatura de ${firstMonthLabel} (${selectedCardObj.name})!`
          );
          setTransactions(prev => {
            const next = [...batch, ...prev];
            cacheManager.set(`transactions_${effectiveUid}`, next, undefined, 'transactions');
            cacheManager.set('last_known_transactions', next, undefined, 'transactions');
            return next;
          });
          setShowEntryModal(false);
          return;
        }

        const nInst = Math.max(1, Math.min(24, Number(installments) || 1));
        const totalAmt =
          amountInputType === 'total' ? rawVal : Math.round(rawVal * nInst * 100) / 100;
        const baseInstAmt = Math.floor((totalAmt / nInst) * 100) / 100;
        const remainderCents = Math.round((totalAmt - baseInstAmt * nInst) * 100) / 100;

        const groupId = nInst > 1 ? generateUUID() : null;
        const batchIds: string[] = [];

        if (billUseReserve) {
          const targetRes = activeReserves.find(r => r.id === billReserveId) || activeReserves[0];
          if (!targetRes) {
            toast.error('Selecione uma reserva válida para esta compra.');
            setSavingEntry(false);
            return;
          }

          let firstDue: string | null = null;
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
        // Planned Standalone/Recurring Bill OR Planned Income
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

      // Allow switching Cash <-> Reserve when settling an expense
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
      subtitle: `Será criada uma cópia pendente de cada item de ${viewedMonthLabel} na fatura de ${nextMonthLabel}, mantendo a fatura atual intacta.`,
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
            ? `${duplicateConfirmTarget.items.length} item(ns) da fatura do ${duplicateConfirmTarget.card.name} copiado(s) para ${nextMonthLabel}!`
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
    // If all pending items already point to the same reserve, prefill that reserve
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

  const handleSettleInstallmentGroup = (groupId: string) => {
    const targets = plannedItems.filter(
      p => p.recurrenceGroupId === groupId && p.paymentStatus === 'pending'
    );
    if (targets.length === 0) return;
    setPayConfirmDate(getTodayLocalDateStr());
    setPayConfirmTime(getCurrentLocalTimeStr());
    setPayConfirmReserveId('__cash__');
    setPayConfirmTarget({
      mode: 'batch',
      title: `Antecipar / Quitar ${targets.length} Parcela(s) Restante(s)?`,
      subtitle: 'Todas as parcelas pendentes deste grupo serão marcadas como pagas.',
      items: targets,
      successMsg: `${targets.length} parcela(s) quitada(s) com sucesso!`,
    });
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

  const handleOpenEditItem = (item: NormalizedPlannedItem) => {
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
    setEditScope('single');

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
      // Helper to apply updates or Cash <-> Reserve conversion for a single NormalizedPlannedItem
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
          spawnAutoNextIfPaid?: boolean;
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
              installment_index: opts.recPatch.installment_index ?? null,
              total_installments: opts.recPatch.total_installments ?? null,
            },
            { silent: true }
          );
          await deleteTransaction(targetItem.id, { silent: true });
          planningStorage.unlinkTxFromCard(effectiveUid, targetItem.id);
          if (chosenCard && newRtId) {
            planningStorage.linkTxsToCard(effectiveUid, [newRtId], chosenCard.id);
          }

          if (opts.spawnAutoNextIfPaid && opts.status === 'paid' && opts.recPatch.recurrence_group_id) {
            const nextDate = calculateNextOccurrence(opts.date, editRecurrenceFrequency, 1);
            const syntheticSource: any = {
              id: newRtId || targetItem.id,
              user_id: effectiveUid,
              reserve_id: targetRes.id,
              type: 'utilizacao',
              amount: opts.amount,
              date: opts.date,
              time: opts.time ?? null,
              due_date: opts.date,
              category: editCategory,
              description: finalCardTaggedDesc,
              is_recurring: true,
              recurrence_frequency: editRecurrenceFrequency,
              recurrence_group_id: opts.recPatch.recurrence_group_id,
              installment_number: opts.recPatch.installment_number || 1,
            };
            if (!hasExistingNextOccurrence(reserveTransactions, syntheticSource, opts.recPatch.recurrence_group_id, nextDate)) {
              const nextRt = buildNextRecurringReserveTransaction(syntheticSource, nextDate, opts.recPatch.recurrence_group_id, effectiveUid);
              setRtTimeEntry(effectiveUid, nextRt.id, nextRt.time);
              setReserveTransactions(prev => {
                const nextState = [nextRt, ...prev];
                cacheManager.set(`reserve_transactions_${effectiveUid}`, nextState, undefined, 'reserves');
                return nextState;
              });
              syncQueueManager.enqueue('reserve_transactions', 'insert', nextRt.id, nextRt);
              if (chosenCard) {
                planningStorage.linkTxsToCard(effectiveUid, [nextRt.id], chosenCard.id);
              }
            }
          }
          return newRtId || targetItem.id;
        }

        if (targetItem.isReserveTx && !targetUseReserve) {
          const newTxId = generateUUID();
          const newTxPayload: Transaction = {
            id: newTxId,
            user_id: effectiveUid,
            type: 'expense',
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
            ...opts.recPatch,
            created_at: new Date().toISOString(),
          };
          setTxTimeEntry(effectiveUid, newTxId, opts.time ?? null);

          const extraBatch: Transaction[] = [newTxPayload];
          const linkIds: string[] = chosenCard ? [newTxId] : [];
          if (opts.spawnAutoNextIfPaid && opts.status === 'paid' && opts.recPatch.recurrence_group_id) {
            const nextDate = calculateNextOccurrence(opts.date, editRecurrenceFrequency, 1);
            if (!hasExistingNextOccurrence(transactions, newTxPayload, opts.recPatch.recurrence_group_id, nextDate)) {
              const nextTx = buildNextRecurringTransaction(newTxPayload, nextDate, opts.recPatch.recurrence_group_id, effectiveUid);
              extraBatch.push(nextTx);
              setTxTimeEntry(effectiveUid, nextTx.id, nextTx.time);
              if (chosenCard) linkIds.push(nextTx.id);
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
          planningStorage.unlinkTxFromCard(effectiveUid, targetItem.id);
          if (chosenCard && linkIds.length > 0) {
            planningStorage.linkTxsToCard(effectiveUid, linkIds, chosenCard.id);
          }
          await deleteReserveTransaction(targetItem.id, { silent: true });
          return newTxId;
        }

        if (targetItem.isReserveTx && targetRes) {
          if (chosenCard) {
            planningStorage.linkTxsToCard(effectiveUid, [targetItem.id], chosenCard.id);
          } else {
            planningStorage.unlinkTxFromCard(effectiveUid, targetItem.id);
          }
          await updateReserveTransaction(
            targetItem.id,
            {
              reserve_id: targetRes.id,
              amount: opts.amount,
              date: opts.date,
              time: opts.time ?? null,
              due_date: opts.date,
              category: editCategory,
              description: finalCardTaggedDesc,
              payment_status: opts.status,
              payment_date: opts.payDate,
              is_recurring: Boolean(opts.recPatch.is_recurring),
              recurrence_frequency: opts.recPatch.recurrence_frequency,
              recurrence_installments: opts.recPatch.recurrence_installments ?? null,
              recurrence_group_id: opts.recPatch.recurrence_group_id ?? null,
              installment_number: opts.recPatch.installment_number ?? null,
              installment_total: opts.recPatch.installment_total ?? null,
              installment_index: opts.recPatch.installment_index ?? null,
              total_installments: opts.recPatch.total_installments ?? null,
            },
            { silent: true }
          );
          if (opts.spawnAutoNextIfPaid && opts.status === 'paid' && opts.recPatch.recurrence_group_id) {
            const nextDate = calculateNextOccurrence(opts.date, editRecurrenceFrequency, 1);
            const mergedSource: any = {
              ...tRaw,
              id: targetItem.id,
              reserve_id: targetRes.id,
              type: 'utilizacao',
              amount: opts.amount,
              date: opts.date,
              time: opts.time ?? null,
              due_date: opts.date,
              category: editCategory,
              description: finalCardTaggedDesc,
              is_recurring: true,
              recurrence_frequency: editRecurrenceFrequency,
              recurrence_group_id: opts.recPatch.recurrence_group_id,
              installment_number: opts.recPatch.installment_number || 1,
            };
            if (!hasExistingNextOccurrence(reserveTransactions, mergedSource, opts.recPatch.recurrence_group_id, nextDate)) {
              const nextRt = buildNextRecurringReserveTransaction(mergedSource, nextDate, opts.recPatch.recurrence_group_id, effectiveUid);
              setRtTimeEntry(effectiveUid, nextRt.id, nextRt.time);
              setReserveTransactions(prev => {
                const nextState = [nextRt, ...prev];
                cacheManager.set(`reserve_transactions_${effectiveUid}`, nextState, undefined, 'reserves');
                return nextState;
              });
              syncQueueManager.enqueue('reserve_transactions', 'insert', nextRt.id, nextRt);
              if (chosenCard) {
                planningStorage.linkTxsToCard(effectiveUid, [nextRt.id], chosenCard.id);
              }
            }
          }
          return targetItem.id;
        }

        // Staying in Cash / Card
        if (chosenCard) {
          planningStorage.linkTxsToCard(effectiveUid, [targetItem.id], chosenCard.id);
        } else {
          planningStorage.unlinkTxFromCard(effectiveUid, targetItem.id);
        }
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
        if (opts.spawnAutoNextIfPaid && opts.status === 'paid' && opts.recPatch.recurrence_group_id) {
          const nextDate = calculateNextOccurrence(opts.date, editRecurrenceFrequency, 1);
          const mergedSource: any = {
            ...tRaw,
            id: targetItem.id,
            type: targetItem.kind,
            amount: opts.amount,
            date: opts.date,
            time: opts.time ?? null,
            due_date: opts.date,
            category: editCategory,
            description: finalCardTaggedDesc,
            is_recurring: true,
            recurrence_frequency: editRecurrenceFrequency,
            recurrence_group_id: opts.recPatch.recurrence_group_id,
            installment_number: opts.recPatch.installment_number || 1,
            card_id: chosenCard ? chosenCard.id : null,
            card_name: chosenCard ? chosenCard.name : null,
          };
          if (!hasExistingNextOccurrence(transactions, mergedSource, opts.recPatch.recurrence_group_id, nextDate)) {
            const nextTx = buildNextRecurringTransaction(mergedSource, nextDate, opts.recPatch.recurrence_group_id, effectiveUid);
            setTxTimeEntry(effectiveUid, nextTx.id, nextTx.time);
            setTransactions(prev => {
              const nextState = [nextTx, ...prev];
              cacheManager.set(`transactions_${effectiveUid}`, nextState, undefined, 'transactions');
              cacheManager.set('last_known_transactions', nextState, undefined, 'transactions');
              return nextState;
            });
            syncQueueManager.enqueue('transactions', 'insert', nextTx.id, nextTx);
            if (chosenCard) {
              planningStorage.linkTxsToCard(effectiveUid, [nextTx.id], chosenCard.id);
            }
          }
        }
        return targetItem.id;
      };

      // SCENARIO 1: Converting a single/common launch into Fixed Installments (Nx)
      if (isConvertingSingleToFixed) {
        const nInst = Math.max(2, Math.min(36, Number(editInstallmentCount) || 6));
        const baseInstAmt =
          editInstallmentAmountMode === 'total'
            ? Math.floor((parsedAmt / nInst) * 100) / 100
            : parsedAmt;
        const remainderCents =
          editInstallmentAmountMode === 'total'
            ? Math.round((parsedAmt - baseInstAmt * nInst) * 100) / 100
            : 0;
        const firstInstAmt = Math.round((baseInstAmt + remainderCents) * 100) / 100;
        const newGroupId = existingGroupId || generateUUID();

        await persistSingleEditTarget(editingItem, {
          amount: firstInstAmt,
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
            installment_index: 1,
            total_installments: nInst,
            ...(chosenCard ? { card_installments: nInst, card_installment_index: 1 } : {}),
          },
        });

        const generatedCardIds: string[] = [];
        if (targetUseReserve && targetRes) {
          for (let i = 2; i <= nInst; i++) {
            const instDate = calculateNextOccurrence(editDate, editRecurrenceFrequency, i - 1);
            const parcelDesc = chosenCard
              ? `[Cartão ${chosenCard.name}] ${cleanBaseDescNoSuffix} (${i}/${nInst})`
              : `${cleanBaseDescNoSuffix} (${i}/${nInst})`;
            const rtId = await addReserveTransaction(
              {
                reserve_id: targetRes.id,
                type: 'utilizacao',
                amount: baseInstAmt,
                date: instDate,
                time: chosenEditTime,
                due_date: instDate,
                category: editCategory,
                description: parcelDesc,
                payment_status: 'pending',
                payment_date: null,
                vehicle_id: raw.vehicle_id || undefined,
                ignore_in_charts: Boolean(raw.ignore_in_charts),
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
            if (rtId && chosenCard) generatedCardIds.push(rtId);
          }
        } else {
          const futureBatch: Transaction[] = [];
          for (let i = 2; i <= nInst; i++) {
            const instDate = calculateNextOccurrence(editDate, editRecurrenceFrequency, i - 1);
            const instId = generateUUID();
            if (chosenCard) generatedCardIds.push(instId);
            const parcelDesc = chosenCard
              ? `[Cartão ${chosenCard.name}] ${cleanBaseDescNoSuffix} (${i}/${nInst})`
              : `${cleanBaseDescNoSuffix} (${i}/${nInst})`;
            const instPayload: Transaction = {
              id: instId,
              user_id: effectiveUid,
              type: editingItem.kind,
              amount: baseInstAmt,
              date: instDate,
              time: chosenEditTime,
              due_date: instDate,
              category: editCategory,
              description: parcelDesc,
              payment_status: 'pending',
              payment_date: null,
              card_id: chosenCard ? chosenCard.id : null,
              card_name: chosenCard ? chosenCard.name : null,
              card_installments: chosenCard ? nInst : null,
              card_installment_index: chosenCard ? i : null,
              vehicle_id: raw.vehicle_id || null,
              ignore_in_charts: Boolean(raw.ignore_in_charts),
              is_recurring: true,
              recurrence_frequency: editRecurrenceFrequency,
              recurrence_installments: nInst,
              recurrence_group_id: newGroupId,
              installment_number: i,
              installment_total: nInst,
              installment_index: i,
              total_installments: nInst,
              created_at: new Date().toISOString(),
            };
            futureBatch.push(instPayload);
            setTxTimeEntry(effectiveUid, instId, chosenEditTime);
            syncQueueManager.enqueue('transactions', 'insert', instId, instPayload);
          }
          if (futureBatch.length > 0) {
            setTransactions(prev => {
              const next = [...futureBatch, ...prev];
              cacheManager.set(`transactions_${effectiveUid}`, next, undefined, 'transactions');
              cacheManager.set('last_known_transactions', next, undefined, 'transactions');
              return next;
            });
          }
        }

        if (chosenCard && generatedCardIds.length > 0) {
          planningStorage.linkTxsToCard(effectiveUid, generatedCardIds, chosenCard.id);
        }
        setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
        toast.success(`Lançamento convertido em ${nInst}x parcelas (${getFrequencyLabel(editRecurrenceFrequency)})!`);
        setEditingItem(null);
        return;
      }

      // SCENARIO 2: Editing an existing group with scope ('single' | 'future' | 'all') or single update
      const currentOrderIdx = hasMultiGroup
        ? editingGroupSiblings.findIndex(s => s.id === editingItem.id)
        : 0;
      const targetItems: NormalizedPlannedItem[] =
        hasMultiGroup && editScope !== 'single'
          ? editScope === 'all'
            ? editingGroupSiblings
            : editingGroupSiblings.filter((_, idx) => idx >= currentOrderIdx)
          : [editingItem];

      const groupTotalForFixed =
        existingInstTotal || (hasMultiGroup ? editingGroupSiblings.length : null);
      const dateChanged = editDate !== editOriginalDate;

      for (const target of targetItems) {
        const isCurrentEdited = target.id === editingItem.id;
        const tRaw = target.rawTx || {};
        const tInstNum = Number(tRaw.installment_number || tRaw.installment_index || target.installmentNumber || 1);
        const tOrderIdx = hasMultiGroup ? editingGroupSiblings.findIndex(s => s.id === target.id) : 0;
        const targetDate = isCurrentEdited
          ? editDate
          : dateChanged
            ? calculateNextOccurrence(editDate, editRecurrenceFrequency, tOrderIdx - currentOrderIdx)
            : target.dateStr;

        const targetStatus = isCurrentEdited ? editStatus : target.paymentStatus;
        const targetPayDate = isCurrentEdited
          ? payDateVal
          : tRaw.payment_date || (target.paymentStatus === 'paid' ? targetDate : null);

        const recPatch: Partial<Transaction> = editIsRecurring
          ? shouldAutoRenew
            ? {
                is_recurring: true,
                recurrence_frequency: editRecurrenceFrequency,
                recurrence_installments: null,
                recurrence_group_id: existingGroupId,
                installment_number: isCurrentEdited ? existingInstNum : tInstNum,
                installment_total: null,
                installment_index: isCurrentEdited ? existingInstNum : tInstNum,
                total_installments: null,
              }
            : {
                is_recurring: true,
                recurrence_frequency: editRecurrenceFrequency,
                recurrence_installments: groupTotalForFixed,
                recurrence_group_id: existingGroupId,
                installment_number: isCurrentEdited ? existingInstNum : tInstNum,
                installment_total: groupTotalForFixed,
                installment_index: isCurrentEdited ? existingInstNum : tInstNum,
                total_installments: groupTotalForFixed,
              }
          : {
              is_recurring: false,
              recurrence_frequency: undefined,
              recurrence_installments: null,
              recurrence_group_id: null,
              installment_number: null,
              installment_total: null,
              installment_index: null,
              total_installments: null,
            };

        const descForTarget =
          editIsRecurring && editRecurrenceMode === 'fixed' && groupTotalForFixed && groupTotalForFixed > 1
            ? `${cleanBaseDescNoSuffix} (${tInstNum}/${groupTotalForFixed})`
            : cleanBaseDescNoSuffix;

        await persistSingleEditTarget(target, {
          amount: parsedAmt,
          date: targetDate,
          time: isCurrentEdited ? chosenEditTime : (chosenEditTime ?? target.timeStr ?? null),
          description: descForTarget,
          status: targetStatus,
          payDate: targetPayDate,
          recPatch,
          spawnAutoNextIfPaid: isCurrentEdited && shouldAutoRenew,
        });
      }

      setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
      if (targetItems.length > 1) {
        toast.success(
          editScope === 'all'
            ? `Todas as ${targetItems.length} parcelas do grupo foram atualizadas!`
            : `Este lançamento e mais ${targetItems.length - 1} parcela(s) futura(s) foram atualizados!`
        );
      } else {
        toast.success('Lançamento atualizado!');
      }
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

  const executeDeleteSingleItem = async (item: NormalizedPlannedItem) => {
    if (confirmingDelete) return;
    const effectiveUid = userId || (await getEffectiveUserId()) || 'default';
    setConfirmingDelete(true);
    try {
      if (item.isReserveTx) {
        await deleteReserveTransaction(item.id, { silent: true });
        planningStorage.unlinkTxFromCard(effectiveUid, item.id);
        setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
        toast.success('Conta da reserva excluída!');
      } else {
        await deleteTransaction(item.id);
        planningStorage.unlinkTxFromCard(effectiveUid, item.id);
        setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
      }
      setDeleteTargetItem(null);
    } catch {
      toast.error('Erro ao remover lançamento.');
    } finally {
      setConfirmingDelete(false);
    }
  };

  const executeDeleteGroupPending = async (item: NormalizedPlannedItem) => {
    if (!item.recurrenceGroupId || confirmingDelete) return;
    const effectiveUid = userId || (await getEffectiveUserId()) || 'default';
    const targets = plannedItems.filter(
      p =>
        p.recurrenceGroupId === item.recurrenceGroupId &&
        (p.paymentStatus === 'pending' || p.id === item.id)
    );
    setConfirmingDelete(true);
    try {
      for (const t of targets) {
        if (t.isReserveTx) {
          await deleteReserveTransaction(t.id, { silent: true });
          planningStorage.unlinkTxFromCard(effectiveUid, t.id);
        } else {
          await deleteTransaction(t.id, { silent: true });
          planningStorage.unlinkTxFromCard(effectiveUid, t.id);
        }
      }
      setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
      setDeleteTargetItem(null);
      toast.success(`${targets.length} lançamento(s) do grupo removido(s)!`);
    } catch {
      toast.error('Erro ao remover parcelas do grupo.');
    } finally {
      setConfirmingDelete(false);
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
      ...Object.keys(expenseBudgets).filter(k => k !== '__ALL__'),
    ]);
    return Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [expenseCategories, expenseBudgets]);

  const handleOpenBudgetModal = (cat: string | null = null) => {
    setBudgetModalCategory(cat);
    setShowBudgetModal(true);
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

  const isQuickPresetAll =
    kindFilter === 'all' && statusFilter === 'all' && filterCardId === 'all';

  const renderDayInspectorContent = () => (
    <>
      {selectedDayItems.length === 0 ? (
        <div className="py-10 text-center space-y-2.5">
          <Sparkles className="w-8 h-8 text-muted-foreground/40 mx-auto" />
          <p className="text-xs font-bold text-muted-foreground">
            Nenhuma conta, receita ou fatura nesta data.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleOpenNewEntry('card', selectedDayStr)}
              className="h-8 rounded-xl text-[11px] font-bold cursor-pointer"
            >
              + Cartão
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleOpenNewEntry('bill', selectedDayStr)}
              className="h-8 rounded-xl text-[11px] font-bold cursor-pointer"
            >
              + Conta
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleOpenNewEntry('income', selectedDayStr)}
              className="h-8 rounded-xl text-[11px] font-bold cursor-pointer"
            >
              + Receita
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Resumo Financeiro do Dia Selecionado */}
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

          {/* Lista Limpa dos Lançamentos do Dia */}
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
  );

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
            onClick={() => handleOpenNewCard(false)}
            className="h-9 px-3 rounded-xl text-xs font-bold gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <CreditCard className="w-3.5 h-3.5 text-purple-500 shrink-0" />
            <span>+ Cartão</span>
          </Button>
          <Button
            type="button"
            onClick={() => handleOpenNewEntry(cards.length > 0 ? 'card' : 'bill')}
            className="h-9 px-3.5 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Novo Lançamento</span>
          </Button>
        </div>
      </header>

      {/* Redesigned Summary + Cash Flow ("Fluxo") Card above Credit Cards */}
      {(() => {
        const hasSimulatedInMonth =
          monthSummary.simulatedIncomesPending > 0 || monthSummary.simulatedCashPending > 0;
        const useSim = includeSimulatedInFlux && hasSimulatedInMonth;

        const fluxOpening = useSim
          ? dailyCashflow.openingBalance
          : dailyCashflow.openingBalanceRealOnly;
        const fluxPriorBacklog = useSim
          ? dailyCashflow.priorBacklogNet
          : dailyCashflow.priorBacklogRealNet;
        const fluxIncomes = useSim
          ? dailyCashflow.totalIncomesInMonth
          : dailyCashflow.totalRealIncomesInMonth;
        const fluxCashOut = useSim
          ? dailyCashflow.totalCashExpensesInMonth
          : dailyCashflow.totalRealCashExpensesInMonth;
        const fluxEnding = useSim
          ? dailyCashflow.endingBalance
          : dailyCashflow.endingBalanceRealOnly;
        const fluxLowest = useSim ? dailyCashflow.lowestPoint : dailyCashflow.lowestRealPoint;
        const fluxPeak = useSim ? dailyCashflow.peakPoint : dailyCashflow.peakRealPoint;
        const fluxNegDays = useSim
          ? dailyCashflow.negativeDays
          : dailyCashflow.negativeDaysRealOnly;

        const selectedFlowDay =
          dailyCashflow.balanceByDate[selectedDayStr] ||
          dailyCashflow.balanceByDate[todayStr] ||
          dailyCashflow.timeline[0] ||
          null;

        const selectedOpening = selectedFlowDay
          ? useSim
            ? selectedFlowDay.opening
            : selectedFlowDay.realOpening
          : 0;
        const selectedIncomes = selectedFlowDay
          ? useSim
            ? selectedFlowDay.incomes
            : selectedFlowDay.realIncomes
          : 0;
        const selectedCashExp = selectedFlowDay
          ? useSim
            ? selectedFlowDay.cashExpenses
            : selectedFlowDay.realCashExpenses
          : 0;
        const selectedClosing = selectedFlowDay
          ? useSim
            ? selectedFlowDay.closing
            : selectedFlowDay.realClosing
          : 0;

        return (
          <Card className="border border-border/80 rounded-2xl bg-card overflow-hidden">
            <CardContent className="p-3.5 sm:p-5 space-y-3.5">
              {/* Row 1: 4 Clear Financial Pillars (Provisionado vs Simulado separated) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {/* 1. Caixa Livre Hoje */}
                <div className="rounded-xl border border-border/60 bg-muted/20 p-3 space-y-1">
                  <span className="text-[11px] font-bold text-muted-foreground flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5 text-primary shrink-0" /> Caixa Livre Hoje
                  </span>
                  <p
                    className={`text-base sm:text-lg font-black font-mono tabular-nums ${
                      bancaLivre >= 0 ? 'text-foreground' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatCurrency(bancaLivre)}
                  </p>
                  <p className="text-[10px] text-muted-foreground font-medium leading-snug tabular-nums">
                    Não inclui Reservas · Cobertura:{' '}
                    <strong className="text-foreground">{monthCoveragePct}%</strong>
                  </p>
                </div>

                {/* 2. A Receber no Mês (Provisionado vs Simulado) */}
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.03] p-3 space-y-1">
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" /> A Receber ({viewedMonthLabel})
                  </span>
                  <p className="text-base sm:text-lg font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    +{formatCurrency(monthSummary.incomesPending)}
                  </p>
                  <div className="text-[10px] text-muted-foreground font-medium space-y-0.5 tabular-nums">
                    <div className="flex items-center justify-between gap-1">
                      <span>Provisionado:</span>
                      <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                        +{formatCurrency(monthSummary.realIncomesPending)}
                      </strong>
                    </div>
                    {monthSummary.simulatedIncomesPending > 0 && (
                      <div className="flex items-center justify-between gap-1 text-violet-600 dark:text-violet-400">
                        <span>Simulado (rec.):</span>
                        <strong className="font-mono">
                          +{formatCurrency(monthSummary.simulatedIncomesPending)}
                        </strong>
                      </div>
                    )}
                    {monthSummary.incomesPaid > 0 && (
                      <div className="flex items-center justify-between gap-1">
                        <span>Já recebido:</span>
                        <span className="font-mono">+{formatCurrency(monthSummary.incomesPaid)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. A Pagar no Mês (Caixa vs Reserva vs Simulado) */}
                <button
                  type="button"
                  onClick={() => setRightPanelTab('pending')}
                  className="text-left rounded-xl border border-amber-500/25 bg-amber-500/[0.03] p-3 space-y-1 group cursor-pointer hover:bg-amber-500/[0.06] transition-colors"
                  title="Abrir lista completa de pendências"
                >
                  <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 shrink-0" /> A Pagar ({viewedMonthLabel})
                  </span>
                  <p className="text-base sm:text-lg font-black font-mono tabular-nums text-amber-600 dark:text-amber-400">
                    -{formatCurrency(monthSummary.totalPending)}
                  </p>
                  <div className="text-[10px] text-muted-foreground font-medium space-y-0.5 tabular-nums">
                    <div className="flex items-center justify-between gap-1">
                      <span>Provisionado (caixa):</span>
                      <strong className="font-mono text-foreground">
                        -{formatCurrency(monthSummary.realCashPending)}
                      </strong>
                    </div>
                    {monthSummary.simulatedCashPending > 0 && (
                      <div className="flex items-center justify-between gap-1 text-violet-600 dark:text-violet-400">
                        <span>Simulado (rec.):</span>
                        <strong className="font-mono">
                          -{formatCurrency(monthSummary.simulatedCashPending)}
                        </strong>
                      </div>
                    )}
                    {monthSummary.reserveBillsPending > 0 && (
                      <div className="flex items-center justify-between gap-1 text-pink-600 dark:text-pink-400">
                        <span>Via Reserva:</span>
                        <span className="font-mono">-{formatCurrency(monthSummary.reserveBillsPending)}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-1">
                      <span>Quitado no mês:</span>
                      <span className="font-mono">{formatCurrency(monthSummary.totalPaid)}</span>
                    </div>
                  </div>
                </button>

                {/* 4. Saldo Projetado Fim do Mês */}
                <button
                  type="button"
                  onClick={() => {
                    if (globalPendingSummary.overdueAllCount > 0) {
                      setPendingScopeFilter('overdue');
                      setRightPanelTab('pending');
                    } else if (fluxLowest) {
                      jumpToDate(fluxLowest.dateStr);
                    }
                  }}
                  className={`text-left rounded-xl border p-3 space-y-1 group cursor-pointer transition-colors ${
                    fluxEnding >= 0
                      ? 'border-indigo-500/25 bg-indigo-500/[0.03] hover:bg-indigo-500/[0.06]'
                      : 'border-rose-500/35 bg-rose-500/[0.05] hover:bg-rose-500/[0.08]'
                  }`}
                  title="Inspecionar menor vale ou contas vencidas"
                >
                  <span
                    className={`text-[11px] font-bold flex items-center gap-1.5 ${
                      globalPendingSummary.overdueAllCount > 0 || fluxEnding < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-indigo-600 dark:text-indigo-400'
                    }`}
                  >
                    <TrendingUp className="w-3.5 h-3.5 shrink-0" /> Saldo Fim do Mês
                  </span>
                  <p
                    className={`text-base sm:text-lg font-black font-mono tabular-nums ${
                      fluxEnding >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatCurrency(fluxEnding)}
                  </p>
                  <div className="text-[10px] text-muted-foreground font-medium space-y-0.5 tabular-nums">
                    {hasSimulatedInMonth && (
                      <div className="flex items-center justify-between gap-1">
                        <span>Só provisionado:</span>
                        <strong className="font-mono text-foreground">
                          {formatCurrency(dailyCashflow.endingBalanceRealOnly)}
                        </strong>
                      </div>
                    )}
                    {globalPendingSummary.overdueAllCount > 0 ? (
                      <p className="text-rose-600 dark:text-rose-400 font-bold truncate">
                        {globalPendingSummary.overdueAllCount} vencida(s):{' '}
                        {formatCurrency(globalPendingSummary.overdueAllAmount)}
                      </p>
                    ) : fluxLowest ? (
                      <p className="truncate">
                        Menor vale: <strong className="font-mono">{formatCurrency(fluxLowest.closing)}</strong> (
                        {format(new Date(fluxLowest.dateStr + 'T12:00:00'), 'dd/MM')})
                      </p>
                    ) : (
                      <p>Sem risco no mês</p>
                    )}
                  </div>
                </button>
              </div>

              {/* Row 2: Formula strip explaining the cashflow calculation clearly + Expand/Collapse toggle */}
              <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span className="text-[11px] font-extrabold text-foreground">
                      Como o Saldo Fim do Mês é calculado:
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="hidden sm:flex items-center gap-2 text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                      <span>
                        Geral em aberto: <strong className="text-foreground font-mono">{formatCurrency(globalPendingSummary.totalPendingAll)}</strong>
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setShowCashflowChart(prev => {
                          const next = !prev;
                          try {
                            localStorage.setItem('planning_show_cashflow_v2', String(next));
                          } catch {}
                          return next;
                        })
                      }
                      className="h-7 px-2.5 rounded-lg text-[11px] font-bold gap-1 cursor-pointer whitespace-nowrap bg-background/70 border border-border/50 text-foreground hover:bg-muted"
                    >
                      <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />
                      <span>{showCashflowChart ? 'Ocultar Fluxo Diário' : 'Explicar & Ver Fluxo Diário'}</span>
                      {showCashflowChart ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </Button>
                  </div>
                </div>

                {/* Clear Equation Steps */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold tabular-nums">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-background/80 border border-border/50">
                    <span className="text-muted-foreground">Caixa Hoje</span>
                    <strong className="font-mono text-foreground">{formatCurrency(bancaLivre)}</strong>
                  </span>
                  {fluxPriorBacklog !== 0 && (
                    <>
                      <span className="text-muted-foreground">{fluxPriorBacklog >= 0 ? '+' : '−'}</span>
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-background/80 border border-border/50"
                        title="Saldo líquido de receitas e despesas pendentes antes do início deste mês"
                      >
                        <span className="text-muted-foreground">Pend. Anteriores</span>
                        <strong
                          className={`font-mono ${
                            fluxPriorBacklog >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {formatCurrency(Math.abs(fluxPriorBacklog))}
                        </strong>
                      </span>
                    </>
                  )}
                  <span className="text-muted-foreground">+</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20">
                    <span className="text-emerald-700 dark:text-emerald-300">Entradas</span>
                    <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(fluxIncomes)}
                    </strong>
                  </span>
                  <span className="text-muted-foreground">−</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20">
                    <span className="text-rose-700 dark:text-rose-300">Saídas do Caixa</span>
                    <strong className="font-mono text-rose-600 dark:text-rose-400">
                      {formatCurrency(fluxCashOut)}
                    </strong>
                  </span>
                  <span className="text-muted-foreground">=</span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-bold ${
                      fluxEnding >= 0
                        ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-700 dark:text-indigo-300'
                        : 'bg-rose-500/15 border-rose-500/35 text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    <span>Saldo Final</span>
                    <strong className="font-mono">{formatCurrency(fluxEnding)}</strong>
                  </span>
                </div>

                {monthSummary.reserveBillsPending > 0 && (
                  <p className="text-[10px] text-pink-600 dark:text-pink-400 font-semibold">
                    Nota: {formatCurrency(monthSummary.reserveBillsPending)} em contas vinculadas a Reservas não reduzem o Caixa Livre.
                  </p>
                )}
              </div>

              {/* Row 3: Redesigned Visual Fluxo Diário */}
              {showCashflowChart && dailyCashflow.timeline.length > 0 && (() => {
                const values = dailyCashflow.timeline.map(p => (useSim ? p.closing : p.realClosing));
                const maxVal = Math.max(...values, 0);
                const minVal = Math.min(...values, 0);
                const hasPosAndNeg = maxVal > 0 && minVal < 0;
                const totalSpan = Math.max(1, maxVal - minVal);
                const zeroLineFromTopPct = hasPosAndNeg
                  ? Math.round((maxVal / totalSpan) * 100)
                  : maxVal <= 0
                    ? 0
                    : 100;

                return (
                  <div className="pt-2 border-t border-border/50 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-black text-foreground">
                            Fluxo Diário do Caixa ({viewedMonthLabel})
                          </span>
                          {fluxNegDays.size > 0 && (
                            <span className="text-[10px] font-extrabold text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/25 px-1.5 py-0.5 rounded-md">
                              {fluxNegDays.size} dia(s) negativo(s)
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-muted-foreground font-medium">
                          Cada barra mostra com quanto seu Caixa Livre termina aquele dia após somar entradas e descontar as contas. Clique em um dia para inspecionar.
                        </p>
                      </div>

                      {hasSimulatedInMonth && (
                        <div className="flex items-center p-0.5 bg-muted/60 rounded-xl border border-border/60 shrink-0 self-start sm:self-auto">
                          <button
                            type="button"
                            onClick={() => setIncludeSimulatedInFlux(true)}
                            className={`px-2.5 py-1 text-[10.5px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                              includeSimulatedInFlux
                                ? 'bg-background text-foreground shadow-2xs border border-border/50'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            Provisionado + Simulado
                          </button>
                          <button
                            type="button"
                            onClick={() => setIncludeSimulatedInFlux(false)}
                            className={`px-2.5 py-1 text-[10.5px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                              !includeSimulatedInFlux
                                ? 'bg-background text-foreground shadow-2xs border border-border/50'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            Só Provisionado
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Signed Zero-Baseline Daily Bar Chart */}
                    <div className="rounded-xl border border-border/50 bg-muted/15 p-2.5 sm:p-3 space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-semibold text-muted-foreground tabular-nums">
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2 h-2 rounded-xs bg-emerald-500/80" /> Dia no azul
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2 h-2 rounded-xs bg-rose-500/85" /> Dia no vermelho
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2 h-2 rounded-xs bg-indigo-600" /> Selecionado
                          </span>
                        </div>
                        <span className="font-mono">
                          Topo: {formatCurrency(maxVal)}
                        </span>
                      </div>

                      <div className="relative h-28 overflow-x-auto pb-1">
                        <div className="relative h-22 min-w-[340px] flex items-stretch gap-0.5 sm:gap-1">
                          {/* Zero baseline */}
                          <div
                            className="absolute left-0 right-0 border-t border-dashed border-muted-foreground/45 pointer-events-none z-10"
                            style={{ top: `${zeroLineFromTopPct}%` }}
                          />

                          {dailyCashflow.timeline.map(point => {
                            const val = useSim ? point.closing : point.realClosing;
                            const dayIn = useSim ? point.incomes : point.realIncomes;
                            const dayOut = useSim ? point.cashExpenses : point.realCashExpenses;
                            const isNeg = val < 0;
                            const isSelected = point.dateStr === selectedDayStr;
                            const isToday = point.dateStr === todayStr;

                            const barPct = Math.max(
                              6,
                              Math.round((Math.abs(val) / totalSpan) * 100)
                            );

                            const barTopPct = isNeg
                              ? zeroLineFromTopPct
                              : Math.max(0, zeroLineFromTopPct - barPct);

                            return (
                              <button
                                key={point.dateStr}
                                type="button"
                                onClick={() => jumpToDate(point.dateStr)}
                                title={`Dia ${point.day}: Fecha com ${formatCurrency(val)} | Entradas: +${formatCurrency(dayIn)} | Saídas do caixa: -${formatCurrency(dayOut)}`}
                                className="flex-1 min-w-[9px] h-full relative group cursor-pointer focus:outline-none"
                              >
                                {isSelected && (
                                  <div className="absolute inset-y-0 left-0 right-0 bg-indigo-500/12 rounded-sm" />
                                )}

                                {/* Movement indicators */}
                                {(dayIn > 0 || dayOut > 0) && (
                                  <span
                                    className={`absolute top-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full z-20 ${
                                      dayIn > 0 && dayOut > 0
                                        ? 'bg-indigo-500'
                                        : dayIn > 0
                                          ? 'bg-emerald-500'
                                          : 'bg-amber-500'
                                    }`}
                                  />
                                )}

                                <div
                                  className={`absolute left-[10%] right-[10%] rounded-sm transition-all ${
                                    isSelected
                                      ? isNeg
                                        ? 'bg-rose-600 ring-2 ring-indigo-500'
                                        : 'bg-indigo-600 ring-1 ring-indigo-400'
                                      : isNeg
                                        ? 'bg-rose-500/85 group-hover:bg-rose-500'
                                        : isToday
                                          ? 'bg-primary group-hover:opacity-90'
                                          : 'bg-emerald-500/75 group-hover:bg-emerald-500'
                                  }`}
                                  style={{
                                    top: `${barTopPct}%`,
                                    height: `${barPct}%`,
                                  }}
                                />
                              </button>
                            );
                          })}
                        </div>

                        {/* Day numbers row */}
                        <div className="min-w-[340px] flex items-center gap-0.5 sm:gap-1 pt-1">
                          {dailyCashflow.timeline.map(point => {
                            const isSelected = point.dateStr === selectedDayStr;
                            const isToday = point.dateStr === todayStr;
                            return (
                              <span
                                key={`lbl_${point.dateStr}`}
                                className={`flex-1 min-w-[9px] text-center text-[8.5px] font-mono tabular-nums leading-none ${
                                  isSelected
                                    ? 'font-black text-indigo-600 dark:text-indigo-400'
                                    : isToday
                                      ? 'font-bold text-primary'
                                      : 'text-muted-foreground/75'
                                }`}
                              >
                                {point.day % 5 === 0 || point.day === 1 || isSelected || isToday
                                  ? point.day
                                  : ''}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      {/* Selected Day Step-by-Step Cashflow Breakdown */}
                      {selectedFlowDay && (
                        <div className="pt-2 border-t border-border/50 flex flex-col lg:flex-row lg:items-center justify-between gap-2 text-[11px] tabular-nums">
                          <div className="font-bold text-foreground flex items-center gap-1.5 flex-wrap">
                            <span className="text-indigo-600 dark:text-indigo-400 font-black">
                              Dia {format(new Date(selectedFlowDay.dateStr + 'T12:00:00'), 'dd/MM')}:
                            </span>
                            <span className="text-muted-foreground font-medium">
                              Inicia com <strong className="font-mono text-foreground">{formatCurrency(selectedOpening)}</strong>
                            </span>
                            {selectedIncomes > 0 && (
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                + {formatCurrency(selectedIncomes)} entrada(s)
                              </span>
                            )}
                            {selectedCashExp > 0 && (
                              <span className="text-rose-600 dark:text-rose-400 font-semibold">
                                − {formatCurrency(selectedCashExp)} saída(s)
                              </span>
                            )}
                            {selectedFlowDay.reserveExpenses > 0 && (
                              <span className="text-pink-600 dark:text-pink-400 font-medium">
                                ({formatCurrency(selectedFlowDay.reserveExpenses)} via Reserva)
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-muted-foreground font-medium">Fecha o dia:</span>
                            <strong
                              className={`font-mono font-black text-xs ${
                                selectedClosing >= 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {formatCurrency(selectedClosing)}
                            </strong>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 3 Clickable Milestones */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] tabular-nums">
                      <div className="rounded-lg border border-border/50 bg-muted/15 px-2.5 py-2 flex items-center justify-between gap-2">
                        <span className="text-muted-foreground font-semibold">Início do mês:</span>
                        <strong className="font-mono text-foreground">
                          {formatCurrency(fluxOpening)}
                        </strong>
                      </div>

                      {fluxPeak && (
                        <button
                          type="button"
                          onClick={() => jumpToDate(fluxPeak.dateStr)}
                          className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.04] hover:bg-emerald-500/[0.08] px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                        >
                          <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                            Melhor dia ({format(new Date(fluxPeak.dateStr + 'T12:00:00'), 'dd/MM')}):
                          </span>
                          <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(fluxPeak.closing)}
                          </strong>
                        </button>
                      )}

                      {fluxLowest && (
                        <button
                          type="button"
                          onClick={() => jumpToDate(fluxLowest.dateStr)}
                          className={`rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            fluxLowest.closing < 0
                              ? 'border-rose-500/35 bg-rose-500/[0.06] hover:bg-rose-500/[0.1]'
                              : 'border-border/50 bg-muted/15 hover:bg-muted/30'
                          }`}
                        >
                          <span
                            className={`font-semibold ${
                              fluxLowest.closing < 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-muted-foreground'
                            }`}
                          >
                            Menor vale ({format(new Date(fluxLowest.dateStr + 'T12:00:00'), 'dd/MM')}):
                          </span>
                          <strong
                            className={`font-mono ${
                              fluxLowest.closing < 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-foreground'
                            }`}
                          >
                            {formatCurrency(fluxLowest.closing)}
                          </strong>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        );
      })()}

      {/* Slim 1-Line Urgent Strip (Replaces heavy 3-card banner) */}
      {urgentItems.allUrgent.length > 0 && !dismissedUrgentBanner && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl border border-rose-500/35 bg-rose-500/[0.05] text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <p className="font-semibold text-foreground truncate">
              <strong className="font-black">Urgentes:</strong>{' '}
              {urgentItems.overdue.length > 0 ? `${urgentItems.overdue.length} vencida(s)` : ''}
              {urgentItems.overdue.length > 0 && urgentItems.dueToday.length + urgentItems.dueNext3Days.length > 0 ? ' · ' : ''}
              {urgentItems.dueToday.length + urgentItems.dueNext3Days.length > 0
                ? `${urgentItems.dueToday.length + urgentItems.dueNext3Days.length} nos próx. 3 dias`
                : ''}{' '}
              <span className="font-mono font-black text-rose-600 dark:text-rose-400">
                ({formatCurrency(urgentItems.overdueAmount + urgentItems.dueSoonAmount)})
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {urgentItems.overdue.length > 0 ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleSettleAllOverdue}
                className="h-7 px-2.5 rounded-lg text-[11px] font-extrabold border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer whitespace-nowrap"
              >
                Quitar Vencidas ({formatCurrency(urgentItems.overdueAmount)})
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => jumpToDate(urgentItems.allUrgent[0].dateStr)}
                className="h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                Ver Próxima ({format(new Date(urgentItems.allUrgent[0].dateStr + 'T12:00:00'), 'dd/MM')})
              </Button>
            )}
            <button
              type="button"
              onClick={() => setDismissedUrgentBanner(true)}
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              title="Ocultar aviso"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Sleek Collapsible Credit Cards Strip (Collapsed by default to highlight Calendar) */}
      <Card className="border border-border/80 rounded-2xl bg-card">
        <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <CreditCard className="w-4 h-4 text-purple-500 shrink-0" />
            <span className="text-xs font-black text-foreground shrink-0">
              Cartões ({cards.length})
            </span>

            {!cardsExpanded && cards.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pl-1">
                {cards.map(card => {
                  const inv = cardInvoices[card.id];
                  const isFiltered = filterCardId === card.id;
                  return (
                    <button
                      key={`compact-${card.id}`}
                      type="button"
                      onClick={() => setInvoiceInspectCard(card)}
                      title={`Abrir Raio-X da fatura ${card.name}`}
                      className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                        isFiltered
                          ? 'border-purple-500 bg-purple-500/12 text-foreground'
                          : 'border-border/60 bg-muted/20 hover:bg-muted/45 text-foreground'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: card.color }} />
                      <span>{card.name}</span>
                      <span className="font-mono tabular-nums font-black text-muted-foreground">
                        {formatCurrency(inv?.currentMonthTotal || 0)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {cards.length === 0 && (
              <span className="text-[11px] text-muted-foreground truncate">
                Nenhum cartão cadastrado ainda
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {filterCardId !== 'all' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setFilterCardId('all')}
                className="h-7 text-[11px] font-bold rounded-lg cursor-pointer"
              >
                Limpar Filtro
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setCardsExpanded(prev => !prev)}
              className="h-7 px-2.5 rounded-lg text-[11px] font-bold gap-1 cursor-pointer text-muted-foreground hover:text-foreground"
            >
              <span>{cardsExpanded ? 'Recolher' : 'Gerenciar'}</span>
              {cardsExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </Button>
          </div>
        </div>

        {cardsExpanded && (
          <CardContent className="p-3 sm:p-4 pt-2 border-t border-border/40">
            {cards.length === 0 ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed border-border bg-muted/20">
                <p className="text-xs text-muted-foreground font-medium">
                  Adicione seu Nubank, Inter, Itaú ou outro cartão para acompanhar faturas e fechamentos no calendário.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleOpenNewCard(false)}
                  className="rounded-xl text-xs font-black shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" /> Cadastrar Cartão
                </Button>
              </div>
            ) : (
              <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible">
                {cards.map(card => {
                  const inv = cardInvoices[card.id] || {
                    currentMonthTotal: 0,
                    currentMonthPending: 0,
                    currentMonthPaid: 0,
                    currentMonthPendingIds: [],
                    nextMonthTotal: 0,
                    nextMonthPending: 0,
                    totalCommittedAllFuture: 0,
                  };
                  const cycle = getCardCycleStatus(card, todayStr);
                  const isFiltered = filterCardId === card.id;
                  const limitUsagePct =
                    card.limit && card.limit > 0
                      ? Math.min(100, (inv.totalCommittedAllFuture / card.limit) * 100)
                      : 0;

                  return (
                    <div
                      key={card.id}
                      onClick={() => setFilterCardId(isFiltered ? 'all' : card.id)}
                      className={`min-w-[265px] sm:min-w-0 snap-start rounded-xl border p-3.5 space-y-2.5 transition-colors cursor-pointer ${
                        isFiltered
                          ? 'border-purple-500 bg-purple-500/[0.06]'
                          : 'border-border/70 bg-muted/10 hover:bg-muted/25'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                            style={{ backgroundColor: card.color }}
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-black text-foreground truncate">{card.name}</p>
                            <p className="text-[10px] font-medium text-muted-foreground tabular-nums">
                              Fecha {card.closingDay} · Vence {card.dueDay} ·{' '}
                              <span className={cycle.isBestPurchaseWindow ? 'text-emerald-600 dark:text-emerald-400 font-bold' : ''}>
                                {cycle.isBestPurchaseWindow ? 'Melhor compra' : `Fecha em ${cycle.daysUntilClosing}d`}
                              </span>
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0" onClick={e => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => handleOpenNewEntry('card', undefined, card.id)}
                            className="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                            title={`Nova compra no ${card.name}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditCard(card)}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                            title="Editar cartão"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteCardTarget(card)}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Excluir cartão"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/40 text-[11px]">
                        <div>
                          <span className="text-[9.5px] font-semibold text-muted-foreground block">
                            Fatura {viewedMonthLabel}
                          </span>
                          <span className="font-mono tabular-nums font-black text-foreground">
                            {formatCurrency(inv.currentMonthTotal)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[9.5px] font-semibold text-muted-foreground block">
                            Próx. {nextMonthLabel}
                          </span>
                          <span className="font-mono tabular-nums font-bold text-muted-foreground">
                            {formatCurrency(inv.nextMonthTotal)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[9.5px] font-semibold text-amber-600 dark:text-amber-400 block">
                            Aberto Geral
                          </span>
                          <span className="font-mono tabular-nums font-black text-amber-600 dark:text-amber-400">
                            {formatCurrency(inv.totalCommittedAllFuture)}
                          </span>
                        </div>
                      </div>

                      {card.limit && card.limit > 0 && (
                        <div className="space-y-1">
                          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${limitUsagePct}%`,
                                backgroundColor: limitUsagePct > 85 ? '#dc2626' : card.color,
                              }}
                            />
                          </div>
                          <div className="flex justify-between text-[9.5px] font-medium text-muted-foreground tabular-nums">
                            <span>Disp.: {formatCurrency(Math.max(0, card.limit - inv.totalCommittedAllFuture))}</span>
                            <span>Limite: {formatCurrency(card.limit)} ({Math.round(limitUsagePct)}%)</span>
                          </div>
                        </div>
                      )}

                      <div onClick={e => e.stopPropagation()} className="pt-0.5 flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setInvoiceInspectCard(card)}
                          className="h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          <FileSearch className="w-3 h-3 mr-1" /> Raio-X
                        </Button>
                        {inv.currentMonthPendingIds.length > 0 && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleSettleCardInvoice(card)}
                            className="flex-1 h-7 rounded-lg text-[11px] font-extrabold border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 cursor-pointer truncate"
                          >
                            Quitar ({formatCurrency(inv.currentMonthPending)})
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* Unified Filter & View Toolbar (Zero Duplicate Dropdowns) */}
      <div className="space-y-2 p-2.5 sm:p-3 rounded-2xl border border-border/80 bg-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Buscar conta, cartão ou categoria..."
                className="h-8 pl-8 pr-7 rounded-xl text-xs font-medium"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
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
                  exportMonthBillsCSV(monthItems, currentMonth, cardLookup);
                  toast.success(`CSV de ${viewedMonthLabel} exportado!`);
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
                onClick={handleCopyMonthSummary}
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
              onClick={() => setMainView('calendar')}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-black inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                mainView === 'calendar'
                  ? 'bg-card text-foreground border border-border/60'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutGrid className="w-3 h-3 shrink-0" />
              <span>Mês</span>
            </button>
            <button
              type="button"
              onClick={() => setMainView('week')}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-black inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                mainView === 'week'
                  ? 'bg-card text-foreground border border-border/60'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <CalendarDays className="w-3 h-3 shrink-0" />
              <span>Semana</span>
            </button>
            <button
              type="button"
              onClick={() => setMainView('list')}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-black inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                mainView === 'list'
                  ? 'bg-card text-foreground border border-border/60'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <ListChecks className="w-3 h-3 shrink-0" />
              <span>Lista ({monthItems.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setMainView('installments')}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-black inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                mainView === 'installments'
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
              setKindFilter('all');
              setStatusFilter('all');
              setFilterCardId('all');
            }}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isQuickPresetAll
                ? 'bg-foreground text-background'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Tudo
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              statusFilter === 'pending'
                ? 'bg-amber-500 text-zinc-950'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Pendentes
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'overdue' ? 'all' : 'overdue')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              statusFilter === 'overdue'
                ? 'bg-rose-600 text-white'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Vencidas ({globalPendingSummary.overdueAllCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'next7' ? 'all' : 'next7')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              statusFilter === 'next7'
                ? 'bg-indigo-600 text-white'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Próx. 7d
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'paid' ? 'all' : 'paid')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              statusFilter === 'paid'
                ? 'bg-slate-600 text-white'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Quitados
          </button>
          <span className="h-4 w-px bg-border/70 shrink-0 mx-0.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setKindFilter(kindFilter === 'cards' ? 'all' : 'cards')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              kindFilter === 'cards'
                ? 'bg-purple-600 text-white'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Cartões
          </button>
          <button
            type="button"
            onClick={() => setKindFilter(kindFilter === 'bills' ? 'all' : 'bills')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              kindFilter === 'bills'
                ? 'bg-amber-600 text-white'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
          >
            Contas
          </button>
          <button
            type="button"
            onClick={() => setKindFilter(kindFilter === 'incomes' ? 'all' : 'incomes')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              kindFilter === 'incomes'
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
                    const isNegativeCashRisk = inMonth && dailyCashflow.negativeDays.has(dStr);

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
                          if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                            setMobileDayDrawerOpen(true);
                          }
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
                    {dailyCashflow.negativeDays.size > 0 && (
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
                {/* Batch Actions Bar */}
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
                    {/* Summary strip splitting Fixed Monthly vs Remaining Installments */}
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
                          {splitInstallments.fixedInstallments.map(group => {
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
                          {splitInstallments.autoSubscriptions.map(group => {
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

        {/* Right Panel: Selected Day / Pending / Categories */}
        <Card className="border border-border/80 rounded-2xl bg-card flex flex-col">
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
                Dia {format(new Date(selectedDayStr + 'T12:00:00'), 'dd/MM')}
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
                    Dia {format(new Date(selectedDayStr + 'T12:00:00'), "dd 'de' MMMM", { locale: ptBR })}
                  </CardTitle>
                  <CardDescription className="text-[11px] capitalize">
                    {format(new Date(selectedDayStr + 'T12:00:00'), 'EEEE', { locale: ptBR })}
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
            {rightPanelTab === 'day' && renderDayInspectorContent()}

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
      </div>

      {/* Modal: Cadastrar / Editar Cartão */}
      <Dialog open={showCardModal} onOpenChange={setShowCardModal}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-purple-500" />
              {editingCard ? 'Editar Cartão de Crédito' : 'Novo Cartão de Crédito'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Escolha o banco e o dia fixo do vencimento — o dia de fechamento é calculado automaticamente.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveCard} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Instituição / Bandeira
              </label>
              <Select
                value={cardBrand}
                onValueChange={(v: CreditCardBrand) => {
                  setCardBrand(v);
                  const preset = CARD_BRAND_PRESETS.find(p => p.value === v);
                  if (preset) {
                    setCardColor(preset.color);
                    if (!cardName.trim()) setCardName(preset.label);
                  }
                  if (cardAutoClosing) {
                    setCardClosingDay(String(computeAutoClosingDay(Number(cardDueDay) || 12, v)));
                  }
                }}
              >
                <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                  <SelectValue placeholder="Selecione a instituição...">
                    {val => {
                      const preset = CARD_BRAND_PRESETS.find(p => p.value === val);
                      if (!preset) return 'Selecione a instituição / bandeira...';
                      return (
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: preset.color }}
                          />
                          <span>{preset.label}</span>
                        </div>
                      );
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {CARD_BRAND_PRESETS.map(p => (
                    <SelectItem key={p.value} value={p.value}>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: p.color }}
                        />
                        <span>{p.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-1.5">
                <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Nome do Cartão
                </label>
                <Input
                  value={cardName}
                  onChange={e => setCardName(e.target.value)}
                  placeholder="Ex: Nubank Roxinho"
                  className="h-10 rounded-xl text-xs font-bold"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Cor
                </label>
                <Input
                  type="color"
                  value={cardColor}
                  onChange={e => setCardColor(e.target.value)}
                  className="h-10 rounded-xl p-1 cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Dia Fixo do Vencimento
                </label>
                <Input
                  type="number"
                  min={1}
                  max={31}
                  value={cardDueDay}
                  onChange={e => {
                    const val = e.target.value;
                    setCardDueDay(val);
                    if (cardAutoClosing) {
                      const parsed = Math.max(1, Math.min(31, Number(val) || 12));
                      setCardClosingDay(String(computeAutoClosingDay(parsed, cardBrand)));
                    }
                  }}
                  className="h-10 rounded-xl text-xs font-bold tabular-nums"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Limite (Opc.)
                </label>
                <CurrencyInput
                  value={cardLimit}
                  onChange={setCardLimit}
                  placeholder="0,00"
                  className="h-10 rounded-xl text-xs font-bold"
                />
              </div>
            </div>

            {(() => {
              const parsedDue = Math.max(1, Math.min(31, Number(cardDueDay) || 12));
              const autoClosing = computeAutoClosingDay(parsedDue, cardBrand);
              const offsetDays = getBankClosingOffsetDays(cardBrand);
              const brandLabel = CARD_BRAND_PRESETS.find(p => p.value === cardBrand)?.label || 'Banco';
              const shownClosing = cardAutoClosing
                ? autoClosing
                : Math.max(1, Math.min(31, Number(cardClosingDay) || autoClosing));

              return (
                <div className="p-3 rounded-xl border border-purple-500/25 bg-purple-500/[0.06] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        Fechamento {cardAutoClosing ? 'Automático do Banco' : 'Manual'}
                      </span>
                      <p className="text-xs font-black text-foreground">
                        Fecha todo dia <span className="text-purple-600 dark:text-purple-400">dia {shownClosing}</span>
                        {cardAutoClosing && (
                          <span className="text-[10.5px] font-semibold text-muted-foreground ml-1">
                            ({offsetDays} dias antes do vencimento • padrão {brandLabel})
                          </span>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextAuto = !cardAutoClosing;
                        setCardAutoClosing(nextAuto);
                        if (nextAuto) {
                          setCardClosingDay(String(autoClosing));
                        }
                      }}
                      className="text-[10.5px] font-extrabold text-primary hover:underline cursor-pointer shrink-0"
                    >
                      {cardAutoClosing ? 'Ajustar manual' : `Usar automático (dia ${autoClosing})`}
                    </button>
                  </div>

                  {!cardAutoClosing && (
                    <div className="pt-1 flex items-center gap-2">
                      <label className="text-[10.5px] font-bold text-muted-foreground shrink-0">
                        Dia do fechamento:
                      </label>
                      <Input
                        type="number"
                        min={1}
                        max={31}
                        value={cardClosingDay}
                        onChange={e => setCardClosingDay(e.target.value)}
                        className="h-8 w-24 rounded-lg text-xs font-bold tabular-nums bg-card"
                        required
                      />
                    </div>
                  )}

                  <p className="text-[10px] text-muted-foreground leading-snug">
                    Compras feitas a partir do dia <strong>{shownClosing}</strong> entram automaticamente na fatura do mês seguinte.
                  </p>
                </div>
              );
            })()}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowCardModal(false);
                  if (reopenEntryAfterCard) {
                    setReopenEntryAfterCard(false);
                    setShowEntryModal(true);
                  }
                }}
                className="rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancelar
              </Button>
              <Button type="submit" className="rounded-xl text-xs font-black cursor-pointer">
                Salvar Cartão
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Compra no Cartão, Conta Planejada ou Receita Prevista */}
      <Dialog open={showEntryModal} onOpenChange={setShowEntryModal}>
        <DialogContent className="max-w-lg rounded-3xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-black flex items-center gap-2">
              {entryMode === 'card' ? (
                <CreditCard className="w-5 h-5 text-indigo-500" />
              ) : entryMode === 'income' ? (
                <ArrowUpRight className="w-5 h-5 text-emerald-500" />
              ) : (
                <Wallet className="w-5 h-5 text-amber-500" />
              )}
              {entryMode === 'card'
                ? 'Registrar Compra no Cartão'
                : entryMode === 'income'
                  ? 'Agendar Receita Prevista'
                  : 'Agendar Conta / Despesa Futura'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Ficam organizadas no calendário e alimentam a projeção do seu caixa.
            </DialogDescription>
          </DialogHeader>

          {/* 3-Way Mode Toggle */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-muted/50 rounded-xl border border-border/50">
            <button
              type="button"
              onClick={() => {
                setEntryMode('card');
                setEntryCategory(
                  (expenseCategories.find(c => c.toLowerCase().includes('cart')) as string) ||
                    expenseCategories[0] ||
                    'Outras Despesas'
                );
              }}
              className={`py-2 px-1 rounded-lg text-[11px] font-black transition-colors cursor-pointer ${
                entryMode === 'card'
                  ? 'bg-indigo-600 text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              💳 Cartão
            </button>
            <button
              type="button"
              onClick={() => {
                setEntryMode('bill');
                setEntryCategory(expenseCategories[0] || 'Outras Despesas');
              }}
              className={`py-2 px-1 rounded-lg text-[11px] font-black transition-colors cursor-pointer ${
                entryMode === 'bill'
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              📅 Conta a Pagar
            </button>
            <button
              type="button"
              onClick={() => {
                setEntryMode('income');
                setEntryCategory(incomeCategories[0] || 'Outras Receitas');
              }}
              className={`py-2 px-1 rounded-lg text-[11px] font-black transition-colors cursor-pointer ${
                entryMode === 'income'
                  ? 'bg-emerald-600 text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              💵 Receita Prevista
            </button>
          </div>

          <form onSubmit={handleSaveEntry} className="space-y-4">
            {entryMode === 'card' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Cartão Utilizado
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowEntryModal(false);
                        handleOpenNewCard(true);
                      }}
                      className="text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      + Cadastrar Cartão
                    </button>
                  </div>
                  {cards.length === 0 ? (
                    <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-400 font-bold">
                      Cadastre um cartão acima para calcular o vencimento automático da fatura.
                    </div>
                  ) : (
                    <Select value={selectedCardId} onValueChange={setSelectedCardId}>
                      <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                        <SelectValue placeholder="Selecione o cartão...">
                          {val => {
                            const c = cards.find(item => item.id === val);
                            if (!c) return 'Selecione o cartão...';
                            return (
                              <div className="flex items-center gap-2 truncate">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: c.color }}
                                />
                                <span className="font-bold">{c.name}</span>
                                <span className="text-muted-foreground text-[10px]">
                                  (Fecha {c.closingDay} • Vence {c.dueDay})
                                </span>
                              </div>
                            );
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {cards.map(c => (
                          <SelectItem key={c.id} value={c.id}>
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: c.color }}
                              />
                              <span className="font-bold">{c.name}</span>
                              <span className="text-muted-foreground text-[10px]">
                                (Fecha {c.closingDay} • Vence {c.dueDay})
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {/* Explicit Target Invoice Month Control (fixes forced next-month surprises) */}
                {selectedCardObj && (
                  <div className="space-y-1.5">
                    <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Fatura de Destino (1ª Parcela)
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCardInvoiceTarget('auto')}
                        className={`py-1.5 px-2 rounded-xl border text-[10.5px] font-extrabold transition-colors cursor-pointer ${
                          cardInvoiceTarget === 'auto'
                            ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                            : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Automático
                      </button>
                      <button
                        type="button"
                        onClick={() => setCardInvoiceTarget('viewed_month')}
                        className={`py-1.5 px-2 rounded-xl border text-[10.5px] font-extrabold transition-colors cursor-pointer capitalize ${
                          cardInvoiceTarget === 'viewed_month'
                            ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                            : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Fatura {viewedMonthLabel}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCardInvoiceTarget('next_month')}
                        className={`py-1.5 px-2 rounded-xl border text-[10.5px] font-extrabold transition-colors cursor-pointer capitalize ${
                          cardInvoiceTarget === 'next_month'
                            ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                            : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Próx. ({nextMonthLabel})
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  {entryMode === 'card'
                    ? 'Data da Compra'
                    : entryMode === 'income'
                      ? 'Data Prevista'
                      : 'Data de Vencimento'}
                </label>
                <Input
                  type="date"
                  value={entryDate}
                  onChange={e => setEntryDate(e.target.value)}
                  className="h-10 rounded-xl text-xs font-bold tabular-nums"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Hora
                  </label>
                  <button
                    type="button"
                    onClick={() => setEntryTime(getCurrentLocalTimeStr())}
                    className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Agora
                  </button>
                </div>
                <Input
                  type="time"
                  value={entryTime}
                  onChange={e => setEntryTime(e.target.value)}
                  className="h-10 rounded-xl text-xs font-bold tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Categoria
              </label>
              <Select value={entryCategory} onValueChange={setEntryCategory}>
                <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                  <SelectValue>{val => val || 'Selecione a categoria'}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(entryMode === 'income' ? incomeCategories : expenseCategories).map(cat => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {entryMode === 'card' ? (
              <div className="space-y-3">
                {/* Tipo de Lançamento no Cartão: À vista / Parcelado vs Recorrente Auto */}
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted/50 border border-border/50">
                  <button
                    type="button"
                    onClick={() => setCardRepeatAuto(false)}
                    className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                      !cardRepeatAuto
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    💳 À vista / Parcelado
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardRepeatAuto(true)}
                    className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                      cardRepeatAuto
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    🔄 Recorrente (Auto)
                  </button>
                </div>

                {!cardRepeatAuto ? (
                  <>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-2 space-y-1.5">
                        <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                          {amountInputType === 'total' ? 'Valor Total da Compra (R$)' : 'Valor de Cada Parcela (R$)'}
                        </label>
                        <CurrencyInput
                          value={entryAmount}
                          onChange={setEntryAmount}
                          placeholder="0,00"
                          className="h-10 rounded-xl font-bold"
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                          Parcelas
                        </label>
                        <Select value={installments} onValueChange={setInstallments}>
                          <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                            <SelectValue>{val => (val ? `${val}x` : '1x')}</SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: 24 }, (_, idx) => String(idx + 1)).map(n => (
                              <SelectItem key={n} value={n}>
                                {n}x
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {Number(installments) > 1 && (
                      <div className="flex items-center gap-2 text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setAmountInputType('total')}
                          className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                            amountInputType === 'total'
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-muted/30 border-border/60 text-muted-foreground'
                          }`}
                        >
                          Valor é o Total
                        </button>
                        <button
                          type="button"
                          onClick={() => setAmountInputType('installment')}
                          className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                            amountInputType === 'installment'
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-muted/30 border-border/60 text-muted-foreground'
                          }`}
                        >
                          Valor é da Parcela
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                        Valor por Ciclo (R$)
                      </label>
                      <CurrencyInput
                        value={entryAmount}
                        onChange={setEntryAmount}
                        placeholder="0,00"
                        className="h-10 rounded-xl font-bold"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                        Frequência
                      </label>
                      <Select value={billFrequency} onValueChange={(v: RecurrenceFrequency) => setBillFrequency(v)}>
                        <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                          <SelectValue>
                            {val => getFrequencyLabel(val as RecurrenceFrequency)}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="weekly">Semanal</SelectItem>
                          <SelectItem value="biweekly">Quinzenal</SelectItem>
                          <SelectItem value="monthly">Mensal</SelectItem>
                          <SelectItem value="bimonthly">Bimestral</SelectItem>
                          <SelectItem value="quarterly">Trimestral</SelectItem>
                          <SelectItem value="semiannual">Semestral</SelectItem>
                          <SelectItem value="yearly">Anual</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                {cardPreview && (
                  <div className="p-3 rounded-xl border border-indigo-500/25 bg-indigo-500/[0.06] text-[11px] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-black text-indigo-600 dark:text-indigo-400">
                        Vencimento ({selectedCardObj?.name}):{' '}
                        <span className="font-mono tabular-nums">
                          {format(new Date(cardPreview.first.statementDueDate + 'T12:00:00'), 'dd/MM/yyyy')}
                        </span>
                      </p>
                      <span className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400 capitalize">
                        {format(new Date(cardPreview.first.statementDueDate + 'T12:00:00'), 'MMM/yy', { locale: ptBR })}
                      </span>
                    </div>

                    {cardRepeatAuto ? (
                      <div className="space-y-1 text-foreground">
                        {Number(entryAmount) > 0 && (
                          <p className="font-semibold tabular-nums">
                            Assinatura / Recorrência {getFrequencyLabel(billFrequency)} de{' '}
                            <strong className="font-mono">{formatCurrency(Number(entryAmount))}</strong>
                          </p>
                        )}
                        {cardPreview.nextRecurringDate && (
                          <p className="text-[10.5px] text-indigo-700 dark:text-indigo-300 font-semibold leading-snug">
                            Ao quitar a fatura, renova automaticamente para{' '}
                            <strong>
                              {format(parseLocalDate(cardPreview.nextRecurringDate), 'dd/MM/yyyy')}
                            </strong>
                            .
                          </p>
                        )}
                      </div>
                    ) : (
                      <>
                        {Number(entryAmount) > 0 && (
                          <p className="text-foreground font-semibold tabular-nums">
                            {cardPreview.nInst}x de{' '}
                            <strong className="font-mono">{formatCurrency(cardPreview.perInstallment)}</strong>{' '}
                            (Total: {formatCurrency(cardPreview.totalPurchase)})
                          </p>
                        )}

                        {cardPreview.nInst > 1 && (
                          <p className="text-muted-foreground tabular-nums">
                            Última parcela em{' '}
                            <strong>
                              {format(new Date(cardPreview.last.statementDueDate + 'T12:00:00'), 'dd/MM/yyyy')}
                            </strong>
                          </p>
                        )}
                      </>
                    )}

                    {cardInvoiceTarget === 'auto' && cardPreview.isAutoInDifferentMonthThanViewed && (
                      <div className="pt-1.5 border-t border-indigo-500/20 flex items-center justify-between gap-2 text-[10.5px] text-amber-700 dark:text-amber-400 font-bold">
                        <span>
                          Após fechamento (dia {selectedCardObj?.closingDay}) → vai para o mês seguinte.
                        </span>
                        <button
                          type="button"
                          onClick={() => setCardInvoiceTarget('viewed_month')}
                          className="underline font-black whitespace-nowrap cursor-pointer inline-flex items-center gap-0.5"
                        >
                          Usar {viewedMonthLabel} <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {activeReserves.length > 0 && (
                  <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                        <PiggyBank className="w-3.5 h-3.5 text-amber-500" />
                        Onde debitar quando pagar?
                      </span>
                      <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-muted/60 border border-border/50">
                        <button
                          type="button"
                          onClick={() => setBillUseReserve(false)}
                          className={`px-2 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                            !billUseReserve
                              ? 'bg-card text-foreground shadow-xs'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          Caixa Livre
                        </button>
                        <button
                          type="button"
                          onClick={() => setBillUseReserve(true)}
                          className={`px-2 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                            billUseReserve
                              ? 'bg-amber-500 text-zinc-950 shadow-xs'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          Usar Reserva
                        </button>
                      </div>
                    </div>

                    {billUseReserve && (
                      <div className="space-y-1.5 animate-fade-in">
                        <Select value={billReserveId} onValueChange={setBillReserveId}>
                          <SelectTrigger className="h-9 rounded-xl bg-card text-xs font-bold">
                            <SelectValue placeholder="Selecione a reserva...">
                              {val => {
                                const found = activeReserves.find(r => r.id === val);
                                return found
                                  ? `${found.name} (Saldo: ${formatCurrency(found.saldo_atual || 0)})`
                                  : 'Selecione a reserva...';
                              }}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {activeReserves.map(r => (
                              <SelectItem key={r.id} value={r.id}>
                                {r.name} • Saldo: {formatCurrency(r.saldo_atual || 0)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-[10px] text-muted-foreground leading-snug">
                          Fica na fatura do cartão como pendente e, ao quitar, desconta direto da reserva sem sair do Caixa Livre.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    {entryMode === 'income' ? 'Valor Previsto (R$)' : 'Valor da Conta (R$)'}
                  </label>
                  <CurrencyInput
                    value={entryAmount}
                    onChange={setEntryAmount}
                    placeholder="0,00"
                    className="h-10 rounded-xl font-bold"
                    required
                  />
                </div>

                {/* Fonte de Pagamento: Caixa Livre vs Reserva (Apenas para Conta Planejada) */}
                {entryMode === 'bill' && (
                  <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                        <PiggyBank className="w-3.5 h-3.5 text-amber-500" />
                        Onde debitar quando pagar?
                      </span>
                      <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-muted/60 border border-border/50">
                        <button
                          type="button"
                          onClick={() => setBillUseReserve(false)}
                          className={`px-2 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                            !billUseReserve
                              ? 'bg-card text-foreground shadow-xs'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          Caixa Livre
                        </button>
                        <button
                          type="button"
                          onClick={() => activeReserves.length > 0 && setBillUseReserve(true)}
                          disabled={activeReserves.length === 0}
                          className={`px-2 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer disabled:opacity-40 ${
                            billUseReserve
                              ? 'bg-amber-500 text-zinc-950 shadow-xs'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          Usar Reserva
                        </button>
                      </div>
                    </div>

                    {billUseReserve && activeReserves.length > 0 && (
                      <div className="space-y-1.5 animate-fade-in">
                        <Select value={billReserveId} onValueChange={setBillReserveId}>
                          <SelectTrigger className="h-9 rounded-xl bg-card text-xs font-bold">
                            <SelectValue placeholder="Selecione a reserva...">
                              {val => {
                                const found = activeReserves.find(r => r.id === val);
                                return found
                                  ? `${found.name} (Saldo: ${formatCurrency(found.saldo_atual || 0)})`
                                  : 'Selecione a reserva...';
                              }}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {activeReserves.map(r => (
                              <SelectItem key={r.id} value={r.id}>
                                {r.name} • Saldo: {formatCurrency(r.saldo_atual || 0)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-[10px] text-muted-foreground leading-snug">
                          Fica pendente no calendário e, ao quitar, desconta diretamente do saldo da reserva escolhida.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Recorrência Auto-renovável vs Parcelada */}
                <div className="p-3 rounded-xl border border-primary/20 bg-primary/[0.04] space-y-2.5">
                  <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={billRepeat}
                      onChange={e => setBillRepeat(e.target.checked)}
                      className="h-4 w-4 rounded accent-primary cursor-pointer"
                    />
                    <Repeat className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>
                      {entryMode === 'income'
                        ? 'Receita recorrente'
                        : 'Conta recorrente (renovação automática)'}
                    </span>
                  </label>

                  {billRepeat && (
                    <div className="space-y-2.5 pt-2 border-t border-primary/15 animate-fade-in">
                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted/50 border border-border/50">
                        <button
                          type="button"
                          onClick={() => setBillRecurrenceMode('auto')}
                          className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                            billRecurrenceMode === 'auto'
                              ? 'bg-primary text-primary-foreground shadow-xs'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          🔄 Auto-renovável
                        </button>
                        <button
                          type="button"
                          onClick={() => setBillRecurrenceMode('fixed')}
                          className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                            billRecurrenceMode === 'fixed'
                              ? 'bg-primary text-primary-foreground shadow-xs'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          📑 Parcelas fixas (Nx)
                        </button>
                      </div>

                      <div className={`grid gap-2.5 ${billRecurrenceMode === 'fixed' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                        <Select value={billFrequency} onValueChange={(v: RecurrenceFrequency) => setBillFrequency(v)}>
                          <SelectTrigger className="h-10 rounded-xl bg-card text-xs font-bold">
                            <SelectValue>
                              {val => getFrequencyLabel(val as RecurrenceFrequency)}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="weekly">Semanal</SelectItem>
                            <SelectItem value="biweekly">Quinzenal</SelectItem>
                            <SelectItem value="monthly">Mensal</SelectItem>
                            <SelectItem value="bimonthly">Bimestral</SelectItem>
                            <SelectItem value="quarterly">Trimestral</SelectItem>
                            <SelectItem value="semiannual">Semestral</SelectItem>
                            <SelectItem value="yearly">Anual</SelectItem>
                          </SelectContent>
                        </Select>
                        {billRecurrenceMode === 'fixed' && (
                          <Input
                            type="number"
                            min={2}
                            max={36}
                            value={billRepeatCount}
                            onChange={e => setBillRepeatCount(e.target.value)}
                            placeholder="Qtd. repetições"
                            className="h-10 rounded-xl bg-card text-xs font-bold tabular-nums"
                          />
                        )}
                      </div>

                      {billRecurrenceMode === 'auto' ? (
                        <p className="text-[10.5px] text-indigo-700 dark:text-indigo-300 font-semibold leading-snug bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-2">
                          Cria a conta pendente para{' '}
                          <strong>
                            {entryDate ? format(parseLocalDate(entryDate), 'dd/MM/yyyy') : 'a data escolhida'}
                          </strong>
                          . Assim que for quitada, o próximo lançamento é gerado automaticamente para{' '}
                          <strong>
                            {format(
                              parseLocalDate(
                                calculateNextOccurrence(entryDate || getTodayLocalDateStr(), billFrequency, 1)
                              ),
                              'dd/MM/yyyy'
                            )}
                          </strong>
                          .
                        </p>
                      ) : (
                        <p className="text-[10px] text-muted-foreground">
                          Gera {Math.max(2, Math.min(36, Number(billRepeatCount) || 6))} lançamentos pendentes adiantados.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Descrição
              </label>
              <Input
                value={entryDescription}
                onChange={e => setEntryDescription(e.target.value)}
                placeholder={
                  entryMode === 'card'
                    ? 'Ex: Capacete novo, Pneu traseiro, Mercado...'
                    : entryMode === 'income'
                      ? 'Ex: Repasse quinzenal, Frete fechado...'
                      : 'Ex: Aluguel, Internet, IPVA...'
                }
                className="h-10 rounded-xl text-xs font-semibold"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowEntryModal(false)}
                className="rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={savingEntry}
                className={`rounded-xl text-xs font-black text-white cursor-pointer ${
                  entryMode === 'income'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {savingEntry
                  ? 'Salvando...'
                  : entryMode === 'card'
                    ? 'Lançar na Fatura'
                    : entryMode === 'income'
                      ? 'Agendar Receita'
                      : 'Agendar Conta'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Editar Lançamento / Fatura */}
      <Dialog open={editingItem !== null} onOpenChange={open => !open && setEditingItem(null)}>
        <DialogContent className="max-w-md rounded-3xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-black flex items-center gap-2">
              <Edit2 className="w-4 h-4 text-primary" />
              {editingItem?.kind === 'income' ? 'Editar Receita Prevista' : 'Editar Conta / Fatura'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Altere valor, data de vencimento, descrição, cartão, parcelamento ou recorrência.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEditItem} className="space-y-4 pt-1">
            {editingGroupSiblings.length > 1 && (
              <div className="p-3 rounded-xl border border-indigo-500/30 bg-indigo-500/[0.06] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    Escopo da Edição ({editingGroupSiblings.length} lançamentos no grupo)
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-muted/60 border border-border/50">
                  <button
                    type="button"
                    onClick={() => setEditScope('single')}
                    className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                      editScope === 'single'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Só este
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditScope('future')}
                    className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                      editScope === 'future'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Este e próximos
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditScope('all')}
                    className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                      editScope === 'all'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Todos ({editingGroupSiblings.length})
                  </button>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug">
                  {editScope === 'single'
                    ? 'Aplica as mudanças somente neste lançamento, mantendo as outras parcelas intactas.'
                    : editScope === 'future'
                      ? 'Atualiza este lançamento e todas as parcelas seguintes do grupo.'
                      : `Aplica valor, descrição, categoria, cartão e reserva para todas as ${editingGroupSiblings.length} parcelas do grupo.`}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Valor (R$)
                </label>
                <CurrencyInput
                  value={editAmount}
                  onChange={setEditAmount}
                  className="h-10 rounded-xl font-bold"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  {editingItem?.kind === 'income' ? 'Data Prevista' : 'Vencimento'}
                </label>
                <Input
                  type="date"
                  value={editDate}
                  onChange={e => setEditDate(e.target.value)}
                  className="h-10 rounded-xl text-xs font-bold tabular-nums"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Hora
                  </label>
                  <button
                    type="button"
                    onClick={() => setEditTime(getCurrentLocalTimeStr())}
                    className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Agora
                  </button>
                </div>
                <Input
                  type="time"
                  value={editTime}
                  onChange={e => setEditTime(e.target.value)}
                  className="h-10 rounded-xl text-xs font-bold tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Categoria
                </label>
                <Select value={editCategory} onValueChange={setEditCategory}>
                  <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                    <SelectValue>{val => val || 'Selecione a categoria'}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from(
                      new Set([
                        ...(editingItem?.kind === 'income' ? incomeCategories : expenseCategories),
                        ...(editCategory ? [editCategory] : []),
                      ])
                    ).map(c => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Status
                </label>
                <Select value={editStatus} onValueChange={(v: 'paid' | 'pending') => setEditStatus(v)}>
                  <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                    <SelectValue>
                      {v =>
                        editingItem?.kind === 'income'
                          ? v === 'paid'
                            ? 'Recebida (No Caixa)'
                            : 'Prevista (A Receber)'
                          : v === 'paid'
                            ? 'Quitado (Pago)'
                            : 'Pendente (A pagar)'
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">
                      {editingItem?.kind === 'income' ? 'Prevista (A Receber)' : 'Pendente (A pagar)'}
                    </SelectItem>
                    <SelectItem value="paid">
                      {editingItem?.kind === 'income' ? 'Recebida (No Caixa)' : 'Quitado (Pago)'}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {editingItem?.kind !== 'income' && cards.length > 0 && (() => {
              const selectedEditCardObj = editCardId !== '__none__' ? cards.find(c => c.id === editCardId) || null : null;
              const cycleDueDate = selectedEditCardObj
                ? computeCardStatementDueDate(
                    editOriginalDate || editDate || getTodayLocalDateStr(),
                    selectedEditCardObj.closingDay,
                    selectedEditCardObj.dueDay,
                    1
                  ).statementDueDate
                : null;
              const viewedMonthDueDate = selectedEditCardObj
                ? computeCardStatementDueDate(
                    editOriginalDate || editDate || getTodayLocalDateStr(),
                    selectedEditCardObj.closingDay,
                    selectedEditCardObj.dueDay,
                    1,
                    { forceFirstStatementMonthKey: currentMonthKey }
                  ).statementDueDate
                : null;
              const nextMonthDueDate = selectedEditCardObj
                ? computeCardStatementDueDate(
                    editOriginalDate || editDate || getTodayLocalDateStr(),
                    selectedEditCardObj.closingDay,
                    selectedEditCardObj.dueDay,
                    1,
                    { forceFirstStatementMonthKey: nextMonthKey }
                  ).statementDueDate
                : null;

              return (
                <div className="space-y-2">
                  <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-indigo-500" />
                    Cartão Vinculado (Fatura)
                  </label>
                  <Select
                    value={editCardId}
                    onValueChange={newCardId => {
                      const prevCardId = editCardId;
                      setEditCardId(newCardId);
                      if (newCardId !== '__none__' && prevCardId === '__none__') {
                        const targetCard = cards.find(c => c.id === newCardId);
                        if (targetCard) {
                          const { statementDueDate } = computeCardStatementDueDate(
                            editOriginalDate || editDate || getTodayLocalDateStr(),
                            targetCard.closingDay,
                            targetCard.dueDay,
                            1
                          );
                          setEditDate(statementDueDate);
                        }
                      } else if (newCardId === '__none__' && editOriginalDate) {
                        setEditDate(editOriginalDate);
                      }
                    }}
                  >
                    <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                      <SelectValue placeholder="Nenhum (Conta avulsa)">
                        {val => {
                          if (val === '__none__' || !val) return 'Nenhum (Conta avulsa)';
                          const c = cards.find(card => card.id === val);
                          if (!c) return 'Nenhum (Conta avulsa)';
                          return (
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: c.color }}
                              />
                              <span>{c.name}</span>
                            </div>
                          );
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Nenhum (Conta avulsa)</SelectItem>
                      {cards.map(c => (
                        <SelectItem key={c.id} value={c.id}>
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: c.color }}
                            />
                            <span>{c.name}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {selectedEditCardObj && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {cycleDueDate && (
                        <button
                          type="button"
                          onClick={() => setEditDate(cycleDueDate)}
                          className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors ${
                            editDate === cycleDueDate
                              ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                              : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          Ciclo ({format(parseLocalDate(cycleDueDate), 'dd/MM')})
                        </button>
                      )}
                      {viewedMonthDueDate && viewedMonthDueDate !== cycleDueDate && (
                        <button
                          type="button"
                          onClick={() => setEditDate(viewedMonthDueDate)}
                          className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer capitalize transition-colors ${
                            editDate === viewedMonthDueDate
                              ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                              : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          Fatura {viewedMonthLabel} ({format(parseLocalDate(viewedMonthDueDate), 'dd/MM')})
                        </button>
                      )}
                      {nextMonthDueDate && nextMonthDueDate !== cycleDueDate && (
                        <button
                          type="button"
                          onClick={() => setEditDate(nextMonthDueDate)}
                          className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer capitalize transition-colors ${
                            editDate === nextMonthDueDate
                              ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                              : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          Próx. {nextMonthLabel} ({format(parseLocalDate(nextMonthDueDate), 'dd/MM')})
                        </button>
                      )}
                      {editOriginalDate && editOriginalDate !== cycleDueDate && (
                        <button
                          type="button"
                          onClick={() => setEditDate(editOriginalDate)}
                          className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors ${
                            editDate === editOriginalDate
                              ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                              : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          Original ({format(parseLocalDate(editOriginalDate), 'dd/MM')})
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Pagar usando Reserva (para contas comuns e faturas de cartão) */}
            {editingItem?.kind === 'expense' && activeReserves.length > 0 && (
              <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                    <PiggyBank className="w-3.5 h-3.5 text-amber-500" />
                    Forma de Pagamento
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-muted/60 border border-border/50">
                    <button
                      type="button"
                      onClick={() => setEditUseReserve(false)}
                      className={`px-2 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                        !editUseReserve
                          ? 'bg-card text-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Caixa Livre
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditUseReserve(true)}
                      className={`px-2 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                        editUseReserve
                          ? 'bg-amber-500 text-zinc-950 shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Usar Reserva
                    </button>
                  </div>
                </div>
                {editUseReserve && (
                  <div className="space-y-1.5">
                    <Select value={editReserveId} onValueChange={setEditReserveId}>
                      <SelectTrigger className="h-9 rounded-xl bg-card text-xs font-bold">
                        <SelectValue placeholder="Selecione a reserva...">
                          {val => {
                            const found = activeReserves.find(r => r.id === val);
                            return found
                              ? `${found.name} (Saldo: ${formatCurrency(found.saldo_atual || 0)})`
                              : 'Selecione a reserva...';
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {activeReserves.map(r => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.name} • Saldo: {formatCurrency(r.saldo_atual || 0)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {editCardId !== '__none__' && (
                      <p className="text-[10px] text-muted-foreground leading-snug">
                        O item continua aparecendo na fatura do cartão, porém o valor sai do saldo desta reserva ao quitar.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Recorrência / Parcelamento no Modal de Edição */}
            <div className="p-3 rounded-xl border border-primary/20 bg-primary/[0.04] space-y-2.5">
              <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={editIsRecurring}
                  onChange={e => {
                    const checked = e.target.checked;
                    setEditIsRecurring(checked);
                    if (checked && !editIsRecurring) {
                      setEditRecurrenceMode(
                        editingGroupSiblings.length > 1 ||
                          Number(editingItem?.rawTx?.installment_total || editingItem?.rawTx?.recurrence_installments || 0) > 1
                          ? 'fixed'
                          : 'auto'
                      );
                    }
                  }}
                  className="h-4 w-4 rounded accent-primary cursor-pointer"
                />
                <Repeat className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>
                  {editingGroupSiblings.length > 1
                    ? 'Parcelamento / Recorrência ativa'
                    : 'Converter em Recorrente ou Parcelado'}
                </span>
              </label>

              {editIsRecurring && (
                <div className="space-y-2.5 pt-2 border-t border-primary/15">
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted/50 border border-border/50">
                    <button
                      type="button"
                      onClick={() => setEditRecurrenceMode('auto')}
                      className={`py-1.5 px-2 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                        editRecurrenceMode === 'auto'
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      🔄 Recorrente (Auto)
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditRecurrenceMode('fixed')}
                      className={`py-1.5 px-2 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                        editRecurrenceMode === 'fixed'
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      📑 Parcelas fixas (Nx)
                    </button>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Frequência
                    </label>
                    <Select
                      value={editRecurrenceFrequency}
                      onValueChange={(v: RecurrenceFrequency) => setEditRecurrenceFrequency(v)}
                    >
                      <SelectTrigger className="h-9 rounded-xl bg-card text-xs font-bold">
                        <SelectValue>
                          {val => getFrequencyLabel(val as RecurrenceFrequency)}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="weekly">Semanal</SelectItem>
                        <SelectItem value="biweekly">Quinzenal</SelectItem>
                        <SelectItem value="monthly">Mensal</SelectItem>
                        <SelectItem value="bimonthly">Bimestral</SelectItem>
                        <SelectItem value="quarterly">Trimestral</SelectItem>
                        <SelectItem value="semiannual">Semestral</SelectItem>
                        <SelectItem value="yearly">Anual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {editRecurrenceMode === 'fixed' && editingGroupSiblings.length <= 1 && (() => {
                    const nInst = Math.max(2, Math.min(36, Number(editInstallmentCount) || 6));
                    const rawVal = Number(editAmount) || 0;
                    const perInst =
                      editInstallmentAmountMode === 'total'
                        ? Math.floor((rawVal / nInst) * 100) / 100
                        : rawVal;
                    const totalAmt =
                      editInstallmentAmountMode === 'total' ? rawVal : Math.round(rawVal * nInst * 100) / 100;
                    const lastInstDate = calculateNextOccurrence(
                      editDate || getTodayLocalDateStr(),
                      editRecurrenceFrequency,
                      nInst - 1
                    );
                    return (
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                            Qtd. de Parcelas
                          </label>
                          <div className="flex items-center gap-1">
                            {['2', '3', '6', '12'].map(preset => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setEditInstallmentCount(preset)}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-black border cursor-pointer transition-colors ${
                                  editInstallmentCount === preset
                                    ? 'bg-primary text-primary-foreground border-primary'
                                    : 'bg-card border-border/60 text-muted-foreground hover:text-foreground'
                                }`}
                              >
                                {preset}x
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <Input
                            type="number"
                            min={2}
                            max={36}
                            value={editInstallmentCount}
                            onChange={e => setEditInstallmentCount(e.target.value)}
                            className="h-9 rounded-xl bg-card text-xs font-bold tabular-nums"
                          />
                          <div className="col-span-2 grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-muted/60 border border-border/50">
                            <button
                              type="button"
                              onClick={() => setEditInstallmentAmountMode('installment')}
                              className={`px-1.5 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-colors ${
                                editInstallmentAmountMode === 'installment'
                                  ? 'bg-card text-foreground shadow-xs'
                                  : 'text-muted-foreground hover:text-foreground'
                              }`}
                            >
                              Valor da Parcela
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditInstallmentAmountMode('total')}
                              className={`px-1.5 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-colors ${
                                editInstallmentAmountMode === 'total'
                                  ? 'bg-card text-foreground shadow-xs'
                                  : 'text-muted-foreground hover:text-foreground'
                              }`}
                            >
                              Dividir Total em {nInst}x
                            </button>
                          </div>
                        </div>

                        {rawVal > 0 && (
                          <p className="text-[10.5px] text-indigo-700 dark:text-indigo-300 font-semibold leading-snug bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-2">
                            Gera <strong>{nInst}x</strong> de{' '}
                            <strong className="font-mono">{formatCurrency(perInst)}</strong> (Total:{' '}
                            <strong className="font-mono">{formatCurrency(totalAmt)}</strong>) • última em{' '}
                            <strong>{format(parseLocalDate(lastInstDate), 'dd/MM/yyyy')}</strong>.
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  {editRecurrenceMode === 'auto' && (
                    <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold leading-snug">
                      Ao quitar este lançamento, o próximo será gerado automaticamente para{' '}
                      <strong>
                        {format(
                          parseLocalDate(
                            calculateNextOccurrence(editDate || getTodayLocalDateStr(), editRecurrenceFrequency, 1)
                          ),
                          'dd/MM/yyyy'
                        )}
                      </strong>
                      .
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Descrição
              </label>
              <Input
                value={editDescription}
                onChange={e => setEditDescription(e.target.value)}
                className="h-10 rounded-xl text-xs font-semibold"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingItem(null)}
                className="rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={savingEdit} className="rounded-xl text-xs font-black cursor-pointer">
                {savingEdit ? 'Salvando...' : 'Salvar Alterações'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Confirmação de Exclusão (Item Individual ou Grupo Recorrente/Parcelado) */}
      <Dialog open={deleteTargetItem !== null} onOpenChange={open => !open && !confirmingDelete && setDeleteTargetItem(null)}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2 text-rose-500">
              <Trash2 className="w-4 h-4" />
              {deleteTargetItem?.recurrenceGroupId ? 'Excluir Lançamento Parcelado' : 'Confirmar Exclusão'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {deleteTargetItem?.recurrenceGroupId
                ? `Este item faz parte de um parcelamento ou recorrência (${deleteTargetItem?.description}). Deseja excluir somente esta parcela ou todas as pendentes do grupo?`
                : 'Tem certeza que deseja excluir este lançamento da agenda? Esta ação não pode ser desfeita.'}
            </DialogDescription>
          </DialogHeader>

          {deleteTargetItem && !deleteTargetItem.recurrenceGroupId && (() => {
            const cardObj = getCardById(deleteTargetItem.cardId);
            const resObj = deleteTargetItem.isReserveTx
              ? reserveLookup[deleteTargetItem.rawTx?.reserve_id]
              : null;
            return (
              <div className="p-3 rounded-2xl border border-rose-500/25 bg-rose-500/5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-foreground truncate">
                    {deleteTargetItem.description || deleteTargetItem.category}
                  </span>
                  <span className={`font-mono font-black shrink-0 ${deleteTargetItem.kind === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {deleteTargetItem.kind === 'income' ? '+' : '-'}{formatCurrency(deleteTargetItem.amount)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted-foreground font-semibold">
                  <span>{format(new Date(deleteTargetItem.dateStr + 'T12:00:00'), 'dd/MM/yyyy')}</span>
                  <span>•</span>
                  <span>{deleteTargetItem.category}</span>
                  {cardObj && (
                    <span className="px-1.5 py-0.5 rounded text-[9.5px] font-black text-white" style={{ backgroundColor: cardObj.color }}>
                      {cardObj.name}
                    </span>
                  )}
                  {resObj && (
                    <span className="px-1.5 py-0.5 rounded text-[9.5px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300">
                      🐷 {resObj.name}
                    </span>
                  )}
                </div>
              </div>
            );
          })()}

          {deleteTargetItem?.recurrenceGroupId ? (
            <div className="flex flex-col gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={confirmingDelete}
                onClick={() => deleteTargetItem && executeDeleteSingleItem(deleteTargetItem)}
                className="rounded-xl text-xs font-extrabold cursor-pointer justify-start"
              >
                Excluir apenas esta parcela ({formatCurrency(deleteTargetItem?.amount || 0)})
              </Button>
              <Button
                type="button"
                disabled={confirmingDelete}
                onClick={() => deleteTargetItem && executeDeleteGroupPending(deleteTargetItem)}
                className="rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white cursor-pointer justify-start"
              >
                {confirmingDelete ? 'Excluindo...' : 'Excluir todas as parcelas pendentes deste grupo'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={confirmingDelete}
                onClick={() => setDeleteTargetItem(null)}
                className="rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancelar
              </Button>
            </div>
          ) : (
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={confirmingDelete}
                onClick={() => setDeleteTargetItem(null)}
                className="rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={confirmingDelete}
                onClick={() => deleteTargetItem && executeDeleteSingleItem(deleteTargetItem)}
                className="rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                {confirmingDelete ? 'Excluindo...' : 'Confirmar Exclusão'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal: Reagendamento Flexível (+7 dias, +14 dias, +1 mês ou data exata) */}
      <RescheduleModal
        target={shiftConfirmTarget}
        confirming={confirmingShift}
        getCardById={getCardById}
        formatCurrency={formatCurrency}
        onClose={() => setShiftConfirmTarget(null)}
        onConfirm={handleConfirmReschedule}
      />

      {/* Modal: Raio-X da Fatura do Cartão */}
      <CardInvoiceModal
        card={invoiceInspectCard}
        currentMonth={currentMonth}
        todayStr={todayStr}
        items={calendarPlannedItems}
        invoiceStats={invoiceInspectCard ? cardInvoices[invoiceInspectCard.id] : undefined}
        formatCurrency={formatCurrency}
        onClose={() => setInvoiceInspectCard(null)}
        onAddPurchase={cardId => handleOpenNewEntry('card', undefined, cardId)}
        onSettleInvoice={handleSettleCardInvoice}
        onDuplicateInvoice={handleRequestDuplicateCardInvoice}
        onTogglePayItem={handleTogglePayItem}
        onRescheduleItem={item => setShiftConfirmTarget({ mode: 'single', item })}
        onEditItem={handleOpenEditItem}
      />

      {/* Mobile Day Inspector Drawer (Aberto ao tocar em um dia no celular) */}
      <Dialog open={mobileDayDrawerOpen} onOpenChange={setMobileDayDrawerOpen}>
        <DialogContent className="max-w-md rounded-2xl max-h-[88vh] flex flex-col p-0 overflow-hidden lg:hidden">
          <DialogHeader className="p-4 border-b border-border/60 shrink-0">
            <div className="flex items-center justify-between gap-2 pr-6">
              <div>
                <DialogTitle className="text-base font-black text-foreground capitalize">
                  {format(new Date(selectedDayStr + 'T12:00:00'), "dd 'de' MMMM · EEEE", { locale: ptBR })}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Detalhes e ações do dia selecionado
                </DialogDescription>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setMobileDayDrawerOpen(false);
                  handleOpenNewEntry('bill', selectedDayStr);
                }}
                className="h-8 rounded-xl text-[11px] font-black cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Agendar
              </Button>
            </div>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
            {renderDayInspectorContent()}
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal: Confirmação de Cópia para a Próxima Fatura / Próximo Mês */}
      <Dialog
        open={duplicateConfirmTarget !== null}
        onOpenChange={open => !open && !confirmingDuplicate && setDuplicateConfirmTarget(null)}
      >
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2 text-primary">
              <Copy className="w-5 h-5" />
              {duplicateConfirmTarget?.mode === 'batch'
                ? duplicateConfirmTarget.title
                : duplicateConfirmTarget?.item.isCard
                  ? 'Copiar para a Próxima Fatura?'
                  : 'Copiar Lançamento para o Próximo Mês?'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {duplicateConfirmTarget?.mode === 'batch'
                ? duplicateConfirmTarget.subtitle
                : duplicateConfirmTarget?.item.isCard
                  ? 'Será criada uma nova cópia pendente na fatura do próximo mês, mantendo este lançamento original intacto.'
                  : 'Será criada uma nova cópia pendente no próximo mês, mantendo este lançamento original intacto.'}
            </DialogDescription>
          </DialogHeader>

          {duplicateConfirmTarget?.mode === 'single' && (() => {
            const target = duplicateConfirmTarget.item;
            const nextDateStr = calculateNextOccurrence(target.dateStr, 'monthly', 1);
            const cardObj = getCardById(target.cardId);
            const resObj = target.isReserveTx ? reserveLookup[target.rawTx?.reserve_id] : null;
            return (
              <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      <span
                        className={`inline-flex items-center px-1.5 py-0.5 rounded font-extrabold text-[9.5px] ${
                          target.kind === 'income'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {target.kind === 'income' ? '↑ Receita' : '↓ Despesa'}
                      </span>
                      {cardObj && (
                        <span
                          className="inline-block text-[9px] font-black text-white px-1.5 py-0.5 rounded"
                          style={{ backgroundColor: cardObj.color }}
                        >
                          {cardObj.name}
                        </span>
                      )}
                      {resObj && (
                        <span className="inline-block text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                          🐷 {resObj.name}
                        </span>
                      )}
                    </div>
                    <p className="font-black text-foreground break-words">
                      {target.description.replace(/\s*\(\d+\/\d+\)\s*$/, '')}
                    </p>
                    <p className="text-[11px] text-muted-foreground font-semibold">{target.category}</p>
                  </div>
                  <span
                    className={`font-mono tabular-nums font-black text-sm shrink-0 ${
                      target.kind === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {target.kind === 'income' ? '+' : '-'}
                    {formatCurrency(target.amount)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50 text-[11px] font-bold">
                  <div>
                    <span className="text-[9.5px] uppercase text-muted-foreground block">Original</span>
                    <span className="font-mono tabular-nums text-foreground">
                      {format(new Date(target.dateStr + 'T12:00:00'), "dd/MM/yyyy (MMM)", { locale: ptBR })}
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-primary shrink-0" />
                  <div className="text-right">
                    <span className="text-[9.5px] uppercase text-primary block">
                      {target.isCard ? 'Nova Cópia (Próx. Fatura)' : 'Nova Cópia (Pendente)'}
                    </span>
                    <span className="font-mono tabular-nums text-primary font-black">
                      {format(new Date(nextDateStr + 'T12:00:00'), "dd/MM/yyyy (MMM)", { locale: ptBR })}
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {duplicateConfirmTarget?.mode === 'batch' && (
            <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-muted-foreground">Itens a copiar (como pendentes):</span>
                <span className="font-black font-mono text-primary">
                  {duplicateConfirmTarget.items.length} ({formatCurrency(duplicateConfirmTarget.items.reduce((s, i) => s + i.amount, 0))})
                </span>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                {duplicateConfirmTarget.items.slice(0, 6).map(item => (
                  <div key={item.id} className="flex items-center justify-between text-[11px] text-foreground">
                    <span className="truncate max-w-[230px]">
                      • {item.description.replace(/\s*\(\d+\/\d+\)\s*$/, '') || item.category}
                    </span>
                    <span className="font-mono font-bold shrink-0">{formatCurrency(item.amount)}</span>
                  </div>
                ))}
                {duplicateConfirmTarget.items.length > 6 && (
                  <p className="text-[10.5px] text-muted-foreground font-semibold">
                    + {duplicateConfirmTarget.items.length - 6} outro(s) item(ns)
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={confirmingDuplicate}
              onClick={() => setDuplicateConfirmTarget(null)}
              className="rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={confirmingDuplicate}
              onClick={handleConfirmDuplicateNextMonth}
              className="rounded-xl text-xs font-black bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
            >
              {confirmingDuplicate
                ? 'Copiando...'
                : duplicateConfirmTarget?.mode === 'batch' && duplicateConfirmTarget.card
                  ? 'Confirmar Cópia da Fatura'
                  : duplicateConfirmTarget?.mode === 'single' && duplicateConfirmTarget.item.isCard
                    ? 'Confirmar Cópia p/ Fatura'
                    : 'Confirmar Cópia'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal: Tetos de Despesas (Diário, Semanal e Mensal) */}
      <BudgetLimitsModal
        open={showBudgetModal}
        onOpenChange={(open) => {
          setShowBudgetModal(open);
          if (!open) setBudgetModalCategory(null);
        }}
        userId={userId || 'default'}
        categories={allBudgetCategories}
        operationalCategories={settings?.operational_expense_categories || []}
        budgets={expenseBudgets}
        totals={expenseWindowTotals}
        formatCurrency={formatCurrency}
        hideValues={hideValues}
        focusCategory={budgetModalCategory}
        onSaved={(next) => setExpenseBudgets(next)}
      />
      {/* Modal: Quitar Fatura do Cartão (Caixa Livre ou Reserva) */}
      <Dialog
        open={settleInvoiceModal !== null}
        onOpenChange={open => !open && !settlingInvoice && setSettleInvoiceModal(null)}
      >
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              Quitar Fatura — {settleInvoiceModal?.card.name}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Escolha a data de quitação e se o pagamento sairá do Caixa Livre ou do saldo de alguma Reserva.
            </DialogDescription>
          </DialogHeader>

          {settleInvoiceModal && (
            <div className="space-y-4 pt-1">
              <div className="p-3.5 rounded-xl border border-border/70 bg-muted/25 flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: settleInvoiceModal.card.color }}
                    />
                    <span className="text-xs font-black text-foreground capitalize">
                      Fatura {viewedMonthLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground font-semibold mt-0.5">
                    {settleInvoiceModal.pendingItems.length}{' '}
                    {settleInvoiceModal.pendingItems.length === 1 ? 'lançamento pendente' : 'lançamentos pendentes'}
                  </p>
                </div>
                <span className="text-base font-black font-mono tabular-nums text-foreground">
                  {formatCurrency(settleInvoiceModal.totalPending)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Data do Pagamento
                  </label>
                  <Input
                    type="date"
                    value={settleInvoiceDate}
                    onChange={e => setSettleInvoiceDate(e.target.value)}
                    className="h-10 rounded-xl text-xs font-bold tabular-nums"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Hora
                    </label>
                    <button
                      type="button"
                      onClick={() => setSettleInvoiceTime(getCurrentLocalTimeStr())}
                      className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Agora
                    </button>
                  </div>
                  <Input
                    type="time"
                    value={settleInvoiceTime}
                    onChange={e => setSettleInvoiceTime(e.target.value)}
                    className="h-10 rounded-xl text-xs font-bold tabular-nums"
                  />
                </div>
              </div>

              {activeReserves.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <PiggyBank className="w-3.5 h-3.5 text-amber-500" />
                    Origem do Pagamento
                  </label>
                  <Select value={settleInvoiceReserveId} onValueChange={setSettleInvoiceReserveId}>
                    <SelectTrigger className="h-10 rounded-xl text-xs font-bold bg-card">
                      <SelectValue>
                        {val => {
                          if (!val || val === '__cash__') return '💵 Caixa Livre (Banca Livre)';
                          const found = activeReserves.find(r => r.id === val);
                          return found
                            ? `🐷 ${found.name} (Saldo: ${formatCurrency(found.saldo_atual || 0)})`
                            : '💵 Caixa Livre';
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__cash__">💵 Caixa Livre (Banca Livre)</SelectItem>
                      {activeReserves.map(r => (
                        <SelectItem key={r.id} value={r.id}>
                          🐷 {r.name} • Saldo: {formatCurrency(r.saldo_atual || 0)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {settleInvoiceReserveId !== '__cash__' && (() => {
                    const selRes = activeReserves.find(r => r.id === settleInvoiceReserveId);
                    if (!selRes) return null;
                    const exceeds = settleInvoiceModal.totalPending > Number(selRes.saldo_atual || 0);
                    return (
                      <p className={`text-[10.5px] leading-snug ${exceeds ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-muted-foreground'}`}>
                        {exceeds
                          ? `Atenção: o valor da fatura excede o saldo atual de ${selRes.name} (${formatCurrency(selRes.saldo_atual || 0)}).`
                          : `O valor será abatido da reserva "${selRes.name}" sem descontar do seu Caixa Livre.`}
                      </p>
                    );
                  })()}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={settlingInvoice}
                  onClick={() => setSettleInvoiceModal(null)}
                  className="rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  disabled={settlingInvoice}
                  onClick={handleConfirmSettleCardInvoice}
                  className="rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  {settlingInvoice ? 'Quitando...' : 'Confirmar Quitação'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal: Confirmação de Quitar / Receber / Reabrir Lançamento */}
      <Dialog
        open={payConfirmTarget !== null}
        onOpenChange={open => !open && !confirmingPay && setPayConfirmTarget(null)}
      >
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle
              className={`text-base font-black flex items-center gap-2 ${
                payConfirmTarget?.mode === 'single' && payConfirmTarget.item.paymentStatus === 'paid'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {payConfirmTarget?.mode === 'single' && payConfirmTarget.item.paymentStatus === 'paid' ? (
                <>
                  <RotateCcw className="w-4 h-4" />
                  {payConfirmTarget.item.kind === 'income' ? 'Reabrir Receita?' : 'Reabrir Lançamento?'}
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  {payConfirmTarget?.mode === 'batch'
                    ? payConfirmTarget.title
                    : payConfirmTarget?.item.kind === 'income'
                      ? 'Confirmar Recebimento?'
                      : 'Confirmar Quitação?'}
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {payConfirmTarget?.mode === 'batch'
                ? payConfirmTarget.subtitle
                : payConfirmTarget?.item.paymentStatus === 'paid'
                  ? 'O lançamento voltará para o status Pendente e deixará de constar como quitado/efetuado no saldo.'
                  : payConfirmTarget?.item.kind === 'income'
                    ? 'Confirme os dados para marcar esta receita prevista como recebida no caixa.'
                    : 'Confirme os dados e a forma de pagamento para marcar este lançamento como quitado.'}
            </DialogDescription>
          </DialogHeader>

          {payConfirmTarget?.mode === 'single' && (() => {
            const target = payConfirmTarget.item;
            const isReopening = target.paymentStatus === 'paid';
            const cardObj = getCardById(target.cardId);
            const curResObj = target.isReserveTx ? reserveLookup[target.rawTx?.reserve_id] : null;
            const showReserveSelector = !isReopening && target.kind === 'expense' && activeReserves.length > 0;

            return (
              <div className="space-y-4">
                <div
                  className={`p-3 rounded-2xl border space-y-1.5 text-xs ${
                    isReopening
                      ? 'border-amber-500/30 bg-amber-500/5'
                      : 'border-emerald-500/30 bg-emerald-500/5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-foreground truncate">
                      {target.description || target.category}
                    </span>
                    <span
                      className={`font-mono font-black shrink-0 ${
                        target.kind === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {target.kind === 'income' ? '+' : '-'}{formatCurrency(target.amount)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted-foreground font-semibold">
                    <span>Vencimento: {format(new Date(target.dateStr + 'T12:00:00'), 'dd/MM/yyyy')}</span>
                    <span>•</span>
                    <span>{target.category}</span>
                    {cardObj && (
                      <span
                        className="px-1.5 py-0.5 rounded text-[9.5px] font-black text-white"
                        style={{ backgroundColor: cardObj.color }}
                      >
                        {cardObj.name}
                      </span>
                    )}
                    {curResObj && (
                      <span className="px-1.5 py-0.5 rounded text-[9.5px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        🐷 {curResObj.name}
                      </span>
                    )}
                  </div>
                </div>

                {!isReopening && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                        {target.kind === 'income' ? 'Data do Recebimento' : 'Data do Pagamento'}
                      </label>
                      <Input
                        type="date"
                        value={payConfirmDate}
                        onChange={e => setPayConfirmDate(e.target.value)}
                        className="h-9 rounded-xl text-xs font-bold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                          Hora
                        </label>
                        <button
                          type="button"
                          onClick={() => setPayConfirmTime(getCurrentLocalTimeStr())}
                          className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                        >
                          Agora
                        </button>
                      </div>
                      <Input
                        type="time"
                        value={payConfirmTime}
                        onChange={e => setPayConfirmTime(e.target.value)}
                        className="h-9 rounded-xl text-xs font-bold"
                      />
                    </div>
                  </div>
                )}

                {showReserveSelector && (
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <PiggyBank className="w-3.5 h-3.5 text-amber-500" /> Pagar Com
                    </label>
                    <Select value={payConfirmReserveId} onValueChange={setPayConfirmReserveId}>
                      <SelectTrigger className="h-9 rounded-xl text-xs font-bold">
                        <SelectValue>
                          {val => {
                            if (!val || val === '__cash__') return '💵 Caixa Livre (Saldo Principal)';
                            const r = activeReserves.find(res => res.id === val);
                            return r ? `🐷 ${r.name} (${formatCurrency(r.saldo_atual || 0)})` : 'Selecione a reserva...';
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__cash__">💵 Caixa Livre (Saldo Principal)</SelectItem>
                        {activeReserves.map(r => (
                          <SelectItem key={r.id} value={r.id}>
                            🐷 {r.name} — Saldo: {formatCurrency(r.saldo_atual || 0)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {payConfirmReserveId !== '__cash__' && (() => {
                      const selRes = activeReserves.find(r => r.id === payConfirmReserveId);
                      if (!selRes) return null;
                      const exceeds = target.amount > Number(selRes.saldo_atual || 0);
                      return (
                        <p className={`text-[10.5px] leading-snug ${exceeds ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-muted-foreground'}`}>
                          {exceeds
                            ? `Atenção: o valor excede o saldo atual de ${selRes.name} (${formatCurrency(selRes.saldo_atual || 0)}).`
                            : `O valor será abatido da reserva "${selRes.name}" sem descontar do Caixa Livre.`}
                        </p>
                      );
                    })()}
                  </div>
                )}

                {!isReopening && isAutoRenewRecurring(target.rawTx) && (
                  <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-2.5">
                    Conta recorrente: ao quitar, o próximo vencimento será agendado automaticamente.
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={confirmingPay}
                    onClick={() => setPayConfirmTarget(null)}
                    className="rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    disabled={confirmingPay}
                    onClick={handleConfirmPayToggle}
                    className={`rounded-xl text-xs font-black text-white cursor-pointer ${
                      isReopening
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    {confirmingPay
                      ? 'Processando...'
                      : isReopening
                        ? 'Confirmar Reabertura'
                        : target.kind === 'income'
                          ? 'Confirmar Recebimento'
                          : 'Confirmar Quitação'}
                  </Button>
                </div>
              </div>
            );
          })()}

          {payConfirmTarget?.mode === 'batch' && (
            <div className="space-y-4">
              <div className="p-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-muted-foreground">Itens selecionados:</span>
                  <span className="font-black font-mono text-emerald-600 dark:text-emerald-400">
                    {payConfirmTarget.items.length} ({formatCurrency(payConfirmTarget.items.reduce((s, i) => s + i.amount, 0))})
                  </span>
                </div>
                <div className="max-h-32 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                  {payConfirmTarget.items.slice(0, 6).map(item => (
                    <div key={item.id} className="flex items-center justify-between text-[11px] text-foreground">
                      <span className="truncate max-w-[230px]">• {item.description || item.category}</span>
                      <span className="font-mono font-bold shrink-0">{formatCurrency(item.amount)}</span>
                    </div>
                  ))}
                  {payConfirmTarget.items.length > 6 && (
                    <p className="text-[10.5px] text-muted-foreground font-semibold">
                      + {payConfirmTarget.items.length - 6} outro(s) item(ns)
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Data da Quitação
                  </label>
                  <Input
                    type="date"
                    value={payConfirmDate}
                    onChange={e => setPayConfirmDate(e.target.value)}
                    className="h-9 rounded-xl text-xs font-bold"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Hora
                    </label>
                    <button
                      type="button"
                      onClick={() => setPayConfirmTime(getCurrentLocalTimeStr())}
                      className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Agora
                    </button>
                  </div>
                  <Input
                    type="time"
                    value={payConfirmTime}
                    onChange={e => setPayConfirmTime(e.target.value)}
                    className="h-9 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  disabled={confirmingPay}
                  onClick={() => setPayConfirmTarget(null)}
                  className="rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  disabled={confirmingPay}
                  onClick={handleConfirmPayToggle}
                  className="rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  {confirmingPay ? 'Quitando...' : 'Confirmar Quitação'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal: Confirmação de Exclusão de Cartão */}
      <Dialog
        open={deleteCardTarget !== null}
        onOpenChange={open => !open && setDeleteCardTarget(null)}
      >
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2 text-rose-500">
              <Trash2 className="w-4 h-4" /> Excluir Cartão?
            </DialogTitle>
            <DialogDescription className="text-xs">
              Deseja remover o cartão <strong className="text-foreground">{deleteCardTarget?.name}</strong> das suas configurações? Os lançamentos já registrados no histórico não serão apagados.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteCardTarget(null)}
              className="rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => deleteCardTarget && handleDeleteCard(deleteCardTarget.id)}
              className="rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              Confirmar Exclusão
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
