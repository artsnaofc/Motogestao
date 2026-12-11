import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  subMonths,
  isWithinInterval,
  parseISO,
  format,
} from 'date-fns';
import { toast } from '@/lib/toast';
import { useData } from '../contexts/DataContext';
import { useVehicles } from '../contexts/VehiclesContext';
import { TransactionType, PaymentStatus, RecurrenceFrequency } from '../types';
import { syncQueueManager } from '../lib/syncQueue';
import { cacheManager } from '../lib/cacheManager';
import { freightStorage } from '../lib/freightStorage';
import {
  calculateNextOccurrence,
  getFrequencyLabel,
  generateUUID,
  parseLocalDate,
  buildNextRecurringTransaction,
  buildNextRecurringReserveTransaction,
} from '../lib/recurrenceUtils';
import { getTodayLocalDateStr } from '../lib/utils';
import { getEffectiveUserId } from '../lib/authUtils';
import { compareByDateTimeDesc, getCurrentLocalTimeStr, setTxTimeEntry } from '../lib/timeUtils';
import { isVehicleRelatedCategory, shouldDefaultToNoVehicle } from '../lib/vehicleUtils';
import { findMatchingReserveForExpense } from '../components/reserves/reserveUtils';
import {
  planningStorage,
  TxQuickTemplate,
  CreditCardConfig,
  ExpenseBudgetsMap,
  computeCardStatementDueDate,
  isCreditCardCategoryName,
} from '../lib/planningStorage';
import { computeExpenseWindowTotals } from '../lib/budgetUtils';
import {
  calcPizzariaEarningsTotal,
  calculateFuelCost,
} from '../components/transactions/transactionFormUtils';

