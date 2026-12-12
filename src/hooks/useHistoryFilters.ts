import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  addDays,
  addMonths,
  addYears,
  differenceInCalendarDays,
  endOfDay,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  isWithinInterval,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
  subMonths,
  subYears,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cacheManager } from '../lib/cacheManager';
import {
  HISTORY_FILTERS_KEY,
  loadSavedFilters,
  normalizeSearchText,
  parseLocalDate,
} from '../components/history/historyUtils';
import { isOperationalCategory } from '../components/reserves/reserveUtils';
import { CreditCardConfig, extractCardTagFromTransaction } from '../lib/planningStorage';
import {
  getInvestmentTransactionNetAmount,
  isInvestmentPurchaseReserveUse,
} from '../lib/investmentCalculations';
import { compareByDateTimeAsc, compareByDateTimeDesc } from '../lib/timeUtils';
import { addBusinessDays, formatLocalDateBR, getTodayLocalDateStr } from '../lib/utils';
import type {
  CustomDateRange,
  Dividend,
  GlobalPeriod,
  InvestmentTransaction,
  Reserve,
  ReserveTransaction,
  Transaction,
  UserSettings,
} from '../types';
import type { HistoryDailyGroup } from '../components/history/HistoryDailyGroupList';

export const isTransferToCashTx = (t: any) => {
  if (!t) return false;
  if (t.isTransferToCash) return true;
  const cat = (t.category || t.originalCategory || '').toLowerCase().trim();
  const desc = (t.description || '').toLowerCase().trim();
  const isUtilizacao = (t.isReserveTx && t.reserveTxType === 'utilizacao') || t.is_reserve_use;
  const isPureResgateCategory =
    cat === 'resgate de reserva' ||
    cat === 'resgate reserva' ||
    cat === 'resgate' ||
    cat === 'transferência p/ caixa' ||
    cat === 'transferencia p/ caixa';
  const isTransferDesc =
    desc.includes('transferência para o caixa') ||
    desc.includes('transferencia para o caixa') ||
    desc.includes('p/ o caixa') ||
    desc.includes('para o caixa');
  if (isUtilizacao && (isPureResgateCategory || isTransferDesc)) return true;
  if (isPureResgateCategory || (t.isReserveTx && isTransferDesc)) return true;
  return false;
};

export const isIgnoredHistoryTx = (t: any) => {
  if (!t || !t.ignore_in_charts) return false;
  if (t.isInvestmentTx || t.isDividendTx || isTransferToCashTx(t)) return false;
  if (t.isReserveTx && t.reserveTxType !== 'utilizacao') return false;
  return true;
};

interface UseHistoryFiltersParams {
  transactions: Transaction[];
  reserveTransactions: ReserveTransaction[];
  reserves: Reserve[];
  investmentTransactions: InvestmentTransaction[];
  dividends: Dividend[];
  cards: CreditCardConfig[];
  txCardMap: Record<string, string>;
  settings: UserSettings | null;
  globalPeriod: GlobalPeriod;
  setGlobalPeriod: (p: GlobalPeriod) => void;
  customDateRange: CustomDateRange;
  setCustomDateRange: (r: CustomDateRange) => void;
}

