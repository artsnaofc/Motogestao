import React from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Briefcase,
  Calendar,
  ChevronDown,
  FileText,
  Fuel,
  Heart,
  Loader2,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { HistoryTransactionRow } from './HistoryTransactionRow';
import { isOperationalCategory } from '../reserves/reserveUtils';
import { isInvestmentPurchaseReserveUse } from '../../lib/investmentCalculations';
import type { CreditCardConfig, ExpenseBudgetsMap } from '../../lib/planningStorage';
import type { ExpenseWindowTotals } from '../../lib/budgetUtils';
import type { Dividend, Reserve, ReserveTransaction, Transaction, UserSettings } from '../../types';

export interface HistoryDailyGroup {
  date: Date;
  income: number;
  opExpense: number;
  opExpensePuro: number;
  reserveAporte: number;
  perExpense: number;
  reserveExpense: number;
  transactions: Transaction[];
}

interface HistoryDailyGroupListProps {
  loading: boolean;
  groupedTransactions: HistoryDailyGroup[];
  visibleGroupsCount: number;
  onShowMoreGroups: () => void;
  groupByType: boolean;
  isSubGroupCollapsed: (dateKey: string, sgKey: string) => boolean;
  onToggleSubGroup: (dateKey: string, sgKey: string) => void;
  settings: UserSettings | null;
  reserves: Reserve[];
  reserveTransactions: ReserveTransaction[];
  quotes: Record<string, number>;
  dividends: Dividend[];
  cards: CreditCardConfig[];
  txCardMap: Record<string, string>;
  expenseBudgets: ExpenseBudgetsMap;
  expenseWindowTotals: ExpenseWindowTotals;
  hideValues: boolean;
  selectMode: boolean;
  selectedIds: Set<string>;
  expandedId: string | null;
  highlightId: string | null;
  isTransferToCashTx: (t: any) => boolean;
  isInvestmentManagedTx: (t: Transaction) => boolean;
  calculateFuel: (start: string | number | null, end: string | number | null) => number;
  getTransactionReserveContributions: (t: Transaction) => { reserve: Reserve; amount: number }[];
  getPatrimonioAtDate: (date: Date) => number;
  getBancaAtDate: (date: Date) => number;
  formatCurrency: (val: number) => string;
  formatCompactValue: (val: number) => string;
  onToggleSelectId: (id: string) => void;
  onToggleExpand: (id: string) => void;
  onClearHighlight: () => void;
  onOpenSettle: (t: Transaction) => void;
  onOpenSettleSeries: (t: Transaction) => void;
  onOpenEdit: (t: Transaction) => void;
  onAskDelete: (id: string, type: 'transaction' | 'reserve_transaction' | 'investment_transaction' | 'dividend') => void;
  onToggleIgnoreInCharts: (t: Transaction) => void;
  onOpenBudgetModal: (focusCat: string | null) => void;
}

const SUB_GROUPS_CONFIG: Record<
  string,
  {
    key: string;
    title: string;
    badgeBg: string;
    badgeText: string;
    borderColor: string;
    iconBg: string;
    subtotalColor: string;
    Icon: React.ElementType;
  }