export function useAddTransactionForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);

  const paramType = searchParams.get('type') as 'aporte' | 'utilizacao' | null;
  const paramReserveId = searchParams.get('reserve_id') || '';
  const paramTab = searchParams.get('tab');
  const paramAmountRaw = searchParams.get('amount') || '';
  const parsedAmount = Number(paramAmountRaw);
  const paramAmount = !isNaN(parsedAmount) && paramAmountRaw !== '' ? String(Number(parsedAmount.toFixed(2))) : '';

  const paramOpExpensesRaw =
    searchParams.get('operational_expenses') ||
    searchParams.get('toll') ||
    searchParams.get('expenses') ||
    '';
  const parsedOpExpenses = Number(paramOpExpensesRaw);
  const paramOpExpenses =
    !isNaN(parsedOpExpenses) && paramOpExpensesRaw !== ''
      ? String(Number(parsedOpExpenses.toFixed(2)))
      : '';
  const paramOpCategory =
    searchParams.get('operational_category') || searchParams.get('op_category') || '';
  const paramDesc = searchParams.get('description') || '';
  const paramDate = searchParams.get('date') || '';
  const paramQuoteId = searchParams.get('quote_id') || '';
  const paramDistanceKm = searchParams.get('distance_km') || '';

  const {
    transactions,
    setTransactions,
    settings,
    refreshData,
    globalPeriod,
    reserves,
    reserveTransactions,
    addReserveTransaction,
    hideValues,
  } = useData();
  const { activeVehicle, vehicles } = useVehicles();

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    searchParams.get('vehicle_id') || ''
  );

  const maintenanceReserve = reserves?.find(
    r => r.status !== 'inactive' && (r.name.toLowerCase().includes('manuten') || r.icon === 'Wrench')
  );
  let maintenanceRatePerKm = 0.3;
  if (
    maintenanceReserve?.regra_ativa &&
    maintenanceReserve?.regra_tipo === 'km' &&
    maintenanceReserve?.regra_valor != null
  ) {
    maintenanceRatePerKm = Number(maintenanceReserve.regra_valor);
  }

  const [activeTab, setActiveTab] = useState<'pizzaria' | 'frete' | 'despesa' | 'avulso' | 'reserva'>(
    paramType ? 'reserva' : paramTab === 'frete' ? 'frete' : 'pizzaria'
  );

  const expenseCategories = settings?.expense_categories || [
    'Combustível',
    'Manutenção',
    'Alimentação',
    'Plano de Internet',
    'Equipamento',
    'Trabalho',
    'Gastos Operacionais',
    'Outras Despesas',
    'Outros',
  ];
  const incomeCategoriesRaw = settings?.income_categories || [
    'iFood',
    'Uber',
    '99Moto',
    'Particular',
    'Gorjeta',
    'Frete do Dia',
    'Pizzaria',
    'Outros',
  ];
  const incomeCategories = incomeCategoriesRaw.filter(c => c !== 'Pizzaria' && c !== 'Frete do Dia');

  // Common Fields
  const [date, setDate] = useState(paramDate || getTodayLocalDateStr());
  const [time, setTime] = useState(() => getCurrentLocalTimeStr());
  const [startKm, setStartKm] = useState('');
  const [endKm, setEndKm] = useState('');
  const [description, setDescription] = useState(
    paramType === 'aporte' && paramReserveId ? 'Aporte sugerido por lançamentos' : paramDesc || ''
  );

  // Pizzaria
  const [deliveries, setDeliveries] = useState('0');
  const [outOfNeighborhood, setOutOfNeighborhood] = useState('0');

  // Frete/Despesa/Avulso
  const [amount, setAmount] = useState(paramAmount || '');
  const [category, setCategory] = useState('');
  const [freightExpenseItems, setFreightExpenseItems] = useState<
    Array<{ id: string; category: string; amount: string }>
  >([{ id: 'op-1', category: paramOpCategory || 'Pedágio', amount: paramOpExpenses || '' }]);
  const [showFreightExpenses, setShowFreightExpenses] = useState<boolean>(Boolean(paramOpExpenses));
  const [showFreightCalc, setShowFreightCalc] = useState(false);

  // Reserves Tab
  const [rtType, setRtType] = useState<'aporte' | 'utilizacao'>(
    paramType === 'utilizacao' ? 'utilizacao' : 'aporte'
  );
  const [reserveId, setReserveId] = useState(paramReserveId);
  const [rtCategory, setRtCategory] = useState('Combustível');

  // Payment Status & Recurrence
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('paid');
  const [paymentDate, setPaymentDate] = useState<string>('');
  const [dueDate, setDueDate] = useState<string>('');
  const [useCustomSecondaryDate, setUseCustomSecondaryDate] = useState<boolean>(false);
  const [ignoreInCharts, setIgnoreInCharts] = useState<boolean>(false);
  const [deductFromReserve, setDeductFromReserve] = useState<boolean>(false);
  const [deductReserveId, setDeductReserveId] = useState<string>('');
  const [isRecurring, setIsRecurring] = useState<boolean>(false);
  const [recurrenceMode, setRecurrenceMode] = useState<'auto' | 'fixed'>('auto');
  const [recurrenceFrequency, setRecurrenceFrequency] = useState<RecurrenceFrequency>('monthly');
  const [recurrenceInstallments, setRecurrenceInstallments] = useState<string>('12');

  // Quick Templates & Credit Cards & Budgets
  const [templateUserId, setTemplateUserId] = useState<string>('');
  const [quickTemplates, setQuickTemplates] = useState<TxQuickTemplate[]>([]);
  const [showSaveTemplateInput, setShowSaveTemplateInput] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [registeredCards, setRegisteredCards] = useState<CreditCardConfig[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string>('');
  const [cardIsRecurring, setCardIsRecurring] = useState<boolean>(false);
  const [cardRecurrenceFrequency, setCardRecurrenceFrequency] = useState<RecurrenceFrequency>('monthly');
  const [cardInstallments, setCardInstallments] = useState<string>('1');
  const [cardAmountMode, setCardAmountMode] = useState<'total' | 'installment'>('total');
  const [expenseBudgets, setExpenseBudgets] = useState<ExpenseBudgetsMap>({});
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [budgetFocusCategory, setBudgetFocusCategory] = useState<string | null>(null);

  useEffect(() => {
    let activeUid = '';
    const hydrate = (uid: string) => {
      setQuickTemplates(planningStorage.getTemplates(uid));
      setExpenseBudgets(planningStorage.getExpenseBudgets(uid));
      const cards = planningStorage.getCards(uid);
      setRegisteredCards(cards);
      if (cards.length > 0) {
        setSelectedCardId(prev => prev || cards[0].id);
      }
    };

    getEffectiveUserId().then(uid => {
      if (uid) {
        activeUid = uid;
        setTemplateUserId(uid);
        hydrate(uid);
      }
    });

    const handleSync = (e: Event) => {
      const detailUid = (e as CustomEvent)?.detail?.userId;
      const targetUid = detailUid || activeUid;
      if (targetUid) hydrate(targetUid);
    };

    window.addEventListener('planning_data_synced', handleSync);
    return () => window.removeEventListener('planning_data_synced', handleSync);
  }, []);

  const displayedExpenseCategories = useMemo(() => {
    const hasCardCat = expenseCategories.some(c => isCreditCardCategoryName(c));
    if (registeredCards.length > 0 && !hasCardCat) {
      return [...expenseCategories, 'Cartão de Crédito'];
    }
    return expenseCategories;
  }, [expenseCategories, registeredCards.length]);

  const expenseWindowTotals = useMemo(
    () =>
      computeExpenseWindowTotals(transactions, reserveTransactions, {
        referenceDateStr: date,
        reserves,
      }),
    [transactions, reserveTransactions, date, reserves]
  );

  const allBudgetCategories = useMemo(() => {
    const set = new Set<string>([
      ...displayedExpenseCategories,
      ...(settings?.operational_expense_categories || []),
      ...Object.keys(expenseBudgets).filter(k => k !== '__ALL__'),
    ]);
    return Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [displayedExpenseCategories, settings?.operational_expense_categories, expenseBudgets]);

  const handleOpenBudgetModal = (focusCat: string | null = null) => {
    setBudgetFocusCategory(focusCat);
    setShowBudgetModal(true);
  };

  const freightOperationalCategories = useMemo(() => {
    const base = ['Pedágio', 'Combustível', 'Manutenção', ...(settings?.operational_expense_categories || [])];
    const seen = new Set<string>();
    const result: string[] = [];
    base.forEach(cat => {
      const trimmed = String(cat || '').trim();
      const norm = trimmed.toLowerCase();
      if (trimmed && !seen.has(norm)) {
        seen.add(norm);
        result.push(trimmed);
      }
    });
    return result;
  }, [settings?.operational_expense_categories]);

  const freightOtherExpenseCategories = useMemo(() => {
    const quickNorms = new Set(freightOperationalCategories.map(c => c.toLowerCase()));
    const candidates = [...expenseCategories, 'Gastos Operacionais', 'Trabalho', 'Alimentação', 'Outros'];
    const seen = new Set<string>();
    const result: string[] = [];
    candidates.forEach(cat => {
      const trimmed = String(cat || '').trim();
      const norm = trimmed.toLowerCase();
      if (trimmed && !isCreditCardCategoryName(trimmed) && !quickNorms.has(norm) && !seen.has(norm)) {
        seen.add(norm);
        result.push(trimmed);
      }
    });
    return result;
  }, [freightOperationalCategories, expenseCategories]);

  const freightExpenseCategoryOptions = useMemo(() => {
    return [...freightOperationalCategories, ...freightOtherExpenseCategories];
  }, [freightOperationalCategories, freightOtherExpenseCategories]);

  const filledFreightExpenses = useMemo(() => {
    return freightExpenseItems.filter(item => {
      const val = Number(item.amount);
      return !isNaN(val) && val > 0;
    });
  }, [freightExpenseItems]);

  const freightExpensesTotal = useMemo(() => {
    return (
      Math.round(filledFreightExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0) * 100) / 100
    );
  }, [filledFreightExpenses]);

  const isCardCategorySelected = activeTab === 'despesa' && isCreditCardCategoryName(category);
  const selectedCardObj = useMemo(() => {
    if (!isCardCategorySelected || !selectedCardId || selectedCardId === '__none__') return null;
    return registeredCards.find(c => c.id === selectedCardId) || null;
  }, [isCardCategorySelected, selectedCardId, registeredCards]);

  const cardPurchasePreview = useMemo(() => {
    if (!selectedCardObj) return null;
    const nInst = cardIsRecurring ? 1 : Math.max(1, Math.min(24, Number(cardInstallments) || 1));
    const rawVal = Number(amount) || 0;
    const totalPurchase =
      cardIsRecurring || cardAmountMode === 'total' ? rawVal : Math.round(rawVal * nInst * 100) / 100;
    const perInstallment =
      cardIsRecurring || cardAmountMode === 'installment'
        ? rawVal
        : Math.round((rawVal / nInst) * 100) / 100;
    const purchaseDate = date || getTodayLocalDateStr();
    const first = computeCardStatementDueDate(purchaseDate, selectedCardObj.closingDay, selectedCardObj.dueDay, 1);
    const last = computeCardStatementDueDate(purchaseDate, selectedCardObj.closingDay, selectedCardObj.dueDay, nInst);
    const nextRecurringDate = cardIsRecurring
      ? calculateNextOccurrence(first.statementDueDate, cardRecurrenceFrequency, 1)
      : null;
    return { nInst, totalPurchase, perInstallment, first, last, nextRecurringDate };
  }, [selectedCardObj, cardIsRecurring, cardRecurrenceFrequency, cardInstallments, amount, cardAmountMode, date]);

  const activeReservesList = useMemo(() => {
    return (reserves || []).filter(r => r.status !== 'inactive');
  }, [reserves]);

  const suggestedExpenseReserve = useMemo(() => {
    if (activeTab !== 'despesa' || !category) return null;
    return findMatchingReserveForExpense(category, activeReservesList);
  }, [activeTab, category, activeReservesList]);

  useEffect(() => {
    if (activeTab !== 'despesa') {
      setDeductFromReserve(false);
      setDeductReserveId('');
      return;
    }
    if (suggestedExpenseReserve) {
      setDeductReserveId(suggestedExpenseReserve.id);
    } else if (!deductReserveId || !activeReservesList.some(r => r.id === deductReserveId)) {
      setDeductReserveId(activeReservesList[0]?.id || '');
    }
  }, [activeTab, suggestedExpenseReserve?.id, activeReservesList]);

  const selectedDeductReserve = useMemo(() => {
    if (!activeReservesList.length) return null;
    if (deductReserveId) {
      const found = activeReservesList.find(r => r.id === deductReserveId);
      if (found) return found;
    }
    return suggestedExpenseReserve || activeReservesList[0] || null;
  }, [deductReserveId, activeReservesList, suggestedExpenseReserve]);

  const selectedReserveObj = useMemo(() => {
    return reserves.find(r => r.id === reserveId);
  }, [reserves, reserveId]);

  const currentCategoryName = useMemo(() => {
    if (activeTab === 'pizzaria') return 'Pizzaria';
    if (activeTab === 'frete') return 'Frete do Dia';
    if (activeTab === 'reserva') {
      if (selectedReserveObj && selectedReserveObj.require_category_on_use === false) {
        return selectedReserveObj.default_use_category || selectedReserveObj.name || 'Manutenção';
      }
      return rtCategory || 'Manutenção';
    }
    return category;
  }, [activeTab, category, rtCategory, selectedReserveObj]);

  const isCurrentCategoryVehicleRelated = useMemo(() => {
    if (activeTab === 'reserva') {
      if (rtType !== 'utilizacao') return false;
      if (searchParams.get('vehicle_id')) return true;
      if (selectedReserveObj) {
        const resCat =
          selectedReserveObj.require_category_on_use === false
            ? selectedReserveObj.default_use_category || selectedReserveObj.name || 'Manutenção'
            : rtCategory || selectedReserveObj.name || 'Manutenção';
        if (
          isVehicleRelatedCategory(resCat, 'reserva', 'expense', settings) ||
          isVehicleRelatedCategory(selectedReserveObj.name, 'reserva', 'expense', settings) ||
          isVehicleRelatedCategory(selectedReserveObj.default_use_category, 'reserva', 'expense', settings)
        ) {
          return true;
        }
      }
      return isVehicleRelatedCategory(currentCategoryName, 'reserva', 'expense', settings);
    }
    if (searchParams.get('vehicle_id')) return true;
    return isVehicleRelatedCategory(
      currentCategoryName,
      activeTab,
      activeTab === 'despesa' ? 'expense' : 'income',
      settings
    );
  }, [currentCategoryName, activeTab, rtType, selectedReserveObj, rtCategory, settings, searchParams]);

  const effectiveSelectedVehicleValue = useMemo(() => {
    if (selectedVehicleId === '__none__') return '';
    if (selectedVehicleId) return selectedVehicleId;
    if (shouldDefaultToNoVehicle(currentCategoryName)) return '';
    if (isCurrentCategoryVehicleRelated) return activeVehicle?.id || '';
    return '';
  }, [selectedVehicleId, currentCategoryName, isCurrentCategoryVehicleRelated, activeVehicle]);

  const getEffectiveVehicleId = (): string | undefined => {
    if (activeTab === 'reserva' && rtType !== 'utilizacao') return undefined;
    if (selectedVehicleId === '__none__') return undefined;
    if (selectedVehicleId && selectedVehicleId.trim() !== '') return selectedVehicleId;
    if (isCurrentCategoryVehicleRelated) {
      if (shouldDefaultToNoVehicle(currentCategoryName)) return undefined;
      return activeVehicle?.id || undefined;
    }
    return undefined;
  };

  const handleApplyFreight = ({
    freightPrice,
    tollExpense: calcToll,
    totalKm,
    descriptionSummary,
  }: {
    freightPrice: number;
    tollExpense: number;
    totalKm: number;
    descriptionSummary: string;
  }) => {
    setAmount(String(freightPrice));
    if (calcToll > 0) {
      setFreightExpenseItems(prev => {
        const next = [...prev];
        if (next.length > 0) {
          next[0] = { ...next[0], category: 'Pedágio', amount: String(calcToll) };
        } else {
          next.push({ id: generateUUID(), category: 'Pedágio', amount: String(calcToll) });
        }
        return next;
      });
      setShowFreightExpenses(true);
    }
    if (totalKm > 0 && startKm && !isNaN(Number(startKm))) {
      setEndKm(String(Number(startKm) + totalKm));
    }
    if (descriptionSummary) {
      setDescription(prev => (prev ? `${prev} | ${descriptionSummary}` : descriptionSummary));
    }
    toast.success(`Preço do frete (R$ ${freightPrice.toFixed(2)}) aplicado com sucesso!`);
  };

  const handleAddFreightExpenseRow = () => {
    setFreightExpenseItems(prev => {
      const used = new Set(prev.map(i => i.category.toLowerCase()));
      const nextCat =
        freightExpenseCategoryOptions.find(c => !used.has(c.toLowerCase())) ||
        freightExpenseCategoryOptions[0] ||
        'Pedágio';
      return [...prev, { id: generateUUID(), category: nextCat, amount: '' }];
    });
    setShowFreightExpenses(true);
  };

  const handleUpdateFreightExpenseRow = (
    id: string,
    patch: Partial<{ category: string; amount: string }>
  ) => {
    setFreightExpenseItems(prev => prev.map(item => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleRemoveFreightExpenseRow = (id: string) => {
    setFreightExpenseItems(prev => {
      if (prev.length <= 1) {
        return [{ ...prev[0], amount: '' }];
      }
      return prev.filter(item => item.id !== id);
    });
  };

  useEffect(() => {
    if (!paramType && transactions && transactions.length > 0 && !startKm) {
      const txsWithKm = transactions.filter(t => t.end_km !== null && t.end_km !== undefined);
      if (txsWithKm.length > 0) {
        const sorted = [...txsWithKm].sort((a, b) => {
          const cmp = compareByDateTimeDesc(a, b);
          if (cmp !== 0) return cmp;
          return (b.end_km || 0) - (a.end_km || 0);
        });
        if (sorted.length > 0 && sorted[0].end_km !== null && sorted[0].end_km !== undefined) {
          setStartKm(String(sorted[0].end_km));
        }
      }
    }
  }, [transactions, paramType, startKm]);

  useEffect(() => {
    if (paramType) {
      setActiveTab('reserva');
      setRtType(paramType);
      if (paramReserveId) setReserveId(paramReserveId);
      if (paramAmount) setAmount(paramAmount);
      if (paramType === 'aporte' && paramReserveId) {
        setDescription('Aporte sugerido por lançamentos');
      }
    } else if (paramTab === 'frete') {
      setActiveTab('frete');
      if (paramAmount) setAmount(paramAmount);
      if (paramOpExpenses || paramOpCategory) {
        setFreightExpenseItems([
          {
            id: 'op-1',
            category: paramOpCategory || 'Pedágio',
            amount: paramOpExpenses || '',
          },
        ]);
        if (paramOpExpenses) setShowFreightExpenses(true);
      }
      if (paramDesc) setDescription(paramDesc);
      if (paramDate) setDate(paramDate);
      if (paramDistanceKm && !isNaN(Number(paramDistanceKm)) && startKm && !isNaN(Number(startKm))) {
        setEndKm(String(Number(startKm) + Number(paramDistanceKm)));
      }
    }
  }, [
    paramType,
    paramReserveId,
    paramAmount,
    paramTab,
    paramOpExpenses,
    paramOpCategory,
    paramDesc,
    paramDate,
    paramDistanceKm,
    startKm,
  ]);

  const resetForm = () => {
    setDeliveries('0');
    setOutOfNeighborhood('0');
    setAmount('');
    setDescription('');
    setStartKm('');
    setEndKm('');
    setFreightExpenseItems([{ id: 'op-1', category: 'Pedágio', amount: '' }]);
    setShowFreightExpenses(false);
    setPaymentStatus('paid');
    setPaymentDate('');
    setDueDate('');
    setUseCustomSecondaryDate(false);
    setDate(getTodayLocalDateStr());
    setTime(getCurrentLocalTimeStr());
    setIsRecurring(false);
    setRecurrenceMode('auto');
    setRecurrenceFrequency('monthly');
    setRecurrenceInstallments('12');
    setIgnoreInCharts(false);
    setDeductFromReserve(false);
    setDeductReserveId('');
    setCardIsRecurring(false);
    setCardRecurrenceFrequency('monthly');
    setCardInstallments('1');
    setCardAmountMode('total');
  };

  const formatCurrency = (val: number) => {
    if (hideValues) return 'R$ •••••';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const calcPizzariaEarnings = () => calcPizzariaEarningsTotal(deliveries, outOfNeighborhood, settings);
  const calculateFuel = () => calculateFuelCost(startKm, endKm, settings);

  const getCategoryPeriodTotal = (catName: string) => {
    if (!catName || globalPeriod === 'all') return null;

    const now = new Date();
    let currentStart = new Date();
    let currentEnd = new Date();

    if (globalPeriod === 'today') {
      currentStart = startOfDay(now);
      currentEnd = endOfDay(now);
    } else if (globalPeriod === 'week') {
      currentStart = startOfWeek(now, { weekStartsOn: 1 });
      currentEnd = endOfWeek(now, { weekStartsOn: 1 });
    } else if (globalPeriod === 'lastMonth') {
      const lastM = subMonths(now, 1);
      currentStart = startOfMonth(lastM);
      currentEnd = endOfMonth(lastM);
    } else if (globalPeriod === 'month') {
      currentStart = startOfMonth(now);
      currentEnd = endOfMonth(now);
    }

    const type = activeTab === 'despesa' ? 'expense' : 'income';

    return transactions
      .filter(t => t.type === type && t.category === catName)
      .filter(t => isWithinInterval(parseISO(t.date), { start: currentStart, end: currentEnd }))
      .reduce((acc, t) => acc + Number(t.amount), 0);
  };

  const handleApplyTemplate = (tpl: TxQuickTemplate) => {
    setActiveTab(tpl.tab);
    setCategory(tpl.category || '');
    setAmount(tpl.amount || '');
    setDescription(tpl.description || '');
    if (tpl.deliveries !== undefined) setDeliveries(tpl.deliveries);
    if (tpl.outOfNeighborhood !== undefined) setOutOfNeighborhood(tpl.outOfNeighborhood);
    if (tpl.operationalExpenses !== undefined) {
      setFreightExpenseItems([{ id: 'op-1', category: 'Pedágio', amount: tpl.operationalExpenses || '' }]);
      if (Number(tpl.operationalExpenses) > 0) setShowFreightExpenses(true);
    }
    if (tpl.paymentStatus) setPaymentStatus(tpl.paymentStatus);
    setUseCustomSecondaryDate(false);
    setPaymentDate('');
    setDueDate('');
    setIgnoreInCharts(Boolean(tpl.ignoreInCharts));
    toast.success(`Modelo "${tpl.name}" preenchido!`);
  };

  const handleQuickLogTemplate = async (tpl: TxQuickTemplate) => {
    const uid = templateUserId || (await getEffectiveUserId());
    if (!uid) return;
    let finalAmt = Number(tpl.amount) || 0;
    if (tpl.tab === 'pizzaria' && finalAmt <= 0 && settings) {
      finalAmt = calcPizzariaEarningsTotal(tpl.deliveries || 0, tpl.outOfNeighborhood || 0, settings);
    }
    if (finalAmt <= 0) {
      handleApplyTemplate(tpl);
      return;
    }
    const todayStr = getTodayLocalDateStr();
    const nowTimeStr = getCurrentLocalTimeStr();
    const newId = generateUUID();
    const payload = {
      id: newId,
      user_id: uid,
      type: (tpl.tab === 'despesa' ? 'expense' : 'income') as TransactionType,
      amount: finalAmt,
      date: todayStr,
      time: nowTimeStr,
      category: tpl.tab === 'pizzaria' ? 'Pizzaria' : tpl.tab === 'frete' ? 'Frete do Dia' : tpl.category || 'Outros',
      description: tpl.description || tpl.name,
      deliveries: tpl.tab === 'pizzaria' && tpl.deliveries ? Number(tpl.deliveries) : null,
      out_of_neighborhood: tpl.tab === 'pizzaria' && tpl.outOfNeighborhood ? Number(tpl.outOfNeighborhood) : null,
      payment_status: (tpl.tab === 'despesa' ? tpl.paymentStatus || 'paid' : 'paid') as PaymentStatus,
      payment_date: tpl.tab === 'despesa' && tpl.paymentStatus === 'pending' ? null : todayStr,
      due_date: todayStr,
      is_recurring: false,
      ignore_in_charts: Boolean(tpl.ignoreInCharts),
      created_at: new Date().toISOString(),
    };
    setTxTimeEntry(uid, newId, nowTimeStr);
    setTransactions(prev => {
      const next = [payload, ...prev];
      cacheManager.set(`transactions_${uid}`, next, undefined, 'transactions');
      cacheManager.set('last_known_transactions', next, undefined, 'transactions');
      return next;
    });
    syncQueueManager.enqueue('transactions', 'insert', newId, payload);
    toast.success(`"${tpl.name}" (${formatCurrency(finalAmt)}) lançado com 1 clique!`);
  };

  const handleSaveCurrentAsTemplate = async () => {
    if (activeTab === 'reserva') {
      toast.error('Modelos rápidos estão disponíveis para ganhos, pizzaria, fretes e despesas.');
      return;
    }
    const uid = templateUserId || (await getEffectiveUserId());
    if (!uid) return;
    const catName =
      activeTab === 'pizzaria'
        ? 'Pizzaria'
        : activeTab === 'frete'
          ? 'Frete do Dia'
          : category || 'Outros';
    const computedAmt = activeTab === 'pizzaria' ? String(calcPizzariaEarnings()) : amount;
    const tplName = (newTemplateName.trim() || description.trim() || catName).slice(0, 32);

    const newTpl: TxQuickTemplate = {
      id: generateUUID(),
      name: tplName,
      tab: activeTab,
      category: catName,
      amount: computedAmt,
      description: description.trim() || tplName,
      deliveries: activeTab === 'pizzaria' ? deliveries : undefined,
      outOfNeighborhood: activeTab === 'pizzaria' ? outOfNeighborhood : undefined,
      operationalExpenses:
        activeTab === 'frete' && freightExpensesTotal > 0 ? String(freightExpensesTotal) : undefined,
      paymentStatus: activeTab === 'despesa' ? paymentStatus : 'paid',
      ignoreInCharts,
      createdAt: new Date().toISOString(),
    };

    const next = [newTpl, ...quickTemplates].slice(0, 12);
    setQuickTemplates(next);
    planningStorage.saveTemplates(uid, next);
    setShowSaveTemplateInput(false);
    setNewTemplateName('');
    toast.success(`Favorito "${tplName}" salvo para lançamentos em 1 clique!`);
  };

  const handleDeleteTemplate = (id: string) => {
    const next = quickTemplates.filter(t => t.id !== id);
    setQuickTemplates(next);
    if (templateUserId) planningStorage.saveTemplates(templateUserId, next);
    toast.success('Modelo rápido removido.');
  };

  const handleSelectCategory = (cat: string) => {
    setCategory(cat);
    if (activeTab === 'despesa') {
      if (isCreditCardCategoryName(cat)) {
        setPaymentStatus('pending');
        if ((!selectedCardId || selectedCardId === '__none__') && registeredCards.length > 0) {
          setSelectedCardId(registeredCards[0].id);
        }
      } else if (isCreditCardCategoryName(category)) {
        setPaymentStatus('paid');
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);

    try {
      const userId = (await getEffectiveUserId()) || 'default';
      let finalType = 'income';
      let finalAmount = 0;
      let finalCategory = '';

      if (activeTab === 'reserva') {
        if (!reserveId) {
          toast.error('Selecione uma reserva.');
          setLoading(false);
          return;
        }
        const finalAmt = Number(amount);
        if (isNaN(finalAmt) || finalAmt <= 0) {
          toast.error('Informe um valor válido maior que zero.');
          setLoading(false);
          return;
        }

        const selectedRes = reserves.find(r => r.id === reserveId);
        let finalRtCategory = rtCategory;
        if (selectedRes && selectedRes.require_category_on_use === false) {
          finalRtCategory = selectedRes.default_use_category || selectedRes.name;
        }

        const effectivePaymentStatus = paymentStatus;
        const effectivePaymentDate =
          effectivePaymentStatus === 'paid'
            ? (useCustomSecondaryDate ? paymentDate.trim() : '') || date || getTodayLocalDateStr()
            : null;
        const effectiveDueDate = (useCustomSecondaryDate ? dueDate.trim() : '') || date;

        let targetHighlightId = '';

        if (isRecurring && recurrenceMode === 'auto') {
          const recurrenceGroupId = generateUUID();
          const reserveVehicleId = getEffectiveVehicleId();
          const baseDesc =
            description ||
            (rtType === 'aporte' ? `Aporte para ${selectedRes?.name}` : `Uso da reserva ${selectedRes?.name}`);

          const rtId = await addReserveTransaction(
            {
              reserve_id: reserveId,
              type: rtType,
              amount: finalAmt,
              date,
              time: time || null,
              category: rtType === 'utilizacao' ? finalRtCategory : 'Aporte Extra',
              description: baseDesc,
              payment_status: effectivePaymentStatus,
              payment_date: effectivePaymentDate,
              due_date: effectiveDueDate,
              is_recurring: true,
              recurrence_frequency: recurrenceFrequency,
              recurrence_installments: null,
              recurrence_group_id: recurrenceGroupId,
              installment_number: 1,
              installment_total: null,
              installment_index: 1,
              total_installments: null,
              vehicle_id: reserveVehicleId,
              ignore_in_charts: ignoreInCharts,
            },
            { silent: true }
          );

          targetHighlightId = rtId || '';

          if (effectivePaymentStatus === 'paid') {
            const nextDate = calculateNextOccurrence(effectiveDueDate || date, recurrenceFrequency, 1);
            await addReserveTransaction(
              {
                reserve_id: reserveId,
                type: rtType,
                amount: finalAmt,
                date: nextDate,
                time: time || null,
                category: rtType === 'utilizacao' ? finalRtCategory : 'Aporte Extra',
                description: baseDesc,
                payment_status: 'pending',
                payment_date: null,
                due_date: nextDate,
                is_recurring: true,
                recurrence_frequency: recurrenceFrequency,
                recurrence_installments: null,
                recurrence_group_id: recurrenceGroupId,
                installment_number: 2,
                installment_total: null,
                installment_index: 2,
                total_installments: null,
                vehicle_id: reserveVehicleId,
                ignore_in_charts: ignoreInCharts,
              },
              { silent: true }
            );
            toast.success(
              `Lançado! Próxima conta recorrente agendada para ${format(parseLocalDate(nextDate), 'dd/MM/yyyy')}.`,
              { id: 'add-tx' }
            );
          } else {
            toast.success(
              `Conta recorrente (${getFrequencyLabel(recurrenceFrequency)}) agendada na reserva! A próxima será gerada ao quitar.`,
              { id: 'add-tx' }
            );
          }
        } else if (isRecurring) {
          const numInstallments = Math.max(2, Math.min(60, Number(recurrenceInstallments) || 12));
          const recurrenceGroupId = generateUUID();
          const reserveVehicleId = getEffectiveVehicleId();

          for (let i = 1; i <= numInstallments; i++) {
            const isFirst = i === 1;
            const installmentDate = isFirst ? date : calculateNextOccurrence(date, recurrenceFrequency, i - 1);
            const installmentDueDate = isFirst ? effectiveDueDate : installmentDate;
            const installmentPaymentStatus: PaymentStatus = isFirst ? effectivePaymentStatus : 'pending';
            const installmentPaymentDate =
              isFirst && effectivePaymentStatus === 'paid' ? effectivePaymentDate : null;

            const baseDesc =
              description ||
              (rtType === 'aporte' ? `Aporte para ${selectedRes?.name}` : `Uso da reserva ${selectedRes?.name}`);
            const installmentDesc = `${baseDesc} (${i}/${numInstallments})`;

            const rtId = await addReserveTransaction(
              {
                reserve_id: reserveId,
                type: rtType,
                amount: finalAmt,
                date: installmentDate,
                time: time || null,
                category: rtType === 'utilizacao' ? finalRtCategory : 'Aporte Extra',
                description: installmentDesc,
                payment_status: installmentPaymentStatus,
                payment_date: installmentPaymentDate,
                due_date: installmentDueDate,
                is_recurring: true,
                recurrence_frequency: recurrenceFrequency,
                recurrence_installments: numInstallments,
                recurrence_group_id: recurrenceGroupId,
                installment_number: i,
                installment_total: numInstallments,
                vehicle_id: reserveVehicleId,
                ignore_in_charts: ignoreInCharts,
              },
              { silent: true }
            );

            if (isFirst) targetHighlightId = rtId;
          }

          toast.success(
            rtType === 'aporte'
              ? `Aporte recorrente programado (${numInstallments} parcelas)!`
              : `Resgate recorrente programado (${numInstallments} parcelas)!`,
            { id: 'add-tx' }
          );
        } else {
          const reserveVehicleId = getEffectiveVehicleId();
          const rtId = await addReserveTransaction(
            {
              reserve_id: reserveId,
              type: rtType,
              amount: finalAmt,
              date,
              time: time || null,
              category: rtType === 'utilizacao' ? finalRtCategory : 'Aporte Extra',
              description:
                description ||
                (rtType === 'aporte' ? `Aporte para ${selectedRes?.name}` : `Uso da reserva ${selectedRes?.name}`),
              payment_status: effectivePaymentStatus,
              payment_date: effectivePaymentDate,
              due_date: effectiveDueDate,
              is_recurring: false,
              vehicle_id: reserveVehicleId,
              ignore_in_charts: ignoreInCharts,
            },
            { silent: true }
          );

          targetHighlightId = rtId;
          toast.success(
            rtType === 'aporte'
              ? effectivePaymentStatus === 'paid'
                ? 'Aporte efetuado com sucesso!'
                : 'Aporte agendado como pendente!'
              : effectivePaymentStatus === 'paid'
                ? 'Resgate efetuado com sucesso!'
                : 'Resgate agendado como pendente!',
            { id: 'add-tx' }
          );
        }

        resetForm();
        await refreshData(true);
        navigate(`/history?highlight=${targetHighlightId}`);
        return;
      }

      if (activeTab === 'pizzaria') {
        finalAmount = calcPizzariaEarnings();
        finalCategory = 'Pizzaria';
        if (finalAmount <= 0) {
          toast.error('Ganhos não calculados corretamente.', { id: 'add-tx' });
          setLoading(false);
          return;
        }
      } else if (activeTab === 'frete') {
        finalAmount = Number(amount);
        finalCategory = 'Frete do Dia';
      } else if (activeTab === 'avulso') {
        finalAmount = Number(amount);
        finalCategory = category || 'Ganho Diversos';
      } else if (activeTab === 'despesa') {
        finalAmount = Number(amount);
        finalType = 'expense';
        finalCategory = category || 'Outras Despesas';
      }

      if (activeTab !== 'pizzaria' && finalAmount <= 0) {
        toast.error('Informe um valor válido.', { id: 'add-tx' });
        setLoading(false);
        return;
      }

      if (activeTab === 'despesa' && deductFromReserve && selectedDeductReserve && !selectedCardObj) {
        const effectivePaymentStatus = paymentStatus;
        const effectivePaymentDate =
          effectivePaymentStatus === 'paid'
            ? (useCustomSecondaryDate ? paymentDate.trim() : '') || date || getTodayLocalDateStr()
            : null;
        const effectiveDueDate = (useCustomSecondaryDate ? dueDate.trim() : '') || date;
        const reserveVehicleId = getEffectiveVehicleId();
        let targetHighlightId = '';

        if (isRecurring && recurrenceMode === 'auto') {
          const recurrenceGroupId = generateUUID();
          const baseDesc = description || finalCategory || `Uso da reserva ${selectedDeductReserve.name}`;
          const rtId = await addReserveTransaction(
            {
              reserve_id: selectedDeductReserve.id,
              type: 'utilizacao',
              amount: finalAmount,
              date,
              time: time || null,
              category: finalCategory,
              description: baseDesc,
              payment_status: effectivePaymentStatus,
              payment_date: effectivePaymentDate,
              due_date: effectiveDueDate,
              is_recurring: true,
              recurrence_frequency: recurrenceFrequency,
              recurrence_installments: null,
              recurrence_group_id: recurrenceGroupId,
              installment_number: 1,
              installment_total: null,
              installment_index: 1,
              total_installments: null,
              vehicle_id: reserveVehicleId,
              ignore_in_charts: ignoreInCharts,
            },
            { silent: true }
          );

          if (rtId) targetHighlightId = rtId;

          if (effectivePaymentStatus === 'paid') {
            const nextDate = calculateNextOccurrence(effectiveDueDate || date, recurrenceFrequency, 1);
            await addReserveTransaction(
              {
                reserve_id: selectedDeductReserve.id,
                type: 'utilizacao',
                amount: finalAmount,
                date: nextDate,
                time: time || null,
                category: finalCategory,
                description: baseDesc,
                payment_status: 'pending',
                payment_date: null,
                due_date: nextDate,
                is_recurring: true,
                recurrence_frequency: recurrenceFrequency,
                recurrence_installments: null,
                recurrence_group_id: recurrenceGroupId,
                installment_number: 2,
                installment_total: null,
                installment_index: 2,
                total_installments: null,
                vehicle_id: reserveVehicleId,
                ignore_in_charts: ignoreInCharts,
              },
              { silent: true }
            );
            toast.success(
              `Abatido da reserva "${selectedDeductReserve.name}"! Próxima agendada para ${format(parseLocalDate(nextDate), 'dd/MM/yyyy')}.`,
              { id: 'add-tx' }
            );
          } else {
            toast.success(`Conta recorrente agendada na reserva "${selectedDeductReserve.name}"!`, {
              id: 'add-tx',
            });
          }
        } else if (isRecurring) {
          const numInstallments = Math.max(2, Math.min(60, Number(recurrenceInstallments) || 12));
          const recurrenceGroupId = generateUUID();

          for (let i = 1; i <= numInstallments; i++) {
            const isFirst = i === 1;
            const instDate = isFirst ? date : calculateNextOccurrence(date, recurrenceFrequency, i - 1);
            const instDueDate = isFirst ? effectiveDueDate : instDate;
            const instPaymentStatus: PaymentStatus = isFirst ? effectivePaymentStatus : 'pending';
            const instPaymentDate = isFirst && effectivePaymentStatus === 'paid' ? effectivePaymentDate : null;
            const baseDesc = description || finalCategory || `Uso da reserva ${selectedDeductReserve.name}`;
            const instDesc = `${baseDesc} (${i}/${numInstallments})`;

            const rtId = await addReserveTransaction(
              {
                reserve_id: selectedDeductReserve.id,
                type: 'utilizacao',
                amount: finalAmount,
                date: instDate,
                time: time || null,
                category: finalCategory,
                description: instDesc,
                payment_status: instPaymentStatus,
                payment_date: instPaymentDate,
                due_date: instDueDate,
                is_recurring: true,
                recurrence_frequency: recurrenceFrequency,
                recurrence_installments: numInstallments,
                recurrence_group_id: recurrenceGroupId,
                installment_number: i,
                installment_total: numInstallments,
                vehicle_id: reserveVehicleId,
                ignore_in_charts: ignoreInCharts,
              },
              { silent: true }
            );

            if (isFirst && rtId) targetHighlightId = rtId;
          }

          toast.success(
            `Despesa recorrente (${numInstallments}x) abatida da reserva "${selectedDeductReserve.name}"!`,
            { id: 'add-tx' }
          );
        } else {
          const rtId = await addReserveTransaction(
            {
              reserve_id: selectedDeductReserve.id,
              type: 'utilizacao',
              amount: finalAmount,
              date,
              time: time || null,
              category: finalCategory,
              description: description || `${finalCategory} (Reserva ${selectedDeductReserve.name})`,
              payment_status: effectivePaymentStatus,
              payment_date: effectivePaymentDate,
              due_date: effectiveDueDate,
              is_recurring: false,
              vehicle_id: reserveVehicleId,
              ignore_in_charts: ignoreInCharts,
            },
            { silent: true }
          );

          if (rtId) targetHighlightId = rtId;

          toast.success(
            `Despesa de ${formatCurrency(finalAmount)} ${
              effectivePaymentStatus === 'paid' ? 'abatida da' : 'agendada na'
            } reserva "${selectedDeductReserve.name}"!`,
            { id: 'add-tx' }
          );
        }

        resetForm();
        await refreshData(true);
        navigate(targetHighlightId ? `/history?highlight=${targetHighlightId}` : '/history');
        return;
      }

      // Handle Credit Card Purchases linked to a registered card
      if (activeTab === 'despesa' && isCardCategorySelected && selectedCardObj) {
        const rawLabel = (description || '').trim();
        const cardPrefix = `[Cartão ${selectedCardObj.name}]`;
        const cleanLabel = rawLabel || finalCategory || 'Compra no cartão';
        const baseDesc =
          cleanLabel.toLowerCase().includes('[cartão') || cleanLabel.toLowerCase().includes('[cartao')
            ? cleanLabel
            : `${cardPrefix} ${cleanLabel}`;

        const purchaseDate = date || getTodayLocalDateStr();
        const cardBatchIds: string[] = [];

        if (cardIsRecurring) {
          const groupId = generateUUID();
          const { statementDueDate } = computeCardStatementDueDate(
            purchaseDate,
            selectedCardObj.closingDay,
            selectedCardObj.dueDay,
            1
          );
          const instStatus: PaymentStatus = paymentStatus;
          const instPayDate =
            instStatus === 'paid'
              ? (useCustomSecondaryDate ? paymentDate.trim() : '') || statementDueDate
              : null;

          if (deductFromReserve && selectedDeductReserve) {
            const firstRtId = await addReserveTransaction(
              {
                reserve_id: selectedDeductReserve.id,
                type: 'utilizacao',
                amount: finalAmount,
                date: statementDueDate,
                time: time || null,
                due_date: statementDueDate,
                category: finalCategory,
                description: baseDesc,
                payment_status: instStatus,
                payment_date: instPayDate,
                is_recurring: true,
                recurrence_frequency: cardRecurrenceFrequency,
                recurrence_installments: null,
                recurrence_group_id: groupId,
                installment_number: 1,
                installment_total: null,
                installment_index: 1,
                total_installments: null,
                vehicle_id: getEffectiveVehicleId(),
                ignore_in_charts: ignoreInCharts,
              },
              { silent: true }
            );
            if (firstRtId) cardBatchIds.push(firstRtId);

            if (instStatus === 'paid') {
              const nextDate = calculateNextOccurrence(statementDueDate, cardRecurrenceFrequency, 1);
              const nextRt = buildNextRecurringReserveTransaction(
                {
                  id: firstRtId || generateUUID(),
                  user_id: userId,
                  reserve_id: selectedDeductReserve.id,
                  type: 'utilizacao',
                  amount: finalAmount,
                  date: statementDueDate,
                  time: time || null,
                  due_date: statementDueDate,
                  category: finalCategory,
                  description: baseDesc,
                  is_recurring: true,
                  recurrence_frequency: cardRecurrenceFrequency,
                  recurrence_group_id: groupId,
                  installment_number: 1,
                  vehicle_id: getEffectiveVehicleId(),
                  ignore_in_charts: ignoreInCharts,
                },
                nextDate,
                groupId,
                userId
              );
              const nextRtId = await addReserveTransaction(
                {
                  reserve_id: nextRt.reserve_id,
                  type: nextRt.type,
                  amount: nextRt.amount,
                  date: nextRt.date,
                  time: nextRt.time || null,
                  due_date: nextRt.due_date,
                  category: nextRt.category,
                  description: nextRt.description,
                  payment_status: 'pending',
                  payment_date: null,
                  is_recurring: true,
                  recurrence_frequency: cardRecurrenceFrequency,
                  recurrence_installments: null,
                  recurrence_group_id: groupId,
                  installment_number: 2,
                  installment_total: null,
                  installment_index: 2,
                  total_installments: null,
                  vehicle_id: nextRt.vehicle_id,
                  ignore_in_charts: nextRt.ignore_in_charts,
                },
                { silent: true }
              );
              if (nextRtId) cardBatchIds.push(nextRtId);
            }

            if (cardBatchIds.length > 0) {
              planningStorage.linkTxsToCard(userId, cardBatchIds, selectedCardObj.id);
            }
            await refreshData(true);
            toast.success(
              `Compra recorrente (${getFrequencyLabel(cardRecurrenceFrequency)}) lançada no ${selectedCardObj.name} (Reserva "${selectedDeductReserve.name}")!`,
              { id: 'add-tx' }
            );
            resetForm();
            navigate('/planning');
            return;
          }

          const firstId = generateUUID();
          cardBatchIds.push(firstId);
          const firstPayload: any = {
            id: firstId,
            user_id: userId,
            type: 'expense' as TransactionType,
            amount: finalAmount,
            date: statementDueDate,
            time: time || null,
            due_date: statementDueDate,
            category: finalCategory,
            description: baseDesc,
            payment_status: instStatus,
            payment_date: instPayDate,
            is_recurring: true,
            recurrence_frequency: cardRecurrenceFrequency,
            recurrence_installments: null,
            recurrence_group_id: groupId,
            installment_number: 1,
            installment_total: null,
            installment_index: 1,
            total_installments: null,
            start_km: null,
            end_km: null,
            deliveries: null,
            out_of_neighborhood: null,
            vehicle_id: getEffectiveVehicleId(),
            card_id: selectedCardObj.id,
            card_name: selectedCardObj.name,
            card_installments: 1,
            card_installment_index: 1,
            ignore_in_charts: ignoreInCharts,
            created_at: new Date().toISOString(),
          };
          setTxTimeEntry(userId, firstId, time || null);
          const cardBatch: any[] = [firstPayload];
          syncQueueManager.enqueue('transactions', 'insert', firstId, firstPayload);

          if (instStatus === 'paid') {
            const nextDate = calculateNextOccurrence(statementDueDate, cardRecurrenceFrequency, 1);
            const nextTx = buildNextRecurringTransaction(firstPayload, nextDate, groupId, userId);
            setTxTimeEntry(userId, nextTx.id, nextTx.time || null);
            cardBatch.unshift(nextTx);
            cardBatchIds.push(nextTx.id);
            syncQueueManager.enqueue('transactions', 'insert', nextTx.id, nextTx);
          }

          planningStorage.linkTxsToCard(userId, cardBatchIds, selectedCardObj.id);
          setTransactions(prev => {
            const newState = [...cardBatch, ...prev];
            cacheManager.set(`transactions_${userId}`, newState, undefined, 'transactions');
            cacheManager.set('last_known_transactions', newState, undefined, 'transactions');
            return newState;
          });

          toast.success(
            `Compra recorrente (${getFrequencyLabel(cardRecurrenceFrequency)}) lançada na fatura do ${selectedCardObj.name}!`,
            { id: 'add-tx' }
          );
          resetForm();
          navigate('/planning');
          return;
        }

        const nInst = Math.max(1, Math.min(24, Number(cardInstallments) || 1));
        const totalPurchase =
          cardAmountMode === 'total' ? finalAmount : Math.round(finalAmount * nInst * 100) / 100;
        const baseInstAmt = Math.floor((totalPurchase / nInst) * 100) / 100;
        const remainderCents = Math.round((totalPurchase - baseInstAmt * nInst) * 100) / 100;
        const groupId = nInst > 1 ? generateUUID() : null;

        if (deductFromReserve && selectedDeductReserve) {
          for (let i = 1; i <= nInst; i++) {
            const { statementDueDate } = computeCardStatementDueDate(
              purchaseDate,
              selectedCardObj.closingDay,
              selectedCardObj.dueDay,
              i
            );
            const instAmt = i === 1 ? Math.round((baseInstAmt + remainderCents) * 100) / 100 : baseInstAmt;
            const parcelSuffix = nInst > 1 ? ` (${i}/${nInst})` : '';
            const instStatus: PaymentStatus = i === 1 ? paymentStatus : 'pending';
            const instPayDate =
              instStatus === 'paid'
                ? (useCustomSecondaryDate ? paymentDate.trim() : '') || statementDueDate
                : null;

            const rtId = await addReserveTransaction(
              {
                reserve_id: selectedDeductReserve.id,
                type: 'utilizacao',
                amount: instAmt,
                date: statementDueDate,
                time: time || null,
                due_date: statementDueDate,
                category: finalCategory,
                description: `${baseDesc}${parcelSuffix}`,
                payment_status: instStatus,
                payment_date: instPayDate,
                is_recurring: nInst > 1,
                recurrence_frequency: nInst > 1 ? ('monthly' as RecurrenceFrequency) : undefined,
                recurrence_installments: nInst > 1 ? nInst : null,
                recurrence_group_id: groupId,
                installment_number: nInst > 1 ? i : null,
                installment_total: nInst > 1 ? nInst : null,
                installment_index: nInst > 1 ? i : null,
                total_installments: nInst > 1 ? nInst : null,
                vehicle_id: getEffectiveVehicleId(),
                ignore_in_charts: ignoreInCharts,
              },
              { silent: true }
            );

            if (rtId) cardBatchIds.push(rtId);
          }

          if (cardBatchIds.length > 0) {
            planningStorage.linkTxsToCard(userId, cardBatchIds, selectedCardObj.id);
          }

          await refreshData(true);
          toast.success(
            nInst > 1
              ? `Compra parcelada em ${nInst}x lançada na fatura do ${selectedCardObj.name} (Reserva "${selectedDeductReserve.name}")!`
              : `Compra lançada na fatura do ${selectedCardObj.name} (Reserva "${selectedDeductReserve.name}")!`,
            { id: 'add-tx' }
          );
          resetForm();
          navigate('/planning');
          return;
        }

        const cardBatch: any[] = [];

        for (let i = 1; i <= nInst; i++) {
          const { statementDueDate } = computeCardStatementDueDate(
            purchaseDate,
            selectedCardObj.closingDay,
            selectedCardObj.dueDay,
            i
          );
          const instId = generateUUID();
          cardBatchIds.push(instId);
          const instAmt = i === 1 ? Math.round((baseInstAmt + remainderCents) * 100) / 100 : baseInstAmt;
          const parcelSuffix = nInst > 1 ? ` (${i}/${nInst})` : '';
          const instStatus: PaymentStatus = i === 1 ? paymentStatus : 'pending';
          const instPayDate =
            instStatus === 'paid'
              ? (useCustomSecondaryDate ? paymentDate.trim() : '') || statementDueDate
              : null;

          const payload = {
            id: instId,
            user_id: userId,
            type: 'expense' as TransactionType,
            amount: instAmt,
            date: statementDueDate,
            time: time || null,
            due_date: statementDueDate,
            category: finalCategory,
            description: `${baseDesc}${parcelSuffix}`,
            payment_status: instStatus,
            payment_date: instPayDate,
            is_recurring: nInst > 1,
            recurrence_frequency: nInst > 1 ? ('monthly' as RecurrenceFrequency) : undefined,
            recurrence_installments: nInst > 1 ? nInst : null,
            recurrence_group_id: groupId,
            installment_number: nInst > 1 ? i : null,
            installment_total: nInst > 1 ? nInst : null,
            start_km: null,
            end_km: null,
            deliveries: null,
            out_of_neighborhood: null,
            vehicle_id: getEffectiveVehicleId(),
            card_id: selectedCardObj.id,
            card_name: selectedCardObj.name,
            card_installments: nInst,
            card_installment_index: i,
            ignore_in_charts: ignoreInCharts,
            created_at: new Date().toISOString(),
          };
          setTxTimeEntry(userId, instId, time || null);
          cardBatch.push(payload);
          syncQueueManager.enqueue('transactions', 'insert', instId, payload);
        }

        planningStorage.linkTxsToCard(userId, cardBatchIds, selectedCardObj.id);

        setTransactions(prev => {
          const newState = [...cardBatch, ...prev];
          cacheManager.set(`transactions_${userId}`, newState, undefined, 'transactions');
          cacheManager.set('last_known_transactions', newState, undefined, 'transactions');
          return newState;
        });

        toast.success(
          nInst > 1
            ? `Compra parcelada em ${nInst}x lançada na fatura do ${selectedCardObj.name}!`
            : `Compra lançada na fatura do ${selectedCardObj.name}!`,
          { id: 'add-tx' }
        );
        resetForm();
        navigate('/planning');
        return;
      }

      // Handle Recurring Expenses (Auto)
      if (activeTab === 'despesa' && isRecurring && recurrenceMode === 'auto') {
        const recurrenceGroupId = generateUUID();
        const effectiveDueDate = (useCustomSecondaryDate ? dueDate.trim() : '') || date;
        const effectivePaymentDate =
          paymentStatus === 'paid'
            ? (useCustomSecondaryDate ? paymentDate.trim() : '') || date || getTodayLocalDateStr()
            : null;
        const firstTxId = generateUUID();
        const baseDesc = description || finalCategory || 'Despesa';

        const firstPayload: any = {
          id: firstTxId,
          user_id: userId,
          type: 'expense' as TransactionType,
          amount: finalAmount,
          date,
          time: time || null,
          category: finalCategory,
          description: baseDesc,
          payment_status: paymentStatus,
          payment_date: effectivePaymentDate,
          due_date: effectiveDueDate,
          is_recurring: true,
          recurrence_frequency: recurrenceFrequency,
          recurrence_installments: null,
          recurrence_group_id: recurrenceGroupId,
          installment_number: 1,
          installment_total: null,
          installment_index: 1,
          total_installments: null,
          start_km: null,
          end_km: null,
          deliveries: null,
          out_of_neighborhood: null,
          vehicle_id: getEffectiveVehicleId(),
          ignore_in_charts: ignoreInCharts,
          created_at: new Date().toISOString(),
        };

        setTxTimeEntry(userId, firstTxId, time || null);
        const batchToInsert = [firstPayload];
        syncQueueManager.enqueue('transactions', 'insert', firstTxId, firstPayload);

        let nextDateLabel = '';
        if (paymentStatus === 'paid') {
          const nextDate = calculateNextOccurrence(effectiveDueDate, recurrenceFrequency, 1);
          const nextTx = buildNextRecurringTransaction(firstPayload, nextDate, recurrenceGroupId, userId);
          setTxTimeEntry(userId, nextTx.id, nextTx.time || null);
          batchToInsert.unshift(nextTx);
          syncQueueManager.enqueue('transactions', 'insert', nextTx.id, nextTx);
          nextDateLabel = format(parseLocalDate(nextDate), 'dd/MM/yyyy');
        }

        setTransactions(prev => {
          const newState = [...batchToInsert, ...prev];
          cacheManager.set(`transactions_${userId}`, newState, undefined, 'transactions');
          cacheManager.set('last_known_transactions', newState, undefined, 'transactions');
          return newState;
        });

        toast.success(
          nextDateLabel
            ? `Despesa paga! Próxima conta recorrente agendada para ${nextDateLabel}.`
            : `Conta recorrente (${getFrequencyLabel(recurrenceFrequency)}) agendada! Próxima será gerada ao quitar.`,
          { id: 'add-tx' }
        );
        resetForm();
        navigate(`/history?highlight=${firstTxId}`);
        return;
      }

      // Handle Recurring Expenses (Fixed Installments)
      if (activeTab === 'despesa' && isRecurring) {
        const numInstallments = Math.max(2, Math.min(60, Number(recurrenceInstallments) || 12));
        const recurrenceGroupId = generateUUID();
        const effectiveDueDate = (useCustomSecondaryDate ? dueDate.trim() : '') || date;
        const effectivePaymentDate =
          paymentStatus === 'paid'
            ? (useCustomSecondaryDate ? paymentDate.trim() : '') || date || getTodayLocalDateStr()
            : null;

        const newTxBatch: any[] = [];
        let firstTxId = '';

        for (let i = 1; i <= numInstallments; i++) {
          const isFirst = i === 1;
          const instId = generateUUID();
          if (isFirst) firstTxId = instId;

          const instDate = isFirst ? date : calculateNextOccurrence(date, recurrenceFrequency, i - 1);
          const instDueDate = isFirst ? effectiveDueDate : instDate;
          const instPaymentStatus: PaymentStatus = isFirst ? paymentStatus : 'pending';
          const instPaymentDate = isFirst && paymentStatus === 'paid' ? effectivePaymentDate : null;

          const baseDesc = description || finalCategory || 'Despesa';
          const instDesc = `${baseDesc} (${i}/${numInstallments})`;

          const payload = {
            id: instId,
            user_id: userId,
            type: 'expense' as TransactionType,
            amount: finalAmount,
            date: instDate,
            time: time || null,
            category: finalCategory,
            description: instDesc,
            payment_status: instPaymentStatus,
            payment_date: instPaymentDate,
            due_date: instDueDate,
            is_recurring: true,
            recurrence_frequency: recurrenceFrequency,
            recurrence_installments: numInstallments,
            recurrence_group_id: recurrenceGroupId,
            installment_number: i,
            installment_total: numInstallments,
            start_km: null,
            end_km: null,
            deliveries: null,
            out_of_neighborhood: null,
            vehicle_id: getEffectiveVehicleId(),
            ignore_in_charts: ignoreInCharts,
            created_at: new Date().toISOString(),
          };

          setTxTimeEntry(userId, instId, time || null);
          newTxBatch.push(payload);
          syncQueueManager.enqueue('transactions', 'insert', instId, payload);
        }

        setTransactions(prev => {
          const newState = [...newTxBatch, ...prev];
          cacheManager.set(`transactions_${userId}`, newState, undefined, 'transactions');
          cacheManager.set('last_known_transactions', newState, undefined, 'transactions');
          return newState;
        });

        toast.success(`Despesa recorrente criada com sucesso (${numInstallments} parcelas)!`, { id: 'add-tx' });
        resetForm();
        navigate(`/history?highlight=${firstTxId}`);
        return;
      }

      // Single Transaction (Normal Flow)
      const newTxId = generateUUID();
      const effectivePaymentStatus: PaymentStatus = activeTab === 'despesa' ? paymentStatus : 'paid';
      const effectivePaymentDate =
        effectivePaymentStatus === 'paid'
          ? (useCustomSecondaryDate ? paymentDate.trim() : '') || date || getTodayLocalDateStr()
          : null;
      const effectiveDueDate =
        activeTab === 'despesa' && useCustomSecondaryDate && dueDate.trim() ? dueDate.trim() : date;

      const newTxPayload = {
        id: newTxId,
        user_id: userId,
        type: finalType as TransactionType,
        amount: finalAmount,
        date,
        time: time || null,
        category: finalCategory,
        description,
        start_km: startKm ? Number(startKm) : null,
        end_km: endKm ? Number(endKm) : null,
        deliveries: finalCategory === 'Pizzaria' && deliveries ? Number(deliveries) : null,
        out_of_neighborhood:
          finalCategory === 'Pizzaria' && outOfNeighborhood ? Number(outOfNeighborhood) : null,
        payment_status: effectivePaymentStatus,
        payment_date: effectivePaymentDate,
        due_date: effectiveDueDate,
        vehicle_id: getEffectiveVehicleId(),
        is_recurring: false,
        ignore_in_charts: ignoreInCharts,
        created_at: new Date().toISOString(),
      };

      setTxTimeEntry(userId, newTxId, time || null);

      setTransactions(prev => {
        const newState = [newTxPayload, ...prev];
        cacheManager.set(`transactions_${userId}`, newState, undefined, 'transactions');
        cacheManager.set('last_known_transactions', newState, undefined, 'transactions');
        return newState;
      });

      syncQueueManager.enqueue('transactions', 'insert', newTxId, newTxPayload);

      if (activeTab === 'frete' && filledFreightExpenses.length > 0) {
        const opPayloads = filledFreightExpenses.map(item => {
          const opVal = Math.round(Number(item.amount) * 100) / 100;
          const chosenOpCategory = (item.category || 'Pedágio').trim() || 'Pedágio';
          const opVehicleId =
            isVehicleRelatedCategory(chosenOpCategory, 'despesa', 'expense', settings) &&
            !shouldDefaultToNoVehicle(chosenOpCategory)
              ? getEffectiveVehicleId()
              : undefined;

          const opId = generateUUID();
          setTxTimeEntry(userId, opId, time || null);

          return {
            id: opId,
            user_id: userId,
            type: 'expense' as TransactionType,
            amount: opVal,
            date,
            time: time || null,
            category: chosenOpCategory,
            description: description ? `[${chosenOpCategory}] ${description}` : `${chosenOpCategory} (Frete)`,
            payment_status: 'paid' as PaymentStatus,
            payment_date: date,
            due_date: date,
            vehicle_id: opVehicleId,
            ignore_in_charts: ignoreInCharts,
            created_at: new Date().toISOString(),
          };
        });

        setTransactions(prev => {
          const newState = [...opPayloads, ...prev];
          cacheManager.set(`transactions_${userId}`, newState, undefined, 'transactions');
          cacheManager.set('last_known_transactions', newState, undefined, 'transactions');
          return newState;
        });

        opPayloads.forEach(opPayload => {
          syncQueueManager.enqueue('transactions', 'insert', opPayload.id, opPayload);
        });
      }

      if (paramQuoteId) {
        try {
          const quotes = freightStorage.getQuotes(userId);
          const found = quotes.find(q => q.id === paramQuoteId);
          if (found) {
            freightStorage.saveQuote(
              {
                ...found,
                status: 'completed',
                converted_to_transaction_id: newTxId,
                converted_at: new Date().toISOString(),
              },
              userId
            );
          }
        } catch (err) {
          console.warn('Erro ao atualizar status do orçamento após lançamento:', err);
        }
      }

      toast.success('Lançamento salvo com sucesso!', { id: 'add-tx' });
      resetForm();
      if (newTxId) {
        navigate(`/history?highlight=${newTxId}`);
      } else {
        navigate('/history');
      }
    } catch (err: any) {
      toast.error(err.message || 'Erro ao salvar o lançamento.');
    } finally {
      setLoading(false);
    }
  };

  const odometerCategoryName =
    activeTab === 'pizzaria' ? 'Pizzaria' : activeTab === 'frete' ? 'Frete do Dia' : category;
  const requiresKm = Boolean(settings?.categories_with_km?.includes(odometerCategoryName));

  return {
    navigate,
    loading,
    settings,
    transactions,
    reserveTransactions,
    reserves,
    globalPeriod,
    hideValues,
    vehicles,
    maintenanceRatePerKm,
    activeTab,
    setActiveTab,
    expenseCategories,
    incomeCategories,
    displayedExpenseCategories,
    allBudgetCategories,
    date,
    setDate,
    time,
    setTime,
    startKm,
    setStartKm,
    endKm,
    setEndKm,
    description,
    setDescription,
    deliveries,
    setDeliveries,
    outOfNeighborhood,
    setOutOfNeighborhood,
    amount,
    setAmount,
    category,
    handleSelectCategory,
    freightExpenseItems,
    filledFreightExpenses,
    freightExpensesTotal,
    freightExpenseCategoryOptions,
    showFreightExpenses,
    setShowFreightExpenses,
    showFreightCalc,
    setShowFreightCalc,
    handleApplyFreight,
    handleAddFreightExpenseRow,
    handleUpdateFreightExpenseRow,
    handleRemoveFreightExpenseRow,
    rtType,
    setRtType,
    reserveId,
    setReserveId,
    rtCategory,
    setRtCategory,
    paymentStatus,
    setPaymentStatus,
    paymentDate,
    setPaymentDate,
    dueDate,
    setDueDate,
    useCustomSecondaryDate,
    setUseCustomSecondaryDate,
    ignoreInCharts,
    setIgnoreInCharts,
    deductFromReserve,
    setDeductFromReserve,
    setDeductReserveId,
    isRecurring,
    setIsRecurring,
    recurrenceMode,
    setRecurrenceMode,
    recurrenceFrequency,
    setRecurrenceFrequency,
    recurrenceInstallments,
    setRecurrenceInstallments,
    templateUserId,
    quickTemplates,
    showSaveTemplateInput,
    setShowSaveTemplateInput,
    newTemplateName,
    setNewTemplateName,
    handleApplyTemplate,
    handleQuickLogTemplate,
    handleSaveCurrentAsTemplate,
    handleDeleteTemplate,
    registeredCards,
    selectedCardId,
    setSelectedCardId,
    selectedCardObj,
    isCardCategorySelected,
    cardIsRecurring,
    setCardIsRecurring,
    cardRecurrenceFrequency,
    setCardRecurrenceFrequency,
    cardInstallments,
    setCardInstallments,
    cardAmountMode,
    setCardAmountMode,
    cardPurchasePreview,
    expenseBudgets,
    setExpenseBudgets,
    expenseWindowTotals,
    showBudgetModal,
    setShowBudgetModal,
    budgetFocusCategory,
    handleOpenBudgetModal,
    activeReservesList,
    suggestedExpenseReserve,
    selectedDeductReserve,
    isCurrentCategoryVehicleRelated,
    effectiveSelectedVehicleValue,
    setSelectedVehicleId,
    requiresKm,
    calcPizzariaEarnings,
    calculateFuel,
    getCategoryPeriodTotal,
    formatCurrency,
    resetForm,
    handleSave,
  };
}
