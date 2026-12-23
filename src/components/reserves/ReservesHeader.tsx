import { useState } from 'react';
import { motion } from 'motion/react';
import { 
  PiggyBank, 
  Target, 
  TrendingUp, 
  Sparkles, 
  Plus, 
  Layers, 
  History as HistIcon,
  Zap,
  ArrowUpRight,
  Eye,
  EyeOff,
  Rocket,
  CalendarDays,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  Clock
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency, ConsolidatedReservesProjection } from './reserveUtils';

export interface ConsolidatedWeeklyReserveHistoryItem {
  weekStartStr: string;
  weekEndStr: string;
  rangeLabel: string;
  relativeLabel: string;
  totalTarget: number;
  totalRuleAportes: number;
  totalManualAportes: number;
  totalCounted: number;
  progressPct: number;
  isReached: boolean;
  activeReservesWithGoal: number;
  hitReservesCount: number;
  hasActivity: boolean;
}

interface ReservesHeaderProps {
  totalBalance: number;
  totalGoal: number;
  totalGoalSuggestionAported?: number;
  totalGoalManualAported?: number;
  totalPendingSuggestion: number;
  totalYield: number;
  yieldPct?: number;
  topYieldReserve?: { name: string; yieldAmount: number; yieldPct: number } | null;
  activeCount: number;
  activeTab: 'cards' | 'history';
  setActiveTab: (tab: 'cards' | 'history') => void;
  onOpenCreate: () => void;
  onOpenMassAporte: () => void;
  onOpenBoost?: () => void;
  boostActiveCount?: number;
  weeklyTotalAported?: number;
  weeklyTotalRuleAported?: number;
  weeklyTotalManualAported?: number;
  weeklyTotalTarget?: number;
  weeklyRangeLabel?: string;
  weeklyGoalCount?: number;
  weeklyHistory?: ConsolidatedWeeklyReserveHistoryItem[];
  consolidatedProjection?: ConsolidatedReservesProjection | null;
  onOpenWeeklyGoals?: () => void;
  hideValues?: boolean;
  setHideValues?: (hide: boolean) => void;
}

