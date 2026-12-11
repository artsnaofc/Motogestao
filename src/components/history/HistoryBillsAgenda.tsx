import React from 'react';
import { motion } from 'motion/react';
import { format, startOfDay, differenceInCalendarDays } from 'date-fns';
import { AlertCircle, CalendarClock, Check, Filter, Layers, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Transaction } from '../../types';
import { parseLocalDate } from './historyUtils';

export interface HistoryBillsAgendaProps {
  pendingSummary: {
    pendingCount: number;
    overdueCount: number;
    totalPendingAmount: number;
    overdueAmount: number;
  };
  filterPaymentStatus: string;
  showBillsAgenda: boolean;
  setShowBillsAgenda: React.Dispatch<React.SetStateAction<boolean>>;
  handleQuickChipClick: (chipId: string) => void;
  billsAgendaData: {
    totalAmount: number;
    totalCount: number;
    overdue: Transaction[];
    overdueAmount: number;
    next7: Transaction[];
    next7Amount: number;
    next30: Transaction[];
    next30Amount: number;
    later: Transaction[];
    laterAmount: number;
    visibleItems: Transaction[];
  };
  agendaFilterBucket: 'all' | 'overdue' | 'next7' | 'next30' | 'later';
  setAgendaFilterBucket: (bucket: 'all' | 'overdue' | 'next7' | 'next30' | 'later') => void;
  pendingSeriesMap: Record<string, Transaction[]>;
  instantSettlingId: string | null;
  handleOpenSettleSeries: (bill: Transaction) => void;
  handleInstantSettle: (bill: Transaction) => void;
  formatCurrency: (val: any) => string;
}

