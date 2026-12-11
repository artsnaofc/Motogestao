import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { toast } from '@/lib/toast';
import { cacheManager } from '../lib/cacheManager';
import { getEffectiveUserId } from '../lib/authUtils';
import { syncQueueManager } from '../lib/syncQueue';
import { planningStorage, CreditCardConfig, extractCardTagFromTransaction } from '../lib/planningStorage';
import { parseLocalDate } from '../components/history/historyUtils';
import { findMatchingReserveForExpense } from '../components/reserves/reserveUtils';
import {
  RecurrenceFrequency,
  buildNextRecurringReserveTransaction,
  buildNextRecurringTransaction,
  calculateNextOccurrence,
  generateUUID,
  getFrequencyLabel,
  hasExistingNextOccurrence,
  isAutoRenewRecurring,
  stripRecurrenceSuffix,
} from '../lib/recurrenceUtils';
import {
  getCurrentLocalTimeStr,
  getEffectiveItemTime,
  setRtTimeEntry,
  setTxTimeEntry,
} from '../lib/timeUtils';
import { getTodayLocalDateStr } from '../lib/utils';
import { isVehicleRelatedCategory } from '../lib/vehicleUtils';
import type { Reserve, ReserveTransaction, Transaction, UserSettings } from '../types';

interface UseHistoryMutationsParams {
  historyUserId: string;
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  reserveTransactions: ReserveTransaction[];
  setReserveTransactions: React.Dispatch<React.SetStateAction<ReserveTransaction[]>>;
  reserves: Reserve[];
  cards: CreditCardConfig[];
  txCardMap: Record<string, string>;
  setTxCardMap: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  settings: UserSettings | null;
  pendingSeriesMap: Record<string, Transaction[]>;
  filteredTransactions: Transaction[];
  refreshData: (silent?: boolean) => Promise<void>;
  updateTransaction: (id: string, data: Partial<Transaction>, opts?: { silent?: boolean }) => Promise<void>;
  deleteTransaction: (id: string, opts?: { silent?: boolean }) => Promise<void>;
  addReserveTransaction: (data: any, opts?: { silent?: boolean }) => Promise<string>;
  updateReserveTransaction: (id: string, data: Partial<ReserveTransaction>, opts?: { silent?: boolean }) => Promise<void>;
  deleteReserveTransaction: (id: string, opts?: { silent?: boolean }) => Promise<void>;
  deleteInvestmentTransaction: (id: string) => Promise<void>;
  deleteDividend: (id: string) => Promise<void>;
}

