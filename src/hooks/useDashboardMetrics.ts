import { useMemo, useCallback, useEffect, useRef } from 'react';
import {
  startOfMonth,
  endOfMonth,
  subMonths,
  addMonths,
  isWithinInterval,
  format,
  subDays,
  addDays,
  eachDayOfInterval,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  subWeeks,
  startOfYear,
  endOfYear,
  subYears,
  addYears,
  differenceInCalendarDays,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Transaction } from '../types';
import { getTodayLocalDateStr } from '../lib/utils';
import { getEffectiveItemTime, combineLocalDateAndTimeMs, compareByDateTimeDesc } from '../lib/timeUtils';
import { ExpenseBudgetsMap } from '../lib/planningStorage';
import {
  computeExpenseWindowTotals,
  resolveBudgetWindowOptionsForPeriod,
} from '../lib/budgetUtils';
import {
  getInvestmentTransactionNetAmount,
  isInvestmentPurchaseReserveUse,
  isInvestmentSaleReserveAporte,
  isNonCashReserveAporte,
} from '../lib/investmentCalculations';
import { IndicatorType, MonthHistoryItem, formatIndicatorValue } from '../components/IndicatorHistoryModal';
import {
  parseLocalDate,
  formatCurrencyValue,
  isAssetPurchaseReserveTx,
  getPeriodLabelForPeriod,
} from '../components/dashboard/dashboardUtils';
import { isTransferToCashReserveTx } from '../components/reserves/reserveUtils';
import { resolveDashboardWeeklyGoalForWeek } from '../lib/goalHistoryStorage';

export interface UseDashboardMetricsParams {
  transactions: Transaction[];
  reserveTransactions: any[];
  investmentTransactions: any[];
  dividends: any[];
  reserves: any[];
  settings: any;
  quotes: Record<string, number>;
  globalPeriod: string;
  setGlobalPeriod: (p: any) => void;
  customDateRange: { start: string; end: string };
  setCustomDateRange: (range: { start: string; end: string }) => void;
  hideValues: boolean;
  showIgnoredInCharts: boolean;
  monthlyTrendPeriod: '6m' | '12m' | 'all';
  gainsExpensesScale: 'daily' | 'weekly' | 'monthly';
  setGainsExpensesScale: (scale: 'daily' | 'weekly' | 'monthly') => void;
  expenseBudgets: ExpenseBudgetsMap;
  selectedIndicator: IndicatorType | null;
}

