import { format } from 'date-fns';
import {
  CalendarClock,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  CreditCard,
  EyeOff,
  Landmark,
  PiggyBank,
  Square,
  TrendingUp,
} from 'lucide-react';
import { TransactionDetailView } from './TransactionDetailView';
import { CategoryBudgetBadge } from '../BudgetProgressComponents';
import { getCategoryMeta, parseLocalDate } from './historyUtils';
import { iconOptions } from '../reserves/reserveUtils';
import { extractCardTagFromTransaction, CreditCardConfig, ExpenseBudgetsMap } from '../../lib/planningStorage';
import { ExpenseWindowTotals } from '../../lib/budgetUtils';
import { formatRecurrenceFrequency, getPaymentStatusMeta, isAutoRenewRecurring } from '../../lib/recurrenceUtils';
import { formatLocalDateBR } from '../../lib/utils';
import type { Dividend, Reserve, ReserveTransaction, Transaction, UserSettings } from '../../types';

export interface HistoryTransactionRowProps {
  t: Transaction;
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
  isSelected: boolean;
  isExpanded: boolean;
  isHighlighted: boolean;
  isTransferToCashTx: (t: any) => boolean;
  isInvestmentManagedTx: (t: Transaction) => boolean;
  calculateFuel: (start: string | number | null, end: string | number | null) => number;
  getTransactionReserveContributions: (t: Transaction) => { reserve: Reserve; amount: number }[];
  formatCurrency: (val: number) => string;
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

export function HistoryTransactionRow({
  t,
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
  isSelected,
  isExpanded,
  isHighlighted,
  isTransferToCashTx,
  isInvestmentManagedTx,
  calculateFuel,
  getTransactionReserveContributions,
  formatCurrency,
  onToggleSelectId,
  onToggleExpand,
  onClearHighlight,
  onOpenSettle,
  onOpenSettleSeries,
  onOpenEdit,
  onAskDelete,
  onToggleIgnoreInCharts,
  onOpenBudgetModal,
}: HistoryTransactionRowProps) {
  const isReserveTx = (t as any).isReserveTx;
  const isSaleSettlement = Boolean((t as any).isSaleSettlement);
  const isAporte = isReserveTx && !isSaleSettlement ? (t as any).reserveTxType === 'aporte' : false;
  const isRendimento = isReserveTx ? (t as any).reserveTxType === 'rendimento' : false;
  const isUtilizacao = isReserveTx ? (t as any).reserveTxType === 'utilizacao' : false;
  const isReserveUseEx =
    !isReserveTx &&
    (t.is_reserve_use ||
      (t as any).isReserveUseOriginal ||
      t.description?.startsWith('[Reserva]') ||
      (t as any).rawDescription?.startsWith('[Reserva]'));
  const isIncome = t.type === 'income';

  const isAporteTx =
    isAporte ||
    t.category === 'Aporte Reserva' ||
    ((t as any).isInvestmentTx && !isSaleSettlement && ((t as any).investmentTxType === 'buy' || t.type === 'expense'));
  const isProventoTx = (t as any).isDividendTx || t.category === 'Proventos' || t.category === 'Dividendos';
  const isRendimentoTx = isRendimento || (isReserveTx && (t as any).reserveTxType === 'rendimento');
  const isNoDescTx = isAporteTx || isRendimentoTx;

  const isInvestmentReserveUse =
    isReserveTx &&
    isUtilizacao &&
    ((t as any).originalCategory === 'Investimentos' ||
      (t as any).linkedInvestmentId ||
      t.description?.includes('Investimento:'));

  const isVendaAtivo =
    isSaleSettlement ||
    (isReserveTx &&
      isRendimento &&
      ((t as any).originalCategory === 'Venda de Ativos' || t.description?.includes('Venda de Ativo')));

  const matchedReserveInfo = isReserveUseEx
    ? (() => {
        const matchRt = (reserveTransactions || []).find(
          rt =>
            rt.type === 'utilizacao' &&
            rt.date === t.date &&
            Math.abs(Number(rt.amount) - Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount)) < 0.01
        );
        if (matchRt) {
          const res = reserves.find(r => r.id === matchRt.reserve_id);
          return { reserve: res, rt: matchRt };
        }
        return null;
      })()
    : null;

  const isTransfer = isTransferToCashTx(t);

  let catMeta = isTransfer
    ? {
        icon: Landmark,
        color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      }
    : isSaleSettlement
      ? {
          icon: t.payment_status === 'pending' ? CalendarClock : TrendingUp,
          color:
            t.payment_status === 'pending'
              ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20'
              : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
        }
      : isReserveTx
        ? {
            icon: PiggyBank,
            color: isAporte
              ? 'text-pink-500 bg-pink-500/10 border-pink-500/20'
              : 'text-blue-500 bg-blue-500/10 border-blue-500/20',
          }
        : getCategoryMeta(t.category, t.type);