export function useHistoryMutations({
  historyUserId,
  transactions,
  setTransactions,
  reserveTransactions,
  setReserveTransactions,
  reserves,
  cards,
  txCardMap,
  setTxCardMap,
  settings,
  pendingSeriesMap,
  filteredTransactions,
  refreshData,
  updateTransaction,
  deleteTransaction,
  addReserveTransaction,
  updateReserveTransaction,
  deleteReserveTransaction,
  deleteInvestmentTransaction,
  deleteDividend,
}: UseHistoryMutationsParams) {
  const activeReservesList = useMemo(() => (reserves || []).filter(r => r.status !== 'inactive'), [reserves]);

  // Selection states
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Quick Settle & Series Reconciliation States
  const [settleItem, setSettleItem] = useState<Transaction | null>(null);
  const [settlePaymentDate, setSettlePaymentDate] = useState<string>(getTodayLocalDateStr());
  const [settlePaymentTime, setSettlePaymentTime] = useState<string>(() => getCurrentLocalTimeStr());
  const [settleReserveId, setSettleReserveId] = useState<string>('__cash__');
  const [isSettling, setIsSettling] = useState(false);
  const [instantSettlingId, setInstantSettlingId] = useState<string | null>(null);
  const [settleSeriesItem, setSettleSeriesItem] = useState<Transaction | null>(null);
  const [settleSeriesCount, setSettleSeriesCount] = useState<number>(2);
  const [settleSeriesDate, setSettleSeriesDate] = useState<string>(getTodayLocalDateStr());
  const [isSettlingSeries, setIsSettlingSeries] = useState(false);

  // Edit Modal States
  const [editItem, setEditItem] = useState<Transaction | null>(null);
  const [saving, setSaving] = useState(false);
  const [editAmount, setEditAmount] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editType, setEditType] = useState<'income' | 'expense'>('income');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editPaymentStatus, setEditPaymentStatus] = useState<'paid' | 'pending'>('paid');
  const [editPaymentDate, setEditPaymentDate] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editCustomSecondaryDate, setEditCustomSecondaryDate] = useState(false);
  const [editIgnoreInCharts, setEditIgnoreInCharts] = useState(false);

  const [editIsRecurring, setEditIsRecurring] = useState(false);
  const [editRecurrenceMode, setEditRecurrenceMode] = useState<'auto' | 'fixed'>('auto');
  const [editRecurrenceFrequency, setEditRecurrenceFrequency] = useState<RecurrenceFrequency>('monthly');
  const [editRecurrenceInstallments, setEditRecurrenceInstallments] = useState('12');
  const [editGenerateFuture, setEditGenerateFuture] = useState(true);
  const [editApplyScope, setEditApplyScope] = useState<'single' | 'future' | 'all'>('single');
  const [editRecurrenceAmountMode, setEditRecurrenceAmountMode] = useState<'installment' | 'total'>('installment');

  const [editStartKm, setEditStartKm] = useState('');
  const [editEndKm, setEditEndKm] = useState('');
  const [editDeliveries, setEditDeliveries] = useState('');
  const [editOutOfNeighborhood, setEditOutOfNeighborhood] = useState('');
  const [editVehicleId, setEditVehicleId] = useState<string>('');

  const [editIsReserve, setEditIsReserve] = useState(false);
  const [editReserveId, setEditReserveId] = useState('');
  const [editReserveTxType, setEditReserveTxType] = useState<'aporte' | 'utilizacao' | 'rendimento'>('aporte');
  const [editReserveCategory, setEditReserveCategory] = useState('');
  const [editUseReserve, setEditUseReserve] = useState(false);
  const [editCardId, setEditCardId] = useState<string>('__none__');
  const [editOriginalDate, setEditOriginalDate] = useState<string>('');

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleteConfirmType, setDeleteConfirmType] = useState<
    'transaction' | 'reserve_transaction' | 'investment_transaction' | 'dividend' | null
  >(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const isEditCategoryVehicleRelated = useMemo(() => {
    if (!editCategory) return false;
    return isVehicleRelatedCategory(
      editCategory,
      editCategory === 'Pizzaria' ? 'pizzaria' : editCategory === 'Frete do Dia' ? 'frete' : null,
      editType,
      settings
    );
  }, [editCategory, editType, settings]);

  const selectedReserve = (reserves || []).find(r => r.id === editReserveId);

  const editGroupSiblings = useMemo(() => {
    const gid = editItem?.recurrence_group_id;
    if (!gid) return [];
    const pool: any[] = editIsReserve ? reserveTransactions || [] : transactions || [];
    return pool
      .filter(item => item.recurrence_group_id === gid)
      .sort((a, b) => {
        const ia = Number(a.installment_number || a.installment_index || 0);
        const ib = Number(b.installment_number || b.installment_index || 0);
        if (ia !== ib && ia > 0 && ib > 0) return ia - ib;
        return String(a.due_date || a.date || '').localeCompare(String(b.due_date || b.date || ''));
      });
  }, [editItem, editIsReserve, reserveTransactions, transactions]);

  const isInvestmentManagedTx = (t: Transaction) =>
    Boolean((t as any).isInvestmentTx || (t as any).isDividendTx || (t as any).isSaleSettlement);

  const toggleSelectId = (id: string) => {
    const target = filteredTransactions.find(t => t.id === id);
    if (target && isInvestmentManagedTx(target)) return;
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllFiltered = () => {
    const selectableIds = filteredTransactions.filter(t => !isInvestmentManagedTx(t)).map(t => t.id);
    if (selectedIds.size === selectableIds.length && selectableIds.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(selectableIds));
    }
  };

  const selectedTotals = useMemo(() => {
    let total = 0;
    filteredTransactions.forEach(t => {
      if (selectedIds.has(t.id)) {
        if (t.payment_status === 'pending') return;
        const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount);
        total += t.type === 'income' ? amt : -amt;
      }
    });
    return { total, count: selectedIds.size };
  }, [selectedIds, filteredTransactions]);

  const handleOpenSettle = (t: Transaction) => {
    setSettleItem(t);
    setSettlePaymentDate(getTodayLocalDateStr());
    setSettlePaymentTime(getCurrentLocalTimeStr());
    if ((t as any).isReserveTx && (t as any).reserveId) {
      setSettleReserveId((t as any).reserveId);
    } else {
      setSettleReserveId('__cash__');
    }
  };

  const handleConfirmSettle = async () => {
    if (!settleItem || isSettling) return;
    setIsSettling(true);
    try {
      const effectiveUid = historyUserId || (await getEffectiveUserId()) || settleItem.user_id || 'local';
      const isReserveTx = Boolean((settleItem as any).isReserveTx);
      const finalPaymentDate = settlePaymentDate || getTodayLocalDateStr();
      const finalPaymentTime = settlePaymentTime || getEffectiveItemTime(settleItem) || getCurrentLocalTimeStr();
      const matchedCardId = extractCardTagFromTransaction(settleItem as any, txCardMap, cards);
      const matchedCardObj = matchedCardId ? cards.find(c => c.id === matchedCardId) || null : null;
      const rawDesc = ((settleItem as any).rawDescription || settleItem.description || settleItem.category || '').trim();
      const cleanDesc =
        rawDesc.replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim() || settleItem.category || 'Conta quitada';
      const cardTaggedDesc = matchedCardObj ? `[Cartão ${matchedCardObj.name}] ${cleanDesc}` : rawDesc || cleanDesc;

      if (isReserveTx) {
        if (settleReserveId !== '__cash__') {
          const targetResId = settleReserveId || (settleItem as any).reserveId;
          await updateReserveTransaction(settleItem.id, {
            reserve_id: targetResId,
            description: cardTaggedDesc,
            payment_status: 'paid',
            payment_date: finalPaymentDate,
            time: finalPaymentTime,
          });
          if (matchedCardId) {
            planningStorage.linkTxsToCard(effectiveUid, [settleItem.id], matchedCardId);
            setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
          }
        } else {
          const newTxId = generateUUID();
          const baseDate = ((settleItem.due_date || settleItem.date || finalPaymentDate) as string).split('T')[0];
          const newTxPayload: Transaction = {
            id: newTxId,
            user_id: effectiveUid,
            type: 'expense',
            amount: Number(settleItem.amount),
            date: baseDate,
            time: finalPaymentTime,
            due_date: settleItem.due_date || baseDate,
            category: (settleItem as any).originalCategory || settleItem.category || 'Outros',
            description: cardTaggedDesc,
            payment_status: 'paid',
            payment_date: finalPaymentDate,
            card_id: matchedCardObj ? matchedCardObj.id : null,
            card_name: matchedCardObj ? matchedCardObj.name : null,
            is_recurring: Boolean(settleItem.is_recurring),
            recurrence_frequency: settleItem.recurrence_frequency,
            recurrence_installments: settleItem.recurrence_installments ?? null,
            recurrence_group_id: settleItem.recurrence_group_id ?? null,
            installment_number: settleItem.installment_number ?? null,
            installment_total: settleItem.installment_total ?? null,
            installment_index: (settleItem as any).installment_index ?? null,
            total_installments: (settleItem as any).total_installments ?? null,
            vehicle_id: settleItem.vehicle_id || null,
            ignore_in_charts: Boolean(settleItem.ignore_in_charts),
            created_at: new Date().toISOString(),
          };
          setTxTimeEntry(effectiveUid, newTxId, finalPaymentTime);
          syncQueueManager.enqueue('transactions', 'insert', newTxId, newTxPayload);
          setTransactions(prev => {
            const next = [newTxPayload, ...prev];
            cacheManager.set(`transactions_${effectiveUid}`, next, undefined, 'transactions');
            cacheManager.set('last_known_transactions', next, undefined, 'transactions');
            return next;
          });
          if (matchedCardObj) {
            planningStorage.linkTxsToCard(effectiveUid, [newTxId], matchedCardObj.id);
          }
          planningStorage.unlinkTxFromCard(effectiveUid, settleItem.id);
          setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
          await deleteReserveTransaction(settleItem.id, { silent: true });
        }
      } else if (settleItem.type === 'expense' && settleReserveId !== '__cash__') {
        const chosenReserve = (reserves || []).find(r => r.id === settleReserveId);
        const groupId =
          settleItem.recurrence_group_id || (isAutoRenewRecurring(settleItem) ? generateUUID() : null);
        const newRtId = await addReserveTransaction(
          {
            reserve_id: settleReserveId,
            type: 'utilizacao',
            amount: Number(settleItem.amount),
            date: settleItem.date,
            time: finalPaymentTime,
            due_date: settleItem.due_date || settleItem.date,
            category: settleItem.category,
            description: cardTaggedDesc,
            payment_status: 'paid',
            payment_date: finalPaymentDate,
            is_recurring: Boolean(settleItem.is_recurring),
            recurrence_frequency: settleItem.recurrence_frequency,
            recurrence_installments: settleItem.recurrence_installments ?? null,
            recurrence_group_id: groupId,
            installment_number: settleItem.installment_number ?? null,
            installment_total: settleItem.installment_total ?? null,
            installment_index: (settleItem as any).installment_index ?? null,
            total_installments: (settleItem as any).total_installments ?? null,
            vehicle_id: settleItem.vehicle_id || undefined,
            ignore_in_charts: Boolean(settleItem.ignore_in_charts),
          },
          { silent: true }
        );

        if (matchedCardId && newRtId) {
          planningStorage.linkTxsToCard(effectiveUid, [newRtId], matchedCardId);
        }
        planningStorage.unlinkTxFromCard(effectiveUid, settleItem.id);
        setTxCardMap(planningStorage.getTxCardMap(effectiveUid));

        await deleteTransaction(settleItem.id, { silent: true });

        if (isAutoRenewRecurring(settleItem) && groupId) {
          const baseDate = ((settleItem.due_date || settleItem.date || finalPaymentDate) as string).split('T')[0];
          const freq = settleItem.recurrence_frequency || 'monthly';
          const nextDate = calculateNextOccurrence(baseDate, freq, 1);
          const nextNum =
            (Number(settleItem.installment_number || (settleItem as any).installment_index || 1) || 1) + 1;
          const nextRtId = await addReserveTransaction(
            {
              reserve_id: settleReserveId,
              type: 'utilizacao',
              amount: Number(settleItem.amount),
              date: nextDate,
              time: finalPaymentTime,
              due_date: nextDate,
              category: settleItem.category,
              description: stripRecurrenceSuffix(cardTaggedDesc) || settleItem.category,
              payment_status: 'pending',
              payment_date: null,
              is_recurring: true,
              recurrence_frequency: freq,
              recurrence_installments: null,
              recurrence_group_id: groupId,
              installment_number: nextNum,
              installment_total: null,
              installment_index: nextNum,
              total_installments: null,
              vehicle_id: settleItem.vehicle_id || undefined,
              ignore_in_charts: Boolean(settleItem.ignore_in_charts),
            },
            { silent: true }
          );
          if (matchedCardId && nextRtId) {
            planningStorage.linkTxsToCard(effectiveUid, [nextRtId], matchedCardId);
            setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
          }
          if (newRtId) {
            toast.info(
              `Próxima conta recorrente agendada na reserva para ${format(parseLocalDate(nextDate), 'dd/MM/yyyy')}!`
            );
          }
        }
        toast.success(`Conta quitada usando a reserva "${chosenReserve?.name || 'Reserva'}"!`);
        setSettleItem(null);
        await refreshData(true);
        return;
      } else {
        await updateTransaction(settleItem.id, {
          payment_status: 'paid',
          payment_date: finalPaymentDate,
          time: finalPaymentTime,
        });
      }
      toast.success(
        settleItem.type === 'income' ? 'Entrada confirmada com sucesso!' : 'Despesa quitada com sucesso!'
      );
      setSettleItem(null);
      await refreshData(true);
    } catch {
      toast.error('Erro ao registrar quitação.');
    } finally {
      setIsSettling(false);
    }
  };

  const handleInstantSettle = async (t: Transaction) => {
    if (instantSettlingId) return;
    setInstantSettlingId(t.id);
    try {
      const isReserveTx = (t as any).isReserveTx;
      const todayStr = getTodayLocalDateStr();
      const nowTimeStr = getCurrentLocalTimeStr();
      if (isReserveTx) {
        await updateReserveTransaction(t.id, {
          payment_status: 'paid',
          payment_date: todayStr,
          time: nowTimeStr,
        });
      } else {
        await updateTransaction(t.id, {
          payment_status: 'paid',
          payment_date: todayStr,
          time: nowTimeStr,
        });
      }
      toast.success('Conta quitada com 1 clique!');
      await refreshData(true);
    } catch {
      toast.error('Erro ao quitar conta.');
    } finally {
      setInstantSettlingId(null);
    }
  };

  const handleOpenSettleSeries = (t: Transaction) => {
    if (!t.recurrence_group_id) return;
    const siblings = pendingSeriesMap[t.recurrence_group_id] || [];
    setSettleSeriesItem(t);
    setSettleSeriesCount(Math.min(3, Math.max(1, siblings.length)));
    setSettleSeriesDate(getTodayLocalDateStr());
  };

  const handleConfirmSettleSeries = async () => {
    if (!settleSeriesItem?.recurrence_group_id || isSettlingSeries) return;
    const siblings = pendingSeriesMap[settleSeriesItem.recurrence_group_id] || [];
    const targetItems = siblings.slice(0, Math.max(1, Math.min(settleSeriesCount, siblings.length)));
    if (targetItems.length === 0) return;

    setIsSettlingSeries(true);
    try {
      const payDate = settleSeriesDate || getTodayLocalDateStr();
      for (const item of targetItems) {
        const isRes = (item as any).isReserveTx;
        if (isRes) {
          await updateReserveTransaction(item.id, {
            payment_status: 'paid',
            payment_date: payDate,
          });
        } else {
          await updateTransaction(
            item.id,
            {
              payment_status: 'paid',
              payment_date: payDate,
            },
            { silent: true }
          );
        }
      }
      toast.success(`${targetItems.length} parcela(s) quitada(s) com sucesso!`);
      setSettleSeriesItem(null);
      await refreshData(true);
    } catch {
      toast.error('Erro ao quitar parcelas da série.');
    } finally {
      setIsSettlingSeries(false);
    }
  };

  const openEdit = (t: Transaction) => {
    const isRt = (t as any).isReserveTx || (t as any).isReserveAporte;
    const isReserveUse =
      t.is_reserve_use ||
      (t as any).isReserveUseOriginal ||
      t.description?.startsWith('[Reserva]') ||
      (t as any).rawDescription?.startsWith('[Reserva]');

    const tAmount = (t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount;
    const tDescription = (t as any).rawDescription !== undefined ? (t as any).rawDescription : t.description;
    const normDate = (d?: string | null) => (d ? String(d).split('T')[0] : '');

    const initStatus = t.payment_status || 'paid';
    const initDate = normDate(t.date);
    const initPay = normDate(t.payment_date);
    const initDue = normDate(t.due_date);
    setEditPaymentStatus(initStatus);
    setEditPaymentDate(initPay || initDate);
    setEditDueDate(initDue || initDate);
    setEditCustomSecondaryDate(
      t.type === 'expense' &&
        (initStatus === 'pending' ? Boolean(initDue && initDue !== initDate) : Boolean(initPay && initPay !== initDate))
    );

    const isRecurring = Boolean(t.is_recurring);
    setEditIsRecurring(isRecurring);
    setEditRecurrenceMode(isRecurring ? (isAutoRenewRecurring(t) ? 'auto' : 'fixed') : 'auto');
    setEditRecurrenceFrequency((t.recurrence_frequency as RecurrenceFrequency) || 'monthly');
    setEditRecurrenceInstallments(
      String(t.recurrence_installments || (t as any).total_installments || (t as any).installment_total || 12)
    );
    setEditGenerateFuture(!isRecurring);
    setEditApplyScope('single');
    setEditRecurrenceAmountMode('installment');

    const detectedCardId = extractCardTagFromTransaction(t as any, txCardMap, cards) || '__none__';
    setEditCardId(detectedCardId);
    setEditOriginalDate(initDue || initDate);
    const cleanedDescForEdit = String(tDescription || '').replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim();

    if (isRt) {
      setEditIsReserve(true);
      setEditUseReserve(true);
      setEditItem(t);
      setEditReserveId((t as any).reserveId || activeReservesList[0]?.id || '');
      setEditReserveTxType((t as any).reserveTxType || 'aporte');
      setEditAmount(tAmount.toString());
      setEditDate(t.date);
      setEditTime(getEffectiveItemTime(t) || '');
      setEditDesc(cleanedDescForEdit);
      setEditReserveCategory((t as any).reserveCategory || (t as any).originalCategory || '');
      setEditVehicleId((t as any).vehicle_id || '');
      setEditIgnoreInCharts(false);

      const matchRt = (reserveTransactions || []).find(r => r.id === t.id);
      if (matchRt) {
        const rtStatus = matchRt.payment_status || t.payment_status || 'paid';
        const rtBaseDate = normDate(matchRt.date || t.date);
        const rtPay = normDate(matchRt.payment_date || t.payment_date);
        const rtDue = normDate(matchRt.due_date || t.due_date);
        setEditTime(getEffectiveItemTime(matchRt) || getEffectiveItemTime(t) || '');
        setEditPaymentStatus(rtStatus);
        setEditPaymentDate(rtPay || rtBaseDate);
        setEditDueDate(rtDue || rtBaseDate);
        setEditOriginalDate(rtDue || rtBaseDate);
        setEditCustomSecondaryDate(
          (matchRt.type === 'utilizacao' || (t as any).reserveTxType === 'utilizacao') &&
            (rtStatus === 'pending' ? Boolean(rtDue && rtDue !== rtBaseDate) : Boolean(rtPay && rtPay !== rtBaseDate))
        );
        if ((matchRt as any).vehicle_id) setEditVehicleId((matchRt as any).vehicle_id);
        const isRec = Boolean(matchRt.is_recurring ?? t.is_recurring);
        setEditIsRecurring(isRec);
        setEditRecurrenceMode(isRec ? (isAutoRenewRecurring(matchRt) ? 'auto' : 'fixed') : 'auto');
        setEditRecurrenceFrequency((matchRt.recurrence_frequency || t.recurrence_frequency || 'monthly') as RecurrenceFrequency);
        setEditRecurrenceInstallments(
          String(
            matchRt.recurrence_installments ||
              t.recurrence_installments ||
              (t as any).total_installments ||
              (t as any).installment_total ||
              12
          )
        );
        setEditGenerateFuture(!isRec);
        setEditApplyScope('single');
        setEditIgnoreInCharts(Boolean(matchRt.ignore_in_charts ?? t.ignore_in_charts));
      } else {
        setEditIgnoreInCharts(Boolean(t.ignore_in_charts));
      }
    } else if (isReserveUse) {
      const matchRt = (reserveTransactions || []).find(
        rt => rt.type === 'utilizacao' && rt.date === t.date && Math.abs(Number(rt.amount) - Number(tAmount)) < 0.01
      );
      if (matchRt) {
        setEditIsReserve(true);
        setEditUseReserve(true);
        setEditItem({
          ...t,
          id: matchRt.id,
          is_recurring: matchRt.is_recurring,
          recurrence_frequency: matchRt.recurrence_frequency,
          recurrence_installments: matchRt.recurrence_installments,
          recurrence_group_id: matchRt.recurrence_group_id,
          installment_number: matchRt.installment_number || (matchRt as any).installment_index,
          installment_total: matchRt.installment_total || (matchRt as any).total_installments,
          payment_status: matchRt.payment_status,
          payment_date: matchRt.payment_date,
          due_date: matchRt.due_date,
        });
        setEditReserveId(matchRt.reserve_id);
        setEditReserveTxType('utilizacao');
        setEditAmount(matchRt.amount.toString());
        setEditDate(matchRt.date);
        setEditTime(getEffectiveItemTime(matchRt) || getEffectiveItemTime(t) || '');
        setEditDesc(
          matchRt.description
            ? matchRt.description.replace(/^\[Reserva\]\s*/, '').replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim()
            : ''
        );
        setEditReserveCategory(matchRt.category || '');
        setEditVehicleId(t.vehicle_id || (matchRt as any).vehicle_id || '');

        const rtStatus = matchRt.payment_status || t.payment_status || 'paid';
        const rtBaseDate = normDate(matchRt.date || t.date);
        const rtPay = normDate(matchRt.payment_date || t.payment_date);
        const rtDue = normDate(matchRt.due_date || t.due_date);
        setEditPaymentStatus(rtStatus);
        setEditPaymentDate(rtPay || rtBaseDate);
        setEditDueDate(rtDue || rtBaseDate);
        setEditOriginalDate(rtDue || rtBaseDate);
        setEditCustomSecondaryDate(
          rtStatus === 'pending' ? Boolean(rtDue && rtDue !== rtBaseDate) : Boolean(rtPay && rtPay !== rtBaseDate)
        );
        const isRec = Boolean(matchRt.is_recurring ?? t.is_recurring);
        setEditIsRecurring(isRec);
        setEditRecurrenceMode(isRec ? (isAutoRenewRecurring(matchRt) ? 'auto' : 'fixed') : 'auto');
        setEditRecurrenceFrequency((matchRt.recurrence_frequency || t.recurrence_frequency || 'monthly') as RecurrenceFrequency);
        setEditRecurrenceInstallments(
          String(
            matchRt.recurrence_installments ||
              t.recurrence_installments ||
              (t as any).total_installments ||
              (t as any).installment_total ||
              12
          )
        );
        setEditGenerateFuture(!isRec);
        setEditApplyScope('single');
        setEditIgnoreInCharts(Boolean(matchRt.ignore_in_charts ?? t.ignore_in_charts));
      } else {
        setEditIsReserve(false);
        setEditUseReserve(false);
        const matchRes = t.type === 'expense' ? findMatchingReserveForExpense(t.category, activeReservesList) : null;
        setEditReserveId(matchRes?.id || activeReservesList[0]?.id || '');
        setEditItem(t);
        setEditType(t.type);
        setEditAmount(tAmount.toString());
        setEditCategory(t.category);
        setEditDesc(cleanedDescForEdit);
        setEditDate(t.date);
        setEditTime(getEffectiveItemTime(t) || '');
        setEditStartKm(t.start_km?.toString() || '');
        setEditEndKm(t.end_km?.toString() || '');
        setEditDeliveries(t.deliveries?.toString() || '');
        setEditOutOfNeighborhood(t.out_of_neighborhood?.toString() || '');
        setEditVehicleId(t.vehicle_id || '');
        setEditIgnoreInCharts(Boolean(t.ignore_in_charts));
      }
    } else {
      setEditIsReserve(false);
      setEditUseReserve(false);
      const matchRes = t.type === 'expense' ? findMatchingReserveForExpense(t.category, activeReservesList) : null;
      setEditReserveId(matchRes?.id || activeReservesList[0]?.id || '');
      setEditItem(t);
      setEditType(t.type);
      setEditAmount(tAmount.toString());
      setEditCategory(t.category);
      setEditDesc(cleanedDescForEdit);
      setEditDate(t.date);
      setEditTime(getEffectiveItemTime(t) || '');
      setEditStartKm(t.start_km?.toString() || '');
      setEditEndKm(t.end_km?.toString() || '');
      setEditDeliveries(t.deliveries?.toString() || '');
      setEditOutOfNeighborhood(t.out_of_neighborhood?.toString() || '');
      setEditVehicleId(t.vehicle_id || '');
      setEditIgnoreInCharts(Boolean(t.ignore_in_charts));
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem || saving) return;
    setSaving(true);

    if (editIsReserve) {
      try {
        const finalAmt = Number(editAmount);
        if (isNaN(finalAmt) || finalAmt <= 0) {
          toast.error('Informe um valor válido maior que zero.');
          setSaving(false);
          return;
        }

        const matchedRes = reserves.find(r => r.id === editReserveId);
        const reserveName = matchedRes ? matchedRes.name : 'Reserva';
        const defaultDesc =
          editReserveTxType === 'aporte'
            ? `Aporte para ${reserveName}`
            : editReserveTxType === 'rendimento'
              ? ''
              : `Uso da reserva ${reserveName}`;

        let finalReserveCat = editReserveCategory;
        if (matchedRes && matchedRes.require_category_on_use === false) {
          finalReserveCat = matchedRes.default_use_category || matchedRes.name;
        } else {
          finalReserveCat = editReserveCategory !== 'none' && editReserveCategory ? editReserveCategory : '';
        }

        const oldRt = (reserveTransactions || []).find(r => r.id === editItem.id);
        const effectivePaymentStatus = editReserveTxType === 'utilizacao' ? editPaymentStatus : 'paid';
        const effectivePaymentDate =
          editReserveTxType === 'utilizacao' && editPaymentStatus === 'paid'
            ? (editCustomSecondaryDate ? editPaymentDate : editDate) || editDate
            : editReserveTxType !== 'utilizacao'
              ? editDate
              : null;
        const effectiveDueDate =
          editReserveTxType === 'utilizacao' && editPaymentStatus === 'pending'
            ? (editCustomSecondaryDate ? editDueDate : editDate) || editDate
            : null;

        const finalVehicleId = editVehicleId === '__none__' || !editVehicleId.trim() ? undefined : editVehicleId.trim();
        const effectiveUid = historyUserId || (await getEffectiveUserId()) || oldRt?.user_id || 'local';
        const chosenCard =
          editReserveTxType === 'utilizacao' && editCardId !== '__none__'
            ? cards.find(c => c.id === editCardId) || null
            : null;
        const withCardDesc = (baseText: string) => {
          const clean = baseText.replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim() || finalReserveCat || 'Despesa';
          return chosenCard ? `[Cartão ${chosenCard.name}] ${clean}` : clean;
        };

        if (editReserveTxType === 'utilizacao' && !editUseReserve) {
          const newTxId = generateUUID();
          const shouldAuto = editIsRecurring && editRecurrenceMode === 'auto';
          const isConvertingToFixed = !oldRt?.is_recurring && editIsRecurring && editRecurrenceMode === 'fixed';
          const numInstallments = Math.max(2, Math.min(60, Number(editRecurrenceInstallments) || 12));
          const currentGroup = oldRt?.recurrence_group_id || (editIsRecurring ? generateUUID() : null);
          const currentInstNum = isConvertingToFixed
            ? 1
            : oldRt?.installment_number || (oldRt as any)?.installment_index || 1;
          const baseInstAmt =
            isConvertingToFixed && editRecurrenceAmountMode === 'total'
              ? Math.floor((finalAmt / numInstallments) * 100) / 100
              : finalAmt;
          const remCents =
            isConvertingToFixed && editRecurrenceAmountMode === 'total'
              ? Math.round((finalAmt - baseInstAmt * numInstallments) * 100) / 100
              : 0;
          const firstInstAmt = Math.round((baseInstAmt + remCents) * 100) / 100;

          const cleanLabelNoSuffix = stripRecurrenceSuffix(editDesc.trim()) || defaultDesc;
          const firstDescText = isConvertingToFixed
            ? `${cleanLabelNoSuffix} (1/${numInstallments})`
            : shouldAuto
              ? cleanLabelNoSuffix
              : editDesc.trim() || defaultDesc;

          const newTxPayload: Transaction = {
            id: newTxId,
            user_id: effectiveUid,
            type: 'expense',
            amount: isConvertingToFixed ? firstInstAmt : finalAmt,
            date: editDate,
            time: editTime || null,
            due_date: effectiveDueDate || editDate,
            category: finalReserveCat || matchedRes?.default_use_category || 'Outras Despesas',
            description: withCardDesc(firstDescText),
            payment_status: effectivePaymentStatus,
            payment_date: effectivePaymentDate,
            card_id: chosenCard ? chosenCard.id : null,
            card_name: chosenCard ? chosenCard.name : null,
            card_installments: isConvertingToFixed && chosenCard ? numInstallments : undefined,
            card_installment_index: isConvertingToFixed && chosenCard ? 1 : undefined,
            vehicle_id: finalVehicleId || null,
            ignore_in_charts: editIgnoreInCharts,
            is_recurring: editIsRecurring,
            recurrence_frequency: editIsRecurring ? editRecurrenceFrequency : undefined,
            recurrence_installments: editIsRecurring && !shouldAuto ? numInstallments : null,
            recurrence_group_id: currentGroup,
            installment_number: editIsRecurring ? currentInstNum : null,
            installment_total: editIsRecurring && !shouldAuto ? numInstallments : null,
            installment_index: editIsRecurring ? currentInstNum : null,
            total_installments: editIsRecurring && !shouldAuto ? numInstallments : null,
            created_at: new Date().toISOString(),
          };
          setTxTimeEntry(effectiveUid, newTxId, editTime || null);

          const createdCashTxs: Transaction[] = [newTxPayload];
          const cardLinkIds: string[] = chosenCard ? [newTxId] : [];
          syncQueueManager.enqueue('transactions', 'insert', newTxId, newTxPayload);

          if (isConvertingToFixed && editGenerateFuture && numInstallments > 1 && currentGroup) {
            for (let i = 2; i <= numInstallments; i++) {
              const instId = generateUUID();
              const instDate = calculateNextOccurrence(editDate, editRecurrenceFrequency, i - 1);
              const instDueDate =
                effectivePaymentStatus === 'pending' && effectiveDueDate
                  ? calculateNextOccurrence(effectiveDueDate, editRecurrenceFrequency, i - 1)
                  : instDate;
              const instPayload: Transaction = {
                id: instId,
                user_id: effectiveUid,
                type: 'expense',
                amount: baseInstAmt,
                date: instDate,
                time: editTime || null,
                due_date: instDueDate,
                category: finalReserveCat || matchedRes?.default_use_category || 'Outras Despesas',
                description: withCardDesc(`${cleanLabelNoSuffix} (${i}/${numInstallments})`),
                payment_status: 'pending',
                payment_date: null,
                card_id: chosenCard ? chosenCard.id : null,
                card_name: chosenCard ? chosenCard.name : null,
                card_installments: chosenCard ? numInstallments : null,
                card_installment_index: chosenCard ? i : null,
                vehicle_id: finalVehicleId || null,
                ignore_in_charts: editIgnoreInCharts,
                is_recurring: true,
                recurrence_frequency: editRecurrenceFrequency,
                recurrence_installments: numInstallments,
                recurrence_group_id: currentGroup,
                installment_number: i,
                installment_total: numInstallments,
                installment_index: i,
                total_installments: numInstallments,
                created_at: new Date().toISOString(),
              };
              setTxTimeEntry(effectiveUid, instId, editTime || null);
              createdCashTxs.push(instPayload);
              if (chosenCard) cardLinkIds.push(instId);
              syncQueueManager.enqueue('transactions', 'insert', instId, instPayload);
            }
          }

          setTransactions(prev => {
            const next = [...createdCashTxs, ...prev];
            cacheManager.set(`transactions_${effectiveUid}`, next, undefined, 'transactions');
            cacheManager.set('last_known_transactions', next, undefined, 'transactions');
            return next;
          });

          planningStorage.unlinkTxFromCard(effectiveUid, editItem.id);
          if (chosenCard && cardLinkIds.length > 0) {
            planningStorage.linkTxsToCard(effectiveUid, cardLinkIds, chosenCard.id);
          }
          setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
          await deleteReserveTransaction(editItem.id, { silent: true });

          toast.success(
            isConvertingToFixed && editGenerateFuture
              ? `Movido para o Caixa Livre e convertido em ${numInstallments}x parcelas!`
              : chosenCard
                ? `Movido para a fatura do ${chosenCard.name} (Caixa Livre)!`
                : 'Lançamento movido da reserva para o Caixa Livre!'
          );
          setEditItem(null);
          await refreshData(true);
          setSaving(false);
          return;
        }

        if (editReserveTxType === 'utilizacao') {
          if (chosenCard) {
            planningStorage.linkTxsToCard(effectiveUid, [editItem.id], chosenCard.id);
          } else {
            planningStorage.unlinkTxFromCard(effectiveUid, editItem.id);
          }
          setTxCardMap(planningStorage.getTxCardMap(effectiveUid));

          const existingSiblings = editGroupSiblings.length > 0 ? editGroupSiblings : oldRt ? [oldRt] : [];
          const currentInstNumForScope = oldRt?.installment_number || (oldRt as any)?.installment_index || 1;
          const currentOrderIdx = existingSiblings.findIndex(r => r.id === editItem.id);
          const siblingsToAlsoUpdate =
            oldRt?.recurrence_group_id && editApplyScope !== 'single'
              ? editApplyScope === 'all'
                ? existingSiblings.filter(r => r.id !== editItem.id)
                : existingSiblings.filter((r, idx) =>
                    currentOrderIdx >= 0
                      ? idx > currentOrderIdx
                      : (r.installment_number || (r as any).installment_index || 0) > currentInstNumForScope
                  )
              : [];

          if (editIsRecurring && editRecurrenceMode === 'auto') {
            const currentGroup = oldRt?.recurrence_group_id || generateUUID();
            const currentInstNum = oldRt?.installment_number || (oldRt as any)?.installment_index || 1;
            const cleanBaseDesc = withCardDesc(stripRecurrenceSuffix(editDesc.trim()) || defaultDesc);

            await updateReserveTransaction(
              editItem.id,
              {
                reserve_id: editReserveId,
                type: 'utilizacao',
                amount: finalAmt,
                date: editDate,
                time: editTime || null,
                category: finalReserveCat || undefined,
                description: cleanBaseDesc,
                payment_status: effectivePaymentStatus,
                payment_date: effectivePaymentDate,
                due_date: effectiveDueDate,
                vehicle_id: finalVehicleId,
                is_recurring: true,
                recurrence_frequency: editRecurrenceFrequency,
                recurrence_installments: undefined,
                recurrence_group_id: currentGroup,
                installment_number: currentInstNum,
                installment_total: undefined,
                installment_index: currentInstNum,
                total_installments: undefined,
                ignore_in_charts: editIgnoreInCharts,
              },
              { silent: true }
            );

            if (siblingsToAlsoUpdate.length > 0) {
              const sibIds = siblingsToAlsoUpdate.map(r => r.id);
              if (chosenCard) {
                planningStorage.linkTxsToCard(effectiveUid, sibIds, chosenCard.id);
              } else {
                sibIds.forEach(sid => planningStorage.unlinkTxFromCard(effectiveUid, sid));
              }
              setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
              const sibIdSet = new Set(sibIds);
              setReserveTransactions(prev => {
                const updated = prev.map(rt =>
                  sibIdSet.has(rt.id)
                    ? {
                        ...rt,
                        reserve_id: editReserveId,
                        amount: finalAmt,
                        category: finalReserveCat || undefined,
                        description: cleanBaseDesc,
                        vehicle_id: finalVehicleId,
                        recurrence_frequency: editRecurrenceFrequency,
                        ignore_in_charts: editIgnoreInCharts,
                      }
                    : rt
                );
                cacheManager.set(`reserve_transactions_${effectiveUid}`, updated, undefined, 'reserves');
                return updated;
              });
              siblingsToAlsoUpdate.forEach(rt => {
                syncQueueManager.enqueue('reserve_transactions', 'update', rt.id, {
                  reserve_id: editReserveId,
                  amount: finalAmt,
                  category: finalReserveCat || undefined,
                  description: cleanBaseDesc,
                  vehicle_id: finalVehicleId,
                  recurrence_frequency: editRecurrenceFrequency,
                  ignore_in_charts: editIgnoreInCharts,
                });
              });
            }

            if (effectivePaymentStatus === 'paid' && oldRt?.payment_status !== 'pending') {
              const userId = effectiveUid;
              const baseDate = (effectiveDueDate || editDate || getTodayLocalDateStr()).split('T')[0];
              const nextDate = calculateNextOccurrence(baseDate, editRecurrenceFrequency, 1);
              const syntheticSource: ReserveTransaction = {
                id: editItem.id,
                user_id: userId,
                reserve_id: editReserveId,
                type: 'utilizacao',
                amount: finalAmt,
                date: editDate,
                time: editTime || null,
                due_date: effectiveDueDate,
                category: finalReserveCat || undefined,
                description: cleanBaseDesc,
                payment_status: 'paid',
                payment_date: effectivePaymentDate,
                vehicle_id: finalVehicleId,
                is_recurring: true,
                recurrence_frequency: editRecurrenceFrequency,
                recurrence_group_id: currentGroup,
                installment_number: currentInstNum,
                ignore_in_charts: editIgnoreInCharts,
              };
              if (!hasExistingNextOccurrence(reserveTransactions || [], syntheticSource, currentGroup, nextDate)) {
                const nextRt = buildNextRecurringReserveTransaction(syntheticSource, nextDate, currentGroup, userId);
                if (nextRt.time) setRtTimeEntry(userId, nextRt.id, nextRt.time);
                if (chosenCard) {
                  planningStorage.linkTxsToCard(userId, [nextRt.id], chosenCard.id);
                  setTxCardMap(planningStorage.getTxCardMap(userId));
                }
                setReserveTransactions(prev => {
                  const newState = [nextRt, ...prev];
                  cacheManager.set(`reserve_transactions_${userId}`, newState, undefined, 'reserves');
                  return newState;
                });
                syncQueueManager.enqueue('reserve_transactions', 'insert', nextRt.id, nextRt);
                toast.info(`Próxima conta recorrente agendada para ${format(parseLocalDate(nextDate), 'dd/MM/yyyy')}!`);
              }
            }
            toast.success(
              siblingsToAlsoUpdate.length > 0
                ? `Atualizado este e mais ${siblingsToAlsoUpdate.length} lançamento(s) do grupo!`
                : 'Conta recorrente (auto-renovável) atualizada!'
            );
          } else if (editIsRecurring) {
            const numInstallments = Math.max(2, Math.min(60, Number(editRecurrenceInstallments) || 12));

            if (!oldRt?.is_recurring) {
              const recurrenceGroupId = generateUUID();
              const cleanLabelNoSuffix = stripRecurrenceSuffix(editDesc.trim()) || defaultDesc;
              const baseInstAmt =
                editRecurrenceAmountMode === 'total'
                  ? Math.floor((finalAmt / numInstallments) * 100) / 100
                  : finalAmt;
              const remCents =
                editRecurrenceAmountMode === 'total'
                  ? Math.round((finalAmt - baseInstAmt * numInstallments) * 100) / 100
                  : 0;
              const firstInstAmt = Math.round((baseInstAmt + remCents) * 100) / 100;
              const inst1Desc = withCardDesc(`${cleanLabelNoSuffix} (1/${numInstallments})`);

              await updateReserveTransaction(editItem.id, {
                reserve_id: editReserveId,
                type: 'utilizacao',
                amount: firstInstAmt,
                date: editDate,
                time: editTime || null,
                category: finalReserveCat || undefined,
                description: inst1Desc,
                payment_status: effectivePaymentStatus,
                payment_date: effectivePaymentDate,
                due_date: effectiveDueDate,
                vehicle_id: finalVehicleId,
                is_recurring: true,
                recurrence_frequency: editRecurrenceFrequency,
                recurrence_installments: numInstallments,
                recurrence_group_id: recurrenceGroupId,
                installment_number: 1,
                installment_total: numInstallments,
                installment_index: 1,
                total_installments: numInstallments,
                ignore_in_charts: editIgnoreInCharts,
              });

              if (editGenerateFuture && numInstallments > 1) {
                const futureBatch: ReserveTransaction[] = [];
                const userId = effectiveUid;

                for (let i = 2; i <= numInstallments; i++) {
                  const instId = generateUUID();
                  const instDate = calculateNextOccurrence(editDate, editRecurrenceFrequency, i - 1);
                  const instDueDate =
                    effectivePaymentStatus === 'pending' && effectiveDueDate
                      ? calculateNextOccurrence(effectiveDueDate, editRecurrenceFrequency, i - 1)
                      : instDate;
                  const instDesc = withCardDesc(`${cleanLabelNoSuffix} (${i}/${numInstallments})`);

                  const instPayload: ReserveTransaction = {
                    id: instId,
                    user_id: userId,
                    reserve_id: editReserveId,
                    type: 'utilizacao',
                    amount: baseInstAmt,
                    date: instDate,
                    time: editTime || null,
                    category: finalReserveCat || undefined,
                    description: instDesc,
                    payment_status: 'pending',
                    payment_date: null,
                    due_date: instDueDate,
                    vehicle_id: finalVehicleId,
                    is_recurring: true,
                    recurrence_frequency: editRecurrenceFrequency,
                    recurrence_installments: numInstallments,
                    recurrence_group_id: recurrenceGroupId,
                    installment_number: i,
                    installment_total: numInstallments,
                    installment_index: i,
                    total_installments: numInstallments,
                    ignore_in_charts: editIgnoreInCharts,
                    created_at: new Date().toISOString(),
                  };
                  if (editTime) setRtTimeEntry(userId, instId, editTime);

                  futureBatch.push(instPayload);
                  syncQueueManager.enqueue('reserve_transactions', 'insert', instId, instPayload);
                  if (chosenCard) planningStorage.linkTxsToCard(userId, [instId], chosenCard.id);
                }

                if (chosenCard) setTxCardMap(planningStorage.getTxCardMap(userId));

                if (futureBatch.length > 0) {
                  setReserveTransactions(prev => {
                    const newState = [...futureBatch, ...prev];
                    cacheManager.set(`reserve_transactions_${userId}`, newState, undefined, 'reserves');
                    return newState;
                  });
                }
                toast.success(`Resgate convertido em recorrente com ${numInstallments} parcelas geradas!`);
              } else {
                toast.success('Resgate configurado como recorrente.');
              }
            } else {
              const currentInstNumber = oldRt.installment_number || (oldRt as any).installment_index || 1;
              const effectiveTotal =
                oldRt.installment_total || oldRt.recurrence_installments || existingSiblings.length || numInstallments;
              const cleanBaseNoSuffix = stripRecurrenceSuffix(editDesc.trim()) || defaultDesc;
              const currentDesc = editDesc.includes(`(${currentInstNumber}/`)
                ? withCardDesc(editDesc)
                : withCardDesc(`${cleanBaseNoSuffix} (${currentInstNumber}/${effectiveTotal})`);

              await updateReserveTransaction(editItem.id, {
                reserve_id: editReserveId,
                type: 'utilizacao',
                amount: finalAmt,
                date: editDate,
                time: editTime || null,
                category: finalReserveCat || undefined,
                description: currentDesc,
                payment_status: effectivePaymentStatus,
                payment_date: effectivePaymentDate,
                due_date: effectiveDueDate,
                vehicle_id: finalVehicleId,
                is_recurring: true,
                recurrence_frequency: editRecurrenceFrequency,
                recurrence_installments: effectiveTotal,
                installment_number: currentInstNumber,
                installment_total: effectiveTotal,
                installment_index: currentInstNumber,
                total_installments: effectiveTotal,
                ignore_in_charts: editIgnoreInCharts,
              });

              if (siblingsToAlsoUpdate.length > 0) {
                const sibIds = siblingsToAlsoUpdate.map(r => r.id);
                if (chosenCard) planningStorage.linkTxsToCard(effectiveUid, sibIds, chosenCard.id);
                else sibIds.forEach(sid => planningStorage.unlinkTxFromCard(effectiveUid, sid));
                setTxCardMap(planningStorage.getTxCardMap(effectiveUid));

                const updatedIds = new Set(sibIds);
                setReserveTransactions(prev => {
                  const updated = prev.map(rt => {
                    if (!updatedIds.has(rt.id)) return rt;
                    const instNum = rt.installment_number || (rt as any).installment_index || 1;
                    const instDesc = withCardDesc(`${cleanBaseNoSuffix} (${instNum}/${effectiveTotal})`);
                    return {
                      ...rt,
                      reserve_id: editReserveId,
                      amount: finalAmt,
                      category: finalReserveCat || undefined,
                      description: instDesc,
                      vehicle_id: finalVehicleId,
                      recurrence_frequency: editRecurrenceFrequency,
                      recurrence_installments: effectiveTotal,
                      installment_total: effectiveTotal,
                      total_installments: effectiveTotal,
                      ignore_in_charts: editIgnoreInCharts,
                    };
                  });
                  cacheManager.set(`reserve_transactions_${effectiveUid}`, updated, undefined, 'reserves');
                  return updated;
                });

                siblingsToAlsoUpdate.forEach(rt => {
                  const instNum = rt.installment_number || (rt as any).installment_index || 1;
                  const instDesc = withCardDesc(`${cleanBaseNoSuffix} (${instNum}/${effectiveTotal})`);
                  syncQueueManager.enqueue('reserve_transactions', 'update', rt.id, {
                    reserve_id: editReserveId,
                    amount: finalAmt,
                    category: finalReserveCat || undefined,
                    description: instDesc,
                    vehicle_id: finalVehicleId,
                    recurrence_frequency: editRecurrenceFrequency,
                    recurrence_installments: effectiveTotal,
                    installment_total: effectiveTotal,
                    ignore_in_charts: editIgnoreInCharts,
                  });
                });
                toast.success(
                  editApplyScope === 'all'
                    ? `Alterações aplicadas a todas as ${siblingsToAlsoUpdate.length + 1} parcelas do grupo!`
                    : `Alterações aplicadas a esta e a mais ${siblingsToAlsoUpdate.length} parcela(s) futura(s)!`
                );
              } else {
                toast.success('Parcela atualizada com sucesso!');
              }
            }
          } else {
            await updateReserveTransaction(editItem.id, {
              reserve_id: editReserveId,
              type: 'utilizacao',
              amount: finalAmt,
              date: editDate,
              time: editTime || null,
              category: finalReserveCat || undefined,
              description: withCardDesc(editDesc || defaultDesc),
              payment_status: effectivePaymentStatus,
              payment_date: effectivePaymentDate,
              due_date: effectiveDueDate,
              vehicle_id: finalVehicleId,
              is_recurring: false,
              recurrence_frequency: undefined,
              recurrence_installments: undefined,
              recurrence_group_id: undefined,
              installment_number: undefined,
              installment_total: undefined,
              installment_index: undefined,
              total_installments: undefined,
              ignore_in_charts: editIgnoreInCharts,
            });
            toast.success(
              chosenCard ? `Lançamento da reserva vinculado ao ${chosenCard.name}!` : 'Resgate atualizado.'
            );
          }
        } else {
          await updateReserveTransaction(editItem.id, {
            reserve_id: editReserveId,
            type: editReserveTxType,
            amount: finalAmt,
            date: editDate,
            time: editTime || null,
            category: undefined,
            description: editDesc || defaultDesc,
            payment_status: 'paid',
            payment_date: editDate,
            due_date: null,
          });
          toast.success('Movimentação da reserva atualizada com sucesso!');
        }

        setEditItem(null);
        await refreshData(true);
      } catch {
        toast.error('Erro ao atualizar movimentação.');
      }
      setSaving(false);
      return;
    }

    let finalAmount = Number(editAmount);
    if (editCategory === 'Pizzaria' && settings) {
      const dels = Number(editDeliveries) || 0;
      const out = Number(editOutOfNeighborhood) || 0;
      let total = out * settings.pizzaria_out_of_neighborhood_rate;
      if (dels <= settings.pizzaria_base_deliveries) total += settings.pizzaria_base_rate;
      else total += settings.pizzaria_daily_rate_above_base + dels * settings.pizzaria_delivery_rate;
      finalAmount = total;
    }

    const oldTx = transactions.find(t => t.id === editItem.id);
    const effectiveUid = historyUserId || (await getEffectiveUserId()) || oldTx?.user_id || 'local';
    const chosenNormalCard =
      editType === 'expense' && editCardId !== '__none__' ? cards.find(c => c.id === editCardId) || null : null;
    const tagDescWithCard = (rawDesc: string) => {
      const clean = rawDesc.replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim() || editCategory || 'Despesa';
      return chosenNormalCard ? `[Cartão ${chosenNormalCard.name}] ${clean}` : clean;
    };

    const finalVehicleId = editVehicleId === '__none__' || !editVehicleId.trim() ? null : editVehicleId.trim();
    const effectivePaymentStatus = editType === 'expense' ? editPaymentStatus : 'paid';
    const effectivePaymentDate =
      editType === 'expense' && editPaymentStatus === 'paid'
        ? (editCustomSecondaryDate ? editPaymentDate : editDate) || editDate
        : editType === 'income'
          ? editDate
          : null;
    const effectiveDueDate =
      editType === 'expense' && editPaymentStatus === 'pending'
        ? (editCustomSecondaryDate ? editDueDate : editDate) || editDate
        : editDate;

    let recurrenceFields: Partial<Transaction> = {};
    const extraFixedInstallmentsForReserve: Array<{
      amount: number;
      date: string;
      dueDate: string;
      description: string;
      instNum: number;
      numInstallments: number;
      groupId: string;
    }> = [];

    const existingNormalSiblings = editGroupSiblings.length > 0 ? editGroupSiblings : oldTx ? [oldTx] : [];
    const currentNormalInstNum = oldTx?.installment_number || (oldTx as any)?.installment_index || 1;
    const currentNormalIdx = existingNormalSiblings.findIndex(t => t.id === editItem.id);
    const normalSiblingsToUpdate =
      oldTx?.recurrence_group_id && editApplyScope !== 'single'
        ? editApplyScope === 'all'
          ? existingNormalSiblings.filter(t => t.id !== editItem.id)
          : existingNormalSiblings.filter((t, idx) =>
              currentNormalIdx >= 0
                ? idx > currentNormalIdx
                : (t.installment_number || (t as any).installment_index || 0) > currentNormalInstNum
            )
        : [];

    if (editIsRecurring && editRecurrenceMode === 'auto') {
      const currentGroup = oldTx?.recurrence_group_id || generateUUID();
      const cleanBaseDesc =
        stripRecurrenceSuffix(editDesc.trim()) || editCategory || (editType === 'income' ? 'Receita' : 'Despesa');

      recurrenceFields = {
        is_recurring: true,
        recurrence_frequency: editRecurrenceFrequency,
        recurrence_installments: null as any,
        recurrence_group_id: currentGroup,
        installment_number: currentNormalInstNum,
        installment_total: null as any,
        installment_index: currentNormalInstNum,
        total_installments: null as any,
        description: cleanBaseDesc,
      };

      if (normalSiblingsToUpdate.length > 0) {
        const sibIds = normalSiblingsToUpdate.map(t => t.id);
        if (chosenNormalCard) planningStorage.linkTxsToCard(effectiveUid, sibIds, chosenNormalCard.id);
        else sibIds.forEach(sid => planningStorage.unlinkTxFromCard(effectiveUid, sid));
        const taggedSibDesc = editType === 'expense' ? tagDescWithCard(cleanBaseDesc) : cleanBaseDesc;
        const sibIdSet = new Set(sibIds);
        setTransactions(prev => {
          const newState = prev.map(item =>
            sibIdSet.has(item.id)
              ? {
                  ...item,
                  amount: finalAmount,
                  category: editCategory,
                  description: taggedSibDesc,
                  card_id: chosenNormalCard ? chosenNormalCard.id : null,
                  card_name: chosenNormalCard ? chosenNormalCard.name : null,
                  vehicle_id: finalVehicleId || undefined,
                  ignore_in_charts: editIgnoreInCharts,
                  recurrence_frequency: editRecurrenceFrequency,
                }
              : item
          );
          cacheManager.set(`transactions_${effectiveUid}`, newState, undefined, 'transactions');
          return newState;
        });
        normalSiblingsToUpdate.forEach(subTx => {
          syncQueueManager.enqueue('transactions', 'update', subTx.id, {
            amount: finalAmount,
            category: editCategory,
            description: taggedSibDesc,
            card_id: chosenNormalCard ? chosenNormalCard.id : null,
            card_name: chosenNormalCard ? chosenNormalCard.name : null,
            vehicle_id: finalVehicleId || undefined,
            ignore_in_charts: editIgnoreInCharts,
            recurrence_frequency: editRecurrenceFrequency,
          });
        });
      }
    } else if (editIsRecurring) {
      const numInstallments = Math.max(2, Math.min(60, Number(editRecurrenceInstallments) || 12));

      if (!oldTx?.is_recurring) {
        const recurrenceGroupId = generateUUID();
        const cleanLabelNoSuffix =
          stripRecurrenceSuffix(editDesc.trim()) || editCategory || (editType === 'income' ? 'Receita' : 'Despesa');
        const baseInstAmt =
          editRecurrenceAmountMode === 'total' ? Math.floor((finalAmount / numInstallments) * 100) / 100 : finalAmount;
        const remCents =
          editRecurrenceAmountMode === 'total'
            ? Math.round((finalAmount - baseInstAmt * numInstallments) * 100) / 100
            : 0;
        const firstInstAmt = Math.round((baseInstAmt + remCents) * 100) / 100;
        finalAmount = firstInstAmt;

        recurrenceFields = {
          is_recurring: true,
          recurrence_frequency: editRecurrenceFrequency,
          recurrence_installments: numInstallments,
          recurrence_group_id: recurrenceGroupId,
          installment_number: 1,
          installment_total: numInstallments,
          installment_index: 1,
          total_installments: numInstallments,
          description: `${cleanLabelNoSuffix} (1/${numInstallments})`,
          ...(chosenNormalCard ? { card_installments: numInstallments, card_installment_index: 1 } : {}),
        };

        if (editGenerateFuture && numInstallments > 1) {
          if (editType === 'expense' && editUseReserve) {
            for (let i = 2; i <= numInstallments; i++) {
              const instDate = calculateNextOccurrence(editDate, editRecurrenceFrequency, i - 1);
              const instDueDate =
                editPaymentStatus === 'pending' && effectiveDueDate
                  ? calculateNextOccurrence(effectiveDueDate, editRecurrenceFrequency, i - 1)
                  : instDate;
              extraFixedInstallmentsForReserve.push({
                amount: baseInstAmt,
                date: instDate,
                dueDate: instDueDate,
                description: tagDescWithCard(`${cleanLabelNoSuffix} (${i}/${numInstallments})`),
                instNum: i,
                numInstallments,
                groupId: recurrenceGroupId,
              });
            }
          } else {
            const futureBatch: Transaction[] = [];
            const futureCardIds: string[] = [];
            for (let i = 2; i <= numInstallments; i++) {
              const instId = generateUUID();
              if (chosenNormalCard) futureCardIds.push(instId);
              const instDate = calculateNextOccurrence(editDate, editRecurrenceFrequency, i - 1);
              const instDueDate =
                editPaymentStatus === 'pending' && effectiveDueDate
                  ? calculateNextOccurrence(effectiveDueDate, editRecurrenceFrequency, i - 1)
                  : instDate;
              const rawParcelDesc = `${cleanLabelNoSuffix} (${i}/${numInstallments})`;
              const instDesc = editType === 'expense' ? tagDescWithCard(rawParcelDesc) : rawParcelDesc;

              const instPayload: Transaction = {
                id: instId,
                user_id: effectiveUid,
                type: editType,
                amount: baseInstAmt,
                date: instDate,
                time: editTime || null,
                category: editCategory,
                description: instDesc,
                payment_status: 'pending',
                payment_date: null,
                due_date: instDueDate,
                card_id: chosenNormalCard ? chosenNormalCard.id : null,
                card_name: chosenNormalCard ? chosenNormalCard.name : null,
                card_installments: chosenNormalCard ? numInstallments : null,
                card_installment_index: chosenNormalCard ? i : null,
                is_recurring: true,
                recurrence_frequency: editRecurrenceFrequency,
                recurrence_installments: numInstallments,
                recurrence_group_id: recurrenceGroupId,
                installment_number: i,
                installment_total: numInstallments,
                installment_index: i,
                total_installments: numInstallments,
                start_km: null,
                end_km: null,
                deliveries: null,
                out_of_neighborhood: null,
                vehicle_id: finalVehicleId || undefined,
                ignore_in_charts: editIgnoreInCharts,
                created_at: new Date().toISOString(),
              };
              setTxTimeEntry(effectiveUid, instId, editTime || null);
              futureBatch.push(instPayload);
              syncQueueManager.enqueue('transactions', 'insert', instId, instPayload);
            }

            if (chosenNormalCard && futureCardIds.length > 0) {
              planningStorage.linkTxsToCard(effectiveUid, futureCardIds, chosenNormalCard.id);
            }

            if (futureBatch.length > 0) {
              setTransactions(prev => {
                const newState = [...futureBatch, ...prev];
                cacheManager.set(`transactions_${effectiveUid}`, newState, undefined, 'transactions');
                return newState;
              });
            }
            toast.success(
              `Lançamento convertido em ${numInstallments}x parcelas (${getFrequencyLabel(editRecurrenceFrequency)})!`
            );
          }
        } else {
          toast.success('Lançamento configurado como recorrente.');
        }
      } else {
        const effectiveTotal =
          oldTx.installment_total || oldTx.recurrence_installments || existingNormalSiblings.length || numInstallments;
        const cleanBaseDesc =
          stripRecurrenceSuffix(editDesc.trim()) || editCategory || (editType === 'income' ? 'Receita' : 'Despesa');
        const currentParcelDesc = editDesc.includes(`(${currentNormalInstNum}/`)
          ? editDesc.replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim()
          : `${cleanBaseDesc} (${currentNormalInstNum}/${effectiveTotal})`;

        recurrenceFields = {
          is_recurring: true,
          recurrence_frequency: editRecurrenceFrequency,
          recurrence_installments: effectiveTotal,
          installment_number: currentNormalInstNum,
          installment_total: effectiveTotal,
          installment_index: currentNormalInstNum,
          total_installments: effectiveTotal,
          description: currentParcelDesc,
        };

        if (normalSiblingsToUpdate.length > 0) {
          const sibIds = normalSiblingsToUpdate.map(t => t.id);
          if (chosenNormalCard) planningStorage.linkTxsToCard(effectiveUid, sibIds, chosenNormalCard.id);
          else sibIds.forEach(sid => planningStorage.unlinkTxFromCard(effectiveUid, sid));

          const updatedSubsequent = normalSiblingsToUpdate.map(subTx => {
            const subInstNumber = subTx.installment_number || (subTx as any).installment_index || 1;
            const rawSubDesc = `${cleanBaseDesc} (${subInstNumber}/${effectiveTotal})`;
            const subDesc = editType === 'expense' ? tagDescWithCard(rawSubDesc) : rawSubDesc;

            const updatedSub: Transaction = {
              ...subTx,
              amount: finalAmount,
              category: editCategory,
              description: subDesc,
              card_id: chosenNormalCard ? chosenNormalCard.id : null,
              card_name: chosenNormalCard ? chosenNormalCard.name : null,
              vehicle_id: finalVehicleId || undefined,
              ignore_in_charts: editIgnoreInCharts,
              recurrence_frequency: editRecurrenceFrequency,
              recurrence_installments: effectiveTotal,
              installment_total: effectiveTotal,
              total_installments: effectiveTotal,
            };

            syncQueueManager.enqueue('transactions', 'update', subTx.id, {
              amount: finalAmount,
              category: editCategory,
              description: subDesc,
              card_id: chosenNormalCard ? chosenNormalCard.id : null,
              card_name: chosenNormalCard ? chosenNormalCard.name : null,
              vehicle_id: finalVehicleId || undefined,
              ignore_in_charts: editIgnoreInCharts,
              recurrence_frequency: editRecurrenceFrequency,
              recurrence_installments: effectiveTotal,
              installment_total: effectiveTotal,
              total_installments: effectiveTotal,
            });

            return updatedSub;
          });

          setTransactions(prev => {
            const mapUpdated = new Map(updatedSubsequent.map(u => [u.id, u]));
            const newState = prev.map(item => mapUpdated.get(item.id) || item);
            cacheManager.set(`transactions_${effectiveUid}`, newState, undefined, 'transactions');
            return newState;
          });

          toast.success(
            editApplyScope === 'all'
              ? `Todas as ${normalSiblingsToUpdate.length + 1} parcelas do grupo foram atualizadas!`
              : `Atualizada esta e mais ${normalSiblingsToUpdate.length} parcela(s) futura(s) do grupo!`
          );
        }
      }
    } else if (oldTx?.is_recurring) {
      recurrenceFields = {
        is_recurring: false,
        recurrence_frequency: null as any,
        recurrence_installments: null as any,
        recurrence_group_id: null as any,
        installment_number: null as any,
        installment_total: null as any,
        installment_index: null as any,
        total_installments: null as any,
      };
      toast.success('Recorrência desativada para este lançamento.');
    }

    const rawDescForCard =
      (recurrenceFields.description || editDesc || '').replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim() ||
      editCategory ||
      'Despesa';
    const finalCardDesc = chosenNormalCard ? `[Cartão ${chosenNormalCard.name}] ${rawDescForCard}` : rawDescForCard;

    if (editType === 'expense' && editUseReserve) {
      const targetRes = activeReservesList.find(r => r.id === editReserveId) || activeReservesList[0];
      if (!targetRes) {
        toast.error('Selecione uma reserva válida.');
        setSaving(false);
        return;
      }

      const cardIdsToLink: string[] = [];
      const newRtId = await addReserveTransaction(
        {
          reserve_id: targetRes.id,
          type: 'utilizacao',
          amount: finalAmount,
          date: editDate,
          time: editTime || null,
          due_date: effectiveDueDate || editDate,
          category: editCategory,
          description: finalCardDesc,
          payment_status: effectivePaymentStatus,
          payment_date: effectivePaymentDate,
          vehicle_id: finalVehicleId || undefined,
          ignore_in_charts: editIgnoreInCharts,
          is_recurring: Boolean(recurrenceFields.is_recurring),
          recurrence_frequency: recurrenceFields.recurrence_frequency,
          recurrence_installments: recurrenceFields.recurrence_installments ?? null,
          recurrence_group_id: recurrenceFields.recurrence_group_id ?? null,
          installment_number: recurrenceFields.installment_number ?? null,
          installment_total: recurrenceFields.installment_total ?? null,
          installment_index: (recurrenceFields as any).installment_index ?? null,
          total_installments: (recurrenceFields as any).total_installments ?? null,
        },
        { silent: true }
      );
      if (chosenNormalCard && newRtId) cardIdsToLink.push(newRtId);

      for (const futureInst of extraFixedInstallmentsForReserve) {
        const futureRtId = await addReserveTransaction(
          {
            reserve_id: targetRes.id,
            type: 'utilizacao',
            amount: futureInst.amount,
            date: futureInst.date,
            time: editTime || null,
            due_date: futureInst.dueDate,
            category: editCategory,
            description: futureInst.description,
            payment_status: 'pending',
            payment_date: null,
            vehicle_id: finalVehicleId || undefined,
            ignore_in_charts: editIgnoreInCharts,
            is_recurring: true,
            recurrence_frequency: editRecurrenceFrequency,
            recurrence_installments: futureInst.numInstallments,
            recurrence_group_id: futureInst.groupId,
            installment_number: futureInst.instNum,
            installment_total: futureInst.numInstallments,
            installment_index: futureInst.instNum,
            total_installments: futureInst.numInstallments,
          },
          { silent: true }
        );
        if (chosenNormalCard && futureRtId) cardIdsToLink.push(futureRtId);
      }

      await deleteTransaction(editItem.id, { silent: true });
      planningStorage.unlinkTxFromCard(effectiveUid, editItem.id);
      if (chosenNormalCard && cardIdsToLink.length > 0) {
        planningStorage.linkTxsToCard(effectiveUid, cardIdsToLink, chosenNormalCard.id);
      }
      setTxCardMap(planningStorage.getTxCardMap(effectiveUid));

      toast.success(
        extraFixedInstallmentsForReserve.length > 0
          ? `Transferido para a reserva "${targetRes.name}" em ${extraFixedInstallmentsForReserve.length + 1}x parcelas!`
          : chosenNormalCard
            ? `Lançamento vinculado ao ${chosenNormalCard.name} e transferido para a reserva "${targetRes.name}"!`
            : `Conta transferida para a reserva "${targetRes.name}"!`
      );
      setEditItem(null);
      setEditVehicleId('');
      setEditIgnoreInCharts(false);
      await refreshData(true);
      setSaving(false);
      return;
    }

    if (chosenNormalCard) planningStorage.linkTxsToCard(effectiveUid, [editItem.id], chosenNormalCard.id);
    else planningStorage.unlinkTxFromCard(effectiveUid, editItem.id);
    setTxCardMap(planningStorage.getTxCardMap(effectiveUid));

    const txUpdatePayload = {
      amount: finalAmount,
      category: editCategory,
      description: editType === 'expense' ? finalCardDesc : recurrenceFields.description || editDesc,
      type: editType,
      date: editDate,
      time: editTime || null,
      start_km: editStartKm ? Number(editStartKm) : null,
      end_km: editEndKm ? Number(editEndKm) : null,
      deliveries: editCategory === 'Pizzaria' && editDeliveries !== '' ? Number(editDeliveries) : null,
      out_of_neighborhood:
        editCategory === 'Pizzaria' && editOutOfNeighborhood !== '' ? Number(editOutOfNeighborhood) : null,
      payment_status: effectivePaymentStatus,
      payment_date: effectivePaymentDate,
      due_date: effectiveDueDate,
      card_id: chosenNormalCard ? chosenNormalCard.id : null,
      card_name: chosenNormalCard ? chosenNormalCard.name : null,
      vehicle_id: finalVehicleId,
      ignore_in_charts: editIgnoreInCharts,
      ...recurrenceFields,
    };

    await updateTransaction(editItem.id, txUpdatePayload);

    if (
      editIsRecurring &&
      editRecurrenceMode === 'auto' &&
      effectivePaymentStatus === 'paid' &&
      oldTx?.payment_status !== 'pending' &&
      recurrenceFields.recurrence_group_id
    ) {
      const uid = effectiveUid;
      const baseDate = (effectiveDueDate || editDate || getTodayLocalDateStr()).split('T')[0];
      const nextDate = calculateNextOccurrence(baseDate, editRecurrenceFrequency, 1);
      const mergedSource: Transaction = {
        ...(oldTx || ({} as Transaction)),
        id: editItem.id,
        user_id: uid,
        type: editType,
        amount: finalAmount,
        date: editDate,
        time: editTime || null,
        due_date: effectiveDueDate,
        category: editCategory,
        description: txUpdatePayload.description || editCategory,
        payment_status: 'paid',
        payment_date: effectivePaymentDate,
        card_id: chosenNormalCard ? chosenNormalCard.id : null,
        card_name: chosenNormalCard ? chosenNormalCard.name : null,
        vehicle_id: finalVehicleId || undefined,
        ignore_in_charts: editIgnoreInCharts,
        is_recurring: true,
        recurrence_frequency: editRecurrenceFrequency,
        recurrence_group_id: recurrenceFields.recurrence_group_id,
        installment_number: recurrenceFields.installment_number,
      };
      if (!hasExistingNextOccurrence(transactions, mergedSource, recurrenceFields.recurrence_group_id, nextDate)) {
        const nextTx = buildNextRecurringTransaction(mergedSource, nextDate, recurrenceFields.recurrence_group_id, uid);
        if (nextTx.time) setTxTimeEntry(uid, nextTx.id, nextTx.time);
        setTransactions(prev => {
          const newState = [nextTx, ...prev];
          cacheManager.set(`transactions_${uid}`, newState, undefined, 'transactions');
          cacheManager.set('last_known_transactions', newState, undefined, 'transactions');
          return newState;
        });
        syncQueueManager.enqueue('transactions', 'insert', nextTx.id, nextTx);
        if (chosenNormalCard) {
          planningStorage.linkTxsToCard(uid, [nextTx.id], chosenNormalCard.id);
          setTxCardMap(planningStorage.getTxCardMap(uid));
        }
        toast.info(`Próxima conta recorrente agendada para ${format(parseLocalDate(nextDate), 'dd/MM/yyyy')}!`);
      }
    }

    if (oldTx && (oldTx.is_reserve_use || oldTx.description?.startsWith('[Reserva]'))) {
      const matchRt = (reserveTransactions || []).find(
        rt => rt.type === 'utilizacao' && rt.date === oldTx.date && Math.abs(Number(rt.amount) - Number(oldTx.amount)) < 0.01
      );
      if (matchRt) {
        await updateReserveTransaction(matchRt.id, {
          amount: finalAmount,
          date: editDate,
          time: editTime || null,
          category: editCategory,
          description: editDesc?.startsWith('[Reserva]') ? editDesc.replace(/^\[Reserva\]\s*/, '') : editDesc,
          payment_status: effectivePaymentStatus,
          payment_date: effectivePaymentDate,
          due_date: effectiveDueDate,
          vehicle_id: finalVehicleId || undefined,
          ignore_in_charts: editIgnoreInCharts,
        });
      }
    }

    if (!editIsRecurring || editRecurrenceMode === 'auto' || oldTx?.is_recurring) {
      toast.success('Lançamento atualizado com sucesso!');
    }
    setEditItem(null);
    setEditVehicleId('');
    setEditIgnoreInCharts(false);
    setSaving(false);
  };

  const handleToggleIgnoreInCharts = async (t: Transaction) => {
    const nextVal = !t.ignore_in_charts;
    if ((t as any).isReserveTx) {
      await updateReserveTransaction(t.id, { ignore_in_charts: nextVal });
    } else {
      await updateTransaction(t.id, { ignore_in_charts: nextVal }, { silent: true });
      if (t.is_reserve_use || t.description?.startsWith('[Reserva]')) {
        const matchRt = (reserveTransactions || []).find(
          rt =>
            rt.type === 'utilizacao' &&
            rt.date === (t as any).originalDate &&
            Math.abs(Number(rt.amount) - Number(t.amount)) < 0.01
        );
        if (matchRt) {
          await updateReserveTransaction(matchRt.id, { ignore_in_charts: nextVal });
        }
      }
    }
    toast.success(
      nextVal
        ? 'Lançamento ocultado dos gráficos e médias (balanço preservado).'
        : 'Lançamento restaurado nos gráficos e médias.'
    );
  };

  const askDelete = (
    id: string,
    type: 'transaction' | 'reserve_transaction' | 'investment_transaction' | 'dividend'
  ) => {
    setDeleteConfirmId(id);
    setDeleteConfirmType(type);
  };

  const handleExecuteDelete = async () => {
    if (!deleteConfirmId || !deleteConfirmType || isDeleting) return;
    setIsDeleting(true);
    try {
      if (deleteConfirmType === 'transaction') {
        await deleteTransaction(deleteConfirmId);
      } else if (deleteConfirmType === 'investment_transaction') {
        await deleteInvestmentTransaction(deleteConfirmId);
        toast.success('Movimentação de investimento excluída');
        await refreshData(true);
      } else if (deleteConfirmType === 'dividend') {
        await deleteDividend(deleteConfirmId);
        toast.success('Lançamento de dividendo excluído');
        await refreshData(true);
      } else {
        await deleteReserveTransaction(deleteConfirmId);
        toast.success('Movimentação de reserva excluída');
        await refreshData(true);
      }
    } catch {
      toast.error('Erro ao excluir lançamento');
    } finally {
      setIsDeleting(false);
      setDeleteConfirmId(null);
      setDeleteConfirmType(null);
    }
  };

  const handleBatchDelete = async () => {
    if (selectedIds.size === 0 || isDeleting) return;
    setIsDeleting(true);
    try {
      const ids = Array.from(selectedIds);
      const stdIds = ids.filter(id => transactions.some(t => t.id === id));
      const rtIds = ids.filter(id =>
        (reserveTransactions || []).some(
          rt =>
            rt.id === id &&
            !rt.linked_investment_id &&
            rt.source !== 'investment' &&
            rt.source !== 'dividends' &&
            !(rt.description || '').toLowerCase().includes('liq. d+2')
        )
      );

      for (const id of stdIds) await deleteTransaction(id);
      for (const id of rtIds) await deleteReserveTransaction(id);

      toast.success(`${selectedIds.size} lançamento(s) excluído(s) com sucesso!`);
      setSelectedIds(new Set());
      setSelectMode(false);
    } catch {
      toast.error('Erro ao excluir lançamentos selecionados.');
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    activeReservesList,
    selectedReserve,
    editGroupSiblings,
    isEditCategoryVehicleRelated,
    isInvestmentManagedTx,
    selectMode,
    setSelectMode,
    selectedIds,
    setSelectedIds,
    selectedTotals,
    toggleSelectId,
    selectAllFiltered,
    handleBatchDelete,
    settleItem,
    setSettleItem,
    settlePaymentDate,
    setSettlePaymentDate,
    settlePaymentTime,
    setSettlePaymentTime,
    settleReserveId,
    setSettleReserveId,
    isSettling,
    instantSettlingId,
    handleOpenSettle,
    handleConfirmSettle,
    handleInstantSettle,
    settleSeriesItem,
    setSettleSeriesItem,
    settleSeriesCount,
    setSettleSeriesCount,
    settleSeriesDate,
    setSettleSeriesDate,
    isSettlingSeries,
    handleOpenSettleSeries,
    handleConfirmSettleSeries,
    editItem,
    setEditItem,
    saving,
    editAmount,
    setEditAmount,
    editCategory,
    setEditCategory,
    editDesc,
    setEditDesc,
    editType,
    setEditType,
    editDate,
    setEditDate,
    editTime,
    setEditTime,
    editPaymentStatus,
    setEditPaymentStatus,
    editPaymentDate,
    setEditPaymentDate,
    editDueDate,
    setEditDueDate,
    editCustomSecondaryDate,
    setEditCustomSecondaryDate,
    editIgnoreInCharts,
    setEditIgnoreInCharts,
    editIsRecurring,
    setEditIsRecurring,
    editRecurrenceMode,
    setEditRecurrenceMode,
    editRecurrenceFrequency,
    setEditRecurrenceFrequency,
    editRecurrenceInstallments,
    setEditRecurrenceInstallments,
    editGenerateFuture,
    setEditGenerateFuture,
    editApplyScope,
    setEditApplyScope,
    editRecurrenceAmountMode,
    setEditRecurrenceAmountMode,
    editStartKm,
    setEditStartKm,
    editEndKm,
    setEditEndKm,
    editDeliveries,
    setEditDeliveries,
    editOutOfNeighborhood,
    setEditOutOfNeighborhood,
    editVehicleId,
    setEditVehicleId,
    editIsReserve,
    editReserveId,
    setEditReserveId,
    editReserveTxType,
    setEditReserveTxType,
    editReserveCategory,
    setEditReserveCategory,
    editUseReserve,
    setEditUseReserve,
    editCardId,
    setEditCardId,
    editOriginalDate,
    openEdit,
    handleEditSubmit,
    handleToggleIgnoreInCharts,
    deleteConfirmId,
    setDeleteConfirmId,
    isDeleting,
    askDelete,
    handleExecuteDelete,
  };
}