export function ReservesHeader({
  totalBalance,
  totalGoal,
  totalGoalSuggestionAported = 0,
  totalGoalManualAported = 0,
  totalPendingSuggestion,
  totalYield,
  yieldPct = 0,
  topYieldReserve = null,
  activeCount,
  activeTab,
  setActiveTab,
  onOpenCreate,
  onOpenMassAporte,
  onOpenBoost,
  boostActiveCount = 0,
  weeklyTotalAported = 0,
  weeklyTotalRuleAported = 0,
  weeklyTotalManualAported = 0,
  weeklyTotalTarget = 0,
  weeklyRangeLabel = '',
  weeklyGoalCount = 0,
  weeklyHistory = [],
  consolidatedProjection = null,
  onOpenWeeklyGoals,
  hideValues,
  setHideValues
}: ReservesHeaderProps) {
  const [showWeeklyHistory, setShowWeeklyHistory] = useState(false);

  const goalProgress = totalGoal > 0 ? Math.min(100, Math.round((totalBalance / totalGoal) * 100)) : 0;
  const weeklyProgressPct =
    weeklyTotalTarget > 0
      ? Math.min(100, Math.round((weeklyTotalAported / weeklyTotalTarget) * 100))
      : weeklyTotalAported > 0
        ? 100
        : 0;
  const weeklyRuleWidthPct =
    weeklyTotalTarget > 0
      ? Math.min(100, Math.round((weeklyTotalRuleAported / weeklyTotalTarget) * 100))
      : weeklyTotalAported > 0
        ? Math.round((weeklyTotalRuleAported / weeklyTotalAported) * 100)
        : 0;
  const weeklyManualWidthPct =
    weeklyTotalTarget > 0
      ? Math.min(100 - weeklyRuleWidthPct, Math.round((weeklyTotalManualAported / weeklyTotalTarget) * 100))
      : weeklyTotalAported > 0
        ? Math.max(0, 100 - weeklyRuleWidthPct)
        : 0;

  const weeklyRemaining = Math.max(0, Math.round((weeklyTotalTarget - weeklyTotalAported) * 100) / 100);
  const weeklyDone = weeklyTotalTarget > 0 && weeklyTotalAported >= weeklyTotalTarget;

  const relevantHistory = weeklyHistory.filter((h) => h.totalTarget > 0 || h.hasActivity);
  const evaluatedWeeks = relevantHistory.filter((h) => h.totalTarget > 0);
  const hitWeeksCount = evaluatedWeeks.filter((h) => h.isReached).length;

  return (
    <div className="space-y-3 w-full min-w-0">
      {/* Top Bar: Title and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center shadow-xs shrink-0">
            <PiggyBank className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-foreground">
                Gestão de Reservas
              </h1>
              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                · {activeCount} {activeCount === 1 ? 'ativa' : 'ativas'}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground font-medium truncate">
              Planejamento de metas, blindagem e aportes automáticos
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          {setHideValues && (
            <button
              onClick={() => setHideValues(!hideValues)}
              className="p-2 sm:px-3 sm:py-2 text-xs font-bold rounded-xl border border-border/60 bg-card text-muted-foreground hover:text-foreground hover:border-border transition-all flex items-center gap-1.5 cursor-pointer"
              title={hideValues ? "Mostrar Valores" : "Ocultar Valores"}
            >
              {hideValues ? <EyeOff className="w-4 h-4 text-amber-500" /> : <Eye className="w-4 h-4 text-primary" />}
              <span className="hidden sm:inline">{hideValues ? 'Oculto' : 'Visível'}</span>
            </button>
          )}

          {onOpenBoost && (
            <Button
              onClick={onOpenBoost}
              size="sm"
              variant={boostActiveCount > 0 ? 'default' : 'outline'}
              className={`h-8 px-2.5 sm:px-3 text-xs font-black rounded-xl gap-1.5 transition-all active:scale-[0.98] cursor-pointer ${
                boostActiveCount > 0
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white border-0 shadow-xs'
                  : 'border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10'
              }`}
              title="Ativar ou configurar Modo Boost nas regras de sugestão"
            >
              <Rocket className="w-3.5 h-3.5" />
              <span>{boostActiveCount > 0 ? `Boost ON (${boostActiveCount})` : 'Modo Boost'}</span>
            </Button>
          )}

          <Button
            onClick={onOpenMassAporte}
            size="sm"
            className="h-8 px-2.5 sm:px-3 text-xs font-bold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-xs gap-1 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 fill-white/20 text-amber-300" />
            <span>Aporte em Massa</span>
            {totalPendingSuggestion > 0 && (
              <span className="hidden xs:inline-block ml-0.5 px-1.5 py-0.2 text-[9px] font-black rounded-full bg-white/20 text-white font-mono">
                {hideValues ? 'R$ •••' : formatCurrency(totalPendingSuggestion)}
              </span>
            )}
          </Button>

          <Button
            onClick={onOpenCreate}
            size="sm"
            variant="outline"
            className="h-8 px-2.5 text-xs font-bold border-indigo-500/30 text-indigo-600 hover:bg-indigo-500/10 hover:text-indigo-700 dark:text-indigo-400 gap-1 rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Nova</span> Reserva
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 w-full min-w-0">
        {/* Total Reservado */}
        <Card className="relative overflow-hidden border-border/80 bg-gradient-to-br from-card to-muted/20 shadow-2xs p-2.5 sm:p-3.5 text-left flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground uppercase tracking-wider truncate">
              Patrimônio Total
            </span>
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <PiggyBank className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-1">
            <h3 className="text-base sm:text-xl font-black text-foreground tracking-tight font-mono tabular-nums">
              {hideValues ? 'R$ •••••' : formatCurrency(totalBalance)}
            </h3>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5 truncate">
              <span className="text-indigo-600 dark:text-indigo-400 font-semibold">{activeCount} reservas</span>
            </p>
          </div>
        </Card>

        {/* Meta Global Consolidada */}
        <Card className="relative overflow-hidden border-border/80 bg-gradient-to-br from-card to-muted/20 shadow-2xs p-2.5 sm:p-3.5 text-left flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground uppercase tracking-wider truncate">
              Meta Almejada
            </span>
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Target className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-1">
            <div className="flex items-baseline justify-between">
              <h3 className="text-base sm:text-xl font-black text-foreground tracking-tight font-mono tabular-nums truncate">
                {hideValues ? 'R$ •••••' : formatCurrency(totalGoal)}
              </h3>
              <span className="text-[10px] sm:text-xs font-black text-emerald-600 dark:text-emerald-400 font-mono ml-1">
                {goalProgress}%
              </span>
            </div>
            <div className="w-full bg-muted/60 h-1 sm:h-1.5 rounded-full mt-1.5 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${goalProgress}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
              />
            </div>
            {(totalGoalSuggestionAported > 0 || totalGoalManualAported > 0) && (
              <div className="text-[9.5px] text-muted-foreground font-mono mt-1 truncate">
                Sug: <strong className="text-indigo-500">{hideValues ? '••' : formatCurrency(totalGoalSuggestionAported)}</strong>
                {' · '}
                Man: <strong className="text-teal-500">{hideValues ? '••' : formatCurrency(totalGoalManualAported)}</strong>
              </div>
            )}
            {consolidatedProjection && consolidatedProjection.reservesWithGoalCount > 0 && (
              <div
                className="text-[9.5px] text-muted-foreground mt-0.5 truncate flex items-center gap-1"
                title={
                  consolidatedProjection.fullCompletionDateStr
                    ? `Conclusão média: ${consolidatedProjection.weightedEstimatedDateStr} · Todas concluídas até ${consolidatedProjection.fullCompletionDateStr}`
                    : undefined
                }
              >
                <Clock className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                {consolidatedProjection.pendingCount === 0 ? (
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    Metas concluídas
                  </span>
                ) : consolidatedProjection.weightedEstimatedDays !== null ? (
                  <span className="truncate">
                    Prev.{' '}
                    <strong className="text-foreground">
                      {consolidatedProjection.fullCompletionTimelineLabel || consolidatedProjection.weightedTimelineLabel}
                    </strong>
                    {consolidatedProjection.fullCompletionDateStr && (
                      <span className="font-mono"> · {consolidatedProjection.fullCompletionDateStr}</span>
                    )}
                  </span>
                ) : (
                  <span className="opacity-75">Defina meta semanal p/ previsão</span>
                )}
              </div>
            )}
          </div>
        </Card>

        {/* Sugestão Pendente do Período */}
        <Card 
          onClick={totalPendingSuggestion > 0 ? onOpenMassAporte : undefined}
          className={`relative overflow-hidden border shadow-2xs p-2.5 sm:p-3.5 text-left flex flex-col justify-between transition-all ${
            totalPendingSuggestion > 0 
              ? 'border-indigo-500/30 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 hover:border-indigo-500/50 cursor-pointer' 
              : 'border-border/80 bg-gradient-to-br from-card to-muted/20'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground uppercase tracking-wider truncate">
              Sugerido Pendente
            </span>
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-1">
            <h3 className="text-base sm:text-xl font-black text-foreground tracking-tight font-mono tabular-nums">
              {hideValues ? 'R$ •••••' : formatCurrency(totalPendingSuggestion)}
            </h3>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5 truncate">
              {totalPendingSuggestion > 0 ? (
                <span className="text-amber-600 dark:text-amber-400 font-semibold">
                  {boostActiveCount > 0 ? `Boost ativo (${boostActiveCount}) · Aportar` : 'Aporte sugerido pendente'}
                </span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  {boostActiveCount > 0 ? `Boost ativo (${boostActiveCount}) · Em dia` : 'Regras em dia'}
                </span>
              )}
            </p>
          </div>
        </Card>

        {/* Rendimentos & Yield */}
        <Card className="relative overflow-hidden border-border/80 bg-gradient-to-br from-card to-muted/20 shadow-2xs p-2.5 sm:p-3.5 text-left flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] sm:text-[11px] font-bold text-muted-foreground uppercase tracking-wider truncate">
              Rendimentos & Yield
            </span>
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-1">
            <div className="flex items-baseline justify-between gap-1">
              <h3 className="text-base sm:text-xl font-black text-blue-600 dark:text-blue-400 tracking-tight font-mono tabular-nums truncate">
                {hideValues ? 'R$ •••••' : `+${formatCurrency(totalYield)}`}
              </h3>
              {yieldPct > 0 && (
                <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 font-mono shrink-0">
                  +{yieldPct.toFixed(1)}%
                </span>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5 truncate flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3 text-blue-600 shrink-0" />
              {topYieldReserve ? (
                <span className="truncate">
                  Top: <strong className="text-foreground">{topYieldReserve.name}</strong> ({hideValues ? '••' : `+${formatCurrency(topYieldReserve.yieldAmount)}`})
                </span>
              ) : (
                <span>Proventos & Lucros</span>
              )}
            </p>
          </div>
        </Card>
      </div>

      {/* Meta Semanal Consolidada de Aportes */}
      {onOpenWeeklyGoals && (
        <Card
          className={`border p-3 text-left transition-all space-y-2.5 w-full min-w-0 ${
            weeklyDone
              ? 'border-emerald-500/35 bg-gradient-to-r from-emerald-500/10 via-card to-teal-500/5'
              : 'border-indigo-500/25 bg-gradient-to-r from-indigo-500/[0.06] via-card to-violet-500/[0.04]'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  weeklyDone
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                }`}
              >
                <CalendarDays className="w-4 h-4" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap text-[11px]">
                  <span className="font-black text-foreground">
                    Meta Semanal de Aportes
                  </span>
                  {weeklyRangeLabel && (
                    <span className="text-muted-foreground text-[10px] font-bold font-mono">
                      {weeklyRangeLabel}
                    </span>
                  )}
                  {weeklyGoalCount > 0 && (
                    <span className="text-[10px] font-semibold text-muted-foreground">
                      · {weeklyGoalCount} {weeklyGoalCount === 1 ? 'reserva' : 'reservas'}
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-muted-foreground font-mono tabular-nums flex flex-wrap items-center gap-x-1.5">
                  <span>
                    Contabilizado:{' '}
                    <strong className="text-foreground">
                      {hideValues ? 'R$ •••' : formatCurrency(weeklyTotalAported)}
                    </strong>
                  </span>
                  {weeklyTotalTarget > 0 && (
                    <>
                      <span>/ {hideValues ? 'R$ •••' : formatCurrency(weeklyTotalTarget)}</span>
                      <span
                        className={`font-black ${
                          weeklyDone
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-indigo-600 dark:text-indigo-400'
                        }`}
                      >
                        ({weeklyProgressPct}%)
                      </span>
                      {weeklyDone ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-sans font-bold">
                          · ✓ Meta semanal batida
                        </span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400 font-sans font-bold">
                          · Faltam {hideValues ? 'R$ ••' : formatCurrency(weeklyRemaining)}
                        </span>
                      )}
                    </>
                  )}
                </p>

                {/* Separação detalhada: Pela Sugestão vs Aporte Manual */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-xs bg-indigo-500 inline-block" />
                    Pela Sugestão:{' '}
                    <strong className="font-mono text-foreground tabular-nums">
                      {hideValues ? 'R$ •••' : formatCurrency(weeklyTotalRuleAported)}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-xs bg-teal-500 inline-block" />
                    Aportes Manuais:{' '}
                    <strong className="font-mono text-foreground tabular-nums">
                      {hideValues ? 'R$ •••' : formatCurrency(weeklyTotalManualAported)}
                    </strong>
                  </span>
                </div>

                {/* Previsão Unificada de Conclusão seguindo o valor das metas */}
                {consolidatedProjection && consolidatedProjection.pendingCount > 0 && consolidatedProjection.weightedEstimatedDays !== null && (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>
                        Conclusão no ritmo das metas:{' '}
                        <strong className="text-foreground">
                          {consolidatedProjection.weightedTimelineLabel}
                        </strong>
                        {consolidatedProjection.weightedEstimatedDateStr && (
                          <span className="font-mono font-normal text-muted-foreground">
                            {' '}({consolidatedProjection.weightedEstimatedDateStr})
                          </span>
                        )}
                      </span>
                    </span>
                    {consolidatedProjection.fullCompletionDays !== null &&
                      consolidatedProjection.fullCompletionDays > consolidatedProjection.weightedEstimatedDays &&
                      consolidatedProjection.fullCompletionDateStr && (
                        <span className="text-muted-foreground">
                          · Todas em{' '}
                          <strong className="text-foreground">{consolidatedProjection.fullCompletionTimelineLabel}</strong>
                          {' '}({consolidatedProjection.fullCompletionDateStr}
                          {consolidatedProjection.slowestReserveName ? ` · ${consolidatedProjection.slowestReserveName}` : ''})
                        </span>
                      )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {weeklyTotalTarget > 0 && (
                <div className="hidden lg:flex w-28 bg-muted/70 h-1.5 rounded-full overflow-hidden">
                  {weeklyRuleWidthPct > 0 && (
                    <div
                      className="h-full bg-indigo-500 transition-all duration-500"
                      style={{ width: `${weeklyRuleWidthPct}%` }}
                      title={`Sugestão: ${formatCurrency(weeklyTotalRuleAported)}`}
                    />
                  )}
                  {weeklyManualWidthPct > 0 && (
                    <div
                      className="h-full bg-teal-500 transition-all duration-500"
                      style={{ width: `${weeklyManualWidthPct}%` }}
                      title={`Manual: ${formatCurrency(weeklyTotalManualAported)}`}
                    />
                  )}
                </div>
              )}

              {relevantHistory.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowWeeklyHistory((prev) => !prev)}
                  className={`h-7 px-2.5 rounded-xl text-[10.5px] font-bold gap-1 cursor-pointer ${
                    showWeeklyHistory
                      ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-600 dark:text-indigo-400'
                      : 'border-border/70 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <HistIcon className="w-3 h-3" />
                  <span>Anteriores</span>
                  {evaluatedWeeks.length > 0 && (
                    <span className="font-mono text-foreground">
                      {hitWeeksCount}/{evaluatedWeeks.length}
                    </span>
                  )}
                  {showWeeklyHistory ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenWeeklyGoals}
                className="h-7 px-2.5 rounded-xl text-[10.5px] font-bold border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 gap-1 cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>Metas Semanais</span>
              </Button>
            </div>
          </div>

          {weeklyTotalTarget > 0 && (
            <div className="lg:hidden w-full bg-muted/70 h-1.5 rounded-full overflow-hidden flex">
              {weeklyRuleWidthPct > 0 && (
                <div
                  className="h-full bg-indigo-500 transition-all duration-500"
                  style={{ width: `${weeklyRuleWidthPct}%` }}
                />
              )}
              {weeklyManualWidthPct > 0 && (
                <div
                  className="h-full bg-teal-500 transition-all duration-500"
                  style={{ width: `${weeklyManualWidthPct}%` }}
                />
              )}
            </div>
          )}

          {/* Histórico Consolidado de Metas Semanais Anteriores */}
          {showWeeklyHistory && relevantHistory.length > 0 && (
            <div className="pt-2.5 border-t border-border/50 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                <span className="font-black text-foreground uppercase tracking-wider">
                  Histórico de Metas Semanais das Reservas
                </span>
                {evaluatedWeeks.length > 0 && (
                  <span className="text-muted-foreground font-semibold">
                    Metas batidas:{' '}
                    <strong className="font-mono text-foreground">
                      {hitWeeksCount}/{evaluatedWeeks.length}
                    </strong>{' '}
                    semanas
                  </span>
                )}
              </div>

              <div className="divide-y divide-border/40 border border-border/50 rounded-xl overflow-hidden bg-background/60">
                {relevantHistory.map((item) => {
                  const missingAmt = Math.max(0, Math.round((item.totalTarget - item.totalCounted) * 100) / 100);
                  return (
                    <div
                      key={item.weekStartStr}
                      className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10.5px]"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-foreground">{item.relativeLabel}</span>
                          <span className="font-mono text-muted-foreground">{item.rangeLabel}</span>
                          {item.totalTarget > 0 && (
                            <span className="font-mono text-muted-foreground">
                              · Meta:{' '}
                              <strong className="text-foreground">
                                {hideValues ? 'R$ •••' : formatCurrency(item.totalTarget)}
                              </strong>
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-muted-foreground font-mono">
                          <span>
                            Sugestão:{' '}
                            <strong className="text-indigo-600 dark:text-indigo-400">
                              {hideValues ? '••' : formatCurrency(item.totalRuleAportes)}
                            </strong>
                          </span>
                          <span>
                            Manual:{' '}
                            <strong className="text-teal-600 dark:text-teal-400">
                              {hideValues ? '••' : formatCurrency(item.totalManualAportes)}
                            </strong>
                          </span>
                          <span>
                            Total:{' '}
                            <strong className="text-foreground">
                              {hideValues ? '••' : formatCurrency(item.totalCounted)}
                            </strong>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.totalTarget > 0 ? (
                          item.isReached ? (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Batida ({item.progressPct}%)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-rose-500">
                              <XCircle className="w-3.5 h-3.5" />
                              Não batida ({item.progressPct}% · faltou {hideValues ? '••' : formatCurrency(missingAmt)})
                            </span>
                          )
                        ) : (
                          <span className="text-[10px] text-muted-foreground font-semibold">
                            Sem meta definida
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Main Tabs Navigation: Cards vs Histórico */}
      <div className="flex items-center justify-between border-b border-border/70 pt-1 w-full min-w-0 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-0">
          <button
            onClick={() => setActiveTab('cards')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === 'cards'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Minhas Reservas ({activeCount})</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <HistIcon className="w-3.5 h-3.5" />
            <span>Extrato & Movimentações</span>
          </button>
        </div>
      </div>
    </div>
  );
}