export function useHistoryFilters({
  transactions,
  reserveTransactions,
  reserves,
  investmentTransactions,
  dividends,
  cards,
  txCardMap,
  settings,
  globalPeriod,
  setGlobalPeriod,
  customDateRange,
  setCustomDateRange,
}: UseHistoryFiltersParams) {
  const [searchParams, setSearchParams] = useSearchParams();
  const savedFilters = useMemo(() => loadSavedFilters(), []);

  const [searchTerm, setSearchTerm] = useState(savedFilters?.searchTerm || '');
  const [searchAllPeriods, setSearchAllPeriods] = useState<boolean>(savedFilters?.searchAllPeriods ?? true);
  const [filterType, setFilterType] = useState(savedFilters?.filterType || 'all');
  const [filterCategory, setFilterCategory] = useState(
    searchParams.get('category') || savedFilters?.filterCategory || 'all'
  );
  const [filterStatus, setFilterStatus] = useState(savedFilters?.filterStatus || 'all');
  const [filterPaymentStatus, setFilterPaymentStatus] = useState(savedFilters?.filterPaymentStatus || 'all');
  const [minAmount, setMinAmount] = useState(savedFilters?.minAmount || '');
  const [maxAmount, setMaxAmount] = useState(savedFilters?.maxAmount || '');
  const [sortBy, setSortBy] = useState(savedFilters?.sortBy || 'date-desc');
  const [showAdvanced, setShowAdvanced] = useState(savedFilters?.showAdvanced || false);
  const [showFuture, setShowFuture] = useState<boolean>(() =>
    Boolean(
      savedFilters?.showFuture ||
        savedFilters?.filterPaymentStatus === 'pending' ||
        savedFilters?.filterStatus === 'scheduled' ||
        savedFilters?.filterStatus === 'scheduled_30' ||
        savedFilters?.filterStatus === 'scheduled_90'
    )
  );
  const [hideIgnored, setHideIgnored] = useState<boolean>(() => Boolean(savedFilters?.hideIgnored ?? false));

  const [includeCash, setIncludeCash] = useState(savedFilters?.includeCash ?? true);
  const [includeReserves, setIncludeReserves] = useState(savedFilters?.includeReserves ?? true);
  const [includeInvestments, setIncludeInvestments] = useState(savedFilters?.includeInvestments ?? true);
  const [filterReserveId, setFilterReserveId] = useState(savedFilters?.filterReserveId || 'all');
  const [filterTicker, setFilterTicker] = useState(savedFilters?.filterTicker || 'all');
  const [activeQuickChip, setActiveQuickChip] = useState(savedFilters?.activeQuickChip || 'all');
  const [showBillsAgenda, setShowBillsAgenda] = useState(false);
  const [agendaFilterBucket, setAgendaFilterBucket] = useState<'all' | 'overdue' | 'next7' | 'next30' | 'later'>('all');

  useEffect(() => {
    const urlCategory = searchParams.get('category');
    const urlFilter = searchParams.get('filter');
    if (urlCategory || urlFilter) {
      const newParams = new URLSearchParams(searchParams.toString());
      if (urlCategory) {
        setFilterCategory(urlCategory);
        newParams.delete('category');
      }
      if (urlFilter === 'pending') {
        setShowFuture(true);
        setFilterType('expense');
        setFilterPaymentStatus('pending');
        setFilterStatus('all');
        setSortBy('date-asc');
        setIncludeCash(true);
        setIncludeReserves(true);
        setIncludeInvestments(false);
        setActiveQuickChip('pending_expenses');
        setShowBillsAgenda(true);
        newParams.delete('filter');
      }
      setSearchParams(newParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const filterState = {
      searchTerm,
      searchAllPeriods,
      filterType,
      filterCategory,
      filterStatus,
      filterPaymentStatus,
      minAmount,
      maxAmount,
      sortBy,
      showAdvanced,
      showFuture,
      hideIgnored,
      includeCash,
      includeReserves,
      includeInvestments,
      filterReserveId,
      filterTicker,
      activeQuickChip,
    };
    cacheManager.set(HISTORY_FILTERS_KEY, filterState, undefined, 'settings');
  }, [
    searchTerm,
    searchAllPeriods,
    filterType,
    filterCategory,
    filterStatus,
    filterPaymentStatus,
    minAmount,
    maxAmount,
    sortBy,
    showAdvanced,
    showFuture,
    hideIgnored,
    includeCash,
    includeReserves,
    includeInvestments,
    filterReserveId,
    filterTicker,
    activeQuickChip,
  ]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filterType !== 'all') count++;
    if (filterCategory !== 'all') count++;
    if (filterStatus !== 'all') count++;
    if (filterPaymentStatus !== 'all') count++;
    if (minAmount !== '') count++;
    if (maxAmount !== '') count++;
    if (sortBy !== 'date-desc') count++;
    if (!includeCash) count++;
    if (!includeReserves) count++;
    if (!includeInvestments) count++;
    if (filterReserveId !== 'all') count++;
    if (filterTicker !== 'all') count++;
    if (showFuture) count++;
    if (hideIgnored) count++;
    return count;
  }, [
    filterType,
    filterCategory,
    filterStatus,
    filterPaymentStatus,
    minAmount,
    maxAmount,
    sortBy,
    includeCash,
    includeReserves,
    includeInvestments,
    filterReserveId,
    filterTicker,
    showFuture,
    hideIgnored,
  ]);

  const allTransactions = useMemo(() => {
    const todayStr = getTodayLocalDateStr();

    const reserveTxsAsVirtual = (reserveTransactions || [])
      .filter(rt => {
        const rawCat = (rt.category || '').toLowerCase().trim();
        const rawDesc = (rt.description || '').toLowerCase().trim();
        const isSaleSettlement =
          rt.type === 'aporte' &&
          (Boolean(rt.linked_investment_id) ||
            rawCat === 'venda de ativos' ||
            rawDesc.includes('venda de ativo') ||
            rawDesc.includes('liq. d+2') ||
            (rawCat === 'investimentos' && rawDesc.includes('venda')));

        if (rt.linked_investment_id && !isSaleSettlement) {
          return false;
        }
        const isLinkedToDividend = (dividends || []).some(
          d =>
            d.transaction_id === rt.id ||
            rt.transaction_id === d.id ||
            ((rt.type === 'aporte' || rt.type === 'rendimento') &&
              d.ticker &&
              rt.description?.toUpperCase().includes(d.ticker.toUpperCase()) &&
              Math.abs(Number(d.amount) - Number(rt.amount)) < 0.001 &&
              (d.data_ex === rt.date || d.date === rt.date))
        );
        if (isLinkedToDividend) {
          return false;
        }
        return rt.type === 'aporte' || rt.type === 'rendimento' || rt.type === 'utilizacao';
      })
      .map(rt => {
        const matchedRes = reserves.find(r => r.id === rt.reserve_id);
        const reserveName = matchedRes ? matchedRes.name : 'Reserva';
        const isRendimento = rt.type === 'rendimento';
        const isUtilizacao = rt.type === 'utilizacao';
        const rawCat = (rt.category || '').toLowerCase().trim();
        const rawDesc = (rt.description || '').toLowerCase().trim();
        const isSaleSettlement =
          rt.type === 'aporte' &&
          (Boolean(rt.linked_investment_id) ||
            rawCat === 'venda de ativos' ||
            rawDesc.includes('venda de ativo') ||
            rawDesc.includes('liq. d+2') ||
            (rawCat === 'investimentos' && rawDesc.includes('venda')));

        const linkedInvTx = rt.linked_investment_id
          ? (investmentTransactions || []).find(it => it.id === rt.linked_investment_id)
          : undefined;
        const tickerMatch = (rt.description || '').match(/\b([A-Z]{4}\d{1,2}F?|BTC|ETH|SOL|TESOURO\S*)\b/i);
        const settlementTicker =
          linkedInvTx?.ticker?.toUpperCase() || (tickerMatch ? tickerMatch[1].toUpperCase() : undefined);
        const settlementDate = rt.due_date || rt.date;
        const isSettlementPending = isSaleSettlement
          ? rt.payment_status === 'pending' || (!rt.payment_date && settlementDate > todayStr)
          : false;

        const isTransferToCash =
          isUtilizacao &&
          (rawCat === 'resgate de reserva' ||
            rawCat === 'resgate reserva' ||
            rawCat === 'resgate' ||
            rawCat === 'transferência p/ caixa' ||
            rawCat === 'transferencia p/ caixa' ||
            rawDesc.includes('transferência para o caixa') ||
            rawDesc.includes('transferencia para o caixa') ||
            rawDesc.includes('p/ o caixa') ||
            rawDesc.includes('para o caixa'));
        const effectiveCategory = isSaleSettlement
          ? 'Liquidação D+2'
          : isRendimento
            ? 'Rendimentos'
            : isTransferToCash
              ? 'Transferência p/ Caixa'
              : isUtilizacao
                ? rt.category || matchedRes?.default_use_category || 'Manutenção'
                : 'Aporte Reserva';
        const linkedCardId = extractCardTagFromTransaction(rt as any, txCardMap, cards);
        const linkedCardObj = linkedCardId ? cards.find(c => c.id === linkedCardId) || null : null;
        return {
          id: rt.id,
          user_id: rt.user_id,
          type: isRendimento || isSaleSettlement ? 'income' : ('expense' as const),
          amount: Number(rt.amount),
          date: settlementDate,
          time: rt.time || null,
          category: effectiveCategory,
          description: isSaleSettlement
            ? rt.description || `Crédito D+2 de venda (${settlementTicker || 'Ativo'}) na reserva ${reserveName}`
            : rt.description ||
              (isTransferToCash
                ? `Transferência para o Caixa: ${reserveName}`
                : isRendimento
                  ? `Rendimento da ${reserveName}`
                  : isUtilizacao
                    ? `Utilização da ${reserveName}`
                    : `Aporte para ${reserveName}`),
          isReserveTx: true,
          reserveTxType: rt.type,
          isSaleSettlement,
          ticker: settlementTicker,
          tradeDate: linkedInvTx?.date,
          isTransferToCash,
          reserveId: rt.reserve_id,
          reserveName,
          reserveColor: isSaleSettlement
            ? '#10b981'
            : isTransferToCash
              ? '#10b981'
              : matchedRes?.color || '#ec4899',
          reserveIcon: isSaleSettlement
            ? 'CalendarClock'
            : isTransferToCash
              ? 'Landmark'
              : matchedRes?.icon || 'PiggyBank',
          created_at: rt.created_at,
          originalCategory: rt.category,
          linkedInvestmentId: rt.linked_investment_id,
          card_id: linkedCardId,
          card_name: linkedCardObj?.name || null,
          payment_status: isSaleSettlement
            ? isSettlementPending
              ? 'pending'
              : 'paid'
            : rt.payment_status || 'paid',
          payment_date: rt.payment_date,
          due_date: isSaleSettlement ? settlementDate : rt.due_date,
          is_recurring: rt.is_recurring,
          recurrence_frequency: rt.recurrence_frequency,
          recurrence_installments: rt.recurrence_installments,
          recurrence_group_id: rt.recurrence_group_id,
          installment_number: rt.installment_number,
          installment_total: rt.installment_total,
          installment_index: rt.installment_index,
          total_installments: rt.total_installments,
          ignore_in_charts: Boolean(rt.ignore_in_charts),
        } as unknown as Transaction;
      });

    const investmentTxsAsVirtual: Transaction[] = [];
    (investmentTransactions || []).forEach(it => {
      const isBuy = it.operation === 'buy';
      const costs = Number(it.costs || 0);
      const totalAmount = getInvestmentTransactionNetAmount(it);
      const settlementDate = !isBuy ? addBusinessDays(it.date, 2) : it.date;
      const linkedRt = !isBuy
        ? (reserveTransactions || []).find(rt => rt.linked_investment_id === it.id && rt.type === 'aporte')
        : undefined;
      const effectiveSettlementDate = linkedRt?.due_date || linkedRt?.date || settlementDate;

      investmentTxsAsVirtual.push({
        id: it.id,
        user_id: it.user_id,
        type: isBuy ? 'expense' : ('income' as const),
        amount: totalAmount,
        date: it.date,
        category: 'Investimentos',
        description:
          it.description ||
          (isBuy
            ? `Compra de ${it.quantity} un do ativo ${it.ticker.toUpperCase()}`
            : `Venda de ${it.quantity} un de ${it.ticker.toUpperCase()} • Liquidação D+2 em ${formatLocalDateBR(effectiveSettlementDate)}`),
        isInvestmentTx: true,
        investmentType: it.asset_type,
        investmentTxType: it.operation,
        settlementDate: !isBuy ? effectiveSettlementDate : undefined,
        ticker: it.ticker.toUpperCase(),
        quantity: it.quantity,
        price: it.price,
        costs,
        created_at: it.created_at,
      } as unknown as Transaction);

      if (!isBuy && !linkedRt && totalAmount > 0) {
        const isPendingD2 = effectiveSettlementDate > todayStr;
        investmentTxsAsVirtual.push({
          id: `d2-settlement-${it.id}`,
          user_id: it.user_id,
          type: 'income' as const,
          amount: totalAmount,
          date: effectiveSettlementDate,
          due_date: effectiveSettlementDate,
          payment_date: isPendingD2 ? undefined : effectiveSettlementDate,
          payment_status: isPendingD2 ? 'pending' : 'paid',
          category: 'Liquidação D+2',
          description: `Entrada D+2 referente à venda de ${it.quantity} un de ${it.ticker.toUpperCase()} em ${formatLocalDateBR(it.date)}`,
          isInvestmentTx: true,
          isSaleSettlement: true,
          investmentType: it.asset_type,
          investmentTxType: 'sell_settlement',
          linkedInvestmentId: it.id,
          tradeDate: it.date,
          ticker: it.ticker.toUpperCase(),
          quantity: it.quantity,
          price: it.price,
          costs,
          created_at: it.created_at,
        } as unknown as Transaction);
      }
    });

    const dividendTxsAsVirtual = (dividends || []).map(d => {
      const isProvisioned = d.status === 'provisioned';
      const displayType = d.type === 'JCP' || (d.type as string) === 'JSCP' ? 'JSCP' : d.type;
      return {
        id: d.id,
        user_id: d.user_id,
        type: 'income' as const,
        amount: Number(d.amount),
        date: d.date,
        category: 'Dividendos',
        description: isProvisioned
          ? `[A Receber] ${d.description || `Provento (${displayType}) do ativo ${d.ticker.toUpperCase()}`}`
          : `[Recebido] ${d.description || `Recebimento de proventos (${displayType}) do ativo ${d.ticker.toUpperCase()}`}`,
        isDividendTx: true,
        dividendType: displayType,
        dividendStatus: d.status,
        ticker: d.ticker.toUpperCase(),
        created_at: d.created_at,
      } as unknown as Transaction;
    });

    return [...transactions, ...reserveTxsAsVirtual, ...investmentTxsAsVirtual, ...dividendTxsAsVirtual];
  }, [transactions, reserveTransactions, reserves, investmentTransactions, dividends, cards, txCardMap]);

  const allTransactionsAdjusted = useMemo(() => {
    return allTransactions.map(t => {
      const effectiveDate = t.payment_status === 'pending' ? t.due_date || t.date : t.payment_date || t.date;
      return {
        ...t,
        date: effectiveDate,
        originalDate: t.date,
      };
    });
  }, [allTransactions]);

  const activePeriodRangeInfo = useMemo(() => {
    const now = new Date();
    let start: Date | null = null;
    let end: Date | null = null;
    let label = 'Últimos 30 dias';
    let stepUnit: 'month' | 'year' | 'days' | 'none' = 'days';

    if (filterStatus === 'scheduled') {
      start = startOfDay(addDays(now, 1));
      end = null;
      label = 'Todos os Lançamentos Futuros / Agendados';
      stepUnit = 'none';
    } else if (filterStatus === 'scheduled_30') {
      start = startOfDay(addDays(now, 1));
      end = endOfDay(addDays(now, 30));
      label = 'Futuros — Próximos 30 dias';
      stepUnit = 'days';
    } else if (filterStatus === 'scheduled_90') {
      start = startOfDay(addDays(now, 1));
      end = endOfDay(addDays(now, 90));
      label = 'Futuros — Próximos 90 dias';
      stepUnit = 'days';
    } else if (globalPeriod === 'all') {
      start = null;
      end = null;
      label = 'Todo o Histórico (Passado + Futuro)';
      stepUnit = 'none';
    } else if (globalPeriod === 'future') {
      start = startOfDay(addDays(now, 1));
      end = null;
      label = 'Todo o Futuro Agendado';
      stepUnit = 'none';
    } else if (globalPeriod === 'next30Days') {
      start = startOfDay(now);
      end = endOfDay(addDays(now, 30));
      label = 'Próximos 30 dias (Hoje + Futuro)';
      stepUnit = 'days';
    } else if (globalPeriod === 'nextMonth') {
      const nextM = addMonths(now, 1);
      start = startOfMonth(nextM);
      end = endOfMonth(nextM);
      const mName = format(nextM, "MMMM 'de' yyyy", { locale: ptBR });
      label = `${mName.charAt(0).toUpperCase() + mName.slice(1)} (Próximo Mês)`;
      stepUnit = 'month';
    } else if (globalPeriod === 'today') {
      start = startOfDay(now);
      end = endOfDay(now);
      label = `Hoje (${format(now, 'dd/MM/yyyy')})`;
      stepUnit = 'days';
    } else if (globalPeriod === 'yesterday') {
      const y = subDays(now, 1);
      start = startOfDay(y);
      end = endOfDay(y);
      label = `Ontem (${format(y, 'dd/MM/yyyy')})`;
      stepUnit = 'days';
    } else if (globalPeriod === 'last7Days') {
      start = startOfDay(subDays(now, 6));
      end = endOfDay(now);
      label = 'Últimos 7 dias';
      stepUnit = 'days';
    } else if (globalPeriod === 'last30Days') {
      start = startOfDay(subDays(now, 29));
      end = endOfDay(now);
      label = 'Últimos 30 dias';
      stepUnit = 'days';
    } else if (globalPeriod === 'last90Days') {
      start = startOfDay(subDays(now, 89));
      end = endOfDay(now);
      label = 'Últimos 90 dias';
      stepUnit = 'days';
    } else if (globalPeriod === 'week') {
      start = startOfWeek(now, { weekStartsOn: 1 });
      end = endOfWeek(now, { weekStartsOn: 1 });
      label = 'Esta Semana';
      stepUnit = 'days';
    } else if (globalPeriod === 'month') {
      start = startOfMonth(now);
      end = endOfMonth(now);
      const mName = format(now, "MMMM 'de' yyyy", { locale: ptBR });
      label = `${mName.charAt(0).toUpperCase() + mName.slice(1)} (Mês Atual)`;
      stepUnit = 'month';
    } else if (globalPeriod === 'lastMonth') {
      const lastM = subMonths(now, 1);
      start = startOfMonth(lastM);
      end = endOfMonth(lastM);
      const mName = format(lastM, "MMMM 'de' yyyy", { locale: ptBR });
      label = `${mName.charAt(0).toUpperCase() + mName.slice(1)} (Mês Passado)`;
      stepUnit = 'month';
    } else if (globalPeriod === 'last3Months') {
      start = startOfDay(subMonths(now, 3));
      end = endOfDay(now);
      label = 'Últimos 3 Meses';
      stepUnit = 'days';
    } else if (globalPeriod === 'thisYear') {
      start = startOfYear(now);
      end = endOfYear(now);
      label = `Ano de ${format(now, 'yyyy')} (Completo)`;
      stepUnit = 'year';
    } else if (globalPeriod === 'lastYear') {
      const lastY = subYears(now, 1);
      start = startOfYear(lastY);
      end = endOfYear(lastY);
      label = `Ano de ${format(lastY, 'yyyy')}`;
      stepUnit = 'year';
    } else if (globalPeriod === 'custom' && customDateRange && customDateRange.start && customDateRange.end) {
      const s = parseLocalDate(customDateRange.start);
      const e = parseLocalDate(customDateRange.end);
      start = startOfDay(s);
      end = endOfDay(e);

      const isExactMonth =
        s.getFullYear() === e.getFullYear() &&
        s.getMonth() === e.getMonth() &&
        s.getDate() === 1 &&
        e.getDate() === endOfMonth(s).getDate();

      const isExactYear =
        s.getFullYear() === e.getFullYear() &&
        s.getMonth() === 0 &&
        s.getDate() === 1 &&
        e.getMonth() === 11 &&
        e.getDate() === 31;

      if (isExactMonth) {
        const mName = format(s, "MMMM 'de' yyyy", { locale: ptBR });
        const isFutMonth = start > endOfMonth(now);
        label = `${mName.charAt(0).toUpperCase() + mName.slice(1)}${isFutMonth ? ' (Futuro)' : ''}`;
        stepUnit = 'month';
      } else if (isExactYear) {
        label = `Ano de ${format(s, 'yyyy')}`;
        stepUnit = 'year';
      } else {
        label = `${format(s, 'dd/MM/yyyy')} até ${format(e, 'dd/MM/yyyy')}`;
        stepUnit = 'days';
      }
    }

    const rangeSubLabel =
      start && end
        ? `${format(start, 'dd/MM/yyyy')} — ${format(end, 'dd/MM/yyyy')}`
        : start && !end
          ? `A partir de ${format(start, 'dd/MM/yyyy')} em diante`
          : 'Todas as datas registradas';

    return { start, end, label, rangeSubLabel, stepUnit };
  }, [globalPeriod, customDateRange, filterStatus]);

  const handleStepPeriod = (direction: -1 | 1) => {
    const now = new Date();
    if (filterStatus !== 'all') setFilterStatus('all');

    const { start, end, stepUnit } = activePeriodRangeInfo;
    const baseStart = start || startOfMonth(now);
    const baseEnd = end || endOfMonth(now);

    if (stepUnit === 'month' || globalPeriod === 'all' || globalPeriod === 'future') {
      const targetMonth = addMonths(baseStart, direction);
      const newStart = startOfMonth(targetMonth);
      const newEnd = endOfMonth(targetMonth);

      if (newStart.getFullYear() === now.getFullYear() && newStart.getMonth() === now.getMonth()) {
        setGlobalPeriod('month');
      } else if (
        newStart.getFullYear() === subMonths(now, 1).getFullYear() &&
        newStart.getMonth() === subMonths(now, 1).getMonth()
      ) {
        setGlobalPeriod('lastMonth');
      } else if (
        newStart.getFullYear() === addMonths(now, 1).getFullYear() &&
        newStart.getMonth() === addMonths(now, 1).getMonth()
      ) {
        setGlobalPeriod('nextMonth');
      } else {
        setCustomDateRange({
          start: format(newStart, 'yyyy-MM-dd'),
          end: format(newEnd, 'yyyy-MM-dd'),
        });
        setGlobalPeriod('custom');
      }
    } else if (stepUnit === 'year') {
      const targetYear = addYears(baseStart, direction);
      const newStart = startOfYear(targetYear);
      const newEnd = endOfYear(targetYear);
      if (newStart.getFullYear() === now.getFullYear()) {
        setGlobalPeriod('thisYear');
      } else if (newStart.getFullYear() === subYears(now, 1).getFullYear()) {
        setGlobalPeriod('lastYear');
      } else {
        setCustomDateRange({
          start: format(newStart, 'yyyy-MM-dd'),
          end: format(newEnd, 'yyyy-MM-dd'),
        });
        setGlobalPeriod('custom');
      }
    } else {
      const spanDays = Math.max(1, differenceInCalendarDays(baseEnd, baseStart) + 1);
      const newStart = addDays(baseStart, direction * spanDays);
      const newEnd = addDays(baseEnd, direction * spanDays);
      setCustomDateRange({
        start: format(newStart, 'yyyy-MM-dd'),
        end: format(newEnd, 'yyyy-MM-dd'),
      });
      setGlobalPeriod('custom');
    }
  };

  const availableMonthsTimeline = useMemo(() => {
    const map = new Map<
      string,
      { key: string; year: number; month: number; count: number; isFuture: boolean; isCurrent: boolean }
    >();
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    const curKey = `${curYear}-${String(curMonth).padStart(2, '0')}`;

    [-1, 0, 1].forEach(offset => {
      const d = addMonths(now, offset);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const k = `${y}-${String(m).padStart(2, '0')}`;
      map.set(k, {
        key: k,
        year: y,
        month: m,
        count: 0,
        isFuture: k > curKey,
        isCurrent: k === curKey,
      });
    });

    allTransactionsAdjusted.forEach(t => {
      if (!t.date || t.date.length < 7) return;
      const k = t.date.slice(0, 7);
      const [yStr, mStr] = k.split('-');
      const y = Number(yStr);
      const m = Number(mStr);
      if (!y || !m) return;
      const existing = map.get(k);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(k, {
          key: k,
          year: y,
          month: m,
          count: 1,
          isFuture: k > curKey,
          isCurrent: k === curKey,
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
  }, [allTransactionsAdjusted]);

  const handleSelectMonthFromTimeline = (year: number, month: number) => {
    const now = new Date();
    const isFutureMonth =
      year > now.getFullYear() || (year === now.getFullYear() && month - 1 > now.getMonth());
    if (isFutureMonth) setShowFuture(true);
    if (filterStatus !== 'all') setFilterStatus('all');

    const targetDate = new Date(year, month - 1, 1, 12, 0, 0);
    const startStr = format(startOfMonth(targetDate), 'yyyy-MM-dd');
    const endStr = format(endOfMonth(targetDate), 'yyyy-MM-dd');

    if (year === now.getFullYear() && month - 1 === now.getMonth()) {
      setGlobalPeriod('month');
    } else if (year === subMonths(now, 1).getFullYear() && month - 1 === subMonths(now, 1).getMonth()) {
      setGlobalPeriod('lastMonth');
    } else if (year === addMonths(now, 1).getFullYear() && month - 1 === addMonths(now, 1).getMonth()) {
      setGlobalPeriod('nextMonth');
    } else {
      setCustomDateRange({ start: startStr, end: endStr });
      setGlobalPeriod('custom');
    }
  };

  const periodFiltered = useMemo(() => {
    const now = new Date();
    const todayEnd = endOfDay(now);
    const tomorrowStart = startOfDay(addDays(now, 1));

    return allTransactionsAdjusted.filter(t => {
      const d = parseLocalDate(t.date);

      if (filterStatus === 'scheduled') return d > todayEnd;
      if (filterStatus === 'scheduled_30') {
        return isWithinInterval(d, { start: tomorrowStart, end: endOfDay(addDays(now, 30)) });
      }
      if (filterStatus === 'scheduled_90') {
        return isWithinInterval(d, { start: tomorrowStart, end: endOfDay(addDays(now, 90)) });
      }

      if (globalPeriod === 'all') return true;
      if (globalPeriod === 'future') return d > todayEnd;
      if (globalPeriod === 'next30Days') {
        return isWithinInterval(d, { start: startOfDay(now), end: endOfDay(addDays(now, 30)) });
      }
      if (globalPeriod === 'nextMonth') {
        const nextM = addMonths(now, 1);
        return isWithinInterval(d, { start: startOfMonth(nextM), end: endOfMonth(nextM) });
      }
      if (globalPeriod === 'today') {
        return isWithinInterval(d, { start: startOfDay(now), end: endOfDay(now) });
      }
      if (globalPeriod === 'yesterday') {
        return isWithinInterval(d, {
          start: startOfDay(subDays(now, 1)),
          end: endOfDay(subDays(now, 1)),
        });
      }
      if (globalPeriod === 'last7Days') {
        return isWithinInterval(d, { start: startOfDay(subDays(now, 6)), end: endOfDay(now) });
      }
      if (globalPeriod === 'last30Days') {
        return isWithinInterval(d, { start: startOfDay(subDays(now, 29)), end: endOfDay(now) });
      }
      if (globalPeriod === 'last90Days') {
        return isWithinInterval(d, { start: startOfDay(subDays(now, 89)), end: endOfDay(now) });
      }
      if (globalPeriod === 'week') {
        return isWithinInterval(d, {
          start: startOfWeek(now, { weekStartsOn: 1 }),
          end: endOfWeek(now, { weekStartsOn: 1 }),
        });
      }
      if (globalPeriod === 'month') {
        return isWithinInterval(d, { start: startOfMonth(now), end: endOfMonth(now) });
      }
      if (globalPeriod === 'lastMonth') {
        const lastM = subMonths(now, 1);
        return isWithinInterval(d, { start: startOfMonth(lastM), end: endOfMonth(lastM) });
      }
      if (globalPeriod === 'last3Months') {
        return isWithinInterval(d, { start: startOfDay(subMonths(now, 3)), end: endOfDay(now) });
      }
      if (globalPeriod === 'thisYear') {
        return isWithinInterval(d, { start: startOfYear(now), end: endOfYear(now) });
      }
      if (globalPeriod === 'lastYear') {
        const lastY = subYears(now, 1);
        return isWithinInterval(d, { start: startOfYear(lastY), end: endOfYear(lastY) });
      }
      if (globalPeriod === 'custom' && customDateRange && customDateRange.start && customDateRange.end) {
        try {
          const startD = parseLocalDate(customDateRange.start);
          const endD = parseLocalDate(customDateRange.end);
          if (!isNaN(startD.getTime()) && !isNaN(endD.getTime())) {
            return isWithinInterval(d, { start: startOfDay(startD), end: endOfDay(endD) });
          }
        } catch {
          return true;
        }
      }
      return true;
    });
  }, [allTransactionsAdjusted, globalPeriod, customDateRange, filterStatus]);

  const uniqueCategories = useMemo(() => {
    const cats = new Set<string>();
    allTransactionsAdjusted.forEach(t => {
      if (t.category) cats.add(t.category);
    });
    return Array.from(cats).sort((a, b) => a.localeCompare(b));
  }, [allTransactionsAdjusted]);

  const uniqueTickers = useMemo(() => {
    const tickers = new Set<string>();
    (investmentTransactions || []).forEach(tx => {
      if (tx.ticker) tickers.add(tx.ticker.toUpperCase());
    });
    (dividends || []).forEach(d => {
      if (d.ticker) tickers.add(d.ticker.toUpperCase());
    });
    return Array.from(tickers).sort();
  }, [investmentTransactions, dividends]);

  const matchesSmartTransactionSearch = useCallback(
    (t: Transaction, rawQuery: string, opCats: string[], todayStr: string) => {
      const trimmed = rawQuery.trim();
      if (!trimmed) return true;

      const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount) || 0;
      const dateObj = parseLocalDate(t.date);
      const dateBR = format(dateObj, 'dd/MM/yyyy');
      const dateShortBR = format(dateObj, 'dd/MM');
      const monthName = format(dateObj, 'MMMM', { locale: ptBR });
      const weekdayName = format(dateObj, 'EEEE', { locale: ptBR });
      const isFuture = dateObj > endOfDay(new Date());
      const isPending = t.payment_status === 'pending' || (t as any).dividendStatus === 'provisioned';
      const dueDateStr = (t.due_date || t.date || '').split('T')[0];
      const isOverdue = t.payment_status === 'pending' && dueDateStr < todayStr;
      const effectiveCat = (t as any).originalCategory || t.category || '';
      const isOp = t.type === 'expense' && isOperationalCategory(effectiveCat, opCats);

      const statusKeywords = [
        isFuture ? 'futuro agendado programado' : 'passado efetivado ativo',
        isPending ? 'pendente a pagar a receber provisionado' : 'pago quitado recebido',
        isOverdue ? 'vencido atrasado em atraso' : '',
        t.is_recurring ? 'recorrente parcelado parcela mensal semanal' : '',
        t.type === 'income' ? 'receita entrada ganho faturamento' : 'despesa saida gasto custo',
        isOp ? 'operacional' : t.type === 'expense' ? 'pessoal' : '',
        (t as any).isReserveTx ? `reserva cofrinho ${(t as any).reserveName || ''} ${(t as any).reserveTxType || ''}` : '',
        (t as any).isInvestmentTx ? `investimento ativo ${(t as any).ticker || ''}` : '',
        (t as any).isSaleSettlement ? `liquidacao d+2 d2 venda resgate a receber ${(t as any).ticker || ''}` : '',
        (t as any).isDividendTx ? `provento dividendo jscp rendimento ${(t as any).ticker || ''}` : '',
      ].join(' ');

      const searchableBlob = normalizeSearchText(
        [
          t.category,
          (t as any).originalCategory,
          t.description,
          (t as any).rawDescription,
          (t as any).ticker,
          (t as any).reserveName,
          t.id,
          dateBR,
          dateShortBR,
          t.date,
          monthName,
          weekdayName,
          amt.toFixed(2),
          amt.toFixed(2).replace('.', ','),
          String(Math.round(amt)),
          statusKeywords,
        ]
          .filter(Boolean)
          .join(' ')
      );

      const tokens = trimmed.split(/\s+/).filter(Boolean);

      return tokens.every(token => {
        const cleanToken = token.replace(/R\$\s?/gi, '').trim();

        const rangeMatch = cleanToken.match(/^(\d+(?:[.,]\d+)?)\s*(?:\.\.|-)\s*(\d+(?:[.,]\d+)?)$/);
        if (rangeMatch) {
          const minV = parseFloat(rangeMatch[1].replace(',', '.'));
          const maxV = parseFloat(rangeMatch[2].replace(',', '.'));
          if (!isNaN(minV) && !isNaN(maxV)) {
            return amt >= Math.min(minV, maxV) && amt <= Math.max(minV, maxV);
          }
        }

        const cmpMatch = cleanToken.match(/^(>=|<=|>|<|=)\s*(\d+(?:[.,]\d+)?)$/);
        if (cmpMatch) {
          const op = cmpMatch[1];
          const targetV = parseFloat(cmpMatch[2].replace(',', '.'));
          if (!isNaN(targetV)) {
            if (op === '>') return amt > targetV;
            if (op === '>=') return amt >= targetV;
            if (op === '<') return amt < targetV;
            if (op === '<=') return amt <= targetV;
            if (op === '=') return Math.abs(amt - targetV) < 0.01 || Math.floor(amt) === Math.floor(targetV);
          }
        }

        const normToken = normalizeSearchText(cleanToken);
        if (!normToken) return true;
        return searchableBlob.includes(normToken);
      });
    },
    []
  );

  const filteredTransactions = useMemo(() => {
    const opCats = settings?.operational_expense_categories || ['Combustível', 'Pedágio', 'Manutenção'];

    const isFutureFilterActive =
      filterStatus === 'scheduled' ||
      filterStatus === 'scheduled_30' ||
      filterStatus === 'scheduled_90' ||
      globalPeriod === 'future' ||
      globalPeriod === 'nextMonth' ||
      globalPeriod === 'next30Days' ||
      (globalPeriod === 'custom' &&
        Boolean(customDateRange?.start && parseLocalDate(customDateRange.start) > endOfDay(new Date())));
    const isPendingFilterActive = filterPaymentStatus === 'pending' || filterPaymentStatus === 'overdue';
    const isGlobalSearchActive = searchTerm.trim().length > 0 && searchAllPeriods;

    const baseList = isPendingFilterActive || isFutureFilterActive || isGlobalSearchActive
      ? allTransactionsAdjusted
      : periodFiltered;

    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');
    const todayEnd = endOfDay(now);
    const tomorrowStart = startOfDay(addDays(now, 1));
    const in30DaysEnd = endOfDay(addDays(now, 30));
    const in90DaysEnd = endOfDay(addDays(now, 90));

    const result = baseList.filter(t => {
      if (!showFuture && !isFutureFilterActive) {
        const dTx = parseLocalDate(t.date);
        if (dTx > todayEnd) return false;
      }

      if (hideIgnored && isIgnoredHistoryTx(t)) return false;

      const isInvestment = (t as any).isInvestmentTx || (t as any).isDividendTx;
      const isReserve = (t as any).isReserveTx;
      const isCash = !isInvestment && !isReserve;

      if (isCash && !includeCash) return false;
      if (isReserve && !includeReserves) return false;
      if (isInvestment && !includeInvestments) return false;

      if (filterReserveId !== 'all') {
        const rId = (t as any).reserveId || (t as any).reserve_id;
        if (rId !== filterReserveId) return false;
      }

      if (filterTicker !== 'all') {
        const tk = (t as any).ticker;
        if (!tk || tk.toUpperCase() !== filterTicker.toUpperCase()) return false;
      }

      if (searchTerm.trim() && !matchesSmartTransactionSearch(t, searchTerm, opCats, todayStr)) {
        return false;
      }

      const isReserveUse =
        t.is_reserve_use ||
        t.description?.startsWith('[Reserva]') ||
        ((t as any).isReserveTx === true && (t as any).reserveTxType === 'utilizacao');
      const isTransfer = isTransferToCashTx(t);

      let matchesType = true;
      if (filterType === 'all') matchesType = true;
      else if (filterType === 'transfers') matchesType = isTransfer;
      else if (filterType === 'income') matchesType = t.type === 'income' && !isTransfer;
      else if (filterType === 'expense') matchesType = t.type === 'expense' && !isTransfer;
      else if (filterType === 'opExpense') {
        const effectiveCat = (t as any).originalCategory || t.category;
        matchesType =
          t.type === 'expense' &&
          !isTransfer &&
          !isReserveUse &&
          (isOperationalCategory(effectiveCat, opCats) ||
            t.category === 'Aporte Reserva' ||
            (t as any).reserveTxType === 'aporte');
      } else if (filterType === 'perExpense') {
        const effectiveCat = (t as any).originalCategory || t.category;
        matchesType =
          t.type === 'expense' &&
          !isTransfer &&
          !isReserveUse &&
          !(
            isOperationalCategory(effectiveCat, opCats) ||
            t.category === 'Aporte Reserva' ||
            (t as any).reserveTxType === 'aporte'
          );
      } else if (filterType === 'reserveExpense') {
        matchesType = t.type === 'expense' && !isTransfer && isReserveUse;
      }
      if (!matchesType) return false;

      if (filterCategory !== 'all' && t.category !== filterCategory) return false;

      const amt = Number(t.amount);
      if (minAmount !== '' && amt < Number(minAmount)) return false;
      if (maxAmount !== '' && amt > Number(maxAmount)) return false;

      if (filterStatus !== 'all') {
        const d = parseLocalDate(t.date);
        const isFuture = d > todayEnd;
        if (filterStatus === 'confirmed' && isFuture) return false;
        if (filterStatus === 'scheduled' && !isFuture) return false;
        if (filterStatus === 'scheduled_30' && !isWithinInterval(d, { start: tomorrowStart, end: in30DaysEnd }))
          return false;
        if (filterStatus === 'scheduled_90' && !isWithinInterval(d, { start: tomorrowStart, end: in90DaysEnd }))
          return false;
      }

      if (filterPaymentStatus !== 'all') {
        const isPending = t.payment_status === 'pending' || (t as any).dividendStatus === 'provisioned';
        const isPaid = !isPending && (t.payment_status === 'paid' || !t.payment_status);
        const dueDateStr = (t.due_date || t.date || '').split('T')[0];
        const isOverdue = t.payment_status === 'pending' && dueDateStr < todayStr;

        if (filterPaymentStatus === 'pending' && !isPending) return false;
        if (filterPaymentStatus === 'overdue' && !isOverdue) return false;
        if (filterPaymentStatus === 'paid' && !isPaid) return false;
      }

      return true;
    });

    if (sortBy === 'date-desc') result.sort(compareByDateTimeDesc);
    else if (sortBy === 'date-asc') result.sort(compareByDateTimeAsc);
    else if (sortBy === 'amount-desc') result.sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0));
    else if (sortBy === 'amount-asc') result.sort((a, b) => Number(a.amount || 0) - Number(b.amount || 0));
    else if (sortBy === 'category-asc') result.sort((a, b) => (a.category || '').localeCompare(b.category || ''));
    else if (sortBy === 'category-desc') result.sort((a, b) => (b.category || '').localeCompare(a.category || ''));

    return result;
  }, [
    periodFiltered,
    allTransactionsAdjusted,
    searchTerm,
    searchAllPeriods,
    matchesSmartTransactionSearch,
    filterType,
    filterCategory,
    filterStatus,
    filterPaymentStatus,
    minAmount,
    maxAmount,
    sortBy,
    settings,
    includeCash,
    includeReserves,
    includeInvestments,
    filterReserveId,
    filterTicker,
    showFuture,
    hideIgnored,
    globalPeriod,
    customDateRange,
  ]);

  const ignoredSummary = useMemo(() => {
    const allItems = allTransactionsAdjusted
      .filter(t => isIgnoredHistoryTx(t))
      .sort((a, b) => compareByDateTimeDesc(a, b));
    const periodItems = periodFiltered
      .filter(t => isIgnoredHistoryTx(t))
      .sort((a, b) => compareByDateTimeDesc(a, b));

    const getVal = (t: Transaction) =>
      Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount) || 0;

    const allIncomeItems = allItems.filter(t => t.type === 'income');
    const allExpenseItems = allItems.filter(t => t.type !== 'income');
    const periodIncomeItems = periodItems.filter(t => t.type === 'income');
    const periodExpenseItems = periodItems.filter(t => t.type !== 'income');

    return {
      allItems,
      periodItems,
      allIncomeItems,
      allExpenseItems,
      periodIncomeItems,
      periodExpenseItems,
      allCount: allItems.length,
      periodCount: periodItems.length,
      allIncomeTotal: allIncomeItems.reduce((acc, t) => acc + getVal(t), 0),
      allExpenseTotal: allExpenseItems.reduce((acc, t) => acc + getVal(t), 0),
      periodIncomeTotal: periodIncomeItems.reduce((acc, t) => acc + getVal(t), 0),
      periodExpenseTotal: periodExpenseItems.reduce((acc, t) => acc + getVal(t), 0),
    };
  }, [allTransactionsAdjusted, periodFiltered]);

  const futureSummary = useMemo(() => {
    const todayEnd = endOfDay(new Date());
    let futureCount = 0;
    let futureIncome = 0;
    let futureExpense = 0;

    allTransactionsAdjusted.forEach(t => {
      const d = parseLocalDate(t.date);
      if (d > todayEnd) {
        const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount) || 0;
        futureCount++;
        if (t.type === 'income') futureIncome += amt;
        else futureExpense += amt;
      }
    });

    return {
      futureCount,
      futureIncome,
      futureExpense,
      futureNet: futureIncome - futureExpense,
    };
  }, [allTransactionsAdjusted]);

  const pendingSummary = useMemo(() => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const in30DaysStr = format(addDays(new Date(), 30), 'yyyy-MM-dd');
    let pendingCount = 0;
    let totalPendingAmount = 0;
    let overdueCount = 0;
    let overdueAmount = 0;
    let receivableCount = 0;
    let totalReceivableAmount = 0;

    allTransactionsAdjusted.forEach(t => {
      if (t.payment_status === 'pending' && t.type === 'expense') {
        const dueDateStr = (t.due_date || t.date || '').split('T')[0];
        if (dueDateStr <= in30DaysStr) {
          const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount) || 0;
          pendingCount++;
          totalPendingAmount += amt;
          if (dueDateStr < todayStr) {
            overdueCount++;
            overdueAmount += amt;
          }
        }
      } else if (t.type === 'income' && (t.payment_status === 'pending' || (t as any).dividendStatus === 'provisioned')) {
        const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount) || 0;
        receivableCount++;
        totalReceivableAmount += amt;
      }
    });

    return {
      pendingCount,
      totalPendingAmount,
      overdueCount,
      overdueAmount,
      receivableCount,
      totalReceivableAmount,
    };
  }, [allTransactionsAdjusted]);

  const pendingSeriesMap = useMemo(() => {
    const map: Record<string, Transaction[]> = {};
    allTransactionsAdjusted.forEach(t => {
      if (t.payment_status !== 'pending' || !t.recurrence_group_id) return;
      if (!map[t.recurrence_group_id]) map[t.recurrence_group_id] = [];
      map[t.recurrence_group_id].push(t);
    });
    Object.keys(map).forEach(gid => {
      map[gid].sort((a, b) => {
        const dA = (a.due_date || a.date || '').split('T')[0];
        const dB = (b.due_date || b.date || '').split('T')[0];
        return dA.localeCompare(dB);
      });
    });
    return map;
  }, [allTransactionsAdjusted]);

  const billsAgendaData = useMemo(() => {
    const today = startOfDay(new Date());
    const todayStr = format(today, 'yyyy-MM-dd');
    const in7Str = format(addDays(today, 7), 'yyyy-MM-dd');
    const in30Str = format(addDays(today, 30), 'yyyy-MM-dd');

    const pendingBills = allTransactionsAdjusted
      .filter(t => t.payment_status === 'pending' && t.type === 'expense')
      .sort((a, b) => {
        const dA = (a.due_date || a.date || '').split('T')[0];
        const dB = (b.due_date || b.date || '').split('T')[0];
        return dA.localeCompare(dB);
      });

    const overdue: Transaction[] = [];
    const next7: Transaction[] = [];
    const next30: Transaction[] = [];
    const later: Transaction[] = [];

    let totalAmount = 0;
    let overdueAmount = 0;
    let next7Amount = 0;
    let next30Amount = 0;
    let laterAmount = 0;

    pendingBills.forEach(t => {
      const dueStr = (t.due_date || t.date || '').split('T')[0];
      const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount) || 0;
      totalAmount += amt;

      if (dueStr < todayStr) {
        overdue.push(t);
        overdueAmount += amt;
      } else if (dueStr <= in7Str) {
        next7.push(t);
        next7Amount += amt;
      } else if (dueStr <= in30Str) {
        next30.push(t);
        next30Amount += amt;
      } else {
        later.push(t);
        laterAmount += amt;
      }
    });

    const visibleItems =
      agendaFilterBucket === 'overdue'
        ? overdue
        : agendaFilterBucket === 'next7'
          ? next7
          : agendaFilterBucket === 'next30'
            ? next30
            : agendaFilterBucket === 'later'
              ? later
              : pendingBills;

    return {
      all: pendingBills,
      visibleItems,
      totalCount: pendingBills.length,
      totalAmount: Math.round(totalAmount * 100) / 100,
      overdue,
      overdueAmount: Math.round(overdueAmount * 100) / 100,
      next7,
      next7Amount: Math.round(next7Amount * 100) / 100,
      next30,
      next30Amount: Math.round(next30Amount * 100) / 100,
      later,
      laterAmount: Math.round(laterAmount * 100) / 100,
    };
  }, [allTransactionsAdjusted, agendaFilterBucket]);

  const groupedTransactions = useMemo<HistoryDailyGroup[]>(() => {
    const groups: Record<string, HistoryDailyGroup> = {};
    const opCats = settings?.operational_expense_categories || ['Combustível', 'Pedágio', 'Manutenção'];

    filteredTransactions.forEach(t => {
      const dateObj = parseLocalDate(t.date);
      const dateKey = format(dateObj, 'yyyy-MM-dd');

      if (!groups[dateKey]) {
        groups[dateKey] = {
          date: dateObj,
          income: 0,
          opExpense: 0,
          opExpensePuro: 0,
          reserveAporte: 0,
          perExpense: 0,
          reserveExpense: 0,
          transactions: [],
        };
      }

      const isReserveUse =
        t.is_reserve_use ||
        (t as any).isReserveUseOriginal === true ||
        t.description?.startsWith('[Reserva]') ||
        ((t as any).isReserveTx === true && (t as any).reserveTxType === 'utilizacao');

      const isInvestmentReserveUse =
        (t as any).isReserveTx === true &&
        (t as any).reserveTxType === 'utilizacao' &&
        isInvestmentPurchaseReserveUse({
          type: 'utilizacao',
          category: (t as any).originalCategory || t.category,
          description: t.description,
          linked_investment_id: (t as any).linkedInvestmentId,
        });

      const isInvestmentTx = (t as any).isInvestmentTx;
      const isPending = t.payment_status === 'pending';

      if (!isPending) {
        if (isTransferToCashTx(t) || (t as any).isSaleSettlement) {
          // skip
        } else if (t.type === 'income') {
          if (
            !isInvestmentTx &&
            t.category !== 'Resgate Reserva' &&
            (!(t as any).isReserveTx || (t as any).reserveTxType === 'rendimento')
          ) {
            groups[dateKey].income += Number(t.amount);
          }
        } else {
          const isAporte = t.category === 'Aporte Reserva' || (t as any).reserveTxType === 'aporte';
          if (isInvestmentTx || isInvestmentReserveUse) {
            // skip
          } else if (isAporte) {
            groups[dateKey].opExpense += Number(t.amount);
            groups[dateKey].reserveAporte += Number(t.amount);
          } else if (isReserveUse) {
            const rawAmt = (t as any).rawAmount !== undefined ? Number((t as any).rawAmount) : Number(t.amount);
            groups[dateKey].reserveExpense += rawAmt;

            const effectiveCat = (t as any).originalCategory || t.category;
            if (isOperationalCategory(effectiveCat, opCats)) {
              groups[dateKey].opExpense += Number(t.amount);
              groups[dateKey].opExpensePuro += Number(t.amount);
            } else {
              groups[dateKey].perExpense += Number(t.amount);
            }
          } else {
            if (isOperationalCategory(t.category, opCats)) {
              groups[dateKey].opExpense += Number(t.amount);
              groups[dateKey].opExpensePuro += Number(t.amount);
            } else {
              groups[dateKey].perExpense += Number(t.amount);
            }
          }
        }
      }
      groups[dateKey].transactions.push(t);
    });

    const sortedGroups = Object.values(groups);
    sortedGroups.forEach(g => {
      g.transactions = [...g.transactions].sort((a, b) => {
        if (sortBy === 'amount-desc') return Number(b.amount || 0) - Number(a.amount || 0);
        if (sortBy === 'amount-asc') return Number(a.amount || 0) - Number(b.amount || 0);
        if (sortBy === 'date-asc') return compareByDateTimeAsc(a, b);
        return compareByDateTimeDesc(a, b);
      });
    });

    return sortedGroups.sort((a, b) =>
      sortBy === 'date-asc' ? a.date.getTime() - b.date.getTime() : b.date.getTime() - a.date.getTime()
    );
  }, [filteredTransactions, settings, sortBy]);

  const filteredTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    const includePendingInTotals =
      filterPaymentStatus === 'pending' ||
      filterPaymentStatus === 'overdue' ||
      filterStatus === 'scheduled' ||
      filterStatus === 'scheduled_30' ||
      filterStatus === 'scheduled_90' ||
      globalPeriod === 'future' ||
      globalPeriod === 'next30Days' ||
      globalPeriod === 'nextMonth';

    filteredTransactions.forEach(t => {
      if (t.payment_status === 'pending' && !includePendingInTotals) return;
      const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount);
      if (t.type === 'income') income += amt;
      else expense += amt;
    });
    return { income, expense, net: income - expense, count: filteredTransactions.length };
  }, [filteredTransactions, filterPaymentStatus, filterStatus, globalPeriod]);

  const clearAllFilters = () => {
    setSearchTerm('');
    setFilterType('all');
    setFilterCategory('all');
    setFilterStatus('all');
    setFilterPaymentStatus('all');
    setMinAmount('');
    setMaxAmount('');
    setSortBy('date-desc');
    setIncludeCash(true);
    setIncludeReserves(true);
    setIncludeInvestments(true);
    setFilterReserveId('all');
    setFilterTicker('all');
    setActiveQuickChip('all');
    setShowFuture(false);
    setHideIgnored(false);
  };

  const handleToggleShowFuture = () => {
    setShowFuture(prev => {
      const next = !prev;
      if (!next && (filterStatus === 'scheduled' || filterStatus === 'scheduled_30' || filterStatus === 'scheduled_90')) {
        setFilterStatus('all');
        if (activeQuickChip === 'future_scheduled' || activeQuickChip === 'future_receivables') {
          setActiveQuickChip('all');
        }
        setSortBy('date-desc');
      }
      return next;
    });
  };

  const handlePaymentStatusChange = (val: string) => {
    setFilterPaymentStatus(val);
    if (val === 'pending') {
      setShowFuture(true);
      setSortBy('date-asc');
      if (filterType === 'expense') setActiveQuickChip('pending_expenses');
    } else if (val === 'overdue') {
      setSortBy('date-asc');
      setActiveQuickChip('overdue');
    } else if (activeQuickChip === 'pending_expenses' || activeQuickChip === 'overdue') {
      setActiveQuickChip('all');
      if (sortBy === 'date-asc') setSortBy('date-desc');
    }
  };

  const handleQuickChipClick = (chipId: string) => {
    if (chipId !== 'all' && activeQuickChip === chipId) {
      clearAllFilters();
      return;
    }

    setActiveQuickChip(chipId);
    if (chipId === 'all') {
      clearAllFilters();
    } else if (chipId === 'future_scheduled') {
      setShowFuture(true);
      setFilterType('all');
      setFilterCategory('all');
      setFilterPaymentStatus('all');
      setFilterStatus('scheduled');
      setSortBy('date-asc');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(true);
      setSearchTerm('');
    } else if (chipId === 'pending_expenses') {
      setShowFuture(true);
      setFilterType('expense');
      setFilterCategory('all');
      setFilterPaymentStatus('pending');
      setFilterStatus('all');
      setSortBy('date-asc');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(false);
      setSearchTerm('');
    } else if (chipId === 'overdue') {
      setShowFuture(false);
      setFilterType('expense');
      setFilterCategory('all');
      setFilterPaymentStatus('overdue');
      setFilterStatus('all');
      setSortBy('date-asc');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(false);
      setSearchTerm('');
    } else if (chipId === 'future_receivables') {
      setShowFuture(true);
      setFilterType('income');
      setFilterCategory('all');
      setFilterPaymentStatus('all');
      setFilterStatus('scheduled');
      setSortBy('date-asc');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(true);
      setSearchTerm('');
    } else if (chipId === 'income') {
      setFilterType('income');
      setFilterCategory('all');
      setFilterPaymentStatus('all');
      setFilterStatus('all');
      setSortBy('date-desc');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(true);
    } else if (chipId === 'expense') {
      setFilterType('expense');
      setFilterCategory('all');
      setFilterPaymentStatus('all');
      setFilterStatus('all');
      setSortBy('date-desc');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(true);
    } else if (chipId === 'combustivel') {
      setFilterCategory('Combustível');
      setFilterType('all');
      setFilterPaymentStatus('all');
      setFilterStatus('all');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(true);
    } else if (chipId === 'uber_ifood') {
      setFilterType('all');
      setFilterCategory('all');
      setFilterPaymentStatus('all');
      setFilterStatus('all');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(true);
      setSearchTerm('uber');
    } else if (chipId === 'pizzaria') {
      setFilterCategory('Pizzaria');
      setFilterType('all');
      setFilterPaymentStatus('all');
      setFilterStatus('all');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(true);
    } else if (chipId === 'reservas') {
      setShowFuture(true);
      setFilterType('all');
      setFilterCategory('all');
      setFilterPaymentStatus('all');
      setFilterStatus('all');
      setIncludeCash(false);
      setIncludeReserves(true);
      setIncludeInvestments(false);
    } else if (chipId === 'investimentos') {
      setShowFuture(true);
      setFilterType('all');
      setFilterCategory('all');
      setFilterPaymentStatus('all');
      setFilterStatus('all');
      setIncludeCash(false);
      setIncludeReserves(false);
      setIncludeInvestments(true);
    }
  };

  return {
    searchParams,
    setSearchParams,
    searchTerm,
    setSearchTerm,
    searchAllPeriods,
    setSearchAllPeriods,
    filterType,
    setFilterType,
    filterCategory,
    setFilterCategory,
    filterStatus,
    setFilterStatus,
    filterPaymentStatus,
    minAmount,
    setMinAmount,
    maxAmount,
    setMaxAmount,
    sortBy,
    setSortBy,
    showAdvanced,
    setShowAdvanced,
    showFuture,
    setShowFuture,
    hideIgnored,
    setHideIgnored,
    includeCash,
    setIncludeCash,
    includeReserves,
    setIncludeReserves,
    includeInvestments,
    setIncludeInvestments,
    filterReserveId,
    setFilterReserveId,
    filterTicker,
    setFilterTicker,
    activeQuickChip,
    setActiveQuickChip,
    showBillsAgenda,
    setShowBillsAgenda,
    agendaFilterBucket,
    setAgendaFilterBucket,
    activeFiltersCount,
    allTransactions,
    allTransactionsAdjusted,
    activePeriodRangeInfo,
    handleStepPeriod,
    availableMonthsTimeline,
    handleSelectMonthFromTimeline,
    periodFiltered,
    uniqueCategories,
    uniqueTickers,
    filteredTransactions,
    ignoredSummary,
    futureSummary,
    pendingSummary,
    pendingSeriesMap,
    billsAgendaData,
    groupedTransactions,
    filteredTotals,
    clearAllFilters,
    handleToggleShowFuture,
    handlePaymentStatusChange,
    handleQuickChipClick,
  };
}
