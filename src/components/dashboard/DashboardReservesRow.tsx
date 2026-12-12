import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PiggyBank, ArrowRight, TrendingUp, Wrench, Wallet, Clock } from 'lucide-react';
import { isWithinInterval } from 'date-fns';
import {
  iconOptions,
  calculateReserveGoalProjection,
  calculateConsolidatedReservesProjection,
} from '../reserves/reserveUtils';
import { parseLocalDate } from './dashboardUtils';

interface DashboardReservesRowProps {
  reserves: any[];
  sortedReservesByLastTransaction: any[];
  reserveTransactions: any[];
  transactions?: any[];
  operationalCategories?: string[];
  reserveMovimentacaoPeriod: number;
  totalDepositedInReservesPeriod: number;
  totalUtilizadosInReservesPeriod: number;
  totalInReserves: number;
  globalPeriod: string;
  currentStart: Date;
  currentEnd: Date;
  hideValues: boolean;
  formatCurrency: (val: any, ignoreHide?: boolean) => string;
  formatCompactValue: (val: number) => string;
  onNavigateReserves: () => void;
}

export function DashboardReservesRow({
  reserves,
  sortedReservesByLastTransaction,
  reserveTransactions,
  transactions = [],
  operationalCategories,
  reserveMovimentacaoPeriod,
  totalDepositedInReservesPeriod,
  totalUtilizadosInReservesPeriod,
  totalInReserves,
  globalPeriod,
  currentStart,
  currentEnd,
  hideValues,
  formatCurrency,
  formatCompactValue,
  onNavigateReserves,
}: DashboardReservesRowProps) {
  if (!reserves || reserves.length === 0) return null;

  const consolidatedProjection = calculateConsolidatedReservesProjection(
    reserves,
    transactions,
    reserveTransactions,
    { operationalCategories }
  );

  return (
    <Card className="border border-border/70 shadow-2xs hover:shadow-xs transition-all duration-200 overflow-hidden relative group bg-card/95 rounded-xl p-3.5 sm:p-4 space-y-3">
      <div className="flex items-center justify-between border-b border-border/40 pb-2.5 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-7.5 w-7.5 bg-pink-500/10 border border-pink-500/20 rounded-lg flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <PiggyBank className="w-4 h-4 text-pink-500" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-black text-foreground uppercase tracking-wider flex items-center gap-1.5">
              Suas Reservas
            </h3>
            <p className="text-[9.5px] text-muted-foreground font-medium truncate">
              {consolidatedProjection.pendingCount > 0 && consolidatedProjection.weightedEstimatedDays !== null
                ? `Saldo consolidado · Prev. conclusão das metas: ${consolidatedProjection.fullCompletionTimelineLabel || consolidatedProjection.weightedTimelineLabel}`
                : 'Saldo consolidado e movimentação no período'}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-7 px-2.5 text-[11px] font-bold gap-1 rounded-lg border-border/60 hover:bg-muted/50 active:scale-95 transition-all shadow-2xs shrink-0"
          onClick={onNavigateReserves}
        >
          <span>Ver Detalhes</span>
          <ArrowRight className="w-3 h-3 text-pink-500" />
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="bg-pink-500/[0.03] border border-pink-500/15 rounded-lg p-2 sm:p-2.5 flex flex-col justify-between space-y-0.5">
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-extrabold uppercase tracking-wider text-muted-foreground">Movimentação</p>
            <PiggyBank className="w-3 h-3 text-pink-500/70" />
          </div>
          <p className="text-xs sm:text-sm font-black text-pink-500 font-mono tracking-tight">
            {hideValues ? '•••••' : formatCurrency(reserveMovimentacaoPeriod)}
          </p>
        </div>

        <div className="bg-emerald-500/[0.03] border border-emerald-500/15 rounded-lg p-2 sm:p-2.5 flex flex-col justify-between space-y-0.5">
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-extrabold uppercase tracking-wider text-muted-foreground">Aportes (Período)</p>
            <TrendingUp className="w-3 h-3 text-emerald-500/70" />
          </div>
          <p className="text-xs sm:text-sm font-black text-emerald-500 font-mono tracking-tight">
            {hideValues ? '•••••' : formatCurrency(totalDepositedInReservesPeriod)}
          </p>
        </div>

        <div className="bg-amber-500/[0.03] border border-amber-500/15 rounded-lg p-2 sm:p-2.5 flex flex-col justify-between space-y-0.5">
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-extrabold uppercase tracking-wider text-muted-foreground">Uso c/ Despesas</p>
            <Wrench className="w-3 h-3 text-amber-500/70" />
          </div>
          <p className="text-xs sm:text-sm font-black text-amber-500 font-mono tracking-tight">
            {hideValues ? '•••••' : formatCurrency(totalUtilizadosInReservesPeriod)}
          </p>
        </div>

        <div className="bg-indigo-500/[0.03] border border-indigo-500/15 rounded-lg p-2 sm:p-2.5 flex flex-col justify-between space-y-0.5">
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-extrabold uppercase tracking-wider text-muted-foreground">Saldo Total</p>
            <Wallet className="w-3 h-3 text-indigo-500/70" />
          </div>
          <p className="text-xs sm:text-sm font-black text-indigo-500 font-mono tracking-tight">
            {hideValues ? '•••••' : formatCurrency(totalInReserves)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {sortedReservesByLastTransaction.slice(0, 4).map((r) => {
          const TargetComponent = iconOptions[r.icon] || PiggyBank;

          const periodAportes = (reserveTransactions || [])
            .filter(
              (rt) =>
                rt.reserve_id === r.id &&
                rt.type === 'aporte' &&
                rt.payment_status !== 'pending' &&
                (globalPeriod === 'all' ||
                  isWithinInterval(parseLocalDate(rt.payment_date || rt.date), { start: currentStart, end: currentEnd }))
            )
            .reduce((sum, rt) => sum + Number(rt.amount), 0);

          const periodUtilizacaos = (reserveTransactions || [])
            .filter(
              (rt) =>
                rt.reserve_id === r.id &&
                rt.type === 'utilizacao' &&
                rt.payment_status !== 'pending' &&
                (globalPeriod === 'all' ||
                  isWithinInterval(parseLocalDate(rt.payment_date || rt.date), { start: currentStart, end: currentEnd }))
            )
            .reduce((sum, rt) => sum + Number(rt.amount), 0);

          const hasTarget = Boolean(r.meta_objetivo && r.meta_objetivo > 0);
          const targetProgress = hasTarget ? Math.min(100, ((r.saldo_atual || 0) / (r.meta_objetivo || 1)) * 100) : 0;
          const proj = hasTarget
            ? calculateReserveGoalProjection(r, transactions, reserveTransactions, { operationalCategories })
            : null;

          return (
            <div
              key={r.id}
              onClick={onNavigateReserves}
              className="bg-muted/20 hover:bg-muted/40 border border-border/50 hover:border-pink-500/30 rounded-lg p-2.5 transition-all cursor-pointer group flex flex-col justify-between space-y-1.5 active:scale-[0.99] relative overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs"
                    style={{
                      backgroundColor: `${r.color}15`,
                      border: `1px solid ${r.color}35`,
                      color: r.color,
                    }}
                  >
                    <TargetComponent className="w-3.5 h-3.5" style={{ color: r.color }} />
                  </div>
                  <p className="font-extrabold text-foreground truncate tracking-tight text-xs group-hover:text-pink-500 transition-colors">
                    {r.name}
                  </p>
                </div>
              </div>

              <div>
                <div className="text-xs sm:text-sm font-black text-foreground font-mono tracking-tight">
                  {hideValues ? '•••••' : formatCurrency(r.saldo_atual || 0)}
                </div>

                {hasTarget && (
                  <div className="space-y-0.5 mt-1">
                    <div className="h-1 w-full bg-muted/80 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${targetProgress}%`, backgroundColor: r.color }} />
                    </div>
                    <div className="flex items-center justify-between text-[8px] font-bold text-muted-foreground">
                      <span>{targetProgress.toFixed(0)}% da meta</span>
                      <span>Meta: {hideValues ? '••••' : formatCompactValue(r.meta_objetivo || 0)}</span>
                    </div>
                    {proj && (
                      <div className="flex items-center justify-between gap-1 text-[8.5px] font-semibold text-muted-foreground pt-0.5">
                        {proj.isReached ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">✓ Meta concluída</span>
                        ) : proj.estimatedDays !== null ? (
                          <>
                            <span className="inline-flex items-center gap-0.5 text-indigo-600 dark:text-indigo-400 font-bold truncate">
                              <Clock className="w-2.5 h-2.5 shrink-0" />
                              <span>Prev: {proj.timelineLabel}</span>
                            </span>
                            {proj.estimatedDateStr && (
                              <span className="font-mono shrink-0">{proj.estimatedDateStr}</span>
                            )}
                          </>
                        ) : (
                          <span className="opacity-70">Sem meta semanal/ritmo</span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {(periodAportes > 0 || periodUtilizacaos > 0) && (
                  <div className="flex items-center gap-1 mt-1.5 border-t border-border/40 pt-1 text-[8px] font-mono font-extrabold">
                    {periodAportes > 0 && (
                      <span className="px-1 py-0.25 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0 flex items-center gap-0.5" title="Acumulado no período">
                        +{hideValues ? '•••' : formatCurrency(periodAportes)}
                      </span>
                    )}
                    {periodUtilizacaos > 0 && (
                      <span className="px-1 py-0.25 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 shrink-0 flex items-center gap-0.5" title="Usado no período">
                        -{hideValues ? '•••' : formatCurrency(periodUtilizacaos)}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
