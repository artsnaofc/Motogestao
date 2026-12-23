import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  PiggyBank, 
  TrendingUp, 
  Target, 
  Plus, 
  Minus, 
  Edit3, 
  MoreVertical, 
  Sparkles, 
  CheckCircle2, 
  PauseCircle, 
  PlayCircle, 
  Trash2, 
  Archive, 
  ArchiveRestore,
  History as HistIcon,
  Shield,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight,
  Calculator,
  Info,
  Landmark,
  Calendar,
  CalendarDays,
  Rocket,
  ChevronDown,
  ChevronUp,
  XCircle
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Reserve, ReserveTransaction, Transaction } from '../../types';
import { 
  iconOptions, 
  formatCurrency, 
  formatDateDisplay,
  calculateSuggestion, 
  getEffectiveAportesInPeriod,
  calculateReserveGoalProjection,
  calculateReserveYieldStats,
  calculateReserveAporteBreakdown,
  calculateReserveWeeklyHistory,
  isReserveBoostActive,
  getEffectiveRuleValue,
  getRuleBoostDeltaLabel,
  getBoostSpeedupComparison,
  calculateReserveWeeklyProgress,
  parseLocalDate 
} from './reserveUtils';

interface ReserveCardProps {
  reserve: Reserve;
  reserveTransactions: ReserveTransaction[];
  transactions: Transaction[];
  globalPeriod: string;
  customDateRange: { start: string; end: string };
  onAporteManual: (reserve: Reserve) => void;
  onWithdraw: (reserve: Reserve) => void;
  onUpdateBalance: (reserve: Reserve) => void;
  onEdit: (reserve: Reserve) => void;
  onUpdateRule?: (reserve: Reserve) => void;
  onTogglePause: (reserve: Reserve) => void;
  onFinalize: (reserve: Reserve) => void;
  onDelete: (reserve: Reserve) => void;
  onViewRuleHistory?: (reserve: Reserve) => void;
  onApplyDirectSuggestion: (reserve: Reserve, amount: number) => void;
  onAuditSuggestion?: (reserve: Reserve) => void;
  onTransferToCash?: (reserve: Reserve) => void;
  onToggleBoost?: (reserve: Reserve) => void;
  onConfigureBoost?: (reserve: Reserve) => void;
  onConfigureWeeklyGoal?: (reserve: Reserve) => void;
  onApplyWeeklyRemaining?: (reserve: Reserve, amount: number) => void;
  operationalCategories?: string[];
  isInvestmentReserve?: boolean;
  hideValues?: boolean;
}

