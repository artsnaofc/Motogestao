import { useMemo } from 'react';
import { format } from 'date-fns';
import { toast } from '@/lib/toast';
import {
  buildLinkedReserveTxIdSet,
  doesExpenseCountForLiquido,
  getActiveRuleForDate,
  isOperationalCategory,
  isReserveOrNonOperatingTx,
  isTransferToCashReserveTx,
} from '../components/reserves/reserveUtils';
import {
  getInvestmentTransactionNetAmount,
  isInvestmentPurchaseReserveUse,
  isInvestmentSaleReserveAporte,
} from '../lib/investmentCalculations';
import { getEffectiveItemTime } from '../lib/timeUtils';
import { getTodayLocalDateStr } from '../lib/utils';
import { isTransferToCashTx } from './useHistoryFilters';
import type {
  Dividend,
  InvestmentTransaction,
  Reserve,
  ReserveTransaction,
  Transaction,
  UserSettings,
} from '../types';

interface UseHistoryMetricsParams {
  transactions: Transaction[];
  reserveTransactions: ReserveTransaction[];
  reserves: Reserve[];
  investmentTransactions: InvestmentTransaction[];
  dividends: Dividend[];
  quotes: Record<string, number>;
  settings: UserSettings | null;
  periodFiltered: Transaction[];
  filteredTransactions: Transaction[];
  hideValues: boolean;
}