  if (isProventoTx) {
    const isProvisioned = (t as any).dividendStatus === 'provisioned';
    catMeta = {
      icon: isProvisioned ? Clock : Coins,
      color: isProvisioned
        ? 'text-amber-500 bg-amber-500/10 border-amber-500/20'
        : 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
    };
  }

  const SelectedIcon = isTransfer
    ? Landmark
    : isReserveTx
      ? iconOptions[(t as any).reserveIcon as keyof typeof iconOptions] || PiggyBank
      : isReserveUseEx
        ? iconOptions[matchedReserveInfo?.reserve?.icon as keyof typeof iconOptions] || PiggyBank
        : catMeta.icon;

  const fuelCost = isReserveTx ? 0 : calculateFuel(t.start_km, t.end_km);
  const contributions = isReserveTx ? [] : getTransactionReserveContributions(t);
  const sumContributions = contributions.reduce((sum, item) => sum + item.amount, 0);
  const displayAmount = (t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount;

  const isPizzaria = !isReserveTx && t.category === 'Pizzaria';
  const pizzariaBreakdown = isPizzaria
    ? (() => {
        const dels = t.deliveries ?? 0;
        const out = t.out_of_neighborhood ?? 0;
        const baseDels = settings?.pizzaria_base_deliveries ?? 8;
        const baseRate = settings?.pizzaria_base_rate ?? 90;
        const aboveBaseRate = settings?.pizzaria_daily_rate_above_base ?? 50;
        const delRate = settings?.pizzaria_delivery_rate ?? 5;
        const outRate = settings?.pizzaria_out_of_neighborhood_rate ?? 4;

        let diaria = 0;
        let valorEntregas = 0;
        const valorForaBairro = out * outRate;

        if (dels <= baseDels) {
          diaria = baseRate;
        } else {
          diaria = aboveBaseRate;
          valorEntregas = dels * delRate;
        }

        return {
          dels,
          out,
          baseDels,
          baseRate,
          aboveBaseRate,
          delRate,
          outRate,
          diaria,
          valorEntregas,
          valorForaBairro,
          totalCalculado: diaria + valorEntregas + valorForaBairro,
        };
      })()
    : null;

  const pocketRest = Number((isIncome ? displayAmount - fuelCost - sumContributions : -displayAmount).toFixed(2));
  const rowCardId = extractCardTagFromTransaction(t as any, txCardMap, cards);
  const rowCardObj = rowCardId ? cards.find(c => c.id === rowCardId) : null;

  return (
    <div
      id={`transaction-${t.id}`}
      className={`transition-all duration-300 ${
        isHighlighted
          ? 'ring-2 ring-amber-500/60 dark:ring-amber-500 bg-amber-500/[0.04] dark:bg-amber-500/[0.08] shadow-md rounded-xl my-2 border border-amber-500/20'
          : 'border-b border-border/10 last:border-b-0'
      }`}
      style={
        isTransfer
          ? { borderLeft: '4px solid #10b981' }
          : isSaleSettlement
            ? { borderLeft: t.payment_status === 'pending' ? '4px dashed #f59e0b' : '4px solid #10b981' }
            : isReserveTx
              ? { borderLeft: `4px ${isRendimento || isUtilizacao ? 'dashed' : 'solid'} ${(t as any).reserveColor}` }
              : isReserveUseEx
                ? { borderLeft: `3px dashed ${matchedReserveInfo?.reserve?.color || '#ef4444'}` }
                : isProventoTx
                  ? { borderLeft: (t as any).dividendStatus === 'provisioned' ? '3px dashed #f59e0b' : '3px solid #10b981' }
                  : isRendimentoTx
                    ? { borderLeft: '3px dashed #10b981' }
                    : {}
      }
    >
      <div
        onClick={() => {
          if (selectMode) {
            onToggleSelectId(t.id);
            return;
          }
          onToggleExpand(t.id);
          if (isHighlighted) {
            onClearHighlight();
          }
        }}
        className={`p-3 sm:px-4 flex items-center justify-between gap-3 bg-card hover:bg-muted/15 transition-colors cursor-pointer ${
          isExpanded ? 'bg-muted/10' : ''
        }`}
      >
        <div className="flex items-center gap-3 overflow-hidden">
          {selectMode && !isInvestmentManagedTx(t) && (
            <div className="shrink-0 text-indigo-500">
              {isSelected ? (
                <CheckSquare className="w-5 h-5 text-indigo-600 dark:text-indigo-400 fill-indigo-100 dark:fill-indigo-900/40" />
              ) : (
                <Square className="w-5 h-5 text-muted-foreground/60" />
              )}
            </div>
          )}

          <div className={`p-2.5 rounded-xl shrink-0 flex items-center justify-center ${catMeta.color} shadow-2xs`}>
            <SelectedIcon className="w-4 h-4" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-extrabold text-xs sm:text-sm text-foreground truncate tracking-tight">
                {isTransfer
                  ? `Transferência: ${(t as any).reserveName || 'Reserva'} ➔ Caixa`
                  : isSaleSettlement
                    ? (t as any).reserveName
                      ? `${(t as any).reserveName} · Liquidação D+2`
                      : `Liquidação D+2 · ${(t as any).ticker || 'Ativo'}`
                    : isReserveTx
                      ? (t as any).reserveName
                      : isReserveUseEx
                        ? matchedReserveInfo?.reserve?.name || 'Reserva'
                        : isProventoTx
                          ? `${(t as any).ticker || ''} (${(t as any).dividendType || 'Provento'})`
                          : t.category}
              </span>

              {isTransfer ? (
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 flex items-center gap-1">
                  <Landmark className="w-2.5 h-2.5" />
                  <span>Transferência Caixa</span>
                </span>
              ) : isSaleSettlement ? (
                <>
                  <span
                    className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider border flex items-center gap-1 ${
                      t.payment_status === 'pending'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                    }`}
                  >
                    <CalendarClock className="w-2.5 h-2.5" />
                    <span>{t.payment_status === 'pending' ? 'Entrada D+2 (Futura)' : 'Liquidado D+2'}</span>
                  </span>
                  {(t as any).ticker && (
                    <span className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded-md bg-secondary text-secondary-foreground border border-border/40">
                      {(t as any).ticker}
                    </span>
                  )}
                </>
              ) : isReserveTx ? (
                <span
                  className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider ${
                    isAporte
                      ? 'bg-pink-500/15 text-pink-700 dark:text-pink-300 border border-pink-500/20'
                      : isRendimento
                        ? isVendaAtivo
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                          : 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/20'
                        : isInvestmentReserveUse
                          ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20'
                  }`}
                >
                  {isAporte
                    ? 'Aporte Reserva'
                    : isRendimento
                      ? isVendaAtivo
                        ? 'Venda de Ativo'
                        : 'Rendimento'
                      : isInvestmentReserveUse
                        ? 'Compra de Ativo'
                        : 'Gasto Reserva'}
                </span>
              ) : null}

              {isReserveUseEx && (
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                  Uso Cofrinho
                </span>
              )}

              {rowCardObj && (
                <span
                  className="text-[9px] font-black px-1.5 py-0.5 rounded-md text-white inline-flex items-center gap-1"
                  style={{ backgroundColor: rowCardObj.color }}
                >
                  <CreditCard className="w-2.5 h-2.5" />
                  <span>{rowCardObj.name}</span>
                </span>
              )}

              {(t as any).isInvestmentTx && !isSaleSettlement && (
                <span
                  className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider ${
                    t.type === 'income'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                      : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20'
                  }`}
                >
                  {t.type === 'income' ? 'Venda Ativo' : 'Compra Ativo'}
                </span>
              )}

              {(t as any).isDividendTx && (
                <span
                  className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider border ${
                    (t as any).dividendStatus === 'provisioned'
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/20'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                  }`}
                >
                  {(t as any).dividendStatus === 'provisioned' ? 'Provento a Receber' : 'Provento Recebido'}
                </span>
              )}