export function useDashboardMetrics({
  transactions,
  reserveTransactions,
  investmentTransactions,
  dividends,
  reserves,
  settings,
  quotes,
  globalPeriod,
  setGlobalPeriod,
  customDateRange,
  setCustomDateRange,
  hideValues,
  showIgnoredInCharts,
  monthlyTrendPeriod,
  gainsExpensesScale,
  setGainsExpensesScale,
  expenseBudgets,
  selectedIndicator,
}: UseDashboardMetricsParams) {
  const now = useMemo(() => new Date(), []);

  const getPeriodLabel = useCallback(
    () => getPeriodLabelForPeriod(globalPeriod, customDateRange),
    [globalPeriod, customDateRange]
  );

  const availableGainsExpensesScales = useMemo((): ('daily' | 'weekly' | 'monthly')[] => {
    if (globalPeriod === 'thisYear' || globalPeriod === 'lastYear' || globalPeriod === 'all') {
      return ['weekly', 'monthly'];
    }
    if (globalPeriod === 'last90Days' || globalPeriod === 'last3Months') {
      return ['daily', 'weekly', 'monthly'];
    }
    return ['daily', 'weekly'];
  }, [globalPeriod]);

  const prevGlobalPeriodRef = useRef(globalPeriod);
  useEffect(() => {
    if (prevGlobalPeriodRef.current === globalPeriod) return;
    prevGlobalPeriodRef.current = globalPeriod;
    if (globalPeriod === 'thisYear' || globalPeriod === 'lastYear' || globalPeriod === 'all') {
      setGainsExpensesScale('monthly');
    } else {
      setGainsExpensesScale('weekly');
    }
  }, [globalPeriod, setGainsExpensesScale]);

  const activeGainsExpensesScale = useMemo(() => {
    return availableGainsExpensesScales.includes(gainsExpensesScale)
      ? gainsExpensesScale
      : availableGainsExpensesScales[0];
  }, [availableGainsExpensesScales, gainsExpensesScale]);

  const {
    currentStart,
    currentEnd,
    pastStart,
    pastEnd,
    currentStartTime,
    currentEndTime,
    pastStartTime,
    pastEndTime,
    chartStart,
    chartEnd,
  } = useMemo(() => {
    const nowDate = new Date();
    let cStart = new Date();
    let cEnd = new Date();
    let pStart = new Date();
    let pEnd = new Date();

    if (globalPeriod === 'today') {
      cStart = startOfDay(nowDate);
      cEnd = endOfDay(nowDate);
      pStart = startOfDay(subDays(nowDate, 1));
      pEnd = endOfDay(subDays(nowDate, 1));
    } else if (globalPeriod === 'yesterday') {
      cStart = startOfDay(subDays(nowDate, 1));
      cEnd = endOfDay(subDays(nowDate, 1));
      pStart = startOfDay(subDays(nowDate, 2));
      pEnd = endOfDay(subDays(nowDate, 2));
    } else if (globalPeriod === 'last7Days') {
      cStart = startOfDay(subDays(nowDate, 6));
      cEnd = endOfDay(nowDate);
      pStart = startOfDay(subDays(nowDate, 13));
      pEnd = endOfDay(subDays(nowDate, 7));
    } else if (globalPeriod === 'last30Days') {
      cStart = startOfDay(subDays(nowDate, 29));
      cEnd = endOfDay(nowDate);
      pStart = startOfDay(subDays(nowDate, 59));
      pEnd = endOfDay(subDays(nowDate, 30));
    } else if (globalPeriod === 'last90Days') {
      cStart = startOfDay(subDays(nowDate, 89));
      cEnd = endOfDay(nowDate);
      pStart = startOfDay(subDays(nowDate, 179));
      pEnd = endOfDay(subDays(nowDate, 90));
    } else if (globalPeriod === 'week') {
      cStart = startOfWeek(nowDate, { weekStartsOn: 1 });
      cEnd = endOfWeek(nowDate, { weekStartsOn: 1 });
      pStart = startOfWeek(subWeeks(nowDate, 1), { weekStartsOn: 1 });
      pEnd = subWeeks(nowDate, 1);
    } else if (globalPeriod === 'lastMonth') {
      const lastM = subMonths(nowDate, 1);
      cStart = startOfMonth(lastM);
      cEnd = endOfMonth(lastM);
      const pastM = subMonths(nowDate, 2);
      pStart = startOfMonth(pastM);
      pEnd = endOfMonth(pastM);
    } else if (globalPeriod === 'month') {
      cStart = startOfMonth(nowDate);
      cEnd = endOfMonth(nowDate);
      const pastM = subMonths(nowDate, 1);
      pStart = startOfMonth(pastM);
      pEnd = pastM;
    } else if (globalPeriod === 'nextMonth') {
      const nextM = addMonths(nowDate, 1);
      cStart = startOfMonth(nextM);
      cEnd = endOfMonth(nextM);
      pStart = startOfMonth(nowDate);
      pEnd = endOfMonth(nowDate);
    } else if (globalPeriod === 'next30Days') {
      cStart = startOfDay(nowDate);
      cEnd = endOfDay(addDays(nowDate, 30));
      pStart = startOfDay(subDays(nowDate, 30));
      pEnd = endOfDay(nowDate);
    } else if (globalPeriod === 'future') {
      cStart = startOfDay(addDays(nowDate, 1));
      cEnd = endOfYear(addYears(nowDate, 5));
      pStart = startOfMonth(nowDate);
      pEnd = endOfMonth(nowDate);
    } else if (globalPeriod === 'last3Months') {
      cStart = startOfDay(subMonths(nowDate, 3));
      cEnd = endOfDay(nowDate);
      pStart = startOfDay(subMonths(nowDate, 6));
      pEnd = startOfDay(subMonths(nowDate, 3));
    } else if (globalPeriod === 'thisYear') {
      cStart = startOfYear(nowDate);
      cEnd = endOfDay(nowDate);
      pStart = startOfYear(subYears(nowDate, 1));
      pEnd = subYears(nowDate, 1);
    } else if (globalPeriod === 'lastYear') {
      const lastY = subYears(nowDate, 1);
      cStart = startOfYear(lastY);
      cEnd = endOfYear(lastY);
      const pastY = subYears(nowDate, 2);
      pStart = startOfYear(pastY);
      pEnd = endOfYear(pastY);
    } else if (globalPeriod === 'custom' && customDateRange?.start && customDateRange?.end) {
      try {
        const parsedStart = parseLocalDate(customDateRange.start);
        const parsedEnd = parseLocalDate(customDateRange.end);
        if (!isNaN(parsedStart.getTime()) && !isNaN(parsedEnd.getTime())) {
          cStart = startOfDay(parsedStart);
          cEnd = endOfDay(parsedEnd);
          const isFullSingleMonth =
            cStart.getDate() === 1 &&
            cStart.getMonth() === cEnd.getMonth() &&
            cStart.getFullYear() === cEnd.getFullYear() &&
            cEnd.getDate() === endOfMonth(cStart).getDate();
          if (isFullSingleMonth) {
            const prevM = subMonths(cStart, 1);
            pStart = startOfMonth(prevM);
            pEnd = endOfMonth(prevM);
          } else {
            const duration = cEnd.getTime() - cStart.getTime();
            pEnd = new Date(cStart.getTime() - 1);
            pStart = new Date(pEnd.getTime() - duration);
          }
        }
      } catch {
        // Fallback already prefilled
      }
    }

    let chStart = cStart;
    let chEnd = cEnd > nowDate ? endOfDay(nowDate) : cEnd;
    if (globalPeriod === 'all') {
      chStart = startOfDay(subDays(nowDate, 29));
      chEnd = endOfDay(nowDate);
    }

    return {
      currentStart: cStart,
      currentEnd: cEnd,
      pastStart: pStart,
      pastEnd: pEnd,
      currentStartTime: cStart.getTime(),
      currentEndTime: cEnd.getTime(),
      pastStartTime: pStart.getTime(),
      pastEndTime: pEnd.getTime(),
      chartStart: chStart,
      chartEnd: chEnd,
    };
  }, [globalPeriod, customDateRange]);

  const handleStepDashboardPeriod = useCallback(
    (direction: -1 | 1) => {
      const nowDate = new Date();
      const isSingleMonthCustom =
        globalPeriod === 'custom' &&
        customDateRange?.start &&
        customDateRange?.end &&
        (() => {
          const s = parseLocalDate(customDateRange.start);
          const e = parseLocalDate(customDateRange.end);
          return (
            s.getDate() === 1 &&
            s.getMonth() === e.getMonth() &&
            s.getFullYear() === e.getFullYear() &&
            e.getDate() === endOfMonth(s).getDate()
          );
        })();

      if (globalPeriod === 'month' || globalPeriod === 'lastMonth' || globalPeriod === 'nextMonth' || isSingleMonthCustom) {
        const targetMonth = addMonths(currentStart, direction);
        const isCurrM = targetMonth.getMonth() === nowDate.getMonth() && targetMonth.getFullYear() === nowDate.getFullYear();
        const prevM = subMonths(nowDate, 1);
        const isLastM = targetMonth.getMonth() === prevM.getMonth() && targetMonth.getFullYear() === prevM.getFullYear();
        const nextM = addMonths(nowDate, 1);
        const isNextM = targetMonth.getMonth() === nextM.getMonth() && targetMonth.getFullYear() === nextM.getFullYear();

        if (isCurrM) setGlobalPeriod('month');
        else if (isLastM) setGlobalPeriod('lastMonth');
        else if (isNextM) setGlobalPeriod('nextMonth');
        else {
          setCustomDateRange({
            start: format(startOfMonth(targetMonth), 'yyyy-MM-dd'),
            end: format(endOfMonth(targetMonth), 'yyyy-MM-dd'),
          });
          setGlobalPeriod('custom');
        }
        return;
      }

      if (globalPeriod === 'thisYear' || globalPeriod === 'lastYear') {
        const targetYear = addYears(currentStart, direction);
        const isCurrY = targetYear.getFullYear() === nowDate.getFullYear();
        const isLastY = targetYear.getFullYear() === nowDate.getFullYear() - 1;
        if (isCurrY) setGlobalPeriod('thisYear');
        else if (isLastY) setGlobalPeriod('lastYear');
        else {
          setCustomDateRange({
            start: format(startOfYear(targetYear), 'yyyy-MM-dd'),
            end: format(endOfYear(targetYear), 'yyyy-MM-dd'),
          });
          setGlobalPeriod('custom');
        }
        return;
      }

      const daysSpan = Math.max(1, differenceInCalendarDays(currentEnd, currentStart) + 1);
      const nextStart = addDays(currentStart, direction * daysSpan);
      const nextEnd = addDays(currentEnd, direction * daysSpan);
      setCustomDateRange({
        start: format(nextStart, 'yyyy-MM-dd'),
        end: format(nextEnd, 'yyyy-MM-dd'),
      });
      setGlobalPeriod('custom');
    },
    [globalPeriod, customDateRange, currentStart, currentEnd, setGlobalPeriod, setCustomDateRange]
  );

  const reserveAportesAsTxs = useMemo(() => {
    return (reserveTransactions || [])
      .filter((rt) => {
        if (rt.linked_investment_id) return false;
        if (isNonCashReserveAporte(rt) || isInvestmentPurchaseReserveUse(rt)) return false;
        const isLinkedToDividend = (dividends || []).some(
          (d) =>
            d.transaction_id === rt.id ||
            rt.transaction_id === d.id ||
            ((rt.type === 'aporte' || rt.type === 'rendimento') &&
              d.ticker &&
              rt.description?.toUpperCase().includes(d.ticker.toUpperCase()) &&
              Math.abs(Number(d.amount) - Number(rt.amount)) < 0.001 &&
              (d.data_ex === rt.date || d.date === rt.date))
        );
        if (isLinkedToDividend) return false;
        return true;
      })
      .map((rt) => {
        const matchedRes = reserves.find((r) => r.id === rt.reserve_id);
        const reserveName = matchedRes ? matchedRes.name : 'Reserva';
        const isRendimento = rt.type === 'rendimento';
        const isUtilizacao = rt.type === 'utilizacao';
        const isTransferToCash = isUtilizacao && isTransferToCashReserveTx(rt);
        const effectiveCategory = isRendimento
          ? 'Rendimentos'
          : isTransferToCash
          ? 'Transferência p/ Caixa'
          : isUtilizacao
          ? rt.category || matchedRes?.default_use_category || 'Manutenção'
          : 'Aporte Reserva';
        return {
          id: rt.id,
          user_id: rt.user_id,
          type: isRendimento ? 'income' : ('expense' as const),
          amount: Number(rt.amount),
          date: rt.date,
          time: rt.time || null,
          category: effectiveCategory,
          description:
            rt.description ||
            (isRendimento
              ? `Rendimento da ${reserveName}`
              : isTransferToCash
              ? `Transferência para o Caixa: ${reserveName}`
              : isUtilizacao
              ? `Utilização da ${reserveName}`
              : `Aporte para ${reserveName}`),
          isReserveAporte: rt.type === 'aporte',
          isReserveTx: true,
          reserveTxType: rt.type,
          isTransferToCash,
          reserveName,
          reserveColor: matchedRes?.color || '#ec4899',
          reserveIcon: matchedRes?.icon || 'PiggyBank',
          created_at: rt.created_at,
          originalCategory: rt.category,
          linkedInvestmentId: rt.linked_investment_id,
          payment_status: rt.payment_status || 'paid',
          payment_date: rt.payment_date,
          due_date: rt.due_date,
          is_recurring: rt.is_recurring,
          recurrence_frequency: rt.recurrence_frequency,
          recurrence_installments: rt.recurrence_installments,
          recurrence_group_id: rt.recurrence_group_id,
          installment_number: rt.installment_number,
          installment_total: rt.installment_total,
          installment_index: rt.installment_index,
          total_installments: rt.total_installments,
          ignore_in_charts: isTransferToCash ? false : Boolean(rt.ignore_in_charts),
        } as unknown as Transaction;
      });
  }, [reserveTransactions, reserves, dividends]);

  const dividendTxsAsVirtual = useMemo(() => {
    return (dividends || []).map((d) => {
      const displayType = d.type === 'JCP' || (d.type as string) === 'JSCP' ? 'JSCP' : d.type;
      return {
        id: d.id,
        user_id: d.user_id,
        type: 'income' as const,
        amount: Number(d.amount),
        date: d.date,
        category: 'Dividendos',
        description:
          d.description || `Recebimento de proventos (${displayType}) do ativo ${d.ticker.toUpperCase()}`,
        isDividendTx: true,
        dividendType: displayType,
        ticker: d.ticker.toUpperCase(),
        created_at: d.created_at,
      } as unknown as Transaction;
    });
  }, [dividends]);

  const investmentTxsAsVirtual = useMemo(() => {
    return (investmentTransactions || []).map((it) => {
      const isBuy = it.operation === 'buy';
      const totalAmount = getInvestmentTransactionNetAmount(it);
      return {
        id: it.id,
        user_id: it.user_id,
        type: isBuy ? 'expense' : ('income' as const),
        amount: totalAmount,
        date: it.date,
        category: 'Investimentos',
        description:
          it.description || `${isBuy ? 'Compra' : 'Venda'} de ${it.quantity} un do ativo ${it.ticker.toUpperCase()}`,
        isInvestmentTx: true,
        investmentType: it.asset_type,
        investmentTxType: it.operation,
        ticker: it.ticker.toUpperCase(),
        quantity: it.quantity,
        price: it.price,
        costs: it.costs || 0,
        created_at: it.created_at,
      } as unknown as Transaction;
    });
  }, [investmentTransactions]);

  const allTransactionsAdjusted = useMemo(() => {
    const allTransactions = [
      ...transactions,
      ...reserveAportesAsTxs,
      ...investmentTxsAsVirtual,
      ...dividendTxsAsVirtual,
    ];
    return allTransactions.map((t) => {
      const effectiveDateStr =
        (t as any).payment_status === 'pending'
          ? (t as any).due_date || t.date
          : (t as any).payment_date || t.date;
      const dateStr = effectiveDateStr.split('T')[0];
      const timeStr = getEffectiveItemTime(t);
      const ts = combineLocalDateAndTimeMs(dateStr, timeStr, '00:00');
      return {
        ...t,
        date: dateStr,
        time: timeStr || t.time || null,
        originalDate: t.date,
        _dateStr: dateStr,
        _timeStr: timeStr,
        _monthStr: dateStr.substring(0, 7),
        _ts: ts,
      };
    });
  }, [transactions, reserveAportesAsTxs, investmentTxsAsVirtual, dividendTxsAsVirtual]);

  const ignoredSummary = useMemo(() => {
    const allItems = (allTransactionsAdjusted || [])
      .filter((t) => Boolean(t.ignore_in_charts) && !isTransferToCashReserveTx(t))
      .sort((a: any, b: any) => compareByDateTimeDesc(a, b));

    const periodItems =
      globalPeriod === 'all'
        ? allItems
        : allItems.filter((t: any) => t._ts >= currentStartTime && t._ts <= currentEndTime);

    const periodIncomeItems = periodItems.filter((t) => t.type === 'income');
    const periodExpenseItems = periodItems.filter((t) => t.type === 'expense');
    const allIncomeItems = allItems.filter((t) => t.type === 'income');
    const allExpenseItems = allItems.filter((t) => t.type === 'expense');

    const sumAmt = (arr: any[]) => arr.reduce((acc, item) => acc + Number(item.amount || 0), 0);

    return {
      allItems,
      periodItems,
      periodIncomeItems,
      periodExpenseItems,
      allIncomeItems,
      allExpenseItems,
      periodCount: periodItems.length,
      allCount: allItems.length,
      periodIncomeTotal: sumAmt(periodIncomeItems),
      periodExpenseTotal: sumAmt(periodExpenseItems),
      allIncomeTotal: sumAmt(allIncomeItems),
      allExpenseTotal: sumAmt(allExpenseItems),
    };
  }, [allTransactionsAdjusted, globalPeriod, currentStartTime, currentEndTime]);

  const chartTransactionsAdjusted = useMemo(() => {
    if (showIgnoredInCharts) return allTransactionsAdjusted || [];
    return (allTransactionsAdjusted || []).filter((t) => !t.ignore_in_charts);
  }, [allTransactionsAdjusted, showIgnoredInCharts]);

  const allCurrentPeriodTxRaw = useMemo(() => {
    if (globalPeriod === 'all') return allTransactionsAdjusted || [];
    return (allTransactionsAdjusted || []).filter(
      (t) => (t as any)._ts >= currentStartTime && (t as any)._ts <= currentEndTime
    );
  }, [allTransactionsAdjusted, globalPeriod, currentStartTime, currentEndTime]);

  const currentPeriodTx = useMemo(() => {
    if (globalPeriod === 'all') return chartTransactionsAdjusted;
    return chartTransactionsAdjusted.filter(
      (t) => (t as any)._ts >= currentStartTime && (t as any)._ts <= currentEndTime
    );
  }, [chartTransactionsAdjusted, globalPeriod, currentStartTime, currentEndTime]);

  const pastPeriodTx = useMemo(() => {
    if (globalPeriod === 'all') return [];
    return chartTransactionsAdjusted.filter(
      (t) => (t as any)._ts >= pastStartTime && (t as any)._ts <= pastEndTime
    );
  }, [chartTransactionsAdjusted, globalPeriod, pastStartTime, pastEndTime]);

  const currentPeriodInvTx = useMemo(() => {
    if (!investmentTransactions || investmentTransactions.length === 0) return [];
    if (globalPeriod === 'all') return investmentTransactions;
    return investmentTransactions.filter((t) => {
      const ts = parseLocalDate(t.date).getTime();
      return ts >= currentStartTime && ts <= currentEndTime;
    });
  }, [investmentTransactions, globalPeriod, currentStartTime, currentEndTime]);

  const pastPeriodInvTx = useMemo(() => {
    if (!investmentTransactions || investmentTransactions.length === 0 || globalPeriod === 'all') return [];
    return investmentTransactions.filter((t) => {
      const ts = parseLocalDate(t.date).getTime();
      return ts >= pastStartTime && ts <= pastEndTime;
    });
  }, [investmentTransactions, globalPeriod, pastStartTime, pastEndTime]);

  const currentPeriodDividends = useMemo(() => {
    if (!dividends || dividends.length === 0) return [];
    if (globalPeriod === 'all') return dividends;
    return dividends.filter((t) => {
      const ts = parseLocalDate(t.date).getTime();
      return ts >= currentStartTime && ts <= currentEndTime;
    });
  }, [dividends, globalPeriod, currentStartTime, currentEndTime]);

  const pastPeriodDividends = useMemo(() => {
    if (!dividends || dividends.length === 0 || globalPeriod === 'all') return [];
    return dividends.filter((t) => {
      const ts = parseLocalDate(t.date).getTime();
      return ts >= pastStartTime && ts <= pastEndTime;
    });
  }, [dividends, globalPeriod, pastStartTime, pastEndTime]);

  const currentPeriodInvBuys = useMemo(
    () => currentPeriodInvTx.filter((t) => t.operation === 'buy').reduce((acc, t) => acc + getInvestmentTransactionNetAmount(t), 0),
    [currentPeriodInvTx]
  );

  const currentPeriodInvSells = useMemo(
    () => currentPeriodInvTx.filter((t) => t.operation === 'sell').reduce((acc, t) => acc + getInvestmentTransactionNetAmount(t), 0),
    [currentPeriodInvTx]
  );

  const currentPeriodDivSum = useMemo(
    () => currentPeriodDividends.reduce((acc, t) => acc + Number(t.amount), 0),
    [currentPeriodDividends]
  );

  const pastPeriodInvSells = useMemo(
    () => pastPeriodInvTx.filter((t) => t.operation === 'sell').reduce((acc, t) => acc + getInvestmentTransactionNetAmount(t), 0),
    [pastPeriodInvTx]
  );

  const pastPeriodDivSum = useMemo(
    () => pastPeriodDividends.reduce((acc, t) => acc + Number(t.amount), 0),
    [pastPeriodDividends]
  );

  const isPersonalOpCategory = useCallback(
    (cat: string) => {
      if (!cat) return false;
      const opCats = settings?.operational_expense_categories || ['Combustível', 'Pedágio', 'Manutenção'];
      const norm = cat.toLowerCase().trim();
      return (
        opCats.includes(cat) ||
        norm === 'combustível' ||
        norm === 'combustivel' ||
        norm === 'manutenção' ||
        norm === 'manutencao' ||
        norm === 'pedágio' ||
        norm === 'pedagio'
      );
    },
    [settings?.operational_expense_categories]
  );

  const availablePersonalCategories = useMemo(() => {
    const defaultCats = settings?.personal_expense_categories || [
      'Alimentação',
      'Plano de Internet',
      'Equipamento',
      'Moradia',
      'Lazer',
      'Saúde',
      'Transporte Pessoal',
      'Outras Despesas',
      'Outros',
    ];
    const txCats = new Set<string>();
    (chartTransactionsAdjusted || []).forEach((t) => {
      if (
        t.type === 'expense' &&
        !isPersonalOpCategory(t.category) &&
        t.category !== 'Aporte Reserva' &&
        !(t as any).isInvestmentTx &&
        !isTransferToCashReserveTx(t)
      ) {
        if (t.category && t.category.trim()) {
          txCats.add(t.category.trim());
        }
      }
    });
    return Array.from(new Set([...defaultCats, ...Array.from(txCats)]));
  }, [settings?.personal_expense_categories, chartTransactionsAdjusted, isPersonalOpCategory]);

  const currentPeriodPersonalCategoryAmounts = useMemo(() => {
    const amounts: Record<string, number> = {};
    (currentPeriodTx || []).forEach((t) => {
      if (t.type !== 'expense') return;
      if ((t as any).payment_status === 'pending') return;
      if ((t as any).isInvestmentTx) return;
      if (isTransferToCashReserveTx(t)) return;
      if (t.category === 'Aporte Reserva' || (t as any).isReserveAporte) return;
      if (
        (t as any).isReserveTx &&
        (t as any).reserveTxType === 'utilizacao' &&
        isInvestmentPurchaseReserveUse({
          type: 'utilizacao',
          category: (t as any).originalCategory || t.category,
          description: t.description,
          linked_investment_id: (t as any).linkedInvestmentId,
        })
      ) {
        return;
      }
      if (isPersonalOpCategory(t.category)) return;

      const cat = t.category || 'Outros';
      const rawAmt = (t as any).rawAmount !== undefined ? Number((t as any).rawAmount) : Number(t.amount);
      amounts[cat] = (amounts[cat] || 0) + rawAmt;
    });
    return amounts;
  }, [currentPeriodTx, isPersonalOpCategory]);

  const calcTotals = useCallback(
    (txs: Transaction[]) => {
      const inc = txs
        .filter((t) => t.type === 'income' && (t as any).payment_status !== 'pending')
        .reduce((acc, t) => acc + Number(t.amount), 0);
      const rendimentosReserva = txs
        .filter((t) => ((t as any).reserveTxType === 'rendimento' || (t as any).isDividendTx) && (t as any).payment_status !== 'pending')
        .reduce((acc, t) => acc + Number(t.amount), 0);

      let totalCompraInvestimento = 0;
      let totalVendaInvestimento = 0;
      let fuelExpense = 0;
      let fuelReserve = 0;
      let tollExpense = 0;
      let maintenanceExpense = 0;

      const opCats = settings?.operational_expense_categories || ['Combustível', 'Pedágio', 'Manutenção'];
      const isFuelCategory = (cat: string) => {
        if (!cat) return false;
        const normalized = cat.toLowerCase().trim();
        return normalized === 'combustível' || normalized === 'combustivel';
      };
      const isMaintCategory = (cat: string) => {
        if (!cat) return false;
        const normalized = cat.toLowerCase().trim();
        return normalized === 'manutenção' || normalized === 'manutencao';
      };
      const isTollCategory = (cat: string) => {
        if (!cat) return false;
        const normalized = cat.toLowerCase().trim();
        return normalized === 'pedágio' || normalized === 'pedagio';
      };
      const isOpCategory = (cat: string) => {
        if (!cat) return false;
        return opCats.includes(cat) || isFuelCategory(cat) || isMaintCategory(cat) || isTollCategory(cat);
      };

      txs.forEach((t) => {
        if ((t as any).payment_status === 'pending') return;
        if ((t as any).isInvestmentTx) {
          if (t.type === 'income') totalVendaInvestimento += Number(t.amount);
          else totalCompraInvestimento += Number(t.amount);
          return;
        }
        if (t.category === 'Aporte Reserva' || (t as any).isReserveAporte || isTransferToCashReserveTx(t)) return;
        const rawAmt = (t as any).rawAmount !== undefined ? Number((t as any).rawAmount) : Number(t.amount);
        if (t.type === 'expense') {
          if (isFuelCategory(t.category)) {
            fuelExpense += rawAmt;
            const isReserveUse =
              t.is_reserve_use === true || (t as any).isReserveUseOriginal === true || (t as any).isReserveTx === true;
            if (isReserveUse) fuelReserve += rawAmt;
          } else if (isTollCategory(t.category)) {
            tollExpense += rawAmt;
          } else if (isMaintCategory(t.category)) {
            maintenanceExpense += rawAmt;
          }
        }
      });

      let opExpPuro = 0;
      let perExpPuro = 0;
      let opExpReserve = 0;
      let perExpReserve = 0;
      let reserveSpending = 0;
      let reserveTransferToCash = 0;
      let rawReserveAporte = 0;
      let kmRodado = 0;
      const categoriesWithKm = settings?.categories_with_km || [];

      txs.forEach((t) => {
        if ((t as any).payment_status === 'pending') return;
        if (categoriesWithKm.includes(t.category) && t.end_km && t.start_km && t.end_km >= t.start_km) {
          kmRodado += t.end_km - t.start_km;
        }
      });

      txs
        .filter((t) => t.type === 'expense')
        .forEach((t) => {
          if ((t as any).isInvestmentTx || (t as any).payment_status === 'pending') return;
          if (
            (t as any).isReserveTx &&
            (t as any).reserveTxType === 'utilizacao' &&
            isInvestmentPurchaseReserveUse({
              type: 'utilizacao',
              category: (t as any).originalCategory || t.category,
              description: t.description,
              linked_investment_id: (t as any).linkedInvestmentId,
            })
          ) {
            return;
          }
          const rawAmt = (t as any).rawAmount !== undefined ? Number((t as any).rawAmount) : Number(t.amount);
          if (isTransferToCashReserveTx(t)) {
            reserveTransferToCash += rawAmt;
            return;
          }
          const isReserveAporteVal = (t as any).isReserveAporte === true || t.category === 'Aporte Reserva';
          const isReserveUse =
            t.is_reserve_use === true || (t as any).isReserveUseOriginal === true || (t as any).isReserveTx === true;

          if (isReserveAporteVal) {
            rawReserveAporte += rawAmt;
          } else if (isReserveUse) {
            reserveSpending += rawAmt;
            if (isOpCategory(t.category)) {
              opExpPuro += rawAmt;
              opExpReserve += rawAmt;
            } else {
              perExpPuro += rawAmt;
              perExpReserve += rawAmt;
            }
          } else {
            if (isOpCategory(t.category)) opExpPuro += rawAmt;
            else perExpPuro += rawAmt;
          }
        });

      const incomeNoRendimento = inc - rendimentosReserva - totalVendaInvestimento;
      const reserveAporte = rawReserveAporte - reserveSpending - reserveTransferToCash;
      const realExpense = opExpPuro + perExpPuro;
      const standardExpense = opExpPuro + perExpPuro + reserveAporte;

      return {
        income: incomeNoRendimento,
        expense: realExpense,
        net: incomeNoRendimento - standardExpense,
        opExp: opExpPuro + rawReserveAporte,
        opExpPuro,
        opExpReserve,
        perExp: perExpPuro,
        perExpReserve,
        reserveSpending,
        reserveAporte,
        rawReserveAporte,
        km: kmRodado,
        rendimentosReserva,
        totalCompraInvestimento,
        totalVendaInvestimento,
        fuelExpense,
        fuelReserve,
        tollExpense,
        fuelAndTollExpense: fuelExpense + tollExpense,
        maintenanceExpense,
      };
    },
    [settings]
  );

  const current = useMemo(() => calcTotals(currentPeriodTx), [calcTotals, currentPeriodTx]);
  const past = useMemo(() => calcTotals(pastPeriodTx), [calcTotals, pastPeriodTx]);

  const getIndicatorMonthValue = useCallback(
    (ind: IndicatorType, monthStr: string, mTxs: Transaction[]): number => {
      const totals = calcTotals(mTxs);

      switch (ind) {
        case 'faturamento_bruto':
          return Number((totals.income + (totals.rendimentosReserva || 0)).toFixed(2));
        case 'fat_liquido_op':
          return Number((totals.income - totals.opExpPuro).toFixed(2));
        case 'gastos_totais': {
          const valOperacional = totals.opExpPuro || 0;
          const investmentReserve = (reserves || []).find(
            (r) =>
              (settings?.default_investment_reserve_id && r.id === settings.default_investment_reserve_id) ||
              r.name.toLowerCase().includes('invest') ||
              r.name.toLowerCase().includes('ativo') ||
              r.name.toLowerCase().includes('carteira')
          );
          const investmentReserveId = investmentReserve?.id;

          const valResgatesInv = (reserveTransactions || [])
            .filter((rt) => {
              const isMatch = investmentReserveId
                ? rt.reserve_id === investmentReserveId
                : rt.description?.toLowerCase().includes('invest') || rt.description?.toLowerCase().includes('ativo');
              const isAssetPurchase = rt.linked_investment_id || rt.description?.toLowerCase().includes('compra');
              const rtDateStr = (rt.payment_date || rt.date || '').split('T')[0];
              return isMatch && rt.type === 'utilizacao' && !isAssetPurchase && !isTransferToCashReserveTx(rt) && rtDateStr.startsWith(monthStr);
            })
            .reduce((sum, rt) => sum + Number(rt.amount), 0);

          const valPessoal = Math.max(0, (totals.perExp || 0) - valResgatesInv);
          return Number((valOperacional + valPessoal).toFixed(2));
        }
        case 'operacional_puro':
          return Number((totals.opExpPuro || 0).toFixed(2));
        case 'lucro_liquido':
          return Number((totals.net + totals.reserveAporte + (totals.rendimentosReserva || 0)).toFixed(2));
        case 'balanco_caixa':
          return Number((totals.net || 0).toFixed(2));
        case 'gasto_pessoal':
          return Number((totals.perExp || 0).toFixed(2));
        case 'km_rodado':
          return Math.round(totals.km || 0);
        case 'combustivel': {
          const actualFuel = mTxs
            .filter(
              (t) =>
                t.type === 'expense' &&
                ((t.category || '').toLowerCase().trim() === 'combustível' ||
                  (t.category || '').toLowerCase().trim() === 'combustivel')
            )
            .reduce((acc, t) => acc + Number(t.amount), 0);
          return Number(actualFuel.toFixed(2));
        }
        default:
          return 0;
      }
    },
    [calcTotals, settings, reserves, reserveTransactions]
  );

  const allRecordedMonths = useMemo(() => {
    const monthsSet = new Set<string>();
    (chartTransactionsAdjusted || []).forEach((t) => {
      const m = (t as any)._monthStr;
      if (m && m.length === 7) monthsSet.add(m);
    });
    (reserveTransactions || []).forEach((rt) => {
      const d = (rt.payment_date || rt.date || '').split('T')[0];
      if (d && d.length >= 7) monthsSet.add(d.substring(0, 7));
    });
    return Array.from(monthsSet).sort((a, b) => b.localeCompare(a));
  }, [chartTransactionsAdjusted, reserveTransactions]);

  const currentPeriodMonths = useMemo(() => {
    if (globalPeriod === 'all') return allRecordedMonths;
    const set = new Set<string>();
    (currentPeriodTx || []).forEach((t) => {
      const m = (t as any)._monthStr;
      if (m && m.length === 7) set.add(m);
    });
    const sorted = Array.from(set).sort((a, b) => b.localeCompare(a));
    return sorted.length > 0 ? sorted : allRecordedMonths;
  }, [globalPeriod, currentPeriodTx, allRecordedMonths]);

  const formatMonthTitle = useCallback((monthStr: string) => {
    try {
      const [year, month] = monthStr.split('-');
      const date = new Date(Number(year), Number(month) - 1, 1);
      const name = format(date, 'MMMM', { locale: ptBR });
      return `${name.charAt(0).toUpperCase() + name.slice(1)}/${year}`;
    } catch {
      return monthStr;
    }
  }, []);

  const formatMonthShort = useCallback((monthStr: string) => {
    try {
      const [year, month] = monthStr.split('-');
      const date = new Date(Number(year), Number(month) - 1, 1);
      const name = format(date, 'MMM', { locale: ptBR });
      return `${name.charAt(0).toUpperCase() + name.slice(1)}/${year.slice(2)}`;
    } catch {
      return monthStr;
    }
  }, []);

  const allIndicatorHistoryData = useMemo((): MonthHistoryItem[] => {
    if (!selectedIndicator) return [];
    const currentMonthStr = format(new Date(), 'yyyy-MM');
    const chronologicalMonths = [...allRecordedMonths].reverse();
    const chronologicalResults: MonthHistoryItem[] = [];

    chronologicalMonths.forEach((mStr) => {
      const mTxs = (chartTransactionsAdjusted || []).filter((t) => (t as any)._monthStr === mStr);
      const val = getIndicatorMonthValue(selectedIndicator, mStr, mTxs);
      if (mStr > currentMonthStr && val === 0) return;

      let changePct: number | null = null;
      if (chronologicalResults.length > 0) {
        const prevVal = chronologicalResults[chronologicalResults.length - 1].value;
        if (prevVal !== 0) changePct = ((val - prevVal) / Math.abs(prevVal)) * 100;
        else if (val > 0) changePct = 100;
      }

      const unit = selectedIndicator === 'km_rodado' ? 'km' : 'currency';
      chronologicalResults.push({
        monthStr: mStr,
        label: formatMonthTitle(mStr),
        shortLabel: formatMonthShort(mStr),
        value: val,
        formattedValue: formatIndicatorValue(val, unit, false),
        changePct,
        txCount: mTxs.length,
      });
    });

    return [...chronologicalResults].reverse();
  }, [selectedIndicator, allRecordedMonths, chartTransactionsAdjusted, getIndicatorMonthValue, formatMonthTitle, formatMonthShort]);

  const filteredIndicatorHistoryData = useMemo((): MonthHistoryItem[] => {
    if (!selectedIndicator) return [];
    const set = new Set(currentPeriodMonths);
    const currentMonthStr = format(new Date(), 'yyyy-MM');
    return allIndicatorHistoryData.filter((item) => {
      if (!set.has(item.monthStr)) return false;
      if (item.monthStr > currentMonthStr && item.value === 0) return false;
      return true;
    });
  }, [selectedIndicator, currentPeriodMonths, allIndicatorHistoryData]);

  const totalInReserves = useMemo(() => (reserves || []).reduce((sum, r) => sum + (r.saldo_atual || 0), 0), [reserves]);

  const totalDepositedInReservesPeriod = useMemo(() => {
    return (reserveTransactions || [])
      .filter((rt) => {
        if (rt.type !== 'aporte' || rt.payment_status === 'pending' || isNonCashReserveAporte(rt)) return false;
        if (globalPeriod === 'all') return true;
        const ts = parseLocalDate(rt.payment_date || rt.date).getTime();
        return ts >= currentStartTime && ts <= currentEndTime;
      })
      .reduce((sum, rt) => sum + Number(rt.amount), 0);
  }, [reserveTransactions, globalPeriod, currentStartTime, currentEndTime]);

  const totalRendimentosInReservesPeriod = useMemo(() => {
    return (reserveTransactions || [])
      .filter((rt) => {
        if (rt.type !== 'rendimento' || rt.payment_status === 'pending') return false;
        if (globalPeriod === 'all') return true;
        const ts = parseLocalDate(rt.payment_date || rt.date).getTime();
        return ts >= currentStartTime && ts <= currentEndTime;
      })
      .reduce((sum, rt) => sum + Number(rt.amount), 0);
  }, [reserveTransactions, globalPeriod, currentStartTime, currentEndTime]);

  const totalUtilizadosInReservesPeriod = useMemo(() => {
    return (reserveTransactions || [])
      .filter((rt) => {
        if (
          rt.type !== 'utilizacao' ||
          rt.payment_status === 'pending' ||
          isAssetPurchaseReserveTx(rt) ||
          isTransferToCashReserveTx(rt)
        ) {
          return false;
        }
        if (globalPeriod === 'all') return true;
        const ts = parseLocalDate(rt.payment_date || rt.date).getTime();
        return ts >= currentStartTime && ts <= currentEndTime;
      })
      .reduce((sum, rt) => sum + Number(rt.amount), 0);
  }, [reserveTransactions, globalPeriod, currentStartTime, currentEndTime]);

  const totalTransferToCashInReservesPeriod = useMemo(() => {
    return (reserveTransactions || [])
      .filter((rt) => {
        if (
          rt.type !== 'utilizacao' ||
          rt.payment_status === 'pending' ||
          isAssetPurchaseReserveTx(rt) ||
          !isTransferToCashReserveTx(rt)
        ) {
          return false;
        }
        if (globalPeriod === 'all') return true;
        const ts = parseLocalDate(rt.payment_date || rt.date).getTime();
        return ts >= currentStartTime && ts <= currentEndTime;
      })
      .reduce((sum, rt) => sum + Number(rt.amount), 0);
  }, [reserveTransactions, globalPeriod, currentStartTime, currentEndTime]);

  const pastTotalUtilizadosInReservesPeriod = useMemo(() => {
    if (globalPeriod === 'all') return 0;
    return (reserveTransactions || [])
      .filter((rt) => {
        if (
          rt.type !== 'utilizacao' ||
          rt.payment_status === 'pending' ||
          isAssetPurchaseReserveTx(rt) ||
          isTransferToCashReserveTx(rt)
        ) {
          return false;
        }
        const ts = parseLocalDate(rt.payment_date || rt.date).getTime();
        return ts >= pastStartTime && ts <= pastEndTime;
      })
      .reduce((sum, rt) => sum + Number(rt.amount), 0);
  }, [reserveTransactions, globalPeriod, pastStartTime, pastEndTime]);

  const unlinkedReserveAssetPurchasesCurrent = useMemo(() => {
    return (reserveTransactions || [])
      .filter((rt) => {
        if (rt.type !== 'utilizacao' || rt.payment_status === 'pending' || rt.linked_investment_id || !isAssetPurchaseReserveTx(rt)) {
          return false;
        }
        if (globalPeriod === 'all') return true;
        const ts = parseLocalDate(rt.payment_date || rt.date).getTime();
        return ts >= currentStartTime && ts <= currentEndTime;
      })
      .reduce((sum, rt) => sum + Number(rt.amount), 0);
  }, [reserveTransactions, globalPeriod, currentStartTime, currentEndTime]);

  const totalInvestedInPeriodCurrent = useMemo(
    () => (currentPeriodInvBuys || 0) + unlinkedReserveAssetPurchasesCurrent,
    [currentPeriodInvBuys, unlinkedReserveAssetPurchasesCurrent]
  );

  const unlinkedReserveAssetPurchasesPast = useMemo(() => {
    if (globalPeriod === 'all') return 0;
    return (reserveTransactions || [])
      .filter((rt) => {
        if (rt.type !== 'utilizacao' || rt.payment_status === 'pending' || rt.linked_investment_id || !isAssetPurchaseReserveTx(rt)) {
          return false;
        }
        const ts = parseLocalDate(rt.payment_date || rt.date).getTime();
        return ts >= pastStartTime && ts <= pastEndTime;
      })
      .reduce((sum, rt) => sum + Number(rt.amount), 0);
  }, [reserveTransactions, globalPeriod, pastStartTime, pastEndTime]);

  const pastPeriodInvBuysTotal = useMemo(() => {
    const buys = pastPeriodInvTx.filter((t) => t.operation === 'buy').reduce((acc, t) => acc + getInvestmentTransactionNetAmount(t), 0);
    return buys + unlinkedReserveAssetPurchasesPast;
  }, [pastPeriodInvTx, unlinkedReserveAssetPurchasesPast]);

  const reserveMovimentacaoPeriod = useMemo(
    () =>
      totalDepositedInReservesPeriod +
      totalRendimentosInReservesPeriod -
      totalUtilizadosInReservesPeriod -
      totalTransferToCashInReservesPeriod,
    [
      totalDepositedInReservesPeriod,
      totalRendimentosInReservesPeriod,
      totalUtilizadosInReservesPeriod,
      totalTransferToCashInReservesPeriod,
    ]
  );

  const sortedReservesByLastTransaction = useMemo(() => {
    if (!reserves) return [];
    const latestTxMap: Record<string, (typeof reserveTransactions)[number]> = {};
    (reserveTransactions || []).forEach((rt) => {
      const currentLatest = latestTxMap[rt.reserve_id];
      if (!currentLatest || compareByDateTimeDesc(rt, currentLatest) < 0) {
        latestTxMap[rt.reserve_id] = rt;
      }
    });
    return [...reserves].sort((a, b) => {
      const txA = latestTxMap[a.id];
      const txB = latestTxMap[b.id];
      if (txA && txB) {
        const cmp = compareByDateTimeDesc(txA, txB);
        if (cmp !== 0) return cmp;
      } else if (txA) return -1;
      else if (txB) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [reserves, reserveTransactions]);

  const totalInvestmentEquity = useMemo(() => {
    const posMap: Record<string, number> = {};
    (investmentTransactions || []).forEach((tx) => {
      if ((tx as any).payment_status === 'pending') return;
      const q = Number(tx.quantity);
      if (tx.operation === 'buy') posMap[tx.ticker] = (posMap[tx.ticker] || 0) + q;
      else posMap[tx.ticker] = (posMap[tx.ticker] || 0) - q;
    });

    return Object.entries(posMap).reduce((acc, [ticker, quantity]) => {
      if (quantity <= 0) return acc;
      const price = quotes[ticker] || 0;
      if (price > 0) return acc + price * quantity;
      const lastTx = (investmentTransactions || [])
        .filter((t) => t.ticker === ticker && (t as any).payment_status !== 'pending')
        .sort(compareByDateTimeDesc)[0];
      const fallbackPrice = lastTx ? Number(lastTx.price) : 0;
      return acc + fallbackPrice * quantity;
    }, 0);
  }, [investmentTransactions, quotes]);

  const allTimeTotalsRaw = useMemo(() => {
    let rawNet = 0;
    transactions.forEach((t) => {
      if (t.payment_status === 'pending') return;
      const amount = Number(t.amount);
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

    investmentTransactions.forEach((tx) => {
      if (tx.reserve_id || (tx as any).payment_status === 'pending') return;
      const amount = getInvestmentTransactionNetAmount(tx);
      if (tx.operation === 'buy') rawNet -= amount;
      else rawNet += amount;
    });

    (reserveTransactions || []).forEach((rt) => {
      if (rt.payment_status === 'pending') return;
      if (rt.type === 'rendimento') {
        rawNet += Number(rt.amount);
      } else if (rt.type === 'utilizacao') {
        const cat = (rt.category || '').toLowerCase().trim();
        const isPureResgateToCash =
          !rt.linked_investment_id &&
          (isTransferToCashReserveTx(rt) || !cat || cat === 'resgate' || cat === 'resgate reserva' || cat === 'resgate de reserva' || cat === 'outros');
        if (!isPureResgateToCash) rawNet -= Number(rt.amount);
      } else if (rt.type === 'aporte') {
        if (isInvestmentSaleReserveAporte(rt)) rawNet += Number(rt.amount);
      }
    });
    return rawNet;
  }, [transactions, reserveTransactions, investmentTransactions]);

  const caixaMaisReservas = (settings?.initial_balance || 0) + allTimeTotalsRaw;
  const bancaLivre = caixaMaisReservas - totalInReserves;
  const totalPatrimony = bancaLivre + totalInReserves + totalInvestmentEquity;

  const weeklyGoalStats = useMemo(() => {
    const today = new Date();
    const startOfW = startOfWeek(today, { weekStartsOn: 1 });
    const endOfW = endOfWeek(today, { weekStartsOn: 1 });
    const startOfLastW = subWeeks(startOfW, 1);
    const endOfLastW = subWeeks(endOfW, 1);

    const weeklyTxs = (chartTransactionsAdjusted || []).filter((t) =>
      isWithinInterval(parseLocalDate((t as any)._dateStr || t.date), { start: startOfW, end: endOfW })
    );
    const lastWeeklyTxs = (chartTransactionsAdjusted || []).filter((t) =>
      isWithinInterval(parseLocalDate((t as any)._dateStr || t.date), { start: startOfLastW, end: endOfLastW })
    );

    const todayStr = format(today, 'yyyy-MM-dd');
    const todayTxs = weeklyTxs.filter((t) => ((t as any)._dateStr || t.date.split('T')[0]) === todayStr);
    const todayTotals = calcTotals(todayTxs);
    const todayIncome = todayTotals.income + (todayTotals.rendimentosReserva || 0);
    const todayNet = todayTotals.net + todayTotals.reserveAporte + (todayTotals.rendimentosReserva || 0);
    const daysRemainingInclusive = Math.max(1, differenceInCalendarDays(startOfDay(endOfW), startOfDay(today)) + 1);

    const weeklyTotals = calcTotals(weeklyTxs);
    const lastWeeklyTotals = calcTotals(lastWeeklyTxs);

    const goal = settings?.weekly_goal || 0;
    const netGoal = settings?.weekly_net_goal || 0;

    const lastWeekStartStr = format(startOfLastW, 'yyyy-MM-dd');
    const resolvedLast = resolveDashboardWeeklyGoalForWeek(settings?.user_id, lastWeekStartStr, goal, netGoal);
    const lastGoal = resolvedLast.grossGoal;
    const lastNetGoal = resolvedLast.netGoal;

    const weeklyNet = weeklyTotals.net + weeklyTotals.reserveAporte + (weeklyTotals.rendimentosReserva || 0);
    const lastWeeklyNet = lastWeeklyTotals.net + lastWeeklyTotals.reserveAporte + (lastWeeklyTotals.rendimentosReserva || 0);
    const weeklyIncomeTotal = weeklyTotals.income + (weeklyTotals.rendimentosReserva || 0);
    const lastWeeklyIncomeTotal = lastWeeklyTotals.income + (lastWeeklyTotals.rendimentosReserva || 0);

    const progress = goal > 0 ? (weeklyIncomeTotal / goal) * 100 : 0;
    const lastProgress = lastGoal > 0 ? (lastWeeklyIncomeTotal / lastGoal) * 100 : 0;
    const netProgress = netGoal > 0 ? (weeklyNet / netGoal) * 100 : 0;
    const lastNetProgress = lastNetGoal > 0 ? (lastWeeklyNet / lastNetGoal) * 100 : 0;

    const remainingGross = Math.max(0, goal - weeklyIncomeTotal);
    const remainingNet = Math.max(0, netGoal - weeklyNet);

    // Build history for the last 8 previous weeks
    const history: Array<{
      weekStartStr: string;
      weekEndStr: string;
      rangeLabel: string;
      relativeLabel: string;
      income: number;
      net: number;
      grossGoal: number;
      netGoal: number;
      grossProgressPct: number;
      netProgressPct: number;
      grossCompleted: boolean;
      netCompleted: boolean;
      grossDiff: number;
      netDiff: number;
      hasActivity: boolean;
    }> = [];

    let evaluatedGrossWeeks = 0;
    let hitGrossWeeks = 0;
    let evaluatedNetWeeks = 0;
    let hitNetWeeks = 0;

    for (let i = 1; i <= 8; i++) {
      const wStart = subWeeks(startOfW, i);
      const wEnd = subWeeks(endOfW, i);
      const wStartStr = format(wStart, 'yyyy-MM-dd');
      const wEndStr = format(wEnd, 'yyyy-MM-dd');
      const rangeLabel = `${format(wStart, 'dd/MM')} – ${format(wEnd, 'dd/MM')}`;

      const wTxs = (chartTransactionsAdjusted || []).filter((t) =>
        isWithinInterval(parseLocalDate((t as any)._dateStr || t.date), { start: wStart, end: wEnd })
      );
      const wTotals = calcTotals(wTxs);
      const wIncome = Math.round((wTotals.income + (wTotals.rendimentosReserva || 0)) * 100) / 100;
      const wNet = Math.round((wTotals.net + wTotals.reserveAporte + (wTotals.rendimentosReserva || 0)) * 100) / 100;

      const resolvedW = resolveDashboardWeeklyGoalForWeek(settings?.user_id, wStartStr, goal, netGoal);
      const wGrossGoal = resolvedW.grossGoal;
      const wNetGoal = resolvedW.netGoal;

      const hasActivity = wTxs.length > 0 || wIncome !== 0 || wNet !== 0;
      const gPct = wGrossGoal > 0 ? (wIncome / wGrossGoal) * 100 : 0;
      const nPct = wNetGoal > 0 ? (wNet / wNetGoal) * 100 : 0;
      const gHit = wGrossGoal > 0 && wIncome >= wGrossGoal;
      const nHit = wNetGoal > 0 && wNet >= wNetGoal;

      if (hasActivity && wGrossGoal > 0) {
        evaluatedGrossWeeks += 1;
        if (gHit) hitGrossWeeks += 1;
      }
      if (hasActivity && wNetGoal > 0) {
        evaluatedNetWeeks += 1;
        if (nHit) hitNetWeeks += 1;
      }

      history.push({
        weekStartStr: wStartStr,
        weekEndStr: wEndStr,
        rangeLabel,
        relativeLabel: i === 1 ? 'Semana passada' : `Há ${i} semanas`,
        income: wIncome,
        net: wNet,
        grossGoal: wGrossGoal,
        netGoal: wNetGoal,
        grossProgressPct: gPct,
        netProgressPct: nPct,
        grossCompleted: gHit,
        netCompleted: nHit,
        grossDiff: Math.round((wIncome - wGrossGoal) * 100) / 100,
        netDiff: Math.round((wNet - wNetGoal) * 100) / 100,
        hasActivity,
      });
    }

    return {
      income: weeklyIncomeTotal,
      lastIncome: lastWeeklyIncomeTotal,
      net: weeklyNet,
      lastNet: lastWeeklyNet,
      todayIncome,
      todayNet,
      daysRemainingInclusive,
      neededDailyGross: remainingGross > 0 ? remainingGross / daysRemainingInclusive : 0,
      neededDailyNet: remainingNet > 0 ? remainingNet / daysRemainingInclusive : 0,
      goal,
      netGoal,
      lastGoal,
      lastNetGoal,
      currentWeekRangeLabel: `${format(startOfW, 'dd/MM')} – ${format(endOfW, 'dd/MM')}`,
      lastWeekRangeLabel: `${format(startOfLastW, 'dd/MM')} – ${format(endOfLastW, 'dd/MM')}`,
      progress: Math.min(progress, 100),
      lastProgress: Math.min(lastProgress, 100),
      netProgress: Math.min(netProgress, 100),
      lastNetProgress: Math.min(lastNetProgress, 100),
      isCompleted: progress >= 100,
      lastIsCompleted: lastProgress >= 100,
      isNetCompleted: netProgress >= 100,
      lastIsNetCompleted: lastNetProgress >= 100,
      evolution:
        lastWeeklyIncomeTotal > 0
          ? ((weeklyIncomeTotal - lastWeeklyIncomeTotal) / lastWeeklyIncomeTotal) * 100
          : weeklyIncomeTotal > 0
          ? 100
          : 0,
      netEvolution:
        lastWeeklyNet !== 0
          ? ((weeklyNet - lastWeeklyNet) / Math.abs(lastWeeklyNet)) * 100
          : weeklyNet > 0
          ? 100
          : 0,
      history,
      historySummary: {
        evaluatedGrossWeeks,
        hitGrossWeeks,
        evaluatedNetWeeks,
        hitNetWeeks,
      },
    };
  }, [chartTransactionsAdjusted, calcTotals, settings?.weekly_goal, settings?.weekly_net_goal, settings?.user_id]);

  const urgentBillsAlert = useMemo(() => {
    const todayStr = getTodayLocalDateStr();
    const limitStr = format(addDays(new Date(), 3), 'yyyy-MM-dd');
    let overdueCount = 0;
    let overdueAmount = 0;
    let dueSoonCount = 0;
    let dueSoonAmount = 0;

    (transactions || []).forEach((t) => {
      if (t.type !== 'expense' || t.payment_status !== 'pending') return;
      if (
        t.category === 'Aporte Reserva' ||
        t.category === 'Resgate Reserva' ||
        t.category === 'Resgate de Reserva' ||
        isTransferToCashReserveTx(t)
      ) {
        return;
      }
      const d = ((t as any).due_date || t.date || '').split('T')[0];
      if (!d) return;
      const amt = Number(t.amount) || 0;
      if (d < todayStr) {
        overdueCount++;
        overdueAmount += amt;
      } else if (d >= todayStr && d <= limitStr) {
        dueSoonCount++;
        dueSoonAmount += amt;
      }
    });

    (reserveTransactions || []).forEach((rt) => {
      if (rt.type !== 'utilizacao' || rt.payment_status !== 'pending' || isTransferToCashReserveTx(rt)) return;
      const d = (rt.due_date || rt.date || '').split('T')[0];
      if (!d) return;
      const amt = Number(rt.amount) || 0;
      if (d < todayStr) {
        overdueCount++;
        overdueAmount += amt;
      } else if (d >= todayStr && d <= limitStr) {
        dueSoonCount++;
        dueSoonAmount += amt;
      }
    });

    return {
      overdueCount,
      overdueAmount,
      dueSoonCount,
      dueSoonAmount,
      totalCount: overdueCount + dueSoonCount,
      totalAmount: overdueAmount + dueSoonAmount,
    };
  }, [transactions, reserveTransactions]);

  const currentMonthExpenseByCategory = useMemo(() => {
    const currMonth = format(new Date(), 'yyyy-MM');
    const map: Record<string, number> = {};

    (transactions || []).forEach((t) => {
      if (t.type !== 'expense' || t.payment_status === 'pending') return;
      if (
        t.category === 'Aporte Reserva' ||
        t.category === 'Resgate Reserva' ||
        t.category === 'Resgate de Reserva' ||
        isTransferToCashReserveTx(t)
      ) {
        return;
      }
      const d = (t.payment_date || t.date || '').split('T')[0];
      if (!d.startsWith(currMonth)) return;
      const cat = t.category || 'Outros';
      map[cat] = (map[cat] || 0) + (Number(t.amount) || 0);
    });

    (reserveTransactions || []).forEach((rt) => {
      if (
        rt.type !== 'utilizacao' ||
        rt.payment_status === 'pending' ||
        isAssetPurchaseReserveTx(rt) ||
        isTransferToCashReserveTx(rt)
      ) {
        return;
      }
      const catNorm = (rt.category || '').toLowerCase().trim();
      if (!rt.linked_investment_id && (!catNorm || catNorm === 'resgate' || catNorm === 'resgate reserva' || catNorm === 'resgate de reserva' || catNorm === 'outros')) {
        return;
      }
      const d = (rt.payment_date || rt.date || '').split('T')[0];
      if (!d.startsWith(currMonth)) return;
      const cat = rt.category || 'Outros';
      map[cat] = (map[cat] || 0) + (Number(rt.amount) || 0);
    });

    return map;
  }, [transactions, reserveTransactions]);

  const expenseWindowTotals = useMemo(
    () =>
      computeExpenseWindowTotals(
        transactions,
        reserveTransactions,
        resolveBudgetWindowOptionsForPeriod(globalPeriod, customDateRange, {
          includeIgnored: showIgnoredInCharts,
          reserves,
        })
      ),
    [transactions, reserveTransactions, globalPeriod, customDateRange, showIgnoredInCharts, reserves]
  );

  const allEditableExpenseCategories = useMemo(() => {
    const set = new Set<string>([
      ...(settings?.operational_expense_categories || ['Combustível', 'Pedágio', 'Manutenção']),
      ...(settings?.personal_expense_categories || [
        'Alimentação',
        'Plano de Internet',
        'Equipamento',
        'Moradia',
        'Lazer',
        'Saúde',
        'Transporte Pessoal',
        'Outras Despesas',
      ]),
      ...Object.keys(currentMonthExpenseByCategory),
      ...Object.keys(expenseBudgets).filter((k) => k !== '__ALL__'),
    ]);
    set.delete('Aporte Reserva');
    set.delete('Compra de Investimentos');
    return Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [settings?.operational_expense_categories, settings?.personal_expense_categories, currentMonthExpenseByCategory, expenseBudgets]);

  const reconcilableIncomeCategories = useMemo(() => {
    const defaults = settings?.income_categories || [
      'Pizzaria',
      'Frete do Dia',
      'iFood',
      'Uber',
      '99Moto',
      'Particular',
      'Gorjeta',
    ];
    const fromTxs = new Set<string>();
    (transactions || []).forEach((t) => {
      if (t.type === 'income' && t.category && t.category !== 'Resgate Reserva' && t.category !== 'Resgate de Reserva') {
        fromTxs.add(t.category);
      }
    });
    return Array.from(new Set([...defaults, ...Array.from(fromTxs)]));
  }, [settings?.income_categories, transactions]);

  const getTrend = useCallback(
    (curr: number, prev: number) => {
      if (globalPeriod === 'all') return null;
      if (prev === 0) return curr > 0 ? 100 : 0;
      return ((curr - prev) / Math.abs(prev)) * 100;
    },
    [globalPeriod]
  );

  const summary = useMemo(() => {
    const currentOpPuro = current.opExpPuro;
    const pastOpPuro = past.opExpPuro;
    const currentNetPatrimony = current.net + current.reserveAporte + (current.rendimentosReserva || 0);
    const pastNetPatrimony = past.net + past.reserveAporte + (past.rendimentosReserva || 0);
    const currentNetOpProfit = current.income - currentOpPuro;
    const pastNetOpProfit = past.income - pastOpPuro;

    return {
      totalIncome: current.income,
      totalExpense: current.expense,
      netProfit: current.net,
      netProfitPatrimony: currentNetPatrimony,
      netOperatingProfit: currentNetOpProfit,
      opExpense: current.opExp,
      opExpensePuro: currentOpPuro,
      opExpReserve: current.opExpReserve,
      reserveAporte: current.reserveAporte,
      rawReserveAporte: current.rawReserveAporte,
      reserveSpending: current.reserveSpending,
      perExpense: current.perExp,
      perExpReserve: current.perExpReserve,
      totalCompraInvestimento: current.totalCompraInvestimento || 0,
      totalVendaInvestimento: current.totalVendaInvestimento || 0,
      rendimentosReserva: current.rendimentosReserva || 0,
      fuelExpense: current.fuelExpense || 0,
      fuelReserve: current.fuelReserve || 0,
      tollExpense: current.tollExpense || 0,
      fuelAndTollExpense: current.fuelAndTollExpense || 0,
      maintenanceExpense: current.maintenanceExpense || 0,
      km: current.km,
      incomeTrend: getTrend(current.income, past.income),
      expenseTrend: getTrend(current.expense, past.expense),
      profitTrend: getTrend(current.net, past.net),
      netPatrimonyTrend: getTrend(currentNetPatrimony, pastNetPatrimony),
      netOperatingProfitTrend: getTrend(currentNetOpProfit, pastNetOpProfit),
      opTrend: getTrend(current.opExp, past.opExp),
      opPuroTrend: getTrend(currentOpPuro, pastOpPuro),
      reserveAporteTrend: getTrend(current.reserveAporte, past.reserveAporte),
      rawReserveAporteTrend: getTrend(current.rawReserveAporte, past.rawReserveAporte),
      reserveSpendingTrend: getTrend(current.reserveSpending, past.reserveSpending),
      perTrend: getTrend(current.perExp, past.perExp),
      kmTrend: getTrend(current.km, past.km),
    };
  }, [current, past, getTrend]);

  const analyticsMargins = useMemo(() => {
    const income = (summary.totalIncome || 0) + (summary.rendimentosReserva || 0);
    const opPuro = summary.opExpensePuro || 0;
    const per = Math.max(0, summary.perExpense || 0);
    const totalExp = opPuro + per;

    const opToPerRatio = per > 0 ? (opPuro / per) * 100 : 0;
    const opToTotalRatio = totalExp > 0 ? (opPuro / totalExp) * 100 : 0;
    const opMargin = income > 0 ? ((income - opPuro) / income) * 100 : opPuro > 0 ? -100 : 100;
    const perMargin = income > 0 ? ((income - per) / income) * 100 : per > 0 ? -100 : 100;
    const totalMargin = income > 0 ? ((income - totalExp) / income) * 100 : totalExp > 0 ? -100 : 100;

    return {
      opToPerRatio,
      opToTotalRatio,
      opMargin,
      perMargin,
      totalMargin,
      income,
      opPuro,
      per,
      totalExp,
    };
  }, [summary]);

  const txsByDate = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    currentPeriodTx.forEach((t) => {
      const dateStr = (t as any)._dateStr || t.date.split('T')[0];
      if (!groups[dateStr]) groups[dateStr] = [];
      groups[dateStr].push(t);
    });
    return groups;
  }, [currentPeriodTx]);

  const pastTxsByDate = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    pastPeriodTx.forEach((t) => {
      const dateStr = (t as any)._dateStr || t.date.split('T')[0];
      if (!groups[dateStr]) groups[dateStr] = [];
      groups[dateStr].push(t);
    });
    return groups;
  }, [pastPeriodTx]);

  const allTxsByDate = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    (chartTransactionsAdjusted || []).forEach((t) => {
      const dateStr = (t as any)._dateStr || t.date.split('T')[0];
      if (!groups[dateStr]) groups[dateStr] = [];
      groups[dateStr].push(t);
    });
    return groups;
  }, [chartTransactionsAdjusted]);

  const allTxsByDateRaw = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    (allTransactionsAdjusted || []).forEach((t) => {
      const dateStr = (t as any)._dateStr || t.date.split('T')[0];
      if (!groups[dateStr]) groups[dateStr] = [];
      groups[dateStr].push(t);
    });
    return groups;
  }, [allTransactionsAdjusted]);

  const dayList = useMemo(() => {
    let list: Date[] = [];
    try {
      if (chartStart <= chartEnd) list = eachDayOfInterval({ start: chartStart, end: chartEnd });
    } catch (err) {
      console.error('Erro ao calcular os dias dos gráficos:', err);
    }
    if (list.length > 366) list = list.slice(list.length - 366);
    return list;
  }, [chartStart, chartEnd]);

  const pastMonthsStats = useMemo(() => {
    const currentMonthStr = format(new Date(), 'yyyy-MM');
    const pastMonthMap: Record<string, Transaction[]> = {};

    (chartTransactionsAdjusted || []).forEach((t) => {
      const dateStr = (t as any)._dateStr || t.date.split('T')[0];
      const monthStr = dateStr.substring(0, 7);
      if (monthStr < currentMonthStr) {
        if (!pastMonthMap[monthStr]) pastMonthMap[monthStr] = [];
        pastMonthMap[monthStr].push(t);
      }
    });

    const pastMonths = Object.keys(pastMonthMap);
    if (pastMonths.length === 0) {
      return {
        hasPastData: false,
        avgMonthlyPersonal: 0,
        avgMonthlyOpExp: 0,
        avgMonthlyTotal: 0,
        avgMonthlyIncome: 0,
        monthsCount: 0,
      };
    }

    let totalPersonal = 0;
    let totalOpExp = 0;
    let totalIncome = 0;
    let validMonthsCount = 0;

    pastMonths.forEach((mStr) => {
      const txs = pastMonthMap[mStr];
      const totals = calcTotals(txs);
      const inc = totals.income + (totals.rendimentosReserva || 0);
      const per = totals.perExp || 0;
      const op = totals.opExpPuro || 0;
      if (inc > 0 || per > 0 || op > 0) {
        totalPersonal += per;
        totalOpExp += op;
        totalIncome += inc;
        validMonthsCount++;
      }
    });

    const count = validMonthsCount > 0 ? validMonthsCount : 1;
    const avgMonthlyPersonal = totalPersonal / count;
    const avgMonthlyOpExp = totalOpExp / count;
    const avgMonthlyTotal = avgMonthlyPersonal + avgMonthlyOpExp;
    const avgMonthlyIncome = totalIncome / count;

    return {
      hasPastData: validMonthsCount > 0,
      avgMonthlyPersonal,
      avgMonthlyOpExp,
      avgMonthlyTotal,
      avgMonthlyIncome,
      monthsCount: validMonthsCount,
    };
  }, [chartTransactionsAdjusted, calcTotals]);

  const fundamentalIndexes = useMemo(() => {
    const kmTotal = summary.km || 0;
    const fatTotal = (summary.totalIncome || 0) + (summary.rendimentosReserva || 0);
    const opPuro = summary.opExpensePuro || 0;
    const fuelExpense = summary.fuelExpense || 0;
    const tollExpense = summary.tollExpense || 0;
    const fuelAndToll = fuelExpense + tollExpense;
    const outrasOpExpense = Math.max(0, opPuro - fuelAndToll);
    const despesaPessoal = Math.max(0, summary.perExpense || 0);
    const despesaTotal = opPuro + despesaPessoal;
    const lucroLiquido = summary.netProfitPatrimony !== undefined ? summary.netProfitPatrimony : summary.netProfit || 0;
    const lucroOperacional = fatTotal - opPuro;
    const reservasGuarda = totalInReserves || 0;

    const margemLiquida = fatTotal > 0 ? (lucroLiquido / fatTotal) * 100 : 0;
    const margemOperacional = fatTotal > 0 ? (lucroOperacional / fatTotal) * 100 : 0;
    const rpk = kmTotal > 0 ? fatTotal / kmTotal : 0;
    const cpk = kmTotal > 0 ? opPuro / kmTotal : 0;
    const lpk = kmTotal > 0 ? lucroLiquido / kmTotal : 0;
    const lopk = kmTotal > 0 ? lucroOperacional / kmTotal : 0;
    const cpkCombustivel = kmTotal > 0 ? fuelAndToll / kmTotal : 0;
    const cpkManutencao = kmTotal > 0 ? outrasOpExpense / kmTotal : 0;
    const moe = opPuro > 0 ? fatTotal / opPuro : 0;
    const coberturaReservaOp = opPuro > 0 ? reservasGuarda / opPuro : reservasGuarda > 0 ? 99 : 0;

    const fuelRatio = fatTotal > 0 ? (fuelAndToll / fatTotal) * 100 : 0;
    const maintenanceRatio = fatTotal > 0 ? (outrasOpExpense / fatTotal) * 100 : 0;
    const personalRatio = fatTotal > 0 ? (despesaPessoal / fatTotal) * 100 : 0;
    const personalMargin = fatTotal > 0 ? ((fatTotal - despesaPessoal) / fatTotal) * 100 : 100;
    const opRatio = fatTotal > 0 ? (opPuro / fatTotal) * 100 : 0;

    let activeDaysCount = 0;
    (dayList || []).forEach((d) => {
      const dStr = format(d, 'yyyy-MM-dd');
      const dTxs = txsByDate[dStr] || [];
      const hasAct = dTxs.some(
        (t) => t.type === 'income' || (t.category && settings?.categories_with_km?.includes(t.category)) || Number(t.amount) > 0
      );
      if (hasAct) activeDaysCount++;
    });

    const maintReserve = (reserves || []).find((r) => r.name.toLowerCase().includes('manut') || r.regra_tipo === 'km');
    const maintReserveBalance = maintReserve?.saldo_atual || 0;
    const maintRuleCostKm = maintReserve?.regra_valor || 0.15;
    const kmCobertosManutencao = maintRuleCostKm > 0 ? Math.floor(maintReserveBalance / maintRuleCostKm) : 0;

    const periodDays = Math.max(1, (dayList || []).length);
    const periodRatio = periodDays / 30;
    const historicalPersonalTarget = pastMonthsStats.hasPastData ? pastMonthsStats.avgMonthlyPersonal * periodRatio : despesaPessoal;
    const historicalOpExpTarget = pastMonthsStats.hasPastData ? pastMonthsStats.avgMonthlyOpExp * periodRatio : opPuro;
    const historicalTotalTarget =
      pastMonthsStats.hasPastData && pastMonthsStats.avgMonthlyTotal > 0
        ? pastMonthsStats.avgMonthlyTotal * periodRatio
        : despesaPessoal + opPuro;
    const fatBreakeven = Math.max(despesaTotal, historicalTotalTarget);
    const mcoKm = rpk - cpk;
    const kmBreakevenTotal = mcoKm > 0 ? fatBreakeven / (rpk > 0 ? rpk : 1.5) : 0;
    const breakevenProgress = fatBreakeven > 0 ? Math.min(200, (fatTotal / fatBreakeven) * 100) : fatTotal > 0 ? 100 : 0;
    const breakevenShortfall = Math.max(0, fatBreakeven - fatTotal);

    return {
      kmTotal,
      fatTotal,
      opPuro,
      fuelExpense,
      tollExpense,
      fuelAndToll,
      maintenanceExpense: outrasOpExpense,
      otherOpExpense: outrasOpExpense,
      opRatio,
      otherOpRatio: maintenanceRatio,
      despesaPessoal,
      despesaTotal,
      lucroLiquido,
      lucroOperacional,
      reservasGuarda,
      margemLiquida,
      margemOperacional,
      cpk,
      cpkCombustivel,
      cpkManutencao,
      cpkOutrosOp: cpkManutencao,
      rpk,
      lpk,
      lopk,
      moe,
      coberturaReservaOp,
      fuelRatio,
      personalRatio,
      personalMargin,
      maintenanceRatio,
      personalPerKm: kmTotal > 0 ? despesaPessoal / kmTotal : 0,
      maintenancePerKm: cpkManutencao,
      activeDaysCount,
      fatPerActiveDay: activeDaysCount > 0 ? fatTotal / activeDaysCount : 0,
      lucroPerActiveDay: activeDaysCount > 0 ? lucroLiquido / activeDaysCount : 0,
      kmPerActiveDay: activeDaysCount > 0 ? kmTotal / activeDaysCount : 0,
      maintReserveBalance,
      kmCobertosManutencao,
      kmBreakevenTotal,
      fatBreakeven,
      breakevenProgress,
      breakevenShortfall,
      historicalPersonalTarget,
      historicalOpExpTarget,
      historicalTotalTarget,
      hasPastMonthsRef: pastMonthsStats.hasPastData,
      pastMonthsCount: pastMonthsStats.monthsCount,
      avgMonthlyPersonal: pastMonthsStats.avgMonthlyPersonal,
      avgMonthlyOpExp: pastMonthsStats.avgMonthlyOpExp,
      avgMonthlyTotal: pastMonthsStats.avgMonthlyTotal,
    };
  }, [summary, totalInReserves, dayList, txsByDate, settings, reserves, pastMonthsStats]);

  const fundamentalMonthlyHistory = useMemo(() => {
    const currentMonthStr = format(new Date(), 'yyyy-MM');
    const monthMap: Record<string, Transaction[]> = {};
    (chartTransactionsAdjusted || []).forEach((t) => {
      const dateStr = (t as any)._dateStr || t.date.split('T')[0];
      const monthStr = dateStr.substring(0, 7);
      if (monthStr < '2026-03' || monthStr > currentMonthStr) return;
      if (!monthMap[monthStr]) monthMap[monthStr] = [];
      monthMap[monthStr].push(t);
    });

    return Object.keys(monthMap)
      .filter((m) => m <= currentMonthStr)
      .sort()
      .map((monthStr) => {
        const monthTxs = monthMap[monthStr];
        const totals = calcTotals(monthTxs);
        const kmTotal = totals.km || 0;
        const fatTotal = totals.income + (totals.rendimentosReserva || 0);
        const opPuro = totals.opExpPuro || 0;
        const fuelAndToll = (totals.fuelExpense || 0) + (totals.tollExpense || 0);
        const outrasOp = Math.max(0, opPuro - fuelAndToll);
        const perExp = Math.max(0, totals.perExp || 0);
        const lucroLiquido = totals.net + totals.reserveAporte + (totals.rendimentosReserva || 0);
        const lucroOperacional = fatTotal - opPuro;
        const activeDaysInMonth = new Set(
          monthTxs
            .filter((t) => t.type === 'income' || Number(t.amount) > 0 || (t.category && settings?.categories_with_km?.includes(t.category)))
            .map((t) => (t as any)._dateStr || t.date.split('T')[0])
        ).size;

        const [year, month] = monthStr.split('-');
        const dateObj = new Date(Number(year), Number(month) - 1, 1, 12, 0, 0);
        const rawShort = format(dateObj, 'MMM', { locale: ptBR }).replace('.', '');
        const label = `${rawShort.charAt(0).toUpperCase() + rawShort.slice(1)}/${year.slice(2)}`;
        const fullLabel = format(dateObj, "MMMM 'de' yyyy", { locale: ptBR });

        return {
          key: monthStr,
          label,
          fullLabel: fullLabel.charAt(0).toUpperCase() + fullLabel.slice(1),
          rpk: Number((kmTotal > 0 ? fatTotal / kmTotal : 0).toFixed(2)),
          cpk: Number((kmTotal > 0 ? opPuro / kmTotal : 0).toFixed(2)),
          lpk: Number((kmTotal > 0 ? lucroLiquido / kmTotal : 0).toFixed(2)),
          cpkCombustivel: Number((kmTotal > 0 ? fuelAndToll / kmTotal : 0).toFixed(2)),
          cpkManutencao: Number((kmTotal > 0 ? outrasOp / kmTotal : 0).toFixed(2)),
          margemLiquida: Number((fatTotal > 0 ? (lucroLiquido / fatTotal) * 100 : 0).toFixed(1)),
          margemOperacional: Number((fatTotal > 0 ? (lucroOperacional / fatTotal) * 100 : 0).toFixed(1)),
          fuelRatio: Number((fatTotal > 0 ? (fuelAndToll / fatTotal) * 100 : 0).toFixed(1)),
          maintenanceRatio: Number((fatTotal > 0 ? (outrasOp / fatTotal) * 100 : 0).toFixed(1)),
          personalRatio: Number((fatTotal > 0 ? (perExp / fatTotal) * 100 : 0).toFixed(1)),
          fatPerActiveDay: Number((activeDaysInMonth > 0 ? fatTotal / activeDaysInMonth : 0).toFixed(2)),
          lucroPerActiveDay: Number((activeDaysInMonth > 0 ? lucroLiquido / activeDaysInMonth : 0).toFixed(2)),
          moe: Number((opPuro > 0 ? fatTotal / opPuro : 0).toFixed(2)),
          kmTotal,
          fatTotal,
          lucroLiquido,
          activeDays: activeDaysInMonth,
          txCount: monthTxs.length,
          hasActivity: monthTxs.length > 0,
        };
      });
  }, [chartTransactionsAdjusted, calcTotals, settings]);

  const fundamentalDailyHistory = useMemo(() => {
    if (!dayList || dayList.length === 0) return [];
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    return dayList
      .filter((d) => format(d, 'yyyy-MM-dd') <= todayStr)
      .map((d) => {
        const dayStr = format(d, 'yyyy-MM-dd');
        const dayTxs = txsByDate[dayStr] || [];
        const totals = calcTotals(dayTxs);
        const kmTotal = totals.km || 0;
        const fatTotal = totals.income + (totals.rendimentosReserva || 0);
        const opPuro = totals.opExpPuro || 0;
        const fuelAndToll = (totals.fuelExpense || 0) + (totals.tollExpense || 0);
        const outrasOp = Math.max(0, opPuro - fuelAndToll);
        const perExp = Math.max(0, totals.perExp || 0);
        const lucroLiquido = totals.net + totals.reserveAporte + (totals.rendimentosReserva || 0);
        const lucroOperacional = fatTotal - opPuro;
        const rawFullDate = format(d, "EEEE, dd 'de' MMMM", { locale: ptBR });

        return {
          key: dayStr,
          label: format(d, 'dd/MM'),
          fullLabel: rawFullDate.charAt(0).toUpperCase() + rawFullDate.slice(1),
          rpk: Number((kmTotal > 0 ? fatTotal / kmTotal : 0).toFixed(2)),
          cpk: Number((kmTotal > 0 ? opPuro / kmTotal : 0).toFixed(2)),
          lpk: Number((kmTotal > 0 ? lucroLiquido / kmTotal : 0).toFixed(2)),
          cpkCombustivel: Number((kmTotal > 0 ? fuelAndToll / kmTotal : 0).toFixed(2)),
          cpkManutencao: Number((kmTotal > 0 ? outrasOp / kmTotal : 0).toFixed(2)),
          margemLiquida: Number((fatTotal > 0 ? (lucroLiquido / fatTotal) * 100 : 0).toFixed(1)),
          margemOperacional: Number((fatTotal > 0 ? (lucroOperacional / fatTotal) * 100 : 0).toFixed(1)),
          fuelRatio: Number((fatTotal > 0 ? (fuelAndToll / fatTotal) * 100 : 0).toFixed(1)),
          maintenanceRatio: Number((fatTotal > 0 ? (outrasOp / fatTotal) * 100 : 0).toFixed(1)),
          personalRatio: Number((fatTotal > 0 ? (perExp / fatTotal) * 100 : 0).toFixed(1)),
          fatPerActiveDay: Number(fatTotal.toFixed(2)),
          lucroPerActiveDay: Number(lucroLiquido.toFixed(2)),
          moe: Number((opPuro > 0 ? fatTotal / opPuro : 0).toFixed(2)),
          kmTotal,
          fatTotal,
          lucroLiquido,
          activeDays: dayTxs.length > 0 ? 1 : 0,
          txCount: dayTxs.length,
          hasActivity: fatTotal > 0 || kmTotal > 0 || opPuro > 0,
        };
      });
  }, [dayList, txsByDate, calcTotals]);

  const indexMetadata = useMemo(
    () => ({
      rpk: {
        title: 'RPK - Receita por Quilômetro',
        shortTitle: 'RPK',
        unit: 'R$/km',
        category: 'km' as const,
        color: '#06b6d4',
        description: 'Faturamento bruto médio gerado por cada quilômetro rodado.',
        benchmarkGood: '>= R$ 2,00/km',
        formatter: (val: number) => `R$ ${val.toFixed(2)}/km`,
      },
      cpk: {
        title: 'CPK - Custo Operacional por KM',
        shortTitle: 'CPK',
        unit: 'R$/km',
        category: 'km' as const,
        color: '#f59e0b',
        description: 'Custo total veicular (combustível, pedágios, manutenção e peças) por km rodado.',
        benchmarkGood: '<= R$ 0,40/km',
        formatter: (val: number) => `R$ ${val.toFixed(2)}/km`,
      },
      lpk: {
        title: 'LPK - Lucro Líquido por KM',
        shortTitle: 'LPK',
        unit: 'R$/km',
        category: 'km' as const,
        color: '#10b981',
        description: 'Lucro líquido que sobra limpo no bolso para cada quilômetro rodado.',
        benchmarkGood: '>= R$ 1,50/km',
        formatter: (val: number) => `R$ ${val.toFixed(2)}/km`,
      },
      cpkCombustivel: {
        title: 'Custo Combustível & Pedágio por KM',
        shortTitle: 'Comb. & Pedágio/KM',
        unit: 'R$/km',
        category: 'km' as const,
        color: '#f97316',
        description: 'Despesas diretas de rodagem (postos de combustível e tarifas de pedágio) por km rodado.',
        benchmarkGood: '<= R$ 0,28/km',
        formatter: (val: number) => `R$ ${val.toFixed(2)}/km`,
      },
      cpkManutencao: {
        title: 'Custo Manutenção & Peças por KM',
        shortTitle: 'Manut. & Peças/KM',
        unit: 'R$/km',
        category: 'km' as const,
        color: '#eab308',
        description: 'Todos os custos operacionais do veículo (oficina, mecânica, peças, revisões, pneus e reparos), exceto combustível e pedágio.',
        benchmarkGood: '<= R$ 0,15/km',
        formatter: (val: number) => `R$ ${val.toFixed(2)}/km`,
      },
      margemLiquida: {
        title: 'Margem Líquida Consolidada',
        shortTitle: 'Margem Líquida',
        unit: '%',
        category: 'percent' as const,
        color: '#10b981',
        description: 'Porcentagem do faturamento bruto que vira resultado líquido retido.',
        benchmarkGood: '>= 35%',
        formatter: (val: number) => `${val.toFixed(1)}%`,
      },
      margemOperacional: {
        title: 'Margem Operacional Veicular (EBITDA)',
        shortTitle: 'Margem Operacional',
        unit: '%',
        category: 'percent' as const,
        color: '#6366f1',
        description: 'Lucro bruto da operação do veículo antes de despesas pessoais e retiradas.',
        benchmarkGood: '>= 70%',
        formatter: (val: number) => `${val.toFixed(1)}%`,
      },
      fuelRatio: {
        title: 'Taxa de Combustível & Pedágio (% Receita)',
        shortTitle: 'Taxa Comb. & Pedágio',
        unit: '%',
        category: 'percent' as const,
        color: '#f97316',
        description: 'Proporção do faturamento gasta com postos de combustível e tarifas de pedágio.',
        benchmarkGood: '<= 22%',
        formatter: (val: number) => `${val.toFixed(1)}%`,
      },
      maintenanceRatio: {
        title: 'Taxa de Manutenção & Peças (% Receita)',
        shortTitle: 'Taxa Manut. & Peças',
        unit: '%',
        category: 'percent' as const,
        color: '#eab308',
        description: 'Proporção do faturamento gasta com oficina e demais despesas operacionais da moto/veículo (sem combustível e pedágio).',
        benchmarkGood: '<= 15%',
        formatter: (val: number) => `${val.toFixed(1)}%`,
      },
      personalRatio: {
        title: 'Taxa de Custos Pessoais (% Receita)',
        shortTitle: 'Taxa Pessoal',
        unit: '%',
        category: 'percent' as const,
        color: '#3b82f6',
        description: 'Proporção da receita destinada a despesas pessoais e retiradas de casa.',
        benchmarkGood: '<= 40%',
        formatter: (val: number) => `${val.toFixed(1)}%`,
      },
      fatPerActiveDay: {
        title: 'Média por Dia Ativo',
        shortTitle: 'Fat./Dia Ativo',
        unit: 'R$/dia',
        category: 'currency' as const,
        color: '#06b6d4',
        description: 'Faturamento bruto médio nos dias em que você efetivamente trabalhou.',
        benchmarkGood: '>= R$ 180/dia',
        formatter: (val: number) => formatCurrencyValue(val, hideValues),
      },
      lucroPerActiveDay: {
        title: 'Lucro por Dia Ativo',
        shortTitle: 'Lucro/Dia Ativo',
        unit: 'R$/dia',
        category: 'currency' as const,
        color: '#10b981',
        description: 'Lucro líquido médio nos dias trabalhados no período.',
        benchmarkGood: '>= R$ 120/dia',
        formatter: (val: number) => formatCurrencyValue(val, hideValues),
      },
      moe: {
        title: 'Multiplicador de Eficiência Operacional (MOE)',
        shortTitle: 'MOE',
        unit: 'x',
        category: 'ratio' as const,
        color: '#8b5cf6',
        description: 'Quantos reais de receita bruta são gerados para cada R$ 1,00 gasto no veículo.',
        benchmarkGood: '>= 2,5x',
        formatter: (val: number) => `${val.toFixed(2)}x`,
      },
    }),
    [hideValues]
  );

  const isWeeklyScale = useMemo(() => dayList.length >= 90, [dayList]);

  const chartDataResult = useMemo(() => {
    const durationOffset = currentStart.getTime() - pastStart.getTime();

    if (!isWeeklyScale) {
      const filteredDays = dayList.filter((day) => {
        const dStr = format(day, 'yyyy-MM-dd');
        return (txsByDate[dStr] || []).length > 0 || (allTxsByDateRaw[dStr] || []).length > 0;
      });
      const dailyData = filteredDays.map((day) => {
        const dayStr = format(day, 'yyyy-MM-dd');
        const { income, expense, rendimentosReserva } = calcTotals(txsByDate[dayStr] || []);
        return {
          date: format(day, 'dd/MM'),
          income: Number((income + (rendimentosReserva || 0)).toFixed(2)),
          expense: Number(expense.toFixed(2)),
        };
      });

      let cumDespesasTotais = 0;
      let cumDespesasPessoais = 0;
      let cumDespesasOperacionais = 0;
      let cumFaturamento = 0;
      let cumLucroLiquido = 0;
      let cumLucroPatrimonio = 0;
      let cumFaturamentoNormal = 0;
      let cumFaturamentoIgnorado = 0;
      let cumDespesasNormal = 0;
      let cumDespesasIgnoradas = 0;
      let cumDespesasOpNormal = 0;
      let cumDespesasOpIgnoradas = 0;
      let cumDespesasPerNormal = 0;
      let cumDespesasPerIgnoradas = 0;
      let cumLucroNormal = 0;
      let cumLucroIgnorado = 0;
      let cumLucroCaixaNormal = 0;
      let cumLucroCaixaIgnorado = 0;
      let cumIgnoredCount = 0;

      let cumFaturamentoAnt = 0;
      let cumLucroLiquidoAnt = 0;
      let cumLucroPatrimonioAnt = 0;
      let cumDespesasOperacionaisAnt = 0;
      let cumDespesasTotaisAnt = 0;
      let cumDespesasPessoaisAnt = 0;

      let cumFaturamentoAntNormal = 0;
      let cumFaturamentoAntIgnorado = 0;
      let cumDespesasAntNormal = 0;
      let cumDespesasAntIgnoradas = 0;
      let cumDespesasOpAntNormal = 0;
      let cumDespesasOpAntIgnoradas = 0;
      let cumDespesasPerAntNormal = 0;
      let cumDespesasPerAntIgnoradas = 0;
      let cumLucroAntNormal = 0;
      let cumLucroAntIgnorado = 0;
      let cumLucroCaixaAntNormal = 0;
      let cumLucroCaixaAntIgnorado = 0;
      let cumIgnoredCountAnt = 0;

      const dailyTrendData: any[] = [];
      const activeDaySet = new Set(filteredDays.map((d) => format(d, 'yyyy-MM-dd')));

      dayList.forEach((day) => {
        const dayStr = format(day, 'yyyy-MM-dd');
        const dayTxs = txsByDate[dayStr] || [];
        const rawDayTxs = allTxsByDateRaw[dayStr] || [];
        const normalDayTxs = rawDayTxs.filter((t) => !t.ignore_in_charts);
        const ignoredDayTxs = rawDayTxs.filter((t) => Boolean(t.ignore_in_charts));

        const pastDayStr = format(new Date(day.getTime() - durationOffset), 'yyyy-MM-dd');
        const pastTxs = pastTxsByDate[pastDayStr] || [];
        const pastRawTxs = globalPeriod === 'all' ? [] : allTxsByDateRaw[pastDayStr] || [];
        const pastNormalTxs = pastRawTxs.filter((t) => !t.ignore_in_charts);
        const pastIgnoredTxs = pastRawTxs.filter((t) => Boolean(t.ignore_in_charts));

        const { income, expense, net, opExpPuro, perExp, reserveAporte, rendimentosReserva } = calcTotals(dayTxs);
        const normTotals = calcTotals(normalDayTxs);
        const ignTotals = calcTotals(ignoredDayTxs);
        const pastTotals = calcTotals(pastTxs);
        const pastNormTotals = calcTotals(pastNormalTxs);
        const pastIgnTotals = calcTotals(pastIgnoredTxs);

        const normFat = normTotals.income + (normTotals.rendimentosReserva || 0);
        const ignFat = ignTotals.income + (ignTotals.rendimentosReserva || 0);
        const normLuc = normTotals.net + normTotals.reserveAporte + (normTotals.rendimentosReserva || 0);
        const ignLuc = ignFat - ignTotals.expense;

        const pastNormFat = pastNormTotals.income + (pastNormTotals.rendimentosReserva || 0);
        const pastIgnFat = pastIgnTotals.income + (pastIgnTotals.rendimentosReserva || 0);
        const pastNormLuc = pastNormTotals.net + pastNormTotals.reserveAporte + (pastNormTotals.rendimentosReserva || 0);
        const pastIgnLuc = pastIgnFat - pastIgnTotals.expense;

        cumDespesasTotais += expense;
        cumDespesasPessoais += perExp;
        cumDespesasOperacionais += opExpPuro;
        cumFaturamento += income + (rendimentosReserva || 0);
        cumLucroLiquido += net;
        cumLucroPatrimonio += net + reserveAporte + (rendimentosReserva || 0);

        cumFaturamentoNormal += normFat;
        cumFaturamentoIgnorado += ignFat;
        cumDespesasNormal += normTotals.expense;
        cumDespesasIgnoradas += ignTotals.expense;
        cumDespesasOpNormal += normTotals.opExpPuro;
        cumDespesasOpIgnoradas += ignTotals.opExpPuro;
        cumDespesasPerNormal += normTotals.perExp;
        cumDespesasPerIgnoradas += ignTotals.perExp;
        cumLucroNormal += normLuc;
        cumLucroIgnorado += ignLuc;
        cumLucroCaixaNormal += normTotals.net;
        cumLucroCaixaIgnorado += ignTotals.net;
        cumIgnoredCount += ignoredDayTxs.filter((t) => (t as any).payment_status !== 'pending').length;

        cumFaturamentoAnt += pastTotals.income + (pastTotals.rendimentosReserva || 0);
        cumLucroLiquidoAnt += pastTotals.net;
        cumLucroPatrimonioAnt += pastTotals.net + pastTotals.reserveAporte + (pastTotals.rendimentosReserva || 0);
        cumDespesasOperacionaisAnt += pastTotals.opExpPuro;
        cumDespesasTotaisAnt += pastTotals.expense;
        cumDespesasPessoaisAnt += pastTotals.perExp;

        cumFaturamentoAntNormal += pastNormFat;
        cumFaturamentoAntIgnorado += pastIgnFat;
        cumDespesasAntNormal += pastNormTotals.expense;
        cumDespesasAntIgnoradas += pastIgnTotals.expense;
        cumDespesasOpAntNormal += pastNormTotals.opExpPuro;
        cumDespesasOpAntIgnoradas += pastIgnTotals.opExpPuro;
        cumDespesasPerAntNormal += pastNormTotals.perExp;
        cumDespesasPerAntIgnoradas += pastIgnTotals.perExp;
        cumLucroAntNormal += pastNormLuc;
        cumLucroAntIgnorado += pastIgnLuc;
        cumLucroCaixaAntNormal += pastNormTotals.net;
        cumLucroCaixaAntIgnorado += pastIgnTotals.net;
        cumIgnoredCountAnt += pastIgnoredTxs.filter((t) => (t as any).payment_status !== 'pending').length;

        if (!activeDaySet.has(dayStr)) return;

        dailyTrendData.push({
          date: format(day, 'dd/MM'),
          DespesasTotais: Number(cumDespesasTotais.toFixed(2)),
          DespesasPessoais: Number(cumDespesasPessoais.toFixed(2)),
          DespesasOperacionais: Number(cumDespesasOperacionais.toFixed(2)),
          Faturamento: Number(cumFaturamento.toFixed(2)),
          LucroLiquido: Number(cumLucroLiquido.toFixed(2)),
          LucroPatrimonio: Number(cumLucroPatrimonio.toFixed(2)),

          FaturamentoNormal: Number(cumFaturamentoNormal.toFixed(2)),
          FaturamentoIgnorado: Number(cumFaturamentoIgnorado.toFixed(2)),
          FaturamentoTotal: Number((cumFaturamentoNormal + cumFaturamentoIgnorado).toFixed(2)),

          DespesasTotaisNormal: Number(cumDespesasNormal.toFixed(2)),
          DespesasTotaisIgnoradas: Number(cumDespesasIgnoradas.toFixed(2)),
          DespesasTotaisTotal: Number((cumDespesasNormal + cumDespesasIgnoradas).toFixed(2)),

          DespesasOperacionaisNormal: Number(cumDespesasOpNormal.toFixed(2)),
          DespesasOperacionaisIgnoradas: Number(cumDespesasOpIgnoradas.toFixed(2)),
          DespesasOperacionaisTotal: Number((cumDespesasOpNormal + cumDespesasOpIgnoradas).toFixed(2)),

          DespesasPessoaisNormal: Number(cumDespesasPerNormal.toFixed(2)),
          DespesasPessoaisIgnoradas: Number(cumDespesasPerIgnoradas.toFixed(2)),
          DespesasPessoaisTotal: Number((cumDespesasPerNormal + cumDespesasPerIgnoradas).toFixed(2)),

          LucroPatrimonioNormal: Number(cumLucroNormal.toFixed(2)),
          LucroPatrimonioIgnorado: Number(cumLucroIgnorado.toFixed(2)),
          LucroPatrimonioTotal: Number((cumLucroNormal + cumLucroIgnorado).toFixed(2)),

          LucroLiquidoNormal: Number(cumLucroCaixaNormal.toFixed(2)),
          LucroLiquidoIgnorado: Number(cumLucroCaixaIgnorado.toFixed(2)),
          LucroLiquidoTotal: Number((cumLucroCaixaNormal + cumLucroCaixaIgnorado).toFixed(2)),

          ignoredCountCum: cumIgnoredCount,

          FaturamentoAnt: Number(cumFaturamentoAnt.toFixed(2)),
          LucroLiquidoAnt: Number(cumLucroLiquidoAnt.toFixed(2)),
          LucroPatrimonioAnt: Number(cumLucroPatrimonioAnt.toFixed(2)),
          DespesasOperacionaisAnt: Number(cumDespesasOperacionaisAnt.toFixed(2)),
          DespesasTotaisAnt: Number(cumDespesasTotaisAnt.toFixed(2)),
          DespesasPessoaisAnt: Number(cumDespesasPessoaisAnt.toFixed(2)),

          FaturamentoAntNormal: Number(cumFaturamentoAntNormal.toFixed(2)),
          FaturamentoAntIgnorado: Number(cumFaturamentoAntIgnorado.toFixed(2)),
          FaturamentoAntTotal: Number((cumFaturamentoAntNormal + cumFaturamentoAntIgnorado).toFixed(2)),

          DespesasTotaisAntNormal: Number(cumDespesasAntNormal.toFixed(2)),
          DespesasTotaisAntIgnoradas: Number(cumDespesasAntIgnoradas.toFixed(2)),
          DespesasTotaisAntTotal: Number((cumDespesasAntNormal + cumDespesasAntIgnoradas).toFixed(2)),

          DespesasOperacionaisAntNormal: Number(cumDespesasOpAntNormal.toFixed(2)),
          DespesasOperacionaisAntIgnoradas: Number(cumDespesasOpAntIgnoradas.toFixed(2)),
          DespesasOperacionaisAntTotal: Number((cumDespesasOpAntNormal + cumDespesasOpAntIgnoradas).toFixed(2)),

          DespesasPessoaisAntNormal: Number(cumDespesasPerAntNormal.toFixed(2)),
          DespesasPessoaisAntIgnoradas: Number(cumDespesasPerAntIgnoradas.toFixed(2)),
          DespesasPessoaisAntTotal: Number((cumDespesasPerAntNormal + cumDespesasPerAntIgnoradas).toFixed(2)),

          LucroPatrimonioAntNormal: Number(cumLucroAntNormal.toFixed(2)),
          LucroPatrimonioAntIgnorado: Number(cumLucroAntIgnorado.toFixed(2)),
          LucroPatrimonioAntTotal: Number((cumLucroAntNormal + cumLucroAntIgnorado).toFixed(2)),

          LucroLiquidoAntNormal: Number(cumLucroCaixaAntNormal.toFixed(2)),
          LucroLiquidoAntIgnorado: Number(cumLucroCaixaAntIgnorado.toFixed(2)),
          LucroLiquidoAntTotal: Number((cumLucroCaixaAntNormal + cumLucroCaixaAntIgnorado).toFixed(2)),

          ignoredCountAntCum: cumIgnoredCountAnt,
        });
      });

      return { dailyData, dailyTrendData, scaleLabel: 'Diária' };
    } else {
      const weeksMap: Record<
        string,
        { start: Date; end: Date; txs: Transaction[]; rawTxs: Transaction[]; pastTxs: Transaction[]; pastRawTxs: Transaction[] }
      > = {};
      dayList.forEach((day) => {
        const startOfW = startOfWeek(day, { weekStartsOn: 1 });
        const startStr = format(startOfW, 'yyyy-MM-dd');
        if (!weeksMap[startStr]) {
          const endOfW = endOfWeek(day, { weekStartsOn: 1 });
          const fullDays = eachDayOfInterval({ start: startOfW, end: endOfW });
          const weekTxs: Transaction[] = [];
          const weekRawTxs: Transaction[] = [];
          const pastWeekTxs: Transaction[] = [];
          const pastWeekRawTxs: Transaction[] = [];
          fullDays.forEach((d) => {
            const dStr = format(d, 'yyyy-MM-dd');
            if (allTxsByDate[dStr]) weekTxs.push(...allTxsByDate[dStr]);
            if (allTxsByDateRaw[dStr]) weekRawTxs.push(...allTxsByDateRaw[dStr]);
            if (globalPeriod !== 'all') {
              const pastDStr = format(new Date(d.getTime() - durationOffset), 'yyyy-MM-dd');
              if (allTxsByDate[pastDStr]) pastWeekTxs.push(...allTxsByDate[pastDStr]);
              if (allTxsByDateRaw[pastDStr]) pastWeekRawTxs.push(...allTxsByDateRaw[pastDStr]);
            }
          });
          weeksMap[startStr] = {
            start: startOfW,
            end: endOfW,
            txs: weekTxs,
            rawTxs: weekRawTxs,
            pastTxs: pastWeekTxs,
            pastRawTxs: pastWeekRawTxs,
          };
        }
      });

      const sortedWeeksAll = Object.keys(weeksMap)
        .sort()
        .map((key) => weeksMap[key]);
      const sortedWeeks = sortedWeeksAll.filter((w) => w.txs.length > 0 || w.rawTxs.length > 0);

      const dailyData = sortedWeeks.map((w) => {
        const { income, expense, rendimentosReserva } = calcTotals(w.txs);
        return {
          date: `${format(w.start, 'dd/MM')} - ${format(w.end, 'dd/MM')}`,
          income: Number((income + (rendimentosReserva || 0)).toFixed(2)),
          expense: Number(expense.toFixed(2)),
        };
      });

      let cumDespesasTotais = 0;
      let cumDespesasPessoais = 0;
      let cumDespesasOperacionais = 0;
      let cumFaturamento = 0;
      let cumLucroLiquido = 0;
      let cumLucroPatrimonio = 0;
      let cumFaturamentoNormal = 0;
      let cumFaturamentoIgnorado = 0;
      let cumDespesasNormal = 0;
      let cumDespesasIgnoradas = 0;
      let cumDespesasOpNormal = 0;
      let cumDespesasOpIgnoradas = 0;
      let cumDespesasPerNormal = 0;
      let cumDespesasPerIgnoradas = 0;
      let cumLucroNormal = 0;
      let cumLucroIgnorado = 0;
      let cumLucroCaixaNormal = 0;
      let cumLucroCaixaIgnorado = 0;
      let cumIgnoredCount = 0;

      let cumFaturamentoAnt = 0;
      let cumLucroLiquidoAnt = 0;
      let cumLucroPatrimonioAnt = 0;
      let cumDespesasOperacionaisAnt = 0;
      let cumDespesasTotaisAnt = 0;
      let cumDespesasPessoaisAnt = 0;

      let cumFaturamentoAntNormal = 0;
      let cumFaturamentoAntIgnorado = 0;
      let cumDespesasAntNormal = 0;
      let cumDespesasAntIgnoradas = 0;
      let cumDespesasOpAntNormal = 0;
      let cumDespesasOpAntIgnoradas = 0;
      let cumDespesasPerAntNormal = 0;
      let cumDespesasPerAntIgnoradas = 0;
      let cumLucroAntNormal = 0;
      let cumLucroAntIgnorado = 0;
      let cumLucroCaixaAntNormal = 0;
      let cumLucroCaixaAntIgnorado = 0;
      let cumIgnoredCountAnt = 0;

      const dailyTrendData: any[] = [];

      sortedWeeksAll.forEach((w) => {
        const { income, expense, net, opExpPuro, perExp, reserveAporte, rendimentosReserva } = calcTotals(w.txs);
        const normalWeekTxs = w.rawTxs.filter((t) => !t.ignore_in_charts);
        const ignoredWeekTxs = w.rawTxs.filter((t) => Boolean(t.ignore_in_charts));
        const normTotals = calcTotals(normalWeekTxs);
        const ignTotals = calcTotals(ignoredWeekTxs);

        const pastTotals = calcTotals(w.pastTxs);
        const pastNormWeekTxs = w.pastRawTxs.filter((t) => !t.ignore_in_charts);
        const pastIgnWeekTxs = w.pastRawTxs.filter((t) => Boolean(t.ignore_in_charts));
        const pastNormTotals = calcTotals(pastNormWeekTxs);
        const pastIgnTotals = calcTotals(pastIgnWeekTxs);

        const normFat = normTotals.income + (normTotals.rendimentosReserva || 0);
        const ignFat = ignTotals.income + (ignTotals.rendimentosReserva || 0);
        const normLuc = normTotals.net + normTotals.reserveAporte + (normTotals.rendimentosReserva || 0);
        const ignLuc = ignFat - ignTotals.expense;

        const pastNormFat = pastNormTotals.income + (pastNormTotals.rendimentosReserva || 0);
        const pastIgnFat = pastIgnTotals.income + (pastIgnTotals.rendimentosReserva || 0);
        const pastNormLuc = pastNormTotals.net + pastNormTotals.reserveAporte + (pastNormTotals.rendimentosReserva || 0);
        const pastIgnLuc = pastIgnFat - pastIgnTotals.expense;

        cumDespesasTotais += expense;
        cumDespesasPessoais += perExp;
        cumDespesasOperacionais += opExpPuro;
        cumFaturamento += income + (rendimentosReserva || 0);
        cumLucroLiquido += net;
        cumLucroPatrimonio += net + reserveAporte + (rendimentosReserva || 0);

        cumFaturamentoNormal += normFat;
        cumFaturamentoIgnorado += ignFat;
        cumDespesasNormal += normTotals.expense;
        cumDespesasIgnoradas += ignTotals.expense;
        cumDespesasOpNormal += normTotals.opExpPuro;
        cumDespesasOpIgnoradas += ignTotals.opExpPuro;
        cumDespesasPerNormal += normTotals.perExp;
        cumDespesasPerIgnoradas += ignTotals.perExp;
        cumLucroNormal += normLuc;
        cumLucroIgnorado += ignLuc;
        cumLucroCaixaNormal += normTotals.net;
        cumLucroCaixaIgnorado += ignTotals.net;
        cumIgnoredCount += ignoredWeekTxs.filter((t) => (t as any).payment_status !== 'pending').length;

        cumFaturamentoAnt += pastTotals.income + (pastTotals.rendimentosReserva || 0);
        cumLucroLiquidoAnt += pastTotals.net;
        cumLucroPatrimonioAnt += pastTotals.net + pastTotals.reserveAporte + (pastTotals.rendimentosReserva || 0);
        cumDespesasOperacionaisAnt += pastTotals.opExpPuro;
        cumDespesasTotaisAnt += pastTotals.expense;
        cumDespesasPessoaisAnt += pastTotals.perExp;

        cumFaturamentoAntNormal += pastNormFat;
        cumFaturamentoAntIgnorado += pastIgnFat;
        cumDespesasAntNormal += pastNormTotals.expense;
        cumDespesasAntIgnoradas += pastIgnTotals.expense;
        cumDespesasOpAntNormal += pastNormTotals.opExpPuro;
        cumDespesasOpAntIgnoradas += pastIgnTotals.opExpPuro;
        cumDespesasPerAntNormal += pastNormTotals.perExp;
        cumDespesasPerAntIgnoradas += pastIgnTotals.perExp;
        cumLucroAntNormal += pastNormLuc;
        cumLucroAntIgnorado += pastIgnLuc;
        cumLucroCaixaAntNormal += pastNormTotals.net;
        cumLucroCaixaAntIgnorado += pastIgnTotals.net;
        cumIgnoredCountAnt += pastIgnWeekTxs.filter((t) => (t as any).payment_status !== 'pending').length;

        if (w.txs.length === 0 && w.rawTxs.length === 0) return;

        dailyTrendData.push({
          date: `${format(w.start, 'dd/MM')} - ${format(w.end, 'dd/MM')}`,
          DespesasTotais: Number(cumDespesasTotais.toFixed(2)),
          DespesasPessoais: Number(cumDespesasPessoais.toFixed(2)),
          DespesasOperacionais: Number(cumDespesasOperacionais.toFixed(2)),
          Faturamento: Number(cumFaturamento.toFixed(2)),
          LucroLiquido: Number(cumLucroLiquido.toFixed(2)),
          LucroPatrimonio: Number(cumLucroPatrimonio.toFixed(2)),

          FaturamentoNormal: Number(cumFaturamentoNormal.toFixed(2)),
          FaturamentoIgnorado: Number(cumFaturamentoIgnorado.toFixed(2)),
          FaturamentoTotal: Number((cumFaturamentoNormal + cumFaturamentoIgnorado).toFixed(2)),

          DespesasTotaisNormal: Number(cumDespesasNormal.toFixed(2)),
          DespesasTotaisIgnoradas: Number(cumDespesasIgnoradas.toFixed(2)),
          DespesasTotaisTotal: Number((cumDespesasNormal + cumDespesasIgnoradas).toFixed(2)),

          DespesasOperacionaisNormal: Number(cumDespesasOpNormal.toFixed(2)),
          DespesasOperacionaisIgnoradas: Number(cumDespesasOpIgnoradas.toFixed(2)),
          DespesasOperacionaisTotal: Number((cumDespesasOpNormal + cumDespesasOpIgnoradas).toFixed(2)),

          DespesasPessoaisNormal: Number(cumDespesasPerNormal.toFixed(2)),
          DespesasPessoaisIgnoradas: Number(cumDespesasPerIgnoradas.toFixed(2)),
          DespesasPessoaisTotal: Number((cumDespesasPerNormal + cumDespesasPerIgnoradas).toFixed(2)),

          LucroPatrimonioNormal: Number(cumLucroNormal.toFixed(2)),
          LucroPatrimonioIgnorado: Number(cumLucroIgnorado.toFixed(2)),
          LucroPatrimonioTotal: Number((cumLucroNormal + cumLucroIgnorado).toFixed(2)),

          LucroLiquidoNormal: Number(cumLucroCaixaNormal.toFixed(2)),
          LucroLiquidoIgnorado: Number(cumLucroCaixaIgnorado.toFixed(2)),
          LucroLiquidoTotal: Number((cumLucroCaixaNormal + cumLucroCaixaIgnorado).toFixed(2)),

          ignoredCountCum: cumIgnoredCount,

          FaturamentoAnt: Number(cumFaturamentoAnt.toFixed(2)),
          LucroLiquidoAnt: Number(cumLucroLiquidoAnt.toFixed(2)),
          LucroPatrimonioAnt: Number(cumLucroPatrimonioAnt.toFixed(2)),
          DespesasOperacionaisAnt: Number(cumDespesasOperacionaisAnt.toFixed(2)),
          DespesasTotaisAnt: Number(cumDespesasTotaisAnt.toFixed(2)),
          DespesasPessoaisAnt: Number(cumDespesasPessoaisAnt.toFixed(2)),

          FaturamentoAntNormal: Number(cumFaturamentoAntNormal.toFixed(2)),
          FaturamentoAntIgnorado: Number(cumFaturamentoAntIgnorado.toFixed(2)),
          FaturamentoAntTotal: Number((cumFaturamentoAntNormal + cumFaturamentoAntIgnorado).toFixed(2)),

          DespesasTotaisAntNormal: Number(cumDespesasAntNormal.toFixed(2)),
          DespesasTotaisAntIgnoradas: Number(cumDespesasAntIgnoradas.toFixed(2)),
          DespesasTotaisAntTotal: Number((cumDespesasAntNormal + cumDespesasAntIgnoradas).toFixed(2)),

          DespesasOperacionaisAntNormal: Number(cumDespesasOpAntNormal.toFixed(2)),
          DespesasOperacionaisAntIgnoradas: Number(cumDespesasOpAntIgnoradas.toFixed(2)),
          DespesasOperacionaisAntTotal: Number((cumDespesasOpAntNormal + cumDespesasOpAntIgnoradas).toFixed(2)),

          DespesasPessoaisAntNormal: Number(cumDespesasPerAntNormal.toFixed(2)),
          DespesasPessoaisAntIgnoradas: Number(cumDespesasPerAntIgnoradas.toFixed(2)),
          DespesasPessoaisAntTotal: Number((cumDespesasPerAntNormal + cumDespesasPerAntIgnoradas).toFixed(2)),

          LucroPatrimonioAntNormal: Number(cumLucroAntNormal.toFixed(2)),
          LucroPatrimonioAntIgnorado: Number(cumLucroAntIgnorado.toFixed(2)),
          LucroPatrimonioAntTotal: Number((cumLucroAntNormal + cumLucroAntIgnorado).toFixed(2)),

          LucroLiquidoAntNormal: Number(cumLucroCaixaAntNormal.toFixed(2)),
          LucroLiquidoAntIgnorado: Number(cumLucroCaixaAntIgnorado.toFixed(2)),
          LucroLiquidoAntTotal: Number((cumLucroCaixaAntNormal + cumLucroCaixaAntIgnorado).toFixed(2)),

          ignoredCountAntCum: cumIgnoredCountAnt,
        });
      });

      return { dailyData, dailyTrendData, scaleLabel: 'Semanal' };
    }
  }, [dayList, txsByDate, allTxsByDateRaw, isWeeklyScale, currentStart, pastStart, pastTxsByDate, allTxsByDate, calcTotals, globalPeriod]);

  const weeklyGainsExpensesData = useMemo(() => {
    if (!dayList || dayList.length === 0) return [];
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const currentMonthStr = format(new Date(), 'yyyy-MM');

    const buildBucketEntry = (label: string, txs: Transaction[], rawTxs: Transaction[]) => {
      const { income, expense, rendimentosReserva } = calcTotals(txs);
      const normalTxs = rawTxs.filter((t) => !t.ignore_in_charts);
      const ignoredTxs = rawTxs.filter((t) => Boolean(t.ignore_in_charts));
      const norm = calcTotals(normalTxs);
      const ign = calcTotals(ignoredTxs);
      const incomeNormal = Number((norm.income + (norm.rendimentosReserva || 0)).toFixed(2));
      const incomeIgnored = Number((ign.income + (ign.rendimentosReserva || 0)).toFixed(2));
      const expenseNormal = Number(norm.expense.toFixed(2));
      const expenseIgnored = Number(ign.expense.toFixed(2));
      return {
        date: label,
        income: Number((income + (rendimentosReserva || 0)).toFixed(2)),
        expense: Number(expense.toFixed(2)),
        incomeNormal,
        incomeIgnored,
        incomeTotal: Number((incomeNormal + incomeIgnored).toFixed(2)),
        expenseNormal,
        expenseIgnored,
        expenseTotal: Number((expenseNormal + expenseIgnored).toFixed(2)),
        ignoredCount: ignoredTxs.filter((t) => (t as any).payment_status !== 'pending').length,
      };
    };

    if (activeGainsExpensesScale === 'daily') {
      const targetDays =
        dayList.length > 31
          ? dayList.filter((day) => (allTxsByDateRaw[format(day, 'yyyy-MM-dd')] || []).length > 0)
          : dayList;
      return targetDays
        .filter((day) => {
          const dayStr = format(day, 'yyyy-MM-dd');
          const { income, expense } = calcTotals(allTxsByDateRaw[dayStr] || []);
          return !(dayStr > todayStr && income === 0 && expense === 0);
        })
        .map((day) => {
          const dayStr = format(day, 'yyyy-MM-dd');
          return buildBucketEntry(format(day, 'dd/MM'), allTxsByDate[dayStr] || [], allTxsByDateRaw[dayStr] || []);
        });
    }

    if (activeGainsExpensesScale === 'monthly') {
      const monthsMap: Record<string, { start: Date; txs: Transaction[]; rawTxs: Transaction[] }> = {};
      dayList.forEach((day) => {
        const startM = startOfMonth(day);
        const mKey = format(startM, 'yyyy-MM');
        if (!monthsMap[mKey]) monthsMap[mKey] = { start: startM, txs: [], rawTxs: [] };
        const dStr = format(day, 'yyyy-MM-dd');
        if (allTxsByDate[dStr]) monthsMap[mKey].txs.push(...allTxsByDate[dStr]);
        if (allTxsByDateRaw[dStr]) monthsMap[mKey].rawTxs.push(...allTxsByDateRaw[dStr]);
      });

      return Object.keys(monthsMap)
        .sort()
        .filter((mKey) => {
          const { income, expense } = calcTotals(monthsMap[mKey].rawTxs);
          return !(mKey > currentMonthStr && income === 0 && expense === 0);
        })
        .map((mKey) => {
          const item = monthsMap[mKey];
          return buildBucketEntry(format(item.start, 'MMM/yy', { locale: ptBR }), item.txs, item.rawTxs);
        });
    }

    const weeksMap: Record<string, { start: Date; end: Date; txs: Transaction[]; rawTxs: Transaction[] }> = {};
    dayList.forEach((day) => {
      const startOfW = startOfWeek(day, { weekStartsOn: 1 });
      const startStr = format(startOfW, 'yyyy-MM-dd');
      if (!weeksMap[startStr]) {
        const endOfW = endOfWeek(day, { weekStartsOn: 1 });
        const weekTxs: Transaction[] = [];
        const weekRawTxs: Transaction[] = [];
        eachDayOfInterval({ start: startOfW, end: endOfW }).forEach((d) => {
          const dStr = format(d, 'yyyy-MM-dd');
          if (allTxsByDate[dStr]) weekTxs.push(...allTxsByDate[dStr]);
          if (allTxsByDateRaw[dStr]) weekRawTxs.push(...allTxsByDateRaw[dStr]);
        });
        weeksMap[startStr] = { start: startOfW, end: endOfW, txs: weekTxs, rawTxs: weekRawTxs };
      }
    });

    return Object.keys(weeksMap)
      .sort()
      .map((key) => weeksMap[key])
      .filter((w) => {
        if (w.rawTxs.length === 0) return false;
        const startStr = format(w.start, 'yyyy-MM-dd');
        const { income, expense } = calcTotals(w.rawTxs);
        return !(startStr > todayStr && income === 0 && expense === 0);
      })
      .map((w) =>
        buildBucketEntry(
          `Sem. ${format(w.start, 'dd/MM')}-${format(w.end, 'dd/MM')}`,
          w.txs,
          w.rawTxs
        )
      );
  }, [dayList, allTxsByDate, allTxsByDateRaw, activeGainsExpensesScale, calcTotals]);

  const marginsTrendData = useMemo(() => {
    if (!dayList || dayList.length === 0) return [];
    const groupType: 'day' | 'week' | 'month' = dayList.length <= 14 ? 'day' : dayList.length >= 180 ? 'month' : 'week';
    const segmentsMap: Record<string, { label: string; txs: Transaction[] }> = {};

    dayList.forEach((day) => {
      let key = '';
      let label = '';
      let segmentStart: Date;
      let segmentEnd: Date;
      if (groupType === 'month') {
        segmentStart = startOfMonth(day);
        segmentEnd = endOfMonth(day);
        key = format(segmentStart, 'yyyy-MM');
        label = format(segmentStart, 'MMM/yy', { locale: ptBR });
      } else if (groupType === 'week') {
        segmentStart = startOfWeek(day, { weekStartsOn: 1 });
        segmentEnd = endOfWeek(day, { weekStartsOn: 1 });
        key = format(segmentStart, 'yyyy-MM-dd');
        label = `Sem. ${format(segmentStart, 'dd/MM')}-${format(segmentEnd, 'dd/MM')}`;
      } else {
        segmentStart = startOfDay(day);
        segmentEnd = endOfDay(day);
        key = format(segmentStart, 'yyyy-MM-dd');
        label = format(segmentStart, 'dd/MM');
      }
      if (!segmentsMap[key]) {
        const segTxs: Transaction[] = [];
        eachDayOfInterval({ start: segmentStart, end: segmentEnd }).forEach((d) => {
          const dStr = format(d, 'yyyy-MM-dd');
          if (allTxsByDate[dStr]) segTxs.push(...allTxsByDate[dStr]);
        });
        segmentsMap[key] = { label, txs: segTxs };
      }
    });

    return Object.keys(segmentsMap)
      .sort()
      .map((key) => segmentsMap[key])
      .filter((seg) => seg.txs.length > 0)
      .map((seg) => {
        const { income, opExpPuro, perExp, rendimentosReserva } = calcTotals(seg.txs);
        const fatTotal = income + (rendimentosReserva || 0);
        const totalExp = opExpPuro + perExp;
        return {
          name: seg.label,
          income: Number(fatTotal.toFixed(2)),
          opMargin: Number((fatTotal > 0 ? ((fatTotal - opExpPuro) / fatTotal) * 100 : opExpPuro > 0 ? -100 : 0).toFixed(1)),
          perMargin: Number((fatTotal > 0 ? ((fatTotal - perExp) / fatTotal) * 100 : perExp > 0 ? -100 : 0).toFixed(1)),
          totalMargin: Number((fatTotal > 0 ? ((fatTotal - totalExp) / fatTotal) * 100 : totalExp > 0 ? -100 : 0).toFixed(1)),
          personalExp: Number(perExp.toFixed(2)),
          opExpPuro: Number(opExpPuro.toFixed(2)),
        };
      });
  }, [dayList, allTxsByDate, calcTotals]);

  const kmComparisonData = useMemo(() => {
    const categoriesWithKm = settings?.categories_with_km || [];
    const durationOffset = currentStart.getTime() - pastStart.getTime();
    let cumCurrKm = 0;
    let cumPastKm = 0;

    return dayList.map((currDay) => {
      const currDayStr = format(currDay, 'yyyy-MM-dd');
      const pastDayStr = format(new Date(currDay.getTime() - durationOffset), 'yyyy-MM-dd');
      (txsByDate[currDayStr] || []).forEach((t) => {
        if (categoriesWithKm.includes(t.category) && t.end_km && t.start_km && t.end_km >= t.start_km) {
          cumCurrKm += t.end_km - t.start_km;
        }
      });
      (pastTxsByDate[pastDayStr] || []).forEach((t) => {
        if (categoriesWithKm.includes(t.category) && t.end_km && t.start_km && t.end_km >= t.start_km) {
          cumPastKm += t.end_km - t.start_km;
        }
      });
      return {
        date: format(currDay, 'dd/MM'),
        Atual: Number(cumCurrKm.toFixed(1)),
        Anterior: Number(cumPastKm.toFixed(1)),
      };
    });
  }, [dayList, txsByDate, pastTxsByDate, settings, currentStart, pastStart]);

  const monthlyTrend = useMemo(() => {
    const nowDate = new Date();
    const currentMonthStr = format(nowDate, 'yyyy-MM');
    const recordedMonthStrings = new Set<string>();
    (allTransactionsAdjusted || []).forEach((t) => {
      const mStr = (t as any)._monthStr;
      if (mStr && mStr.length === 7) recordedMonthStrings.add(mStr);
    });

    let monthsList: Date[] = [];
    if (monthlyTrendPeriod === '6m') {
      monthsList = Array.from({ length: 6 }).map((_, i) => subMonths(nowDate, 5 - i));
    } else if (monthlyTrendPeriod === '12m') {
      monthsList = Array.from({ length: 12 }).map((_, i) => subMonths(nowDate, 11 - i));
    } else {
      const sortedMonths = Array.from(recordedMonthStrings).sort();
      const earliestStr = sortedMonths.length > 0 && sortedMonths[0] < '2026-03' ? sortedMonths[0] : sortedMonths[0] || '2026-03';
      const [startYear, startMonth] = earliestStr.split('-').map(Number);
      if (!isNaN(startYear) && !isNaN(startMonth)) {
        let cursor = new Date(startYear, startMonth - 1, 1);
        while (format(cursor, 'yyyy-MM') <= currentMonthStr) {
          monthsList.push(new Date(cursor));
          cursor = addMonths(cursor, 1);
        }
      }
      if (monthsList.length < 6) {
        monthsList = Array.from({ length: 6 }).map((_, i) => subMonths(nowDate, 5 - i));
      }
    }

    return monthsList
      .map((month) => {
        const monthStr = format(month, 'yyyy-MM');
        const allMonthTxs = (allTransactionsAdjusted || []).filter((t) => (t as any)._monthStr === monthStr);
        const normalMonthTxs = allMonthTxs.filter((t) => !t.ignore_in_charts);
        const ignoredMonthTxs = allMonthTxs.filter((t) => Boolean(t.ignore_in_charts));

        const norm = calcTotals(normalMonthTxs);
        const ign = calcTotals(ignoredMonthTxs);
        const tot = calcTotals(allMonthTxs);

        const faturamentoNormal = Number((norm.income + (norm.rendimentosReserva || 0)).toFixed(2));
        const despesasNormal = Number(norm.expense.toFixed(2));
        const lucroNormal = Number((norm.net + norm.reserveAporte + (norm.rendimentosReserva || 0)).toFixed(2));

        const faturamentoIgnorado = Number((ign.income + (ign.rendimentosReserva || 0)).toFixed(2));
        const despesasIgnoradas = Number(ign.expense.toFixed(2));
        const lucroIgnorado = Number((faturamentoIgnorado - despesasIgnoradas).toFixed(2));

        const faturamentoTotal = Number((tot.income + (tot.rendimentosReserva || 0)).toFixed(2));
        const despesasTotal = Number(tot.expense.toFixed(2));
        const lucroTotal = Number((tot.net + tot.reserveAporte + (tot.rendimentosReserva || 0)).toFixed(2));

        const activeTotals = showIgnoredInCharts ? tot : norm;
        const rawMonthName = format(month, 'MMM', { locale: ptBR });
        const monthLabel = rawMonthName.charAt(0).toUpperCase() + rawMonthName.slice(1).replace('.', '');
        const fullLabel = format(month, 'MMMM yyyy', { locale: ptBR });
        const ignoredCount = ignoredMonthTxs.filter((t) => (t as any).payment_status !== 'pending').length;

        return {
          monthKey: monthStr,
          month: monthLabel,
          fullMonth: fullLabel.charAt(0).toUpperCase() + fullLabel.slice(1),
          faturamento: showIgnoredInCharts ? faturamentoTotal : faturamentoNormal,
          despesas: showIgnoredInCharts ? despesasTotal : despesasNormal,
          lucro: Number(activeTotals.net.toFixed(2)),
          lucroPatrimonio: showIgnoredInCharts ? lucroTotal : lucroNormal,
          faturamentoNormal,
          despesasNormal,
          lucroNormal,
          faturamentoIgnorado,
          despesasIgnoradas,
          lucroIgnorado,
          faturamentoTotal,
          despesasTotal,
          lucroTotal,
          ignoredCount,
          txCount: (showIgnoredInCharts ? allMonthTxs : normalMonthTxs).length,
          hasTxs: allMonthTxs.length > 0,
        };
      })
      .filter((m) => (monthlyTrendPeriod === '6m' ? true : m.hasTxs || m.monthKey >= '2026-03'));
  }, [allTransactionsAdjusted, calcTotals, monthlyTrendPeriod, showIgnoredInCharts]);

  const weekdayData = useMemo(() => {
    const weekdayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const stats = Array.from({ length: 7 }).map((_, i) => ({
      index: i,
      name: weekdayNames[i],
      incomeSum: 0,
      incomeCount: 0,
      expenseSum: 0,
      expenseCount: 0,
      pizzariaSum: 0,
      pizzariaCount: 0,
      freteSum: 0,
      freteCount: 0,
    }));

    dayList.forEach((day) => {
      const dayIdx = day.getDay();
      const dayTxs = txsByDate[format(day, 'yyyy-MM-dd')] || [];
      const { income, expense } = calcTotals(dayTxs);
      const pizzariaTotal = dayTxs.filter((t) => t.category === 'Pizzaria' && t.type === 'income').reduce((acc, t) => acc + Number(t.amount), 0);
      const freteTotal = dayTxs
        .filter((t) => (t.category === 'Frete do Dia' || t.category?.toLowerCase().includes('frete')) && t.type === 'income')
        .reduce((acc, t) => acc + Number(t.amount), 0);

      if (income > 0) {
        stats[dayIdx].incomeSum += income;
        stats[dayIdx].incomeCount += 1;
      }
      if (expense > 0) {
        stats[dayIdx].expenseSum += expense;
        stats[dayIdx].expenseCount += 1;
      }
      if (pizzariaTotal > 0) {
        stats[dayIdx].pizzariaSum += pizzariaTotal;
        stats[dayIdx].pizzariaCount += 1;
      }
      if (freteTotal > 0) {
        stats[dayIdx].freteSum += freteTotal;
        stats[dayIdx].freteCount += 1;
      }
    });

    return [1, 2, 3, 4, 5, 6, 0].map((idx) => {
      const s = stats[idx];
      return {
        name: s.name,
        Ganhos: s.incomeCount > 0 ? Number((s.incomeSum / s.incomeCount).toFixed(2)) : 0,
        Despesas: s.expenseCount > 0 ? Number((s.expenseSum / s.expenseCount).toFixed(2)) : 0,
        Pizzaria: s.pizzariaCount > 0 ? Number((s.pizzariaSum / s.pizzariaCount).toFixed(2)) : 0,
        Frete: s.freteCount > 0 ? Number((s.freteSum / s.freteCount).toFixed(2)) : 0,
      };
    });
  }, [dayList, txsByDate, calcTotals]);

  const totalWeeklyPizzaria = useMemo(() => weekdayData.reduce((acc, d) => acc + (d.Pizzaria || 0), 0), [weekdayData]);
  const totalWeeklyFrete = useMemo(() => weekdayData.reduce((acc, d) => acc + (d.Frete || 0), 0), [weekdayData]);
  const totalWeeklyGanhos = useMemo(() => weekdayData.reduce((acc, d) => acc + (d.Ganhos || 0), 0), [weekdayData]);
  const totalWeeklyGastos = useMemo(() => weekdayData.reduce((acc, d) => acc + (d.Despesas || 0), 0), [weekdayData]);

  const expensesDataRaw = useMemo(() => {
    return currentPeriodTx
      .filter((t) => {
        if (t.type !== 'expense' || (t as any).payment_status === 'pending') return false;
        if (isTransferToCashReserveTx(t)) return false;
        if (t.category === 'Aporte Reserva' || (t as any).isReserveAporte || (t as any).isInvestmentTx) return false;
        if (
          (t as any).isReserveTx &&
          (t as any).reserveTxType === 'utilizacao' &&
          isInvestmentPurchaseReserveUse({
            type: 'utilizacao',
            category: (t as any).originalCategory || t.category,
            description: t.description,
            linked_investment_id: (t as any).linkedInvestmentId,
          })
        ) {
          return false;
        }
        return true;
      })
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
        return acc;
      }, {} as Record<string, number>);
  }, [currentPeriodTx]);

  const ignoredIncomeByCategory = useMemo(() => {
    return allCurrentPeriodTxRaw
      .filter((t) => Boolean(t.ignore_in_charts) && t.type === 'income' && (t as any).payment_status !== 'pending' && !(t as any).isDividendTx && !(t as any).isInvestmentTx)
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
        return acc;
      }, {} as Record<string, number>);
  }, [allCurrentPeriodTxRaw]);

  const ignoredExpensesByCategory = useMemo(() => {
    return allCurrentPeriodTxRaw
      .filter((t) => {
        if (!t.ignore_in_charts || t.type !== 'expense' || (t as any).payment_status === 'pending') return false;
        if (isTransferToCashReserveTx(t)) return false;
        if (t.category === 'Aporte Reserva' || (t as any).isReserveAporte || (t as any).isInvestmentTx) return false;
        if (
          (t as any).isReserveTx &&
          (t as any).reserveTxType === 'utilizacao' &&
          isInvestmentPurchaseReserveUse({
            type: 'utilizacao',
            category: (t as any).originalCategory || t.category,
            description: t.description,
            linked_investment_id: (t as any).linkedInvestmentId,
          })
        ) {
          return false;
        }
        return true;
      })
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
        return acc;
      }, {} as Record<string, number>);
  }, [allCurrentPeriodTxRaw]);

  const expensesData = useMemo(() => {
    const colorsMap = ['#ef4444', '#f97316', '#eab308', '#3b82f6', '#8b5cf6', '#14b8a6', '#64748b'];
    return Object.entries(expensesDataRaw)
      .map(([name, value], idx) => {
        const ign = ignoredExpensesByCategory[name] || 0;
        const numVal = value as number;
        return {
          name,
          value: numVal,
          ignoredValue: ign,
          normalValue: showIgnoredInCharts ? Math.max(0, numVal - ign) : numVal,
          totalValue: showIgnoredInCharts ? numVal : numVal + ign,
          color: colorsMap[idx % colorsMap.length],
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [expensesDataRaw, ignoredExpensesByCategory, showIgnoredInCharts]);

  const incomeByCategory = useMemo(() => {
    const raw = currentPeriodTx
      .filter((t) => t.type === 'income' && (t as any).payment_status !== 'pending' && !(t as any).isDividendTx && !(t as any).isInvestmentTx)
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
        return acc;
      }, {} as Record<string, number>);
    if (currentPeriodInvSells > 0) raw['Venda de Investimentos'] = currentPeriodInvSells;
    if (currentPeriodDivSum > 0) raw['Proventos (Investimentos)'] = currentPeriodDivSum;
    return raw;
  }, [currentPeriodTx, currentPeriodInvSells, currentPeriodDivSum]);

  const pastIncomeByCategory = useMemo(() => {
    const raw = pastPeriodTx
      .filter((t) => t.type === 'income' && (t as any).payment_status !== 'pending' && !(t as any).isDividendTx && !(t as any).isInvestmentTx)
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
        return acc;
      }, {} as Record<string, number>);
    if (pastPeriodInvSells > 0) raw['Venda de Investimentos'] = pastPeriodInvSells;
    if (pastPeriodDivSum > 0) raw['Proventos (Investimentos)'] = pastPeriodDivSum;
    return raw;
  }, [pastPeriodTx, pastPeriodInvSells, pastPeriodDivSum]);

  const incomeData = useMemo(() => {
    const incomeColorsMap = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#06b6d4', '#84cc16'];
    return Object.entries(incomeByCategory)
      .filter(([name]) => name !== 'Venda de Investimentos')
      .map(([name, value], idx) => {
        const ign = ignoredIncomeByCategory[name] || 0;
        const numVal = value as number;
        return {
          name,
          value: numVal,
          ignoredValue: ign,
          normalValue: showIgnoredInCharts ? Math.max(0, numVal - ign) : numVal,
          totalValue: showIgnoredInCharts ? numVal : numVal + ign,
          color: name === 'Proventos (Investimentos)' ? '#8b5cf6' : incomeColorsMap[idx % incomeColorsMap.length],
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [incomeByCategory, ignoredIncomeByCategory, showIgnoredInCharts]);

  const expensesByCategory = useMemo(() => {
    const raw = currentPeriodTx
      .filter((t) => {
        if (t.type !== 'expense' || (t as any).payment_status === 'pending') return false;
        if (isTransferToCashReserveTx(t)) return false;
        if (t.category === 'Aporte Reserva' || (t as any).isReserveAporte || (t as any).isInvestmentTx) return false;
        if (
          (t as any).isReserveTx &&
          (t as any).reserveTxType === 'utilizacao' &&
          isInvestmentPurchaseReserveUse({
            type: 'utilizacao',
            category: (t as any).originalCategory || t.category,
            description: t.description,
            linked_investment_id: (t as any).linkedInvestmentId,
          })
        ) {
          return false;
        }
        return true;
      })
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
        return acc;
      }, {} as Record<string, number>);
    if (currentPeriodInvBuys > 0) raw['Compra de Investimentos'] = currentPeriodInvBuys;
    return raw;
  }, [currentPeriodTx, currentPeriodInvBuys]);

  const pastExpensesByCategory = useMemo(() => {
    const raw = pastPeriodTx
      .filter((t) => {
        if (t.type !== 'expense' || (t as any).payment_status === 'pending') return false;
        if (isTransferToCashReserveTx(t)) return false;
        if (t.category === 'Aporte Reserva' || (t as any).isReserveAporte || (t as any).isInvestmentTx) return false;
        if (
          (t as any).isReserveTx &&
          (t as any).reserveTxType === 'utilizacao' &&
          isInvestmentPurchaseReserveUse({
            type: 'utilizacao',
            category: (t as any).originalCategory || t.category,
            description: t.description,
            linked_investment_id: (t as any).linkedInvestmentId,
          })
        ) {
          return false;
        }
        return true;
      })
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
        return acc;
      }, {} as Record<string, number>);
    if (pastPeriodInvBuysTotal > 0) raw['Compra de Investimentos'] = pastPeriodInvBuysTotal;
    return raw;
  }, [pastPeriodTx, pastPeriodInvBuysTotal]);

  const estimatedFuelCost = useMemo(
    () =>
      currentPeriodTx.reduce((acc, t) => {
        if (t.start_km != null && t.end_km != null && settings?.vehicle_km_per_liter && settings?.fuel_price && t.end_km - t.start_km > 0) {
          return acc + ((t.end_km - t.start_km) / settings.vehicle_km_per_liter) * settings.fuel_price;
        }
        return acc;
      }, 0),
    [currentPeriodTx, settings?.vehicle_km_per_liter, settings?.fuel_price]
  );

  const actualFuelCost = useMemo(
    () =>
      currentPeriodTx
        .filter((t) => t.type === 'expense' && (t.category === 'Combustível' || t.category === 'Combustivel'))
        .reduce((acc, t) => acc + Number(t.amount), 0),
    [currentPeriodTx]
  );

  return {
    now,
    currentStart,
    currentEnd,
    pastStart,
    pastEnd,
    currentStartTime,
    currentEndTime,
    getPeriodLabel,
    availableGainsExpensesScales,
    activeGainsExpensesScale,
    handleStepDashboardPeriod,
    ignoredSummary,
    chartTransactionsAdjusted,
    currentPeriodTx,
    pastPeriodTx,
    currentPeriodInvSells,
    currentPeriodDivSum,
    past,
    summary,
    analyticsMargins,
    allIndicatorHistoryData,
    filteredIndicatorHistoryData,
    totalInReserves,
    totalDepositedInReservesPeriod,
    totalUtilizadosInReservesPeriod,
    pastTotalUtilizadosInReservesPeriod,
    totalInvestedInPeriodCurrent,
    pastPeriodInvBuysTotal,
    reserveMovimentacaoPeriod,
    sortedReservesByLastTransaction,
    totalInvestmentEquity,
    bancaLivre,
    totalPatrimony,
    weeklyGoalStats,
    urgentBillsAlert,
    expenseWindowTotals,
    allEditableExpenseCategories,
    reconcilableIncomeCategories,
    getTrend,
    dayList,
    pastMonthsStats,
    fundamentalIndexes,
    fundamentalMonthlyHistory,
    fundamentalDailyHistory,
    indexMetadata,
    chartDataResult,
    dailyTrendData: chartDataResult.dailyTrendData,
    weeklyGainsExpensesData,
    marginsTrendData,
    kmComparisonData,
    monthlyTrend,
    weekdayData,
    totalWeeklyPizzaria,
    totalWeeklyFrete,
    totalWeeklyGanhos,
    totalWeeklyGastos,
    expensesData,
    incomeByCategory,
    pastIncomeByCategory,
    ignoredIncomeByCategory,
    incomeData,
    expensesByCategory,
    pastExpensesByCategory,
    ignoredExpensesByCategory,
    estimatedFuelCost,
    actualFuelCost,
    isPersonalOpCategory,
    availablePersonalCategories,
    currentPeriodPersonalCategoryAmounts,
  };
}