> = {
  income: {
    key: 'income',
    title: 'Entradas',
    badgeBg: 'bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
    badgeText: 'text-emerald-600 dark:text-emerald-400',
    borderColor: 'border-emerald-500/30',
    iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    subtotalColor: 'text-emerald-600 dark:text-emerald-400',
    Icon: TrendingUp,
  },
  op_expense: {
    key: 'op_expense',
    title: 'Despesas Operacionais',
    badgeBg: 'bg-amber-500/10 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/20',
    badgeText: 'text-amber-600 dark:text-amber-400',
    borderColor: 'border-amber-500/30',
    iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    subtotalColor: 'text-amber-600 dark:text-amber-400',
    Icon: Fuel,
  },
  personal_expense: {
    key: 'personal_expense',
    title: 'Despesas Pessoais',
    badgeBg: 'bg-rose-500/10 dark:bg-rose-500/20 text-rose-700 dark:text-rose-400 border-rose-500/20',
    badgeText: 'text-rose-600 dark:text-rose-400',
    borderColor: 'border-rose-500/30',
    iconBg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
    subtotalColor: 'text-rose-600 dark:text-rose-400',
    Icon: Heart,
  },
  reserves: {
    key: 'reserves',
    title: 'Reservas',
    badgeBg: 'bg-pink-500/10 dark:bg-pink-500/20 text-pink-700 dark:text-pink-400 border-pink-500/20',
    badgeText: 'text-pink-600 dark:text-pink-400',
    borderColor: 'border-pink-500/30',
    iconBg: 'bg-pink-500/15 text-pink-600 dark:text-pink-400',
    subtotalColor: 'text-pink-600 dark:text-pink-400',
    Icon: PiggyBank,
  },
  investments: {
    key: 'investments',
    title: 'Investimentos',
    badgeBg: 'bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 border-indigo-500/20',
    badgeText: 'text-indigo-600 dark:text-indigo-400',
    borderColor: 'border-indigo-500/30',
    iconBg: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
    subtotalColor: 'text-indigo-600 dark:text-indigo-400',
    Icon: Briefcase,
  },
};