export function useHistoryMetrics({
  transactions,
  reserveTransactions,
  reserves,
  investmentTransactions,
  dividends,
  quotes,
  settings,
  periodFiltered,
  filteredTransactions,
  hideValues,
}: UseHistoryMetricsParams) {
  const formatCurrency = (val: number) => {
    if (hideValues) return 'R$ •••••';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const formatCompactValue = (val: number) => {
    if (hideValues) return 'R$ •••';
    const formatted = formatCurrency(val);
    return formatted.endsWith(',00') ? formatted.slice(0, -3) : formatted;
  };

  const linkedReserveTxIds = useMemo(
    () => buildLinkedReserveTxIdSet(reserveTransactions),
    [reserveTransactions]
  );

  const getTransactionReserveContributions = (t: Transaction) => {
    if (!reserves || reserves.length === 0) return [];
    if (t.ignore_in_charts || isReserveOrNonOperatingTx(t, linkedReserveTxIds)) return [];

    return reserves
      .map(r => {
        const roundedBalance = Math.round((r.saldo_atual || 0) * 100) / 100;
        const roundedGoal = Math.round((r.meta_objetivo || 0) * 100) / 100;
        const isGoalReached = Boolean(roundedGoal > 0 && roundedBalance >= roundedGoal);
        const isPaused = r.status === 'inactive' || r.is_paused;

        if (isPaused || isGoalReached) return { reserve: r, amount: 0 };

        const isDefaultReserve = r.name === 'Reserva de Manutenção' || r.name === 'Reserva de Emergência';
        if (r.created_at && !isDefaultReserve) {
          const creationDay = r.created_at.split('T')[0];
          if (t.date < creationDay) return { reserve: r, amount: 0 };
        }

        const ruleInfo = getActiveRuleForDate(r, t.date);
        const activeRule = {
          regra_ativa: ruleInfo.regra_ativa,
          regra_tipo: ruleInfo.regra_tipo,
          regra_base: ruleInfo.regra_base,
          regra_valor: ruleInfo.regra_valor,
          regra_categorias: ruleInfo.regra_categorias || [],
        };

        if (!activeRule.regra_ativa || !activeRule.regra_tipo) return { reserve: r, amount: 0 };

        const ruleValue = Number(activeRule.regra_valor) || 0;
        const ruleCats = activeRule.regra_categorias || [];
        let rAmount = 0;

        if (activeRule.regra_tipo === 'km') {
          if (ruleCats.includes(t.category) && t.start_km != null && t.end_km != null) {
            const dist = Number(t.end_km) - Number(t.start_km);
            if (dist > 0) rAmount = dist * ruleValue;
          }
        } else if (activeRule.regra_tipo === 'bruto') {
          if (ruleCats.includes(t.category) && t.type === 'income') {
            rAmount = Number(t.amount || 0) * (ruleValue / 100);
          }
        } else if (activeRule.regra_tipo === 'fixo') {
          if (ruleCats.includes(t.category) && t.type === 'income') {
            const eligibleOnDay = transactions.filter(
              other => other.date === t.date && other.type === 'income' && ruleCats.includes(other.category)
            );
            const firstEligible = eligibleOnDay[eligibleOnDay.length - 1];
            if (firstEligible && firstEligible.id === t.id) rAmount = ruleValue;
          }
        } else if (activeRule.regra_tipo === 'liquido') {
          const factor = ruleValue / 100;
          if (t.type === 'income') {
            if (ruleCats.length === 0 || ruleCats.includes(t.category)) {
              rAmount = Number(t.amount || 0) * factor;
            }
          } else if (t.type === 'expense') {
            const tempReserve = { ...r, regra_base: activeRule.regra_base ?? r.regra_base };
            if (
              doesExpenseCountForLiquido(tempReserve, t, {
                operationalCategories: settings?.operational_expense_categories,
                linkedReserveTxIds,
              })
            ) {
              rAmount = -Number(t.amount || 0) * factor;
            }
          }
        }

        return { reserve: r, amount: rAmount };
      })
      .filter(item => item.amount !== 0);
  };

  const calculateFuel = (start: string | number | null, end: string | number | null) => {
    if (
      !settings ||
      !settings.vehicle_km_per_liter ||
      !settings.fuel_price ||
      start === null ||
      start === undefined ||
      end === null ||
      end === undefined
    ) {
      return 0;
    }
    const sKm = Number(start);
    const eKm = Number(end);
    if (eKm <= sKm) return 0;
    return ((eKm - sKm) / settings.vehicle_km_per_liter) * settings.fuel_price;
  };

  const summaries = useMemo(() => {
    let patrimonio = settings?.initial_balance || 0;
    let ganhosBrutos = 0;
    let gastosPeriodo = 0;
    let reserveAporte = 0;
    let reserveExpense = 0;
    let opExpensePuro = 0;
    let perExpense = 0;
    let rawReserveAporte = 0;
    let reserveTransferToCash = 0;
    let totalCompraInvestimento = 0;
    let totalVendaInvestimento = 0;
    let totalDividendosRecebidos = 0;

    let ignoredGanhos = 0;
    let ignoredOpExpense = 0;
    let ignoredPerExpense = 0;
    let ignoredReserveAporte = 0;
    let ignoredReserveExpense = 0;
    let ignoredIncomeCount = 0;
    let ignoredExpenseCount = 0;

    transactions.forEach(t => {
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
      if (t.type === 'income') patrimonio += amount;
      else patrimonio -= amount;
    });

    (investmentTransactions || []).forEach(tx => {
      if ((tx as any).payment_status === 'pending') return;
      if (tx.reserve_id) return;
      const amount = getInvestmentTransactionNetAmount(tx);
      if (tx.operation === 'buy') patrimonio -= amount;
      else patrimonio += amount;
    });

    (reserveTransactions || []).forEach(rt => {
      if (rt.payment_status === 'pending') return;
      if (rt.type === 'rendimento') {
        patrimonio += Number(rt.amount);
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
          patrimonio -= Number(rt.amount);
        }
      } else if (rt.type === 'aporte') {
        if (isInvestmentSaleReserveAporte(rt)) {
          patrimonio += Number(rt.amount);
        }
      }
    });

    const totalInReserves = (reserves || []).reduce((sum, r) => sum + (r.saldo_atual || 0), 0);
    const bancaLivre = patrimonio - totalInReserves;
    const opCats = settings?.operational_expense_categories || ['Combustível', 'Pedágio', 'Manutenção'];

    periodFiltered.forEach(t => {
      if (t.payment_status === 'pending') return;
      const amount = Number(t.amount);
      const isInvestment = (t as any).isInvestmentTx;
      const isDividend = (t as any).isDividendTx;

      if (isInvestment) {
        if (t.type === 'income') totalVendaInvestimento += amount;
        else totalCompraInvestimento += amount;
        return;
      }

      if (isDividend) {
        totalDividendosRecebidos += amount;
        return;
      }

      if (isTransferToCashTx(t)) {
        if (t.type === 'expense') reserveTransferToCash += amount;
        return;
      }

      const isReserveUse =
        t.is_reserve_use ||
        t.description?.startsWith('[Reserva]') ||
        ((t as any).isReserveTx === true && (t as any).reserveTxType === 'utilizacao');
      const isAporte = t.category === 'Aporte Reserva' || (t as any).reserveTxType === 'aporte';

      const isInvestmentReserveUse =
        (t as any).isReserveTx === true &&
        (t as any).reserveTxType === 'utilizacao' &&
        isInvestmentPurchaseReserveUse({
          type: 'utilizacao',
          category: (t as any).originalCategory || t.category,
          description: t.description,
          linked_investment_id: (t as any).linkedInvestmentId,
        });

      const isIgn = Boolean(t.ignore_in_charts);

      if (t.type === 'income') {
        const isReserveTx = (t as any).isReserveTx === true;
        const isInvestmentTx = (t as any).isInvestmentTx === true;
        const isSaleSettlement = (t as any).isSaleSettlement === true;
        const isResgateReserva = t.category === 'Resgate Reserva';
        const isReserveInternalTransfer =
          isReserveTx && ((t as any).reserveTxType === 'utilizacao' || (t as any).reserveTxType === 'aporte');

        if (!isInvestmentTx && !isSaleSettlement && !isResgateReserva && !isReserveInternalTransfer) {
          ganhosBrutos += amount;
          if (isIgn) {
            ignoredGanhos += amount;
            ignoredIncomeCount++;
          }
        }
      } else {
        if (isInvestmentReserveUse) return;
        if (isAporte) {
          rawReserveAporte += amount;
          if (isIgn) ignoredReserveAporte += amount;
        } else if (isReserveUse) {
          const rawAmt = (t as any).rawAmount !== undefined ? Number((t as any).rawAmount) : amount;
          reserveExpense += rawAmt;
          if (isIgn) ignoredReserveExpense += rawAmt;
          const effectiveCat = (t as any).originalCategory || t.category;
          if (isOperationalCategory(effectiveCat, opCats)) {
            opExpensePuro += amount;
            if (isIgn) {
              ignoredOpExpense += amount;
              ignoredExpenseCount++;
            }
          } else {
            perExpense += amount;
            if (isIgn) {
              ignoredPerExpense += amount;
              ignoredExpenseCount++;
            }
          }
        } else {
          if (isOperationalCategory(t.category, opCats)) {
            opExpensePuro += amount;
            if (isIgn) {
              ignoredOpExpense += amount;
              ignoredExpenseCount++;
            }
          } else {
            perExpense += amount;
            if (isIgn) {
              ignoredPerExpense += amount;
              ignoredExpenseCount++;
            }
          }
        }
      }
    });

    reserveAporte = rawReserveAporte - reserveExpense - reserveTransferToCash;
    gastosPeriodo = opExpensePuro + perExpense;
    const standardExpense = opExpensePuro + perExpense + reserveAporte;
    const lucroLiquido = ganhosBrutos - standardExpense;
    const lucroReal = lucroLiquido + reserveAporte;
    const transactionCount = periodFiltered.length;

    const ignoredGastos = ignoredOpExpense + ignoredPerExpense;
    const ignoredReserveAporteNet = ignoredReserveAporte - ignoredReserveExpense;
    const ignoredLucroLiquido = ignoredGanhos - (ignoredGastos + ignoredReserveAporteNet);
    const ignoredLucroReal = ignoredGanhos - ignoredGastos;
    const ignoredCount = ignoredIncomeCount + ignoredExpenseCount;

    return {
      patrimonio,
      bancaLivre,
      totalInReserves,
      ganhosBrutos,
      gastosPeriodo,
      lucroLiquido,
      lucroReal,
      opExpensePuro,
      perExpense,
      reserveAporte,
      reserveExpense,
      transactionCount,
      totalCompraInvestimento,
      totalVendaInvestimento,
      totalDividendosRecebidos,
      ignoredGanhos,
      ignoredGastos,
      ignoredOpExpense,
      ignoredPerExpense,
      ignoredLucroLiquido,
      ignoredLucroReal,
      ignoredIncomeCount,
      ignoredExpenseCount,
      ignoredCount,
    };
  }, [transactions, reserveTransactions, periodFiltered, settings, reserves, investmentTransactions, dividends]);

  const totalInvestmentEquity = useMemo(() => {
    const posMap: Record<string, number> = {};
    (investmentTransactions || []).forEach(tx => {
      if ((tx as any).payment_status === 'pending') return;
      const q = Number(tx.quantity);
      if (tx.operation === 'buy') posMap[tx.ticker] = (posMap[tx.ticker] || 0) + q;
      else posMap[tx.ticker] = (posMap[tx.ticker] || 0) - q;
    });

    return Object.entries(posMap).reduce((acc, [ticker, quantity]) => {
      if (quantity <= 0) return acc;
      const price = quotes?.[ticker] || 0;
      if (price > 0) return acc + price * quantity;
      const lastTx = (investmentTransactions || [])
        .filter(t => t.ticker === ticker && (t as any).payment_status !== 'pending')
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
      const fallbackPrice = lastTx ? Number(lastTx.price) : 0;
      return acc + fallbackPrice * quantity;
    }, 0);
  }, [investmentTransactions, quotes]);

  const patrimonioPorDia = useMemo(() => {
    if (!transactions) return { dailyAccumulated: [], initialBalance: 0 };

    const rtByInvId = new Map<string, ReserveTransaction>();
    const rtById = new Map<string, ReserveTransaction>();
    (reserveTransactions || []).forEach(rt => {
      if (isInvestmentSaleReserveAporte(rt)) {
        rtById.set(rt.id, rt);
        if (rt.linked_investment_id) rtByInvId.set(rt.linked_investment_id, rt);
      }
    });

    const events = [
      ...transactions
        .filter(t => t.payment_status !== 'pending')
        .map(t => {
          const effectiveDate = (t.payment_date || t.date || '').split('T')[0];
          const isReserveInternal = Boolean(
            (t as any).isReserveTx ||
              (t as any).isReserveAporte ||
              t.category === 'Aporte Reserva' ||
              t.category === 'Aporte Extra' ||
              t.category === 'Resgate Reserva' ||
              t.category === 'Resgate de Reserva'
          );
          return {
            rtId: undefined as string | undefined,
            source: undefined as string | undefined,
            date: effectiveDate,
            amount: Number(t.amount),
            type: t.type,
            category: t.category,
            isReserveTx: isReserveInternal,
            reserveTxType: undefined,
            isInvestment: false as const,
            ticker: undefined,
            operation: undefined,
            quantity: undefined,
            price: undefined,
            costs: undefined,
            reserve_id: undefined,
            linked_investment_id: undefined,
            linkedRtId: undefined as string | undefined,
            description: t.description,
            created_at: t.created_at,
          };
        }),
      ...(reserveTransactions || [])
        .filter(rt => rt.payment_status !== 'pending')
        .map(rt => {
          const effectiveDate = (rt.payment_date || rt.date || '').split('T')[0];
          return {
            rtId: rt.id as string | undefined,
            source: (rt as any).source as string | undefined,
            date: effectiveDate,
            amount: Number(rt.amount),
            type:
              rt.type === 'rendimento'
                ? ('income' as const)
                : rt.type === 'aporte'
                  ? ('income' as const)
                  : ('expense' as const),
            category: rt.category,
            isReserveTx: true as const,
            reserveTxType: rt.type,
            isInvestment: false as const,
            ticker: undefined,
            operation: undefined,
            quantity: undefined,
            price: undefined,
            costs: undefined,
            reserve_id: rt.reserve_id,
            linked_investment_id: rt.linked_investment_id,
            linkedRtId: undefined as string | undefined,
            description: rt.description,
            created_at: rt.created_at,
          };
        }),
      ...(investmentTransactions || [])
        .filter(tx => (tx as any).payment_status !== 'pending')
        .map(tx => {
          const amount = getInvestmentTransactionNetAmount(tx);
          const effectiveDate = (tx.date || '').split('T')[0];
          return {
            rtId: undefined as string | undefined,
            source: undefined as string | undefined,
            date: effectiveDate,
            amount,
            type: tx.operation === 'buy' ? ('expense' as const) : ('income' as const),
            category: undefined,
            isReserveTx: false as const,
            reserveTxType: undefined,
            isInvestment: true as const,
            ticker: tx.ticker.toUpperCase(),
            operation: tx.operation,
            quantity: Number(tx.quantity),
            price: Number(tx.price),
            costs: Number(tx.costs || 0),
            reserve_id: tx.reserve_id,
            linked_investment_id: tx.id,
            linkedRtId: tx.transaction_id as string | undefined,
            description: undefined,
            created_at: tx.created_at,
          };
        }),
    ];

    const sorted = events.sort((a, b) => {
      const dComp = a.date.localeCompare(b.date);
      if (dComp !== 0) return dComp;
      const typeOrderA = a.isInvestment ? 0 : 1;
      const typeOrderB = b.isInvestment ? 0 : 1;
      if (typeOrderA !== typeOrderB) return typeOrderA - typeOrderB;
      return (a.created_at || '').localeCompare(b.created_at || '');
    });

    let currentCash = settings?.initial_balance || 0;
    const portfolio: Record<string, number> = {};
    const clearingByRtId: Record<string, number> = {};
    const dailyAccumulated: { dateStr: string; cash: number; patrimonio: number }[] = [];

    sorted.forEach(evt => {
      const dateStr = evt.date;

      if (evt.isInvestment) {
        const qtyChange = evt.operation === 'buy' ? evt.quantity! : -evt.quantity!;
        portfolio[evt.ticker!] = (portfolio[evt.ticker!] || 0) + qtyChange;

        if (!evt.reserve_id) {
          currentCash += evt.operation === 'buy' ? -evt.amount : evt.amount;
        } else if (evt.operation === 'sell') {
          const linkedRt =
            (evt.linked_investment_id ? rtByInvId.get(evt.linked_investment_id) : undefined) ||
            (evt.linkedRtId ? rtById.get(evt.linkedRtId) : undefined);
          if (linkedRt) {
            const rtSettleDate = (linkedRt.payment_date || linkedRt.date || '').split('T')[0];
            if (linkedRt.payment_status === 'pending' || (rtSettleDate && rtSettleDate > evt.date)) {
              clearingByRtId[linkedRt.id] = Number(linkedRt.amount || evt.amount);
            }
          }
        }
      } else if (evt.isReserveTx) {
        if (evt.reserveTxType === 'rendimento') {
          currentCash += evt.amount;
        } else if (evt.reserveTxType === 'utilizacao') {
          const cat = (evt.category || '').toLowerCase().trim();
          const isPureResgateToCash =
            !evt.linked_investment_id &&
            (!cat || cat === 'resgate' || cat === 'resgate reserva' || cat === 'resgate de reserva' || cat === 'outros');
          if (!isPureResgateToCash) currentCash -= evt.amount;
        } else if (evt.reserveTxType === 'aporte') {
          if (
            isInvestmentSaleReserveAporte({
              type: 'aporte',
              category: evt.category,
              description: evt.description,
              linked_investment_id: evt.linked_investment_id,
              source: evt.source,
            })
          ) {
            currentCash += evt.amount;
            if (evt.rtId && clearingByRtId[evt.rtId] !== undefined) delete clearingByRtId[evt.rtId];
          }
        }
      } else {
        const isInternalTransfer = Boolean(
          evt.category === 'Aporte Reserva' ||
            evt.category === 'Aporte Extra' ||
            evt.category === 'Resgate Reserva' ||
            evt.category === 'Resgate de Reserva' ||
            evt.isReserveTx
        );
        if (!isInternalTransfer) {
          if (evt.type === 'income') currentCash += evt.amount;
          else currentCash -= evt.amount;
        }
      }

      const portfolioValue = Object.entries(portfolio).reduce((acc, [ticker, qty]) => {
        if (qty <= 0) return acc;
        const currentQuote = quotes?.[ticker] || 0;
        if (currentQuote > 0) return acc + currentQuote * qty;
        const lastTx = (investmentTransactions || [])
          .filter(tx => tx.ticker.toUpperCase() === ticker.toUpperCase() && (tx.date || '').split('T')[0] <= evt.date)
          .sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
        const fallbackPrice = lastTx ? Number(lastTx.price) : 0;
        return acc + fallbackPrice * qty;
      }, 0);

      const clearingTotal = Object.values(clearingByRtId).reduce((sum, val) => sum + val, 0);
      const currentPatrimonio = currentCash + portfolioValue + clearingTotal;

      const lastIndex = dailyAccumulated.findIndex(item => item.dateStr === dateStr);
      if (lastIndex !== -1) {
        dailyAccumulated[lastIndex].cash = currentCash;
        dailyAccumulated[lastIndex].patrimonio = currentPatrimonio;
      } else {
        dailyAccumulated.push({ dateStr, cash: currentCash, patrimonio: currentPatrimonio });
      }
    });

    const todayStr = getTodayLocalDateStr();
    const currentPortfolioVal = Object.entries(portfolio).reduce((acc, [ticker, qty]) => {
      if (qty <= 0) return acc;
      const currentQuote = quotes?.[ticker] || 0;
      if (currentQuote > 0) return acc + currentQuote * qty;
      const lastTx = (investmentTransactions || [])
        .filter(tx => tx.ticker.toUpperCase() === ticker.toUpperCase() && (tx.date || '').split('T')[0] <= todayStr)
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
      const fallbackPrice = lastTx ? Number(lastTx.price) : 0;
      return acc + fallbackPrice * qty;
    }, 0);

    const remainingClearingTotal = Object.values(clearingByRtId).reduce((sum, val) => sum + val, 0);
    const todayIdx = dailyAccumulated.findIndex(item => item.dateStr === todayStr);
    if (todayIdx !== -1) {
      dailyAccumulated[todayIdx].patrimonio =
        dailyAccumulated[todayIdx].cash + currentPortfolioVal + remainingClearingTotal;
    } else {
      dailyAccumulated.push({
        dateStr: todayStr,
        cash: currentCash,
        patrimonio: currentCash + currentPortfolioVal + remainingClearingTotal,
      });
      dailyAccumulated.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
    }

    return { dailyAccumulated, initialBalance: settings?.initial_balance || 0 };
  }, [transactions, reserveTransactions, investmentTransactions, settings, quotes]);

  const getPatrimonioAtDate = (date: Date) => {
    const targetStr = format(date, 'yyyy-MM-dd');
    const todayStr = getTodayLocalDateStr();
    const { dailyAccumulated, initialBalance } = patrimonioPorDia;

    const hasFutureTxs = transactions.some(
      t => t.payment_status !== 'pending' && (t.payment_date || t.date || '').split('T')[0] > targetStr
    );
    const hasFutureReserveTxs = (reserveTransactions || []).some(
      rt => rt.payment_status !== 'pending' && (rt.payment_date || rt.date || '').split('T')[0] > targetStr
    );
    const hasFutureInvTxs = (investmentTransactions || []).some(
      it => (it as any).payment_status !== 'pending' && (it.date || '').split('T')[0] > targetStr
    );

    if (targetStr >= todayStr && !hasFutureTxs && !hasFutureReserveTxs && !hasFutureInvTxs) {
      return summaries.patrimonio + totalInvestmentEquity;
    }

    let lastKnownValue = initialBalance;
    for (const item of dailyAccumulated) {
      if (item.dateStr <= targetStr) lastKnownValue = item.patrimonio;
    }
    return lastKnownValue;
  };

  const getCashAtDate = (date: Date) => {
    const targetStr = format(date, 'yyyy-MM-dd');
    const todayStr = getTodayLocalDateStr();
    const { dailyAccumulated, initialBalance } = patrimonioPorDia;

    const hasFutureTxs = transactions.some(
      t => t.payment_status !== 'pending' && (t.payment_date || t.date || '').split('T')[0] > targetStr
    );
    const hasFutureReserveTxs = (reserveTransactions || []).some(
      rt => rt.payment_status !== 'pending' && (rt.payment_date || rt.date || '').split('T')[0] > targetStr
    );

    if (targetStr >= todayStr && !hasFutureTxs && !hasFutureReserveTxs) {
      return summaries.patrimonio;
    }

    let lastKnownValue = initialBalance;
    for (const item of dailyAccumulated) {
      if (item.dateStr <= targetStr) lastKnownValue = item.cash;
    }
    return lastKnownValue;
  };

  const getReservesAtDate = (date: Date) => {
    const targetStr = format(date, 'yyyy-MM-dd');
    const todayStr = getTodayLocalDateStr();

    const hasFutureReserveTxs = (reserveTransactions || []).some(
      rt => rt.payment_status !== 'pending' && (rt.payment_date || rt.date || '').split('T')[0] > targetStr
    );

    if (targetStr >= todayStr && !hasFutureReserveTxs) {
      return summaries.totalInReserves;
    }

    let total = 0;
    (reserves || []).forEach(r => {
      const isDefaultReserve = r.name === 'Reserva de Manutenção' || r.name === 'Reserva de Emergência';
      let shouldIncludeInitial = true;
      if (r.created_at && !isDefaultReserve) {
        const creationDayStr = r.created_at.split('T')[0];
        if (creationDayStr > targetStr) shouldIncludeInitial = false;
      }
      if (shouldIncludeInitial) total += Number(r.saldo_inicial || 0);
    });

    (reserveTransactions || []).forEach(rt => {
      if (rt.payment_status === 'pending') return;
      const rtDateStr = (rt.payment_date || rt.date || '').split('T')[0];
      if (rtDateStr <= targetStr) {
        if (rt.type === 'aporte' || rt.type === 'rendimento') total += Number(rt.amount);
        else if (rt.type === 'utilizacao') total -= Number(rt.amount);
      }
    });
    return total;
  };

  const getBancaAtDate = (date: Date) => {
    const targetStr = format(date, 'yyyy-MM-dd');
    const todayStr = getTodayLocalDateStr();

    const hasFutureTxs = transactions.some(
      t => t.payment_status !== 'pending' && (t.payment_date || t.date || '').split('T')[0] > targetStr
    );
    const hasFutureReserveTxs = (reserveTransactions || []).some(
      rt => rt.payment_status !== 'pending' && (rt.payment_date || rt.date || '').split('T')[0] > targetStr
    );

    if (targetStr >= todayStr && !hasFutureTxs && !hasFutureReserveTxs) {
      return summaries.bancaLivre;
    }
    return getCashAtDate(date) - getReservesAtDate(date);
  };

  const { avgDailyEarnings, raceCount } = useMemo(() => {
    const incomeTxs = periodFiltered.filter(t => {
      if (t.type !== 'income' || t.payment_status === 'pending') return false;
      const isReserveTx = (t as any).isReserveTx === true;
      const isInvestmentTx = (t as any).isInvestmentTx === true;
      const isResgateReserva = t.category === 'Resgate Reserva';
      const isReserveInternalTransfer =
        isReserveTx && ((t as any).reserveTxType === 'utilizacao' || (t as any).reserveTxType === 'aporte');
      return !isInvestmentTx && !isResgateReserva && !isReserveInternalTransfer;
    });

    const activeDays = new Set(incomeTxs.map(t => t.date.slice(0, 10))).size;
    return {
      avgDailyEarnings: activeDays > 0 ? (summaries.ganhosBrutos || 0) / activeDays : 0,
      raceCount: incomeTxs.length,
    };
  }, [periodFiltered, summaries.ganhosBrutos]);

  const { pctBanca, pctReserva, pctInvestimento } = useMemo(() => {
    const bPrice = Math.max(0, summaries.bancaLivre);
    const rPrice = Math.max(0, summaries.totalInReserves);
    const iPrice = Math.max(0, totalInvestmentEquity);
    const divisor = bPrice + rPrice + iPrice || 1;
    return {
      pctBanca: (bPrice / divisor) * 100,
      pctReserva: (rPrice / divisor) * 100,
      pctInvestimento: (iPrice / divisor) * 100,
    };
  }, [summaries.bancaLivre, summaries.totalInReserves, totalInvestmentEquity]);

  const { pctOp, pctPer } = useMemo(() => {
    const op = Math.max(0, summaries.opExpensePuro);
    const pe = Math.max(0, summaries.perExpense);
    const divisor = op + pe || 1;
    return {
      pctOp: (op / divisor) * 100,
      pctPer: (pe / divisor) * 100,
    };
  }, [summaries.opExpensePuro, summaries.perExpense]);

  const handleExportCSV = () => {
    if (!filteredTransactions || filteredTransactions.length === 0) {
      toast.error('Nenhum lançamento para exportar.');
      return;
    }

    const headers = ['Data', 'Hora', 'Tipo', 'Categoria', 'Descrição', 'Valor (R$)', 'Origem', 'Detalhes (KM/Entregas)'];
    const rows = filteredTransactions.map(t => {
      const isIncome = t.type === 'income';
      const amountVal = (t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount;
      const isReserve = (t as any).isReserveTx;
      const isInv = (t as any).isInvestmentTx;
      const isDiv = (t as any).isDividendTx;

      let origin = 'Conta / Caixa';
      if (isReserve) origin = `Reserva (${(t as any).reserveName || ''})`;
      else if (isInv) origin = `Investimento (${(t as any).ticker || ''})`;
      else if (isDiv) origin = `Dividendo (${(t as any).ticker || ''})`;

      let details = '';
      if (t.start_km != null && t.end_km != null) {
        details = `KM: ${t.start_km} -> ${t.end_km} (${Number(t.end_km) - Number(t.start_km)} km)`;
      } else if (t.category === 'Pizzaria' && t.deliveries != null) {
        details = `Entregas: ${t.deliveries}${t.out_of_neighborhood ? ` (Fora: ${t.out_of_neighborhood})` : ''}`;
      }

      const cleanDesc = (t.description || '').replace(/"/g, '""').replace(/\n/g, ' ');
      const rowTime = getEffectiveItemTime(t) || '';

      return [
        t.date,
        rowTime,
        isIncome ? 'Receita' : 'Despesa',
        `"${t.category}"`,
        `"${cleanDesc}"`,
        amountVal.toFixed(2).replace('.', ','),
        `"${origin}"`,
        `"${details}"`,
      ].join(';');
    });

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `extrato_financeiro_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Extrato CSV baixado com sucesso!');
  };

  return {
    formatCurrency,
    formatCompactValue,
    getTransactionReserveContributions,
    calculateFuel,
    summaries,
    totalInvestmentEquity,
    getPatrimonioAtDate,
    getBancaAtDate,
    avgDailyEarnings,
    raceCount,
    pctBanca,
    pctReserva,
    pctInvestimento,
    pctOp,
    pctPer,
    handleExportCSV,
  };
}