export function ReserveCard({
  reserve,
  reserveTransactions,
  transactions,
  globalPeriod,
  customDateRange,
  onAporteManual,
  onWithdraw,
  onUpdateBalance,
  onEdit,
  onUpdateRule,
  onTogglePause,
  onFinalize,
  onDelete,
  onViewRuleHistory,
  onApplyDirectSuggestion,
  onAuditSuggestion,
  onTransferToCash,
  onToggleBoost,
  onConfigureBoost,
  onConfigureWeeklyGoal,
  onApplyWeeklyRemaining,
  operationalCategories,
  isInvestmentReserve,
  hideValues
}: ReserveCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [showGoalDetails, setShowGoalDetails] = useState(false);
  const [showWeeklyHistory, setShowWeeklyHistory] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMenu]);

  const IconComp = iconOptions[reserve.icon] || PiggyBank;
  const currentBalance = Math.round((reserve.saldo_atual || 0) * 100) / 100;
  const goal = Math.round((reserve.meta_objetivo || 0) * 100) / 100;
  const hasGoal = goal > 0;
  const goalProgress = hasGoal ? Math.min(100, Math.round((currentBalance / goal) * 100)) : 0;
  const isGoalReached = hasGoal && currentBalance >= goal;
  const isInactive = reserve.status === 'inactive';
  const isPaused = isInactive || reserve.is_paused;

  // Calculate suggestions
  const suggested = calculateSuggestion(reserve, transactions, reserveTransactions, globalPeriod, customDateRange, {
    operationalCategories,
  });
  const effectiveAportes = getEffectiveAportesInPeriod(reserve, reserveTransactions, globalPeriod, customDateRange);
  const pendingSuggestion = Math.round(Math.max(0, suggested - effectiveAportes) * 100) / 100;

  const boostActive = isReserveBoostActive(reserve);
  const effectiveRuleVal = getEffectiveRuleValue(reserve);
  const boostDeltaLabel = getRuleBoostDeltaLabel(reserve);
  const canUseBoost = Boolean(reserve.regra_ativa && reserve.regra_tipo && !isPaused && !isGoalReached);

  // Recent transactions count & Yield stats
  const yieldStats = calculateReserveYieldStats(reserve, reserveTransactions);
  const totalYield = yieldStats.yieldAmount;
  const aporteBreakdown = calculateReserveAporteBreakdown(reserve, reserveTransactions);
  const projection = calculateReserveGoalProjection(reserve, transactions, reserveTransactions, {
    operationalCategories,
  });
  const weeklyProgress = calculateReserveWeeklyProgress(reserve, transactions, reserveTransactions, {
    operationalCategories,
    userId: reserve.user_id,
  });
  const weeklyHistory = calculateReserveWeeklyHistory(reserve, transactions, reserveTransactions, {
    weeksCount: 6,
    operationalCategories,
    userId: reserve.user_id,
  }).filter(w => w.existedInWeek && (w.hasTarget || w.hasActivity));
  const evaluatedWeeklyHistory = weeklyHistory.filter(w => w.hasTarget);
  const hitWeeklyHistoryCount = evaluatedWeeklyHistory.filter(w => w.isWeeklyGoalReached).length;
  const boostSpeedup = boostActive
    ? getBoostSpeedupComparison(reserve, transactions, reserveTransactions, undefined, { operationalCategories })
    : null;

  const pendingCredits = Math.round(
    (reserveTransactions || [])
      .filter(
        rt =>
          rt.reserve_id === reserve.id &&
          (rt.type === 'aporte' || rt.type === 'rendimento') &&
          rt.payment_status === 'pending'
      )
      .reduce((sum, rt) => sum + Number(rt.amount || 0), 0) * 100
  ) / 100;

  // Rule label format
  const getRuleBadge = () => {
    if (!reserve.regra_ativa || !reserve.regra_tipo) return null;
    const val = boostActive ? effectiveRuleVal : Number(reserve.regra_valor || 0);
    if (reserve.regra_tipo === 'km') {
      return `🚗 R$ ${val.toFixed(2)}/km`;
    }
    if (reserve.regra_tipo === 'bruto') {
      return `💰 ${Number(val.toFixed(2))}% do Bruto`;
    }
    if (reserve.regra_tipo === 'liquido') {
      const modeShort = reserve.regra_base === 'liquido' ? 'Lucro Líq.' : 'Lucro Op.';
      return `📈 ${Number(val.toFixed(2))}% ${modeShort}`;
    }
    if (reserve.regra_tipo === 'fixo' || (reserve.regra_tipo as string) === 'fixo_diario') {
      return `📅 R$ ${val.toFixed(2)}/dia`;
    }
    return null;
  };

  const ruleBadgeText = getRuleBadge();

  return (
    <Card 
      className={`relative w-full min-w-0 max-w-full overflow-visible border transition-all duration-300 hover:shadow-lg text-left ${
        showMenu ? 'z-50' : 'z-0'
      } ${
        isPaused
          ? `bg-muted/30 border-border/60 ${showMenu ? 'opacity-100' : 'opacity-85'}`
          : boostActive
            ? 'bg-gradient-to-br from-card via-card to-amber-500/10 border-amber-500/50 hover:border-amber-500 shadow-xs'
            : 'bg-gradient-to-br from-card via-card to-muted/20 border-border/80 hover:border-indigo-500/40'
      }`}
    >
      {/* Top Color Accent Line */}
      <div 
        className="h-1.5 w-full rounded-t-xl transition-all"
        style={{ backgroundColor: reserve.color || '#6366f1' }}
      />

      <div className="p-3 sm:p-4 space-y-2.5 sm:space-y-3 w-full min-w-0">
        {/* Header: Icon, Name, Status & Dropdown */}
        <div className="flex items-start justify-between gap-2 w-full min-w-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
            <div 
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-white shadow-2xs shrink-0 transition-transform active:scale-95"
              style={{ backgroundColor: reserve.color || '#6366f1' }}
            >
              <IconComp className="w-4 h-4" />
            </div>

            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                <h3 className="text-xs sm:text-sm font-black text-foreground tracking-tight truncate max-w-full">
                  {reserve.name}
                </h3>
                {isInactive ? (
                  <span className="px-1.5 py-0.2 text-[9px] font-bold rounded-md bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border border-zinc-500/20 flex items-center gap-1 shrink-0">
                    <Archive className="w-2.5 h-2.5" /> Inativa
                  </span>
                ) : isPaused ? (
                  <span className="px-1.5 py-0.2 text-[9px] font-bold rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
                    Pausada
                  </span>
                ) : isGoalReached ? (
                  <span className="px-1.5 py-0.2 text-[9px] font-bold rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-0.5 shrink-0">
                    <CheckCircle2 className="w-2.5 h-2.5" /> Meta
                  </span>
                ) : boostActive ? (
                  <span className="px-1.5 py-0.2 text-[9px] font-black rounded-md bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-2xs flex items-center gap-0.5 shrink-0">
                    <Rocket className="w-2.5 h-2.5" /> Boost
                  </span>
                ) : null}
              </div>

              {reserve.description && (
                <p className="text-[10px] text-muted-foreground truncate font-medium mt-0.2">
                  {reserve.description}
                </p>
              )}
            </div>
          </div>

          {/* Options Dropdown Menu */}
          <div className="relative shrink-0" ref={menuRef}>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setShowMenu(!showMenu)}
              className="w-7 h-7 p-0 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </Button>

            {showMenu && (
              <div className="absolute right-0 top-8 z-50 w-52 bg-card border border-border/80 rounded-xl shadow-xl p-1 text-xs font-semibold animate-in fade-in zoom-in-95 duration-150">
                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    if (onTransferToCash) {
                      onTransferToCash(reserve);
                    } else {
                      onWithdraw(reserve);
                    }
                  }}
                  disabled={currentBalance <= 0}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-emerald-600 dark:text-emerald-400 font-bold hover:bg-emerald-500/10 transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <Landmark className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Transferir p/ Caixa
                </button>

                {onUpdateRule && !isInactive && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      onUpdateRule(reserve);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-indigo-600 dark:text-indigo-400 font-bold hover:bg-indigo-500/10 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" /> Atualizar Regra
                  </button>
                )}

                {onConfigureBoost && reserve.regra_ativa && reserve.regra_tipo && !isInactive && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      onConfigureBoost(reserve);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-amber-600 dark:text-amber-400 font-bold hover:bg-amber-500/10 transition-colors cursor-pointer"
                  >
                    <Rocket className="w-3.5 h-3.5 text-amber-500" /> Configurar Modo Boost
                  </button>
                )}

                {onAuditSuggestion && !isInactive && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      onAuditSuggestion(reserve);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-indigo-600 dark:text-indigo-400 font-bold hover:bg-indigo-500/10 transition-colors cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5 text-indigo-600" /> Auditoria da Sugestão
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    onEdit(reserve);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-muted-foreground" /> Editar Reserva
                </button>

                {!isInactive && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      onTogglePause(reserve);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-foreground hover:bg-muted transition-colors cursor-pointer"
                  >
                    {reserve.is_paused ? (
                      <>
                        <PlayCircle className="w-3.5 h-3.5 text-emerald-600" /> Reativar Automação
                      </>
                    ) : (
                      <>
                        <PauseCircle className="w-3.5 h-3.5 text-amber-600" /> Pausar Automação
                      </>
                    )}
                  </button>
                )}

                <div className="h-px bg-border/60 my-1" />

                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    onFinalize(reserve);
                  }}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                    isInactive
                      ? 'text-emerald-600 hover:bg-emerald-500/10 font-bold'
                      : 'text-amber-600 hover:bg-amber-500/10'
                  }`}
                >
                  {isInactive ? (
                    <>
                      <ArchiveRestore className="w-3.5 h-3.5 text-emerald-600" /> Reativar Reserva
                    </>
                  ) : (
                    <>
                      <Archive className="w-3.5 h-3.5" /> Inativar Reserva
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    onDelete(reserve);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Excluir Reserva
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Balance & Goal Block */}
        <div className="space-y-1">
          <div className="flex items-baseline justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Saldo Disponível
            </span>
            {hasGoal && (
              <span className="text-[10px] font-bold text-muted-foreground font-mono">
                Meta: {hideValues ? 'R$ •••••' : formatCurrency(goal)}
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-xl sm:text-2xl font-black text-foreground tracking-tight font-mono">
              {hideValues ? 'R$ •••••' : formatCurrency(currentBalance)}
            </h2>
            {hasGoal && (
              <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 font-mono">
                {goalProgress}%
              </span>
            )}
          </div>

          {pendingCredits > 0 && (
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[10px] font-bold text-amber-600 dark:text-amber-400">
              <Clock className="w-2.5 h-2.5 shrink-0" />
              <span>
                {hideValues ? '+R$ ••• a liquidar' : `+${formatCurrency(pendingCredits)} a liquidar (D+2 / pendente)`}
              </span>
            </div>
          )}

          {/* Goal Progress Bar */}
          {hasGoal && (
            <div className="space-y-1.5">
              <div className="w-full bg-muted/60 h-1.5 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${goalProgress}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="h-full rounded-full transition-all"
                  style={{ 
                    background: isGoalReached 
                      ? '#10b981' 
                      : `linear-gradient(to right, ${reserve.color || '#6366f1'}, #a855f7)` 
                  }}
                />
              </div>

              {!isGoalReached && !isInactive && projection.hasGoal && (
                <div className="space-y-1">
                  <div
                    className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground font-medium"
                    title={
                      projection.estimatedDateStr
                        ? `Previsão de conclusão: ${projection.estimatedDateStr} (${projection.paceSourceLabel}: ${formatCurrency(projection.weeklyPace)}/sem · ${formatCurrency(projection.dailyPace)}/dia)`
                        : 'Defina uma meta semanal ou regra ativa para estimar o prazo de conclusão'
                    }
                  >
                    <span className="truncate font-mono">
                      Faltam <strong className="text-foreground">{hideValues ? 'R$ •••' : formatCurrency(projection.remaining)}</strong>
                    </span>
                    {projection.estimatedDays !== null ? (
                      <span className={`inline-flex items-center gap-1 font-bold shrink-0 ${boostActive ? 'text-amber-600 dark:text-amber-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
                        {boostActive ? <Rocket className="w-2.5 h-2.5" /> : <Clock className="w-2.5 h-2.5" />}
                        <span>
                          {projection.timelineLabel}
                          {boostSpeedup?.daysSaved && boostSpeedup.daysSaved > 0 ? ` (-${boostSpeedup.daysSaved}d)` : ''}
                        </span>
                      </span>
                    ) : (
                      <span className="text-[9.5px] opacity-70 shrink-0">Sem meta/ritmo p/ prazo</span>
                    )}
                  </div>

                  {projection.estimatedDays !== null && projection.estimatedDateStr && (
                    <div className="flex items-center justify-between gap-2 text-[9.5px] text-muted-foreground">
                      <span className="truncate">
                        {projection.paceSourceLabel} ({hideValues ? '••' : `${formatCurrency(projection.weeklyPace)}/sem`})
                      </span>
                      <span className="font-mono font-semibold text-foreground/80 shrink-0">
                        Prev. {projection.estimatedDateStr}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {!isGoalReached && !isInactive && projection.targetDateDisplay && projection.requiredDailyForDeadline !== null && (
                <div
                  className={`flex items-center justify-between gap-2 px-2 py-1 rounded-lg border text-[10px] font-semibold ${
                    projection.isDeadlineExpired
                      ? 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300'
                      : projection.isOnTrackForDeadline === true
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                        : projection.isOnTrackForDeadline === false
                          ? 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300'
                          : 'bg-indigo-500/10 border-indigo-500/25 text-indigo-700 dark:text-indigo-300'
                  }`}
                  title={
                    projection.requiredWeeklyForDeadline !== null
                      ? `Necessário ${formatCurrency(projection.requiredWeeklyForDeadline)}/sem (${formatCurrency(projection.requiredDailyForDeadline)}/dia) para concluir até ${projection.targetDateDisplay}`
                      : undefined
                  }
                >
                  <span className="inline-flex items-center gap-1 truncate">
                    <Calendar className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">
                      Até {projection.targetDateDisplay}
                      {projection.daysUntilTarget !== null && projection.daysUntilTarget > 0
                        ? ` (${projection.daysUntilTarget}d)`
                        : ' (vencido)'}
                    </span>
                  </span>
                  <span className="font-mono font-black shrink-0">
                    {hideValues
                      ? 'R$ ••/sem'
                      : projection.requiredWeeklyForDeadline !== null && (projection.daysUntilTarget ?? 0) >= 7
                        ? `${formatCurrency(projection.requiredWeeklyForDeadline)}/sem`
                        : `${formatCurrency(projection.requiredDailyForDeadline)}/dia`}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Detalhamento de Aportes na Meta da Reserva (Sugestão vs Manual vs Rendimentos) */}
          {(hasGoal || aporteBreakdown.totalInflowsWithYield > 0 || aporteBreakdown.initialBalance > 0) && (() => {
            const showInvestmentSplit =
              Boolean(isInvestmentReserve) || aporteBreakdown.dividendYieldTotal > 0;
            const showYieldCard = aporteBreakdown.yieldTotal > 0 || showInvestmentSplit;
            const hasRecentItems =
              aporteBreakdown.recentSuggestionItems.length > 0 ||
              aporteBreakdown.recentManualItems.length > 0 ||
              aporteBreakdown.recentDividendYieldItems.length > 0 ||
              aporteBreakdown.recentBoxYieldItems.length > 0;

            return (
              <div className="mt-2 pt-2 border-t border-border/50 space-y-1.5 text-[10px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-muted-foreground">
                    Origem dos Aportes {hasGoal ? 'na Meta' : 'na Reserva'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowGoalDetails(prev => !prev)}
                    className="inline-flex items-center gap-0.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer shrink-0"
                  >
                    <span>{showGoalDetails ? 'Ocultar detalhes' : 'Detalhar'}</span>
                    {showGoalDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                </div>

                {aporteBreakdown.totalInflowsWithYield > 0 && (
                  <div className="w-full bg-muted/70 h-1.5 rounded-full overflow-hidden flex">
                    {aporteBreakdown.suggestionSharePct > 0 && (
                      <div
                        className="h-full bg-indigo-500 transition-all duration-500"
                        style={{ width: `${aporteBreakdown.suggestionSharePct}%` }}
                        title={`Pela Sugestão: ${formatCurrency(aporteBreakdown.suggestionAportesTotal)} (${aporteBreakdown.suggestionSharePct}%)`}
                      />
                    )}
                    {aporteBreakdown.manualSharePct > 0 && (
                      <div
                        className="h-full bg-teal-500 transition-all duration-500"
                        style={{ width: `${aporteBreakdown.manualSharePct}%` }}
                        title={`Manual: ${formatCurrency(aporteBreakdown.manualAportesTotal)} (${aporteBreakdown.manualSharePct}%)`}
                      />
                    )}
                    {aporteBreakdown.yieldSharePct > 0 && (
                      <div
                        className="h-full bg-blue-500 transition-all duration-500"
                        style={{ width: `${aporteBreakdown.yieldSharePct}%` }}
                        title={`Rendimentos: ${formatCurrency(aporteBreakdown.yieldTotal)} (${aporteBreakdown.yieldSharePct}%)`}
                      />
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-1.5 rounded-lg bg-indigo-500/[0.06] border border-indigo-500/15 space-y-0.5">
                    <div className="flex items-center justify-between gap-1 text-[9.5px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400">
                        <span className="w-1.5 h-1.5 rounded-xs bg-indigo-500" />
                        Sugestão
                      </span>
                      <span className="font-mono">{aporteBreakdown.suggestionAportesCount}x</span>
                    </div>
                    <div className="font-mono font-black text-foreground tabular-nums text-[11px]">
                      {hideValues ? 'R$ •••' : formatCurrency(aporteBreakdown.suggestionAportesTotal)}
                    </div>
                    <div className="text-[9px] text-muted-foreground font-mono">
                      {hasGoal
                        ? `${aporteBreakdown.suggestionPctOfGoal}% da meta`
                        : `${aporteBreakdown.suggestionSharePct}% das entradas`}
                    </div>
                  </div>

                  <div className="p-1.5 rounded-lg bg-teal-500/[0.06] border border-teal-500/15 space-y-0.5">
                    <div className="flex items-center justify-between gap-1 text-[9.5px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-bold text-teal-600 dark:text-teal-400">
                        <span className="w-1.5 h-1.5 rounded-xs bg-teal-500" />
                        Manual
                      </span>
                      <span className="font-mono">{aporteBreakdown.manualAportesCount}x</span>
                    </div>
                    <div className="font-mono font-black text-foreground tabular-nums text-[11px]">
                      {hideValues ? 'R$ •••' : formatCurrency(aporteBreakdown.manualAportesTotal)}
                    </div>
                    <div className="text-[9px] text-muted-foreground font-mono">
                      {hasGoal
                        ? `${aporteBreakdown.manualPctOfGoal}% da meta`
                        : `${aporteBreakdown.manualSharePct}% das entradas`}
                    </div>
                  </div>
                </div>

                {showYieldCard && (
                  <div className="p-1.5 rounded-lg bg-blue-500/[0.06] border border-blue-500/15 space-y-0.5">
                    <div className="flex items-center justify-between gap-2 text-[9.5px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-bold text-blue-600 dark:text-blue-400 truncate">
                        <span className="w-1.5 h-1.5 rounded-xs bg-blue-500 shrink-0" />
                        <span className="truncate">
                          {showInvestmentSplit ? 'Rendimentos (Caixinha + Proventos)' : 'Rendimentos'}
                        </span>
                      </span>
                      <span className="font-mono shrink-0">{aporteBreakdown.yieldCount}x</span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono font-black text-foreground tabular-nums text-[11px]">
                        {hideValues ? 'R$ •••' : formatCurrency(aporteBreakdown.yieldTotal)}
                      </span>
                      <span className="text-[9px] text-muted-foreground font-mono shrink-0">
                        {hasGoal
                          ? `${aporteBreakdown.yieldPctOfGoal}% da meta`
                          : `${aporteBreakdown.yieldSharePct}% das entradas`}
                      </span>
                    </div>
                    {showInvestmentSplit && (
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 pt-0.5 border-t border-blue-500/10 text-[9px] text-muted-foreground font-mono">
                        <span>
                          Caixinha ({aporteBreakdown.boxYieldCount}x):{' '}
                          <strong className="text-blue-600 dark:text-blue-400">
                            {hideValues ? '••' : formatCurrency(aporteBreakdown.boxYieldTotal)}
                          </strong>
                        </span>
                        <span>
                          Proventos ({aporteBreakdown.dividendYieldCount}x):{' '}
                          <strong className="text-emerald-600 dark:text-emerald-400">
                            {hideValues ? '••' : formatCurrency(aporteBreakdown.dividendYieldTotal)}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {showGoalDetails && (
                  <div className="p-2.5 rounded-xl bg-muted/25 border border-border/60 space-y-2 text-[10px]">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between font-mono">
                        <span className="text-muted-foreground font-sans">Saldo inicial:</span>
                        <span className="font-bold text-foreground">
                          {hideValues ? 'R$ •••' : formatCurrency(aporteBreakdown.initialBalance)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between font-mono">
                        <span className="text-indigo-600 dark:text-indigo-400 font-sans font-semibold">
                          Aportes pela Sugestão ({aporteBreakdown.suggestionAportesCount}):
                        </span>
                        <span className="font-black text-foreground">
                          +{hideValues ? 'R$ •••' : formatCurrency(aporteBreakdown.suggestionAportesTotal)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between font-mono">
                        <span className="text-teal-600 dark:text-teal-400 font-sans font-semibold">
                          Aportes Manuais ({aporteBreakdown.manualAportesCount}):
                        </span>
                        <span className="font-black text-foreground">
                          +{hideValues ? 'R$ •••' : formatCurrency(aporteBreakdown.manualAportesTotal)}
                        </span>
                      </div>
                      {(aporteBreakdown.yieldTotal > 0 || showInvestmentSplit) && (
                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between font-mono">
                            <span className="text-blue-600 dark:text-blue-400 font-sans font-semibold">
                              Rendimentos ({aporteBreakdown.yieldCount}):
                            </span>
                            <span className="font-bold text-blue-600 dark:text-blue-400">
                              +{hideValues ? 'R$ •••' : formatCurrency(aporteBreakdown.yieldTotal)}
                            </span>
                          </div>
                          {showInvestmentSplit && (
                            <div className="pl-2.5 space-y-0.5 border-l border-blue-500/25 text-[9.5px]">
                              <div className="flex items-center justify-between font-mono">
                                <span className="text-muted-foreground font-sans">
                                  Caixinha ({aporteBreakdown.boxYieldCount}):
                                </span>
                                <span className="font-semibold text-blue-600 dark:text-blue-400">
                                  +{hideValues ? '••' : formatCurrency(aporteBreakdown.boxYieldTotal)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between font-mono">
                                <span className="text-muted-foreground font-sans">
                                  Proventos ({aporteBreakdown.dividendYieldCount}):
                                </span>
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                  +{hideValues ? '••' : formatCurrency(aporteBreakdown.dividendYieldTotal)}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      {aporteBreakdown.withdrawalsTotal > 0 && (
                        <div className="flex items-center justify-between font-mono">
                          <span className="text-rose-500 font-sans">
                            Resgates / Usos ({aporteBreakdown.withdrawalsCount}):
                          </span>
                          <span className="font-bold text-rose-500">
                            -{hideValues ? 'R$ •••' : formatCurrency(aporteBreakdown.withdrawalsTotal)}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between font-mono pt-1 border-t border-border/50">
                        <span className="text-foreground font-sans font-bold">Total aportado (Sug. + Manual):</span>
                        <span className="font-black text-foreground">
                          {hideValues ? 'R$ •••' : formatCurrency(aporteBreakdown.totalAportes)}
                        </span>
                      </div>
                      {aporteBreakdown.yieldTotal > 0 && (
                        <div className="flex items-center justify-between font-mono">
                          <span className="text-muted-foreground font-sans font-semibold">Total c/ Rendimentos:</span>
                          <span className="font-black text-blue-600 dark:text-blue-400">
                            {hideValues ? 'R$ •••' : formatCurrency(aporteBreakdown.totalInflowsWithYield)}
                          </span>
                        </div>
                      )}
                    </div>

                    {hasRecentItems && (
                      <div className="pt-1.5 border-t border-border/50 space-y-1.5">
                        {aporteBreakdown.recentSuggestionItems.length > 0 && (
                          <div className="space-y-0.5">
                            <div className="text-[9.5px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                              Últimos pela Sugestão
                            </div>
                            {aporteBreakdown.recentSuggestionItems.slice(0, 3).map(item => (
                              <div key={item.id} className="flex items-center justify-between gap-2 text-[9.5px]">
                                <span className="text-muted-foreground truncate">
                                  <span className="font-mono">{formatDateDisplay(item.date)}</span> · {item.description}
                                </span>
                                <span className="font-mono font-bold text-foreground shrink-0">
                                  {hideValues ? '••' : formatCurrency(item.amount)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {aporteBreakdown.recentManualItems.length > 0 && (
                          <div className="space-y-0.5">
                            <div className="text-[9.5px] font-black text-teal-600 dark:text-teal-400 uppercase tracking-wider">
                              Últimos Manuais
                            </div>
                            {aporteBreakdown.recentManualItems.slice(0, 3).map(item => (
                              <div key={item.id} className="flex items-center justify-between gap-2 text-[9.5px]">
                                <span className="text-muted-foreground truncate">
                                  <span className="font-mono">{formatDateDisplay(item.date)}</span> · {item.description}
                                </span>
                                <span className="font-mono font-bold text-foreground shrink-0">
                                  {hideValues ? '••' : formatCurrency(item.amount)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {aporteBreakdown.recentDividendYieldItems.length > 0 && (
                          <div className="space-y-0.5">
                            <div className="text-[9.5px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                              Últimos Proventos (Rendimento)
                            </div>
                            {aporteBreakdown.recentDividendYieldItems.slice(0, 3).map(item => (
                              <div key={item.id} className="flex items-center justify-between gap-2 text-[9.5px]">
                                <span className="text-muted-foreground truncate">
                                  <span className="font-mono">{formatDateDisplay(item.date)}</span> · {item.description}
                                </span>
                                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                                  +{hideValues ? '••' : formatCurrency(item.amount)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {aporteBreakdown.recentBoxYieldItems.length > 0 && (
                          <div className="space-y-0.5">
                            <div className="text-[9.5px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                              Últimos Rendimentos (Caixinha)
                            </div>
                            {aporteBreakdown.recentBoxYieldItems.slice(0, 3).map(item => (
                              <div key={item.id} className="flex items-center justify-between gap-2 text-[9.5px]">
                                <span className="text-muted-foreground truncate">
                                  <span className="font-mono">{formatDateDisplay(item.date)}</span> · {item.description}
                                </span>
                                <span className="font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0">
                                  +{hideValues ? '••' : formatCurrency(item.amount)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Weekly Contribution Goal Strip (Meta Semanal de Aportes) */}
          {!isInactive && (weeklyProgress.hasTarget || weeklyProgress.weeklyTotalAportes > 0 || weeklyHistory.length > 0) && (
            <div
              className={`mt-2 p-2.5 rounded-xl border space-y-1.5 text-[10px] ${
                weeklyProgress.isWeeklyGoalReached
                  ? 'bg-emerald-500/[0.07] border-emerald-500/25'
                  : 'bg-muted/25 border-border/60'
              }`}
            >
              {weeklyProgress.hasTarget ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-1.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => onConfigureWeeklyGoal && onConfigureWeeklyGoal(reserve)}
                      className="inline-flex items-center gap-1 min-w-0 font-bold text-foreground hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                      title="Configurar meta semanal desta reserva"
                    >
                      <CalendarDays className="w-3 h-3 text-indigo-500 shrink-0" />
                      <span className="truncate">Meta Semanal</span>
                      <span className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                        · {weeklyProgress.sourceLabel}
                      </span>
                    </button>
                    <div className="flex items-center gap-1 font-mono shrink-0">
                      <span className="font-black text-foreground">
                        {hideValues ? 'R$ •••' : formatCurrency(weeklyProgress.weeklyCountedAportes)}
                      </span>
                      <span className="text-muted-foreground">
                        /{hideValues ? '••' : formatCurrency(weeklyProgress.weeklyTarget)}
                      </span>
                      <span
                        className={`font-black ${
                          weeklyProgress.isWeeklyGoalReached
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-indigo-600 dark:text-indigo-400'
                        }`}
                      >
                        {weeklyProgress.weeklyProgressPct}%
                      </span>
                    </div>
                  </div>

                  {/* Barra dupla: Sugestão (índigo) + Manual (verde-azulado) */}
                  {(() => {
                    const rulePct =
                      weeklyProgress.weeklyTarget > 0
                        ? Math.min(100, Math.round((weeklyProgress.weeklyRuleAportes / weeklyProgress.weeklyTarget) * 100))
                        : 0;
                    const manualPct =
                      weeklyProgress.includeManual && weeklyProgress.weeklyTarget > 0
                        ? Math.min(100 - rulePct, Math.round((weeklyProgress.weeklyManualAportes / weeklyProgress.weeklyTarget) * 100))
                        : 0;
                    return (
                      <div className="w-full bg-muted/70 h-1.5 rounded-full overflow-hidden flex">
                        {rulePct > 0 && (
                          <div
                            className="h-full bg-indigo-500 transition-all duration-500"
                            style={{ width: `${rulePct}%` }}
                          />
                        )}
                        {manualPct > 0 && (
                          <div
                            className="h-full bg-teal-500 transition-all duration-500"
                            style={{ width: `${manualPct}%` }}
                          />
                        )}
                      </div>
                    );
                  })()}

                  {/* Detalhe separado na semana: Sugestão vs Manual */}
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[9.5px] text-muted-foreground font-mono">
                    <span>
                      Sugestão:{' '}
                      <strong className="text-indigo-600 dark:text-indigo-400">
                        {hideValues ? '••' : formatCurrency(weeklyProgress.weeklyRuleAportes)}
                      </strong>{' '}
                      ({weeklyProgress.weeklyRuleAportesCount}x)
                    </span>
                    <span>
                      Manual:{' '}
                      <strong className="text-teal-600 dark:text-teal-400">
                        {hideValues ? '••' : formatCurrency(weeklyProgress.weeklyManualAportes)}
                      </strong>{' '}
                      ({weeklyProgress.weeklyManualAportesCount}x)
                      {!weeklyProgress.includeManual && (
                        <span className="font-sans text-[8.5px] opacity-75"> (fora da meta)</span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[9.5px] text-muted-foreground">
                    <span className="truncate font-mono">
                      {weeklyProgress.weekRangeLabel}
                    </span>
                    {weeklyProgress.isWeeklyGoalReached ? (
                      <span className="font-black text-emerald-600 dark:text-emerald-400 shrink-0">
                        ✓ Batida na semana
                      </span>
                    ) : (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                          Falta {hideValues ? 'R$ ••' : formatCurrency(weeklyProgress.weeklyRemaining)}
                        </span>
                        {onApplyWeeklyRemaining && !isPaused && weeklyProgress.weeklyRemaining > 0 && (
                          <button
                            type="button"
                            onClick={() => onApplyWeeklyRemaining(reserve, weeklyProgress.weeklyRemaining)}
                            className="px-1.5 py-0.2 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[8.5px] font-black uppercase cursor-pointer"
                            title="Fazer aporte para completar a meta semanal"
                          >
                            + Completar
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1 text-muted-foreground font-semibold truncate min-w-0">
                      <CalendarDays className="w-3 h-3 text-indigo-500 shrink-0" />
                      <span className="truncate">Semana ({weeklyProgress.weekRangeLabel}):</span>
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono font-black text-foreground">
                        {hideValues ? 'R$ •••' : formatCurrency(weeklyProgress.weeklyTotalAportes)}
                      </span>
                      {onConfigureWeeklyGoal && (
                        <button
                          type="button"
                          onClick={() => onConfigureWeeklyGoal(reserve)}
                          className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                        >
                          Definir meta
                        </button>
                      )}
                    </div>
                  </div>
                  {weeklyProgress.weeklyTotalAportes > 0 && (
                    <div className="flex items-center justify-between text-[9.5px] text-muted-foreground font-mono">
                      <span>
                        Sugestão: <strong className="text-indigo-500">{hideValues ? '••' : formatCurrency(weeklyProgress.weeklyRuleAportes)}</strong>
                      </span>
                      <span>
                        Manual: <strong className="text-teal-500">{hideValues ? '••' : formatCurrency(weeklyProgress.weeklyManualAportes)}</strong>
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Histórico de Metas Anteriores da Reserva */}
              {weeklyHistory.length > 0 && (
                <div className="pt-1 border-t border-border/40 space-y-1">
                  <button
                    type="button"
                    onClick={() => setShowWeeklyHistory(prev => !prev)}
                    className="w-full flex items-center justify-between text-[9.5px] font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1">
                      <HistIcon className="w-3 h-3 text-indigo-500" />
                      <span>
                        Metas anteriores
                        {evaluatedWeeklyHistory.length > 0
                          ? ` (${hitWeeklyHistoryCount}/${evaluatedWeeklyHistory.length} batidas)`
                          : ''}
                      </span>
                    </span>
                    {showWeeklyHistory ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>

                  {showWeeklyHistory && (
                    <div className="space-y-1 pt-1">
                      {weeklyHistory.map(w => (
                        <div
                          key={w.weekStartStr}
                          className="px-2 py-1.5 rounded-lg bg-background/60 border border-border/40 space-y-0.5 text-[9.5px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-foreground truncate">
                              {w.relativeLabel}{' '}
                              <span className="font-mono font-normal text-muted-foreground">({w.weekRangeLabel})</span>
                            </span>
                            {w.hasTarget ? (
                              w.isWeeklyGoalReached ? (
                                <span className="inline-flex items-center gap-0.5 font-extrabold text-emerald-600 dark:text-emerald-400 shrink-0">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Batida ({w.weeklyProgressPct}%)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-0.5 font-extrabold text-rose-500 shrink-0">
                                  <XCircle className="w-3 h-3" />
                                  {w.weeklyProgressPct}% · faltou {hideValues ? '••' : formatCurrency(w.weeklyRemaining)}
                                </span>
                              )
                            ) : (
                              <span className="text-muted-foreground shrink-0">Sem meta</span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-x-2 font-mono text-[9px] text-muted-foreground">
                            {w.hasTarget && (
                              <span>
                                Meta: <strong className="text-foreground">{hideValues ? '••' : formatCurrency(w.weeklyTarget)}</strong>
                              </span>
                            )}
                            <span>
                              Sug: <strong className="text-indigo-500">{hideValues ? '••' : formatCurrency(w.weeklyRuleAportes)}</strong>
                              {' · '}
                              Man: <strong className="text-teal-500">{hideValues ? '••' : formatCurrency(w.weeklyManualAportes)}</strong>
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Automation Rule & Boost Pill */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-border/60 text-xs">
          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            {ruleBadgeText ? (
              <button
                type="button"
                onClick={() => onUpdateRule && onUpdateRule(reserve)}
                title={
                  boostActive
                    ? `Regra elevada pelo Boost (Base: ${reserve.regra_valor} | Boost: ${boostDeltaLabel}). Clique para editar regra.`
                    : 'Clique para atualizar a regra de aporte'
                }
                className={`px-2 py-0.5 rounded-md font-bold text-[10px] border truncate max-w-[180px] flex items-center gap-1 cursor-pointer transition-colors ${
                  boostActive
                    ? 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border-amber-500/35'
                    : 'bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
                }`}
              >
                <Sparkles className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">{ruleBadgeText}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onUpdateRule && onUpdateRule(reserve)}
                className="text-[10px] text-muted-foreground hover:text-indigo-600 dark:hover:text-indigo-400 font-medium flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>+ Definir regra</span>
              </button>
            )}

            {canUseBoost && onToggleBoost && (
              <button
                type="button"
                onClick={() => onToggleBoost(reserve)}
                title={
                  boostActive
                    ? `Desativar Modo Boost (${boostDeltaLabel})`
                    : Number(reserve.boost_valor || 0) > 0
                      ? `Ativar Modo Boost (${boostDeltaLabel})`
                      : 'Configurar e ativar Modo Boost'
                }
                className={`px-2 py-0.5 rounded-md text-[10px] font-black border flex items-center gap-1 transition-all cursor-pointer ${
                  boostActive
                    ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white border-amber-500 shadow-2xs hover:opacity-90'
                    : 'bg-muted/50 hover:bg-amber-500/15 text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400 border-border/80'
                }`}
              >
                <Rocket className="w-2.5 h-2.5 shrink-0" />
                <span>{boostActive ? boostDeltaLabel : Number(reserve.boost_valor || 0) > 0 ? `Boost ${boostDeltaLabel}` : 'Boost'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Suggestion Callout (if pending) */}
        {!isPaused && pendingSuggestion > 0 && (
          <div className={`p-2 sm:p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
            boostActive
              ? 'bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-transparent border-amber-500/35'
              : 'bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border-amber-500/20'
          }`}>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                {boostActive ? (
                  <Rocket className="w-3 h-3 text-amber-600 shrink-0" />
                ) : (
                  <Sparkles className="w-3 h-3 text-amber-600 shrink-0" />
                )}
                <span className="text-[10px] font-bold text-foreground truncate">
                  {boostActive ? 'Sugerido c/ Boost:' : 'Sugerido no período:'}
                </span>
                {onAuditSuggestion && (
                  <button
                    type="button"
                    onClick={() => onAuditSuggestion(reserve)}
                    title="Auditar cálculo da sugestão"
                    className="p-0.5 text-muted-foreground hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                  >
                    <Info className="w-3 h-3" />
                  </button>
                )}
              </div>
              <p className="text-xs font-black text-amber-600 dark:text-amber-400 font-mono">
                {hideValues ? 'R$ •••••' : formatCurrency(pendingSuggestion)}
              </p>
            </div>

            <div className="flex items-center gap-1">
              {onAuditSuggestion && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onAuditSuggestion(reserve)}
                  title="Ver auditoria detalhada"
                  className="h-6 px-1.5 text-[10px] text-muted-foreground hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-amber-500/10 rounded-md cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5" />
                </Button>
              )}
              <Button
                size="sm"
                onClick={() => onApplyDirectSuggestion(reserve, pendingSuggestion)}
                className="h-6 px-2 text-[9px] font-black uppercase tracking-wider bg-amber-600 hover:bg-amber-700 text-white rounded-md shadow-2xs shrink-0 cursor-pointer"
              >
                Aportar
              </Button>
            </div>
          </div>
        )}

        {/* Action Buttons Grid: Inactive options vs Active options */}
        {isInactive ? (
          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onFinalize(reserve)}
              className="h-7.5 text-xs font-bold border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10 rounded-xl gap-1 cursor-pointer px-1.5"
            >
              <ArchiveRestore className="w-3 h-3" />
              <span>Reativar</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onTransferToCash ? onTransferToCash(reserve) : onWithdraw(reserve)}
              disabled={currentBalance <= 0}
              className="h-7.5 text-xs font-bold border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10 rounded-xl gap-1 disabled:opacity-40 cursor-pointer px-1.5"
            >
              <Landmark className="w-3 h-3" />
              <span>P/ Caixa</span>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5 pt-0.5">
            <Button
              size="sm"
              onClick={() => onAporteManual(reserve)}
              className="h-7.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-2xs gap-1 cursor-pointer px-1.5"
            >
              <Plus className="w-3 h-3" />
              <span>Aportar</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onWithdraw(reserve)}
              disabled={currentBalance <= 0}
              className="h-7.5 text-xs font-bold border-rose-500/30 text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400 rounded-xl gap-1 disabled:opacity-40 cursor-pointer px-1.5"
            >
              <Minus className="w-3 h-3" />
              <span>Resgatar</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onUpdateBalance(reserve)}
              className="h-7.5 text-xs font-bold border-border/80 hover:bg-muted text-foreground rounded-xl gap-1 cursor-pointer px-1.5"
            >
              <TrendingUp className="w-3 h-3 text-blue-600" />
              <span>Rend.</span>
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