export function HistoryBillsAgenda({
  pendingSummary,
  filterPaymentStatus,
  showBillsAgenda,
  setShowBillsAgenda,
  handleQuickChipClick,
  billsAgendaData,
  agendaFilterBucket,
  setAgendaFilterBucket,
  pendingSeriesMap,
  instantSettlingId,
  handleOpenSettleSeries,
  handleInstantSettle,
  formatCurrency,
}: HistoryBillsAgendaProps) {
  return (
    <>
      {pendingSummary.pendingCount > 0 &&
        filterPaymentStatus !== 'pending' &&
        filterPaymentStatus !== 'overdue' && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs ${
              pendingSummary.overdueCount > 0
                ? 'bg-rose-500/10 border-rose-500/30 dark:bg-rose-950/20'
                : 'bg-amber-500/10 border-amber-500/30 dark:bg-amber-950/20'
            }`}
          >
            <div className="flex items-start sm:items-center gap-3">
              <div
                className={`p-2.5 rounded-xl shrink-0 ${
                  pendingSummary.overdueCount > 0
                    ? 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                    : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                }`}
              >
                {pendingSummary.overdueCount > 0 ? (
                  <AlertCircle className="w-5 h-5" />
                ) : (
                  <CalendarClock className="w-5 h-5" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                    {pendingSummary.pendingCount} Despesa(s) Pendente(s) (Próximos 30 dias)
                  </span>
                  {pendingSummary.overdueCount > 0 && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-500 text-white">
                      {pendingSummary.overdueCount} vencida(s)!
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground font-medium mt-0.5">
                  Total a pagar:{' '}
                  <strong className="font-mono text-foreground">
                    {formatCurrency(pendingSummary.totalPendingAmount)}
                  </strong>
                  {pendingSummary.overdueCount > 0 && (
                    <span className="text-rose-600 dark:text-rose-400 font-semibold ml-1.5">
                      (sendo {formatCurrency(pendingSummary.overdueAmount)} em atraso)
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowBillsAgenda((prev) => !prev)}
                className="h-8 px-3 text-xs font-bold rounded-xl border-border/80 bg-background/80 hover:bg-background cursor-pointer"
              >
                <CalendarClock className="w-3.5 h-3.5 mr-1" />
                {showBillsAgenda ? 'Fechar Agenda' : 'Abrir Agenda'}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => handleQuickChipClick('pending_expenses')}
                className={`h-8 px-3 text-xs font-extrabold rounded-xl shadow-xs cursor-pointer ${
                  pendingSummary.overdueCount > 0
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-amber-600 hover:bg-amber-700 text-white'
                }`}
              >
                <Filter className="w-3.5 h-3.5 mr-1" />
                Ver Pendentes
              </Button>
            </div>
          </motion.div>
        )}

      {showBillsAgenda && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/50">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
                <CalendarClock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-foreground tracking-tight">
                  Agenda de Contas a Pagar por Vencimento
                </h3>
                <p className="text-xs text-muted-foreground">
                  Ordenado do vencimento mais próximo ao mais distante · Total em aberto:{' '}
                  <strong className="font-mono text-foreground">
                    {formatCurrency(billsAgendaData.totalAmount)}
                  </strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowBillsAgenda(false)}
              className="self-end sm:self-auto px-2.5 py-1 rounded-lg text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            >
              Fechar
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
            {[
              {
                id: 'all' as const,
                label: `Todas (${billsAgendaData.totalCount})`,
                amt: billsAgendaData.totalAmount,
              },
              {
                id: 'overdue' as const,
                label: `Vencidas (${billsAgendaData.overdue.length})`,
                amt: billsAgendaData.overdueAmount,
                danger: billsAgendaData.overdue.length > 0,
              },
              {
                id: 'next7' as const,
                label: `Próx. 7 dias (${billsAgendaData.next7.length})`,
                amt: billsAgendaData.next7Amount,
              },
              {
                id: 'next30' as const,
                label: `8 a 30 dias (${billsAgendaData.next30.length})`,
                amt: billsAgendaData.next30Amount,
              },
              {
                id: 'later' as const,
                label: `+30 dias (${billsAgendaData.later.length})`,
                amt: billsAgendaData.laterAmount,
              },
            ].map((tab) => {
              const active = agendaFilterBucket === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAgendaFilterBucket(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all shrink-0 whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-foreground text-background border-foreground shadow-2xs'
                      : tab.danger
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
                        : 'bg-muted/30 text-muted-foreground border-border/60 hover:text-foreground'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-[10.5px] opacity-80">
                    {formatCurrency(tab.amt)}
                  </span>
                </button>
              );
            })}
          </div>

          {billsAgendaData.visibleItems.length === 0 ? (
            <div className="p-6 text-center rounded-xl bg-muted/20 border border-dashed border-border text-xs text-muted-foreground">
              Nenhuma conta pendente nesta faixa de vencimento.
            </div>
          ) : (
            <div className="divide-y divide-border/50 border border-border/70 rounded-xl overflow-hidden max-h-[380px] overflow-y-auto">
              {billsAgendaData.visibleItems.map((bill) => {
                const dueStr = (bill.due_date || bill.date || '').split('T')[0];
                const dueDateObj = parseLocalDate(dueStr);
                const diffDays = differenceInCalendarDays(dueDateObj, startOfDay(new Date()));
                const amt =
                  Number((bill as any).rawAmount !== undefined ? (bill as any).rawAmount : bill.amount) || 0;
                const seriesCount = bill.recurrence_group_id
                  ? pendingSeriesMap[bill.recurrence_group_id]?.length || 0
                  : 0;
                const isInstantBusy = instantSettlingId === bill.id;

                const urgencyTone =
                  diffDays < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : diffDays === 0
                      ? 'text-amber-600 dark:text-amber-400'
                      : diffDays <= 7
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-muted-foreground';

                const urgencyText =
                  diffDays < 0
                    ? `${Math.abs(diffDays)}d em atraso`
                    : diffDays === 0
                      ? 'Vence hoje'
                      : `Em ${diffDays}d`;

                return (
                  <div
                    key={bill.id}
                    className="p-3 bg-card hover:bg-muted/25 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-xs font-mono font-black tabular-nums ${urgencyTone}`}>
                          {format(dueDateObj, 'dd/MM/yyyy')}
                        </span>
                        <span className="text-[11px] text-muted-foreground font-medium">
                          · {urgencyText}
                        </span>
                        <span className="text-xs font-extrabold text-foreground truncate">
                          {bill.category}
                        </span>
                        {bill.installment_index && bill.total_installments && (
                          <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                            · Parcela {bill.installment_index}/{bill.total_installments}
                          </span>
                        )}
                      </div>
                      {bill.description && (
                        <p className="text-xs text-muted-foreground truncate">{bill.description}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                      <span className="text-sm font-black font-mono tabular-nums text-rose-600 dark:text-rose-400 mr-1">
                        {formatCurrency(amt)}
                      </span>

                      {seriesCount > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenSettleSeries(bill)}
                          className="h-7 px-2.5 text-[11px] font-bold rounded-lg border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 cursor-pointer"
                          title={`Quitar múltiplas parcelas (${seriesCount} pendentes nesta série)`}
                        >
                          <Layers className="w-3 h-3 mr-1" />
                          Série ({seriesCount})
                        </Button>
                      )}

                      <Button
                        type="button"
                        size="sm"
                        disabled={!!instantSettlingId}
                        onClick={() => handleInstantSettle(bill)}
                        className="h-7 px-2.5 text-[11px] font-extrabold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                        title="Quitar hoje com 1 clique"
                      >
                        {isInstantBusy ? (
                          <Loader2 className="w-3 h-3 animate-spin mr-1" />
                        ) : (
                          <Check className="w-3 h-3 mr-1 stroke-[3]" />
                        )}
                        Quitar
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}
    </>
  );
}