export function HistoryDailyGroupList({
  loading,
  groupedTransactions,
  visibleGroupsCount,
  onShowMoreGroups,
  groupByType,
  isSubGroupCollapsed,
  onToggleSubGroup,
  settings,
  reserves,
  reserveTransactions,
  quotes,
  dividends,
  cards,
  txCardMap,
  expenseBudgets,
  expenseWindowTotals,
  hideValues,
  selectMode,
  selectedIds,
  expandedId,
  highlightId,
  isTransferToCashTx,
  isInvestmentManagedTx,
  calculateFuel,
  getTransactionReserveContributions,
  getPatrimonioAtDate,
  getBancaAtDate,
  formatCurrency,
  formatCompactValue,
  onToggleSelectId,
  onToggleExpand,
  onClearHighlight,
  onOpenSettle,
  onOpenSettleSeries,
  onOpenEdit,
  onAskDelete,
  onToggleIgnoreInCharts,
  onOpenBudgetModal,
}: HistoryDailyGroupListProps) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 space-y-3 bg-muted/10 border border-dashed border-border/80 rounded-xl">
        <Loader2 className="w-9 h-9 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground font-semibold">Carregando seus lançamentos...</p>
      </div>
    );
  }

  if (groupedTransactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-border/80 rounded-2xl bg-muted/10">
        <div className="w-12 h-12 rounded-full bg-primary/5 flex items-center justify-center mb-3">
          <FileText className="w-6 h-6 text-muted-foreground" />
        </div>
        <p className="text-sm font-semibold text-foreground">Nenhum lançamento encontrado</p>
        <p className="text-xs text-muted-foreground mt-1 max-w-xs">
          Tente atualizar os termos de busca ou mude os filtros de período e tipo de transação.
        </p>
      </div>
    );
  }

  const renderRow = (t: Transaction) => (
    <HistoryTransactionRow
      key={t.id}
      t={t}
      settings={settings}
      reserves={reserves}
      reserveTransactions={reserveTransactions}
      quotes={quotes}
      dividends={dividends}
      cards={cards}
      txCardMap={txCardMap}
      expenseBudgets={expenseBudgets}
      expenseWindowTotals={expenseWindowTotals}
      hideValues={hideValues}
      selectMode={selectMode}
      isSelected={selectedIds.has(t.id)}
      isExpanded={expandedId === t.id}
      isHighlighted={highlightId === t.id}
      isTransferToCashTx={isTransferToCashTx}
      isInvestmentManagedTx={isInvestmentManagedTx}
      calculateFuel={calculateFuel}
      getTransactionReserveContributions={getTransactionReserveContributions}
      formatCurrency={formatCurrency}
      onToggleSelectId={onToggleSelectId}
      onToggleExpand={onToggleExpand}
      onClearHighlight={onClearHighlight}
      onOpenSettle={onOpenSettle}
      onOpenSettleSeries={onOpenSettleSeries}
      onOpenEdit={onOpenEdit}
      onAskDelete={onAskDelete}
      onToggleIgnoreInCharts={onToggleIgnoreInCharts}
      onOpenBudgetModal={onOpenBudgetModal}
    />
  );

  const opCats = settings?.operational_expense_categories || ['Combustível', 'Pedágio', 'Manutenção'];

  return (
    <div className="space-y-6">
      {groupedTransactions.slice(0, visibleGroupsCount).map(group => {
        const totalCompraInvestimento = group.transactions
          .filter(t => (t as any).isInvestmentTx && t.type === 'expense')
          .reduce((acc, t) => acc + Number(t.amount), 0);

        const totalVendaInvestimento = group.transactions
          .filter(t => (t as any).isInvestmentTx && t.type === 'income')
          .reduce((acc, t) => acc + Number(t.amount), 0);

        const incStandard = group.transactions
          .filter(
            t =>
              t.type === 'income' &&
              !isTransferToCashTx(t) &&
              !(t as any).isSaleSettlement &&
              t.category !== 'Resgate Reserva' &&
              (!(t as any).isReserveTx || (t as any).reserveTxType === 'rendimento') &&
              !(t as any).isInvestmentTx
          )
          .reduce((acc, t) => acc + Number(t.amount), 0);

        const dailyReserveRendimento = group.transactions
          .filter(t => ((t as any).isReserveTx && (t as any).reserveTxType === 'rendimento') || (t as any).isDividendTx)
          .reduce((acc, t) => acc + Number(t.amount), 0);

        let opExpPuro = 0;
        let perExpPuro = 0;
        let reserveSpending = 0;
        let reserveTransferToCash = 0;
        let rawReserveAporte = 0;

        group.transactions
          .filter(t => t.type === 'expense')
          .forEach(t => {
            if ((t as any).isInvestmentTx) return;
            if (isTransferToCashTx(t)) {
              const rawAmt = (t as any).rawAmount !== undefined ? Number((t as any).rawAmount) : Number(t.amount);
              reserveTransferToCash += rawAmt;
              return;
            }
            const isInvestmentReserveUse =
              (t as any).isReserveTx === true &&
              (t as any).reserveTxType === 'utilizacao' &&
              isInvestmentPurchaseReserveUse({
                type: 'utilizacao',
                category: (t as any).originalCategory || t.category,
                description: t.description,
                linked_investment_id: (t as any).linkedInvestmentId,
              });
            if (isInvestmentReserveUse) return;

            const isReserveAporteVal =
              (t as any).isReserveAporte === true ||
              t.category === 'Aporte Reserva' ||
              (t as any).reserveTxType === 'aporte';
            const isReserveUse =
              t.is_reserve_use === true ||
              (t as any).isReserveUseOriginal === true ||
              t.description?.includes('[Reserva]') ||
              (t as any).isReserveTx === true ||
              (t as any).reserveTxType === 'utilizacao';
            const amt = Number(t.amount);

            if (isReserveAporteVal) {
              const rawAmt = (t as any).rawAmount !== undefined ? Number((t as any).rawAmount) : amt;
              rawReserveAporte += rawAmt;
            } else if (isReserveUse) {
              const rawAmt = (t as any).rawAmount !== undefined ? Number((t as any).rawAmount) : amt;
              reserveSpending += rawAmt;

              const effectiveCat = (t as any).originalCategory || t.category;
              if (isOperationalCategory(effectiveCat, opCats)) opExpPuro += amt;
              else perExpPuro += amt;
            } else {
              if (isOperationalCategory(t.category, opCats)) opExpPuro += amt;
              else perExpPuro += amt;
            }
          });

        const reserveAporte = rawReserveAporte - reserveSpending - reserveTransferToCash;
        const standardExpense = opExpPuro + perExpPuro + reserveAporte;
        const dailyNet = incStandard - dailyReserveRendimento - standardExpense;
        const dailyNetReal = incStandard - opExpPuro - perExpPuro;
        const isDailyNetPositive = dailyNet >= 0;
        const isDailyNetRealPositive = dailyNetReal >= 0;

        return (
          <Card
            key={group.date.toISOString()}
            className="overflow-hidden border border-border/70 shadow-sm bg-card hover:border-border/100 transition-all"
          >
            {/* Daily Group Header */}
            <div className="bg-muted/30 px-3 py-2 md:px-4 md:py-3 border-b border-border/50 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-2">
              <div className="flex items-center gap-2 shrink-0">
                <Calendar className="w-4 h-4 text-primary shrink-0" />
                <h3 className="font-extrabold text-xs sm:text-sm capitalize text-foreground tracking-tight">
                  {format(group.date, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                </h3>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
                <div className="grid grid-cols-4 gap-1 w-full lg:w-auto max-w-full shrink-0">
                  <div
                    className={`flex flex-col items-center justify-center py-1 px-1 sm:px-2 rounded-md border text-center ${
                      isDailyNetRealPositive
                        ? 'bg-indigo-500/5 dark:bg-indigo-500/10 border-indigo-500/25 text-indigo-600 dark:text-indigo-400'
                        : 'bg-rose-500/5 dark:bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    <span className="text-[7.5px] sm:text-[8px] font-extrabold uppercase tracking-wider block opacity-75">
                      Líq. Real
                    </span>
                    <span className="text-[9.5px] sm:text-[11px] font-mono font-black truncate max-w-full">
                      {dailyNetReal >= 0 ? '+' : ''}
                      {formatCompactValue(dailyNetReal)}
                    </span>
                  </div>

                  <div className="flex flex-col items-center justify-center py-1 px-1 sm:px-2 rounded-md border border-violet-500/25 bg-violet-500/5 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400 text-center">
                    <span className="text-[7.5px] sm:text-[8px] font-extrabold uppercase tracking-wider block opacity-75">
                      Patr. Ac.
                    </span>
                    <span className="text-[9.5px] sm:text-[11px] font-mono font-black truncate max-w-full">
                      {formatCompactValue(getPatrimonioAtDate(group.date))}
                    </span>
                  </div>

                  <div
                    className={`flex flex-col items-center justify-center py-1 px-1 sm:px-2 rounded-md border text-center ${
                      isDailyNetPositive
                        ? 'bg-emerald-500/5 dark:bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
                        : 'bg-rose-500/5 dark:bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    <span className="text-[7.5px] sm:text-[8px] font-extrabold uppercase tracking-wider block opacity-75">
                      Caixa Liq.
                    </span>
                    <span className="text-[9.5px] sm:text-[11px] font-mono font-black truncate max-w-full">
                      {dailyNet >= 0 ? '+' : ''}
                      {formatCompactValue(dailyNet)}
                    </span>
                  </div>

                  <div className="flex flex-col items-center justify-center py-1 px-1 sm:px-2 rounded-md border border-sky-500/25 bg-sky-500/5 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 text-center">
                    <span className="text-[7.5px] sm:text-[8px] font-extrabold uppercase tracking-wider block opacity-75">
                      Caixa Ac.
                    </span>
                    <span className="text-[9.5px] sm:text-[11px] font-mono font-black truncate max-w-full">
                      {formatCompactValue(getBancaAtDate(group.date))}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1 overflow-x-auto py-0.5 justify-start sm:justify-end">
                  {group.income > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/10 shrink-0">
                      <TrendingUp className="w-2.5 h-2.5 shrink-0" />
                      <span className="opacity-85 font-normal">Fat:</span>
                      <span className="font-mono">{formatCompactValue(group.income)}</span>
                    </span>
                  )}

                  {group.opExpensePuro > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/10 shrink-0">
                      <Fuel className="w-2.5 h-2.5 shrink-0" />
                      <span className="opacity-85 font-normal">Op:</span>
                      <span className="font-mono">-{formatCompactValue(group.opExpensePuro)}</span>
                    </span>
                  )}

                  {group.reserveAporte > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-pink-500/10 text-pink-600 dark:text-pink-400 font-bold border border-pink-500/10 shrink-0">
                      <PiggyBank className="w-2.5 h-2.5 shrink-0" />
                      <span className="opacity-85 font-normal">Aporte:</span>
                      <span className="font-mono">-{formatCompactValue(group.reserveAporte)}</span>
                    </span>
                  )}

                  {group.perExpense > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold border border-rose-500/10 shrink-0">
                      <Heart className="w-2.5 h-2.5 shrink-0" />
                      <span className="opacity-85 font-normal">Pes:</span>
                      <span className="font-mono">-{formatCompactValue(group.perExpense)}</span>
                    </span>
                  )}

                  {group.reserveExpense > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold border border-purple-500/10 shrink-0">
                      <Wrench className="w-2.5 h-2.5 shrink-0" />
                      <span className="opacity-85 font-normal">Total Resg:</span>
                      <span className="font-mono">-{formatCompactValue(group.reserveExpense)}</span>
                    </span>
                  )}

                  {totalCompraInvestimento > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold border border-blue-500/10 shrink-0">
                      <Briefcase className="w-2.5 h-2.5 shrink-0" />
                      <span className="opacity-85 font-normal">Compra Inv:</span>
                      <span className="font-mono">-{formatCompactValue(totalCompraInvestimento)}</span>
                    </span>
                  )}

                  {totalVendaInvestimento > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold border border-indigo-500/10 shrink-0">
                      <Briefcase className="w-2.5 h-2.5 shrink-0" />
                      <span className="opacity-85 font-normal">Venda Inv:</span>
                      <span className="font-mono">+{formatCompactValue(totalVendaInvestimento)}</span>
                    </span>
                  )}

                  {opExpPuro + perExpPuro > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-red-500/10 text-red-600 dark:text-red-400 font-bold border border-red-500/10 shrink-0">
                      <TrendingDown className="w-2.5 h-2.5 shrink-0" />
                      <span className="opacity-85 font-normal">Total Gasto:</span>
                      <span className="font-mono">-{formatCompactValue(opExpPuro + perExpPuro)}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {groupByType ? (
              (() => {
                const subGroupBuckets: Record<
                  string,
                  {
                    config: typeof SUB_GROUPS_CONFIG[string];
                    transactions: Transaction[];
                    sum: number;
                  }
                > = {
                  income: { config: SUB_GROUPS_CONFIG.income, transactions: [], sum: 0 },
                  op_expense: { config: SUB_GROUPS_CONFIG.op_expense, transactions: [], sum: 0 },
                  personal_expense: { config: SUB_GROUPS_CONFIG.personal_expense, transactions: [], sum: 0 },
                  reserves: { config: SUB_GROUPS_CONFIG.reserves, transactions: [], sum: 0 },
                  investments: { config: SUB_GROUPS_CONFIG.investments, transactions: [], sum: 0 },
                };

                group.transactions.forEach(t => {
                  const isReserveTx = (t as any).isReserveTx;
                  const isSaleSettlement = Boolean((t as any).isSaleSettlement);
                  const isInvestmentTx = (t as any).isInvestmentTx;
                  const isDividendTx = (t as any).isDividendTx;
                  const isReserveRendimento = isReserveTx && (t as any).reserveTxType === 'rendimento';
                  const isReserveUseEx =
                    !isReserveTx &&
                    (t.is_reserve_use ||
                      (t as any).isReserveUseOriginal ||
                      t.description?.startsWith('[Reserva]') ||
                      (t as any).rawDescription?.startsWith('[Reserva]'));
                  const isReserveUtilizacao = isReserveTx && (t as any).reserveTxType === 'utilizacao';

                  let groupKey = 'income';
                  if (isTransferToCashTx(t)) {
                    groupKey = 'reserves';
                  } else if (isSaleSettlement) {
                    groupKey = isReserveTx ? 'reserves' : 'investments';
                  } else if (isDividendTx || isReserveRendimento) {
                    groupKey = 'income';
                  } else if (isInvestmentTx) {
                    groupKey = 'investments';
                  } else if (isReserveUseEx || isReserveUtilizacao) {
                    const effectiveCat = (t as any).originalCategory || t.category;
                    groupKey = isOperationalCategory(effectiveCat, opCats) ? 'op_expense' : 'personal_expense';
                  } else if (isReserveTx || t.category === 'Aporte Reserva' || t.category === 'Resgate Reserva') {
                    groupKey = 'reserves';
                  } else if (t.type === 'income') {
                    groupKey = 'income';
                  } else if (isOperationalCategory(t.category, opCats)) {
                    groupKey = 'op_expense';
                  } else {
                    groupKey = 'personal_expense';
                  }

                  const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount);
                  subGroupBuckets[groupKey].transactions.push(t);

                  if (groupKey === 'income' || groupKey === 'op_expense' || groupKey === 'personal_expense') {
                    subGroupBuckets[groupKey].sum += amt;
                  } else if (groupKey === 'reserves') {
                    if (isTransferToCashTx(t) || isSaleSettlement || t.type === 'income' || (t as any).reserveTxType === 'rendimento') {
                      subGroupBuckets[groupKey].sum += amt;
                    } else {
                      subGroupBuckets[groupKey].sum -= amt;
                    }
                  } else if (groupKey === 'investments') {
                    if (
                      (t as any).investmentTxType === 'sell' ||
                      (t as any).investmentTxType === 'sell_settlement' ||
                      (t as any).isDividendTx
                    ) {
                      subGroupBuckets[groupKey].sum += amt;
                    } else {
                      subGroupBuckets[groupKey].sum -= amt;
                    }
                  }
                });

                const activeSubGroups = ['income', 'op_expense', 'personal_expense', 'reserves', 'investments']
                  .map(k => subGroupBuckets[k])
                  .filter(sg => sg.transactions.length > 0);

                const dateKey = group.date.toISOString();

                return (
                  <div className="space-y-0">
                    {activeSubGroups.map(sg => {
                      const IconComponent = sg.config.Icon;
                      const isCollapsed = isSubGroupCollapsed(dateKey, sg.config.key);

                      return (
                        <div key={sg.config.key} className="border-t first:border-t-0 border-border/40">
                          <button
                            type="button"
                            onClick={() => onToggleSubGroup(dateKey, sg.config.key)}
                            className={`w-full px-3 py-2 sm:px-4 sm:py-2 flex items-center justify-between border-b border-border/30 bg-muted/10 transition-colors hover:bg-muted/20 cursor-pointer text-left ${sg.config.badgeBg}`}
                          >
                            <div className="flex items-center gap-2">
                              <div className={`p-1 rounded-lg ${sg.config.iconBg} shrink-0`}>
                                <IconComponent className="w-3.5 h-3.5" />
                              </div>
                              <span className="font-extrabold text-xs tracking-tight text-foreground">
                                {sg.config.title}
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-background/80 border border-border/50 text-muted-foreground">
                                {sg.transactions.length} {sg.transactions.length === 1 ? 'item' : 'itens'}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className={`font-mono font-extrabold text-xs ${sg.config.subtotalColor}`}>
                                {sg.config.key === 'income'
                                  ? `+${formatCurrency(sg.sum)}`
                                  : sg.config.key === 'op_expense' || sg.config.key === 'personal_expense'
                                    ? `-${formatCurrency(sg.sum)}`
                                    : `${sg.sum >= 0 ? '+' : ''}${formatCurrency(sg.sum)}`}
                              </span>
                              <div className="p-0.5 rounded text-muted-foreground hover:text-foreground">
                                <ChevronDown
                                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                    isCollapsed ? '-rotate-90' : 'rotate-0'
                                  }`}
                                />
                              </div>
                            </div>
                          </button>

                          {!isCollapsed && <div className="divide-y divide-border/40">{sg.transactions.map(renderRow)}</div>}
                        </div>
                      );
                    })}
                  </div>
                );
              })()
            ) : (
              <div className="divide-y divide-border/60">{group.transactions.map(renderRow)}</div>
            )}
          </Card>
        );
      })}

      {groupedTransactions.length > visibleGroupsCount && (
        <div className="flex flex-col items-center justify-center pt-2 pb-6 space-y-2">
          <Button
            variant="outline"
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider gap-2 hover:bg-indigo-500/5 hover:text-indigo-500 border border-border/80 shadow-xs transition-all duration-200"
            onClick={onShowMoreGroups}
          >
            <ChevronDown className="w-4 h-4 text-indigo-500 animate-bounce duration-1000" />
            Carregar Mais Dias ({groupedTransactions.length - visibleGroupsCount} restantes)
          </Button>
          <p className="text-[9.5px] text-muted-foreground font-semibold">
            Exibindo {visibleGroupsCount} de {groupedTransactions.length} dias ativos
          </p>
        </div>
      )}
    </div>
  );
}