              {t.payment_status === 'pending' &&
                (() => {
                  if (isSaleSettlement) {
                    return (
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider border flex items-center gap-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30">
                        <span>⏳</span>
                        <span>Previsto p/ {formatLocalDateBR(t.due_date || t.date)}</span>
                      </span>
                    );
                  }
                  const statusMeta = getPaymentStatusMeta(t.payment_status, t.due_date, t.date);
                  return (
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider border flex items-center gap-1 ${statusMeta.bgColor} ${statusMeta.color} ${statusMeta.borderColor}`}
                    >
                      <span>{statusMeta.icon}</span>
                      <span>{statusMeta.label}</span>
                      {t.due_date && (
                        <span className="font-mono text-[8.5px] opacity-90">
                          ({format(parseLocalDate(t.due_date), 'dd/MM')})
                        </span>
                      )}
                    </span>
                  );
                })()}

              {t.is_recurring && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 flex items-center gap-1">
                  <span>🔄</span>
                  <span>{formatRecurrenceFrequency(t.recurrence_frequency)}</span>
                  {t.installment_index && t.total_installments ? (
                    <span className="font-mono">
                      ({t.installment_index}/{t.total_installments})
                    </span>
                  ) : isAutoRenewRecurring(t) ? (
                    <span className="font-bold opacity-85">Auto</span>
                  ) : null}
                </span>
              )}

              {t.start_km != null && t.end_km != null && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-muted/60 text-muted-foreground border border-border/40">
                  {Number(t.end_km) - Number(t.start_km)} km
                </span>
              )}

              {isPizzaria && pizzariaBreakdown && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                  {pizzariaBreakdown.dels} entregas{' '}
                  {pizzariaBreakdown.out > 0 ? `(${pizzariaBreakdown.out} fora)` : ''}
                </span>
              )}

              {Boolean(t.ignore_in_charts) &&
                !(t as any).isInvestmentTx &&
                !isProventoTx &&
                !(t as any).isTransferToCash &&
                (!isReserveTx || (t as any).reserveTxType === 'utilizacao') && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-slate-500/10 text-slate-600 dark:text-slate-300 border border-slate-500/25 flex items-center gap-1">
                    <EyeOff className="w-2.5 h-2.5" />
                    <span>Ignorado nos gráficos</span>
                  </span>
                )}

              {!isIncome &&
                !isTransfer &&
                !isSaleSettlement &&
                !(t as any).isInvestmentTx &&
                !isProventoTx &&
                (!isReserveTx || isUtilizacao) && (
                  <CategoryBudgetBadge
                    category={t.category}
                    budgets={expenseBudgets}
                    totals={expenseWindowTotals}
                    formatCurrency={formatCurrency}
                    hideValues={hideValues}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenBudgetModal(t.category);
                    }}
                  />
                )}
            </div>

            {!isNoDescTx && t.description && (
              <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5 font-medium">{t.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {t.payment_status === 'pending' && !selectMode && !isSaleSettlement && !(t as any).isDividendTx && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSettle(t);
              }}
              className="px-2 py-1 text-[10px] font-black rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
              title="Quitar / Marcar como Pago"
            >
              <Check className="w-3 h-3 stroke-[3]" />
              <span className="hidden xs:inline">Quitar</span>
            </button>
          )}

          <div className="text-right">
            {isTransfer ? (
              <>
                <span className="text-xs sm:text-sm font-mono font-black block tracking-tight text-emerald-600 dark:text-emerald-400 flex items-center justify-end gap-1">
                  <Landmark className="w-3.5 h-3.5" />
                  <span>+{formatCurrency(displayAmount)}</span>
                </span>
                <span className="text-[9px] font-mono text-emerald-600/80 dark:text-emerald-400/80 block">
                  Crédito em Caixa
                </span>
              </>
            ) : isSaleSettlement ? (
              <>
                <span className="text-xs sm:text-sm font-mono font-black block tracking-tight text-emerald-600 dark:text-emerald-400">
                  +{formatCurrency(displayAmount)}
                </span>
                <span className="text-[9px] font-mono text-emerald-600/80 dark:text-emerald-400/80 block">
                  {(t as any).reserveName ? `D+2 → ${(t as any).reserveName}` : 'Crédito D+2'}
                </span>
              </>
            ) : (
              <span
                className={`text-xs sm:text-sm font-mono font-black block tracking-tight ${
                  isReserveTx
                    ? isAporte
                      ? 'text-pink-600 dark:text-pink-400'
                      : isRendimento
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    : isIncome
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {isReserveTx
                  ? isRendimento
                    ? `+${formatCurrency(displayAmount)}`
                    : `-${formatCurrency(displayAmount)}`
                  : isIncome
                    ? `+${formatCurrency(displayAmount)}`
                    : `-${formatCurrency(displayAmount)}`}
              </span>
            )}

            {isIncome && fuelCost > 0 && (
              <span className="text-[9.5px] font-mono text-muted-foreground/80 block">
                Livre: {formatCurrency(pocketRest)}
              </span>
            )}
          </div>

          <div className="text-muted-foreground/60 p-1 hover:text-foreground">
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="p-3 sm:p-5 bg-muted/15 border-t border-border/40 animate-in fade-in slide-in-from-top-1 duration-200">
          <TransactionDetailView
            transaction={t}
            settings={settings}
            reserves={reserves}
            reserveTransactions={reserveTransactions || []}
            quotes={quotes}
            dividends={dividends}
            formatCurrency={formatCurrency}
            openEdit={onOpenEdit}
            askDelete={onAskDelete}
            calculateFuel={calculateFuel}
            getTransactionReserveContributions={getTransactionReserveContributions}
            onSettlePending={onOpenSettle}
            onSettleSeries={onOpenSettleSeries}
            onToggleIgnoreInCharts={onToggleIgnoreInCharts}
            expenseBudgets={expenseBudgets}
            expenseWindowTotals={expenseWindowTotals}
            hideValues={hideValues}
            onOpenBudgetConfig={(cat) => onOpenBudgetModal(cat)}
          />
        </div>
      )}
    </div>
  );
}
