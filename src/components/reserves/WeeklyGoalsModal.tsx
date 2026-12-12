import { useState, useEffect, useMemo } from 'react';
import {
  X,
  CalendarDays,
  Sparkles,
  Target,
  CheckCircle2,
  XCircle,
  Zap,
  Ban,
  PiggyBank,
  History,
  SlidersHorizontal,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Reserve, ReserveTransaction, Transaction } from '../../types';
import {
  iconOptions,
  formatCurrency,
  calculateReserveWeeklyProgress,
  calculateReserveWeeklyHistory,
  calculateReserveGoalProjection,
  calculateConsolidatedReservesProjection,
} from './reserveUtils';
import { toast } from '@/lib/toast';

interface WeeklyGoalDraft {
  mode: 'dynamic' | 'rule_week' | 'fixed' | 'off';
  amountStr: string;
  includeManual: boolean;
}

interface WeeklyGoalsModalProps {
  isOpen: boolean;
  onClose: () => void;
  reserves: Reserve[];
  transactions: Transaction[];
  reserveTransactions: ReserveTransaction[];
  onSaveBatch: (
    updates: Array<{
      reserveId: string;
      weekly_goal_mode: 'dynamic' | 'rule_week' | 'fixed' | 'off';
      weekly_goal_amount: number | null;
      weekly_goal_include_manual: boolean;
    }>
  ) => Promise<void>;
  operationalCategories?: string[];
  hideValues?: boolean;
}

export function WeeklyGoalsModal({
  isOpen,
  onClose,
  reserves,
  transactions,
  reserveTransactions,
  onSaveBatch,
  operationalCategories,
  hideValues,
}: WeeklyGoalsModalProps) {
  const activeReserves = useMemo(
    () => (reserves || []).filter(r => r.status !== 'inactive'),
    [reserves]
  );

  const [activeTab, setActiveTab] = useState<'config' | 'history'>('config');
  const [drafts, setDrafts] = useState<Record<string, WeeklyGoalDraft>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('config');
    const init: Record<string, WeeklyGoalDraft> = {};
    activeReserves.forEach(r => {
      init[r.id] = {
        mode: (r.weekly_goal_mode || 'dynamic') as WeeklyGoalDraft['mode'],
        amountStr:
          r.weekly_goal_amount !== undefined && r.weekly_goal_amount !== null && Number(r.weekly_goal_amount) > 0
            ? String(Number(r.weekly_goal_amount))
            : '',
        includeManual: r.weekly_goal_include_manual !== false,
      };
    });
    setDrafts(init);
  }, [isOpen, activeReserves]);

  const previewSummary = useMemo(() => {
    let totalTarget = 0;
    let totalCounted = 0;
    let totalRule = 0;
    let totalManual = 0;
    let weekRange = '';
    const simulatedList: Reserve[] = [];

    activeReserves.forEach(r => {
      const d = drafts[r.id];
      const parsedAmount = d?.amountStr
        ? Math.max(0, parseFloat(d.amountStr.replace(',', '.')) || 0)
        : 0;
      const simulated: Reserve = d
        ? {
            ...r,
            weekly_goal_mode: d.mode,
            weekly_goal_amount: d.mode === 'fixed' ? parsedAmount : r.weekly_goal_amount,
            weekly_goal_include_manual: d.includeManual,
          }
        : r;
      simulatedList.push(simulated);

      const prog = calculateReserveWeeklyProgress(simulated, transactions, reserveTransactions, {
        operationalCategories,
      });
      if (!weekRange) weekRange = prog.weekRangeLabel;
      if (!r.is_paused && prog.weeklyTarget > 0) {
        totalTarget += prog.weeklyTarget;
        totalCounted += prog.weeklyCountedAportes;
        totalRule += prog.weeklyRuleAportes;
        totalManual += prog.weeklyManualAportes;
      } else if (!r.is_paused && prog.weeklyTotalAportes > 0 && (d?.mode || 'dynamic') !== 'off') {
        totalCounted += d?.includeManual !== false ? prog.weeklyTotalAportes : prog.weeklyRuleAportes;
        totalRule += prog.weeklyRuleAportes;
        totalManual += prog.weeklyManualAportes;
      }
    });

    totalTarget = Math.round(totalTarget * 100) / 100;
    totalCounted = Math.round(totalCounted * 100) / 100;
    totalRule = Math.round(totalRule * 100) / 100;
    totalManual = Math.round(totalManual * 100) / 100;
    const pct = totalTarget > 0 ? Math.min(100, Math.round((totalCounted / totalTarget) * 100)) : 0;
    const consolidatedProj = calculateConsolidatedReservesProjection(
      simulatedList,
      transactions,
      reserveTransactions,
      { operationalCategories }
    );

    return { totalTarget, totalCounted, totalRule, totalManual, pct, weekRange, consolidatedProj };
  }, [activeReserves, drafts, transactions, reserveTransactions, operationalCategories]);

  const reservesHistories = useMemo(() => {
    if (!isOpen) return [];
    return activeReserves.map(res => {
      const entries = calculateReserveWeeklyHistory(res, transactions, reserveTransactions, {
        weeksCount: 8,
        operationalCategories,
        userId: res.user_id,
      }).filter(e => e.existedInWeek && (e.hasTarget || e.hasActivity));

      const evaluated = entries.filter(e => e.hasTarget);
      const hitCount = evaluated.filter(e => e.isWeeklyGoalReached).length;

      return {
        reserve: res,
        entries,
        evaluatedCount: evaluated.length,
        hitCount,
      };
    });
  }, [isOpen, activeReserves, transactions, reserveTransactions, operationalCategories]);

  if (!isOpen) return null;

  const updateDraft = (reserveId: string, patch: Partial<WeeklyGoalDraft>) => {
    setDrafts(prev => ({
      ...prev,
      [reserveId]: {
        ...(prev[reserveId] || { mode: 'dynamic', amountStr: '', includeManual: true }),
        ...patch,
      },
    }));
  };

  const handleSave = async () => {
    for (const r of activeReserves) {
      const d = drafts[r.id];
      if (!d) continue;
      if (d.mode === 'fixed') {
        const val = parseFloat((d.amountStr || '').replace(',', '.'));
        if (isNaN(val) || val <= 0) {
          toast.error(`Informe um valor semanal maior que zero para "${r.name}".`);
          return;
        }
      }
    }

    try {
      setIsSubmitting(true);
      const updates = activeReserves.map(r => {
        const d = drafts[r.id] || { mode: 'dynamic', amountStr: '', includeManual: true };
        const parsedVal = d.amountStr ? Math.round((parseFloat(d.amountStr.replace(',', '.')) || 0) * 100) / 100 : 0;
        return {
          reserveId: r.id,
          weekly_goal_mode: d.mode,
          weekly_goal_amount: d.mode === 'fixed' ? parsedVal : parsedVal > 0 ? parsedVal : null,
          weekly_goal_include_manual: d.includeManual,
        };
      });
      await onSaveBatch(updates);
      toast.success('Metas semanais das reservas atualizadas!');
      onClose();
    } catch (err: any) {
      console.error(err);
      toast.error('Erro ao salvar metas semanais.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-card w-full max-w-2xl rounded-3xl border border-border/80 shadow-2xl overflow-hidden flex flex-col max-h-[90dvh] animate-in fade-in zoom-in-95 duration-200 text-left"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-indigo-500/15 via-violet-500/10 to-transparent border-b border-border/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-foreground truncate">
                Metas Semanais de Aporte
              </h3>
              <p className="text-[11px] text-muted-foreground font-medium truncate">
                Semana atual ({previewSummary.weekRange || 'Seg – Dom'}) · Sugestão vs Manual
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="w-8 h-8 p-0 rounded-full cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Mode Switcher Tabs + Summary */}
        <div className="px-4 sm:px-5 py-3 bg-muted/30 border-b border-border/60 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-background/80 border border-border/70">
              <button
                type="button"
                onClick={() => setActiveTab('config')}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'config'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>Configurar Metas</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'history'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <History className="w-3 h-3" />
                <span>Metas Anteriores</span>
              </button>
            </div>

            <div className="flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-sm font-black text-indigo-600 dark:text-indigo-400">
                {hideValues ? 'R$ •••' : formatCurrency(previewSummary.totalCounted)}
              </span>
              {previewSummary.totalTarget > 0 && (
                <>
                  <span className="text-xs text-muted-foreground">
                    / {hideValues ? 'R$ •••' : formatCurrency(previewSummary.totalTarget)}
                  </span>
                  <span className="text-[11px] font-black text-indigo-600 dark:text-indigo-400">
                    ({previewSummary.pct}%)
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted-foreground font-mono">
            <div className="flex items-center gap-3">
              <span>
                Pela Sugestão:{' '}
                <strong className="text-indigo-600 dark:text-indigo-400">
                  {hideValues ? 'R$ •••' : formatCurrency(previewSummary.totalRule)}
                </strong>
              </span>
              <span>
                Manual:{' '}
                <strong className="text-teal-600 dark:text-teal-400">
                  {hideValues ? 'R$ •••' : formatCurrency(previewSummary.totalManual)}
                </strong>
              </span>
            </div>
            {previewSummary.totalTarget > 0 && (
              <div className="w-full sm:w-40 h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    previewSummary.pct >= 100
                      ? 'bg-emerald-500'
                      : 'bg-gradient-to-r from-indigo-500 to-teal-500'
                  }`}
                  style={{ width: `${previewSummary.pct}%` }}
                />
              </div>
            )}
          </div>

          {previewSummary.consolidatedProj.pendingCount > 0 && previewSummary.consolidatedProj.weightedEstimatedDays !== null && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] pt-1 border-t border-border/40 text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                <Clock className="w-3 h-3 shrink-0" />
                <span>
                  Previsão das metas nesse ritmo:{' '}
                  <strong className="text-foreground">{previewSummary.consolidatedProj.weightedTimelineLabel}</strong>
                  {previewSummary.consolidatedProj.weightedEstimatedDateStr && (
                    <span className="font-mono font-normal text-muted-foreground">
                      {' '}({previewSummary.consolidatedProj.weightedEstimatedDateStr})
                    </span>
                  )}
                </span>
              </span>
              {previewSummary.consolidatedProj.fullCompletionDays !== null &&
                previewSummary.consolidatedProj.fullCompletionDays > previewSummary.consolidatedProj.weightedEstimatedDays &&
                previewSummary.consolidatedProj.fullCompletionDateStr && (
                  <span className="font-mono text-[10px]">
                    Todas até <strong className="text-foreground">{previewSummary.consolidatedProj.fullCompletionDateStr}</strong>
                  </span>
                )}
            </div>
          )}
        </div>

        {/* Tab Body */}
        {activeTab === 'config' ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3">
            {activeReserves.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">
                Nenhuma reserva ativa encontrada.
              </p>
            ) : (
              activeReserves.map(res => {
                const IconComp = iconOptions[res.icon] || PiggyBank;
                const d = drafts[res.id] || { mode: 'dynamic', amountStr: '', includeManual: true };
                const parsedAmount = d.amountStr
                  ? Math.max(0, parseFloat(d.amountStr.replace(',', '.')) || 0)
                  : 0;
                const simulated: Reserve = {
                  ...res,
                  weekly_goal_mode: d.mode,
                  weekly_goal_amount: d.mode === 'fixed' ? parsedAmount : res.weekly_goal_amount,
                  weekly_goal_include_manual: d.includeManual,
                };
                const prog = calculateReserveWeeklyProgress(simulated, transactions, reserveTransactions, {
                  operationalCategories,
                });
                const proj = calculateReserveGoalProjection(simulated, transactions, reserveTransactions, {
                  operationalCategories,
                });

                return (
                  <div
                    key={res.id}
                    className="p-3.5 rounded-2xl border border-border/80 bg-card/60 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: res.color || '#6366f1' }}
                        >
                          <IconComp className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-black text-foreground truncate">
                              {res.name}
                            </span>
                            {res.is_paused && (
                              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                · Pausada
                              </span>
                            )}
                          </div>
                          <p className="text-[10.5px] text-muted-foreground font-mono">
                            Sugestão:{' '}
                            <strong className="text-indigo-600 dark:text-indigo-400">
                              {hideValues ? '••' : formatCurrency(prog.weeklyRuleAportes)}
                            </strong>{' '}
                            ({prog.weeklyRuleAportesCount}) · Manual:{' '}
                            <strong className="text-teal-600 dark:text-teal-400">
                              {hideValues ? '••' : formatCurrency(prog.weeklyManualAportes)}
                            </strong>{' '}
                            ({prog.weeklyManualAportesCount})
                          </p>
                        </div>
                      </div>

                      {prog.hasTarget && (
                        <div className="text-right shrink-0">
                          <span className="text-[10px] font-bold text-muted-foreground block">
                            {prog.sourceLabel}
                          </span>
                          <span
                            className={`text-xs font-black font-mono ${
                              prog.isWeeklyGoalReached
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-indigo-600 dark:text-indigo-400'
                            }`}
                          >
                            {hideValues ? 'R$ •••' : formatCurrency(prog.weeklyTarget)}/sem
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Mode Selector */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {[
                        {
                          id: 'dynamic' as const,
                          label: 'Dinâmica',
                          icon: Zap,
                          desc: 'Prazo / Ritmo / Regra',
                        },
                        {
                          id: 'rule_week' as const,
                          label: 'Sugestão Sem.',
                          icon: Sparkles,
                          desc: '100% do sugerido na semana',
                        },
                        {
                          id: 'fixed' as const,
                          label: 'Valor Fixo',
                          icon: Target,
                          desc: 'Valor R$ configurável',
                        },
                        {
                          id: 'off' as const,
                          label: 'Desativada',
                          icon: Ban,
                          desc: 'Sem meta semanal',
                        },
                      ].map(opt => {
                        const OptIcon = opt.icon;
                        const active = d.mode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              const fallbackVal =
                                opt.id === 'fixed' && !d.amountStr
                                  ? String(
                                      Math.round(
                                        (prog.weeklyRulePace || prog.weeklyRuleSuggested || prog.weeklyDeadlineRequired || 100) *
                                          100
                                      ) / 100
                                    )
                                  : d.amountStr;
                              updateDraft(res.id, { mode: opt.id, amountStr: fallbackVal });
                            }}
                            title={opt.desc}
                            className={`px-2 py-1.5 rounded-xl border text-[10.5px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                              active
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                                : 'bg-muted/30 text-muted-foreground border-border/70 hover:text-foreground hover:bg-muted/60'
                            }`}
                          >
                            <OptIcon className="w-3 h-3 shrink-0" />
                            <span className="truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Fixed Amount & Include Manual */}
                    {d.mode !== 'off' && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/40">
                        {d.mode === 'fixed' ? (
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-muted-foreground">
                              Meta R$/semana:
                            </span>
                            <Input
                              type="text"
                              inputMode="decimal"
                              placeholder="150.00"
                              value={d.amountStr}
                              onChange={e =>
                                updateDraft(res.id, {
                                  amountStr: e.target.value.replace(/[^0-9.,]/g, ''),
                                })
                              }
                              className="w-28 h-8 text-xs font-mono font-bold rounded-xl"
                            />
                          </div>
                        ) : (
                          <span className="text-[10.5px] text-muted-foreground">
                            {d.mode === 'rule_week'
                              ? `Usa o valor sugerido pela regra na semana (${hideValues ? '••' : formatCurrency(prog.weeklyRuleSuggested)})`
                              : prog.weeklyDeadlineRequired
                                ? `Calculado pelo prazo fixo (${hideValues ? '••' : formatCurrency(prog.weeklyDeadlineRequired)}/sem)`
                                : res.regra_ativa
                                  ? `Calculado pelo ritmo/regra semanal (${hideValues ? '••' : formatCurrency(prog.weeklyTarget)}/sem)`
                                  : 'Ative uma regra ou defina um valor fixo'}
                          </span>
                        )}

                        <label className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-muted-foreground cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={d.includeManual}
                            onChange={e =>
                              updateDraft(res.id, { includeManual: e.target.checked })
                            }
                            className="w-3.5 h-3.5 rounded accent-indigo-600 cursor-pointer"
                          />
                          <span>Contar aportes manuais</span>
                        </label>
                      </div>
                    )}

                    {proj.hasGoal && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/40 text-[10px] text-muted-foreground">
                        <span>
                          Meta objetivo:{' '}
                          <strong className="font-mono text-foreground">
                            {hideValues ? 'R$ •••' : formatCurrency(res.meta_objetivo || 0)}
                          </strong>
                          {!proj.isReached && (
                            <span className="font-mono">
                              {' '}· faltam {hideValues ? '••' : formatCurrency(proj.remaining)}
                            </span>
                          )}
                        </span>
                        {proj.isReached ? (
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            ✓ Meta atingida
                          </span>
                        ) : proj.estimatedDays !== null ? (
                          <span className="inline-flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>
                              {proj.timelineLabel}
                              {proj.estimatedDateStr && (
                                <span className="font-mono font-normal text-muted-foreground">
                                  {' '}({proj.estimatedDateStr})
                                </span>
                              )}
                            </span>
                          </span>
                        ) : (
                          <span className="opacity-75">Sem ritmo definido p/ concluir</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3">
            {reservesHistories.every(h => h.entries.length === 0) ? (
              <p className="text-xs text-muted-foreground text-center py-8">
                Ainda não há histórico de metas em semanas anteriores para suas reservas.
              </p>
            ) : (
              reservesHistories.map(({ reserve: res, entries, evaluatedCount, hitCount }) => {
                if (entries.length === 0) return null;
                const IconComp = iconOptions[res.icon] || PiggyBank;
                return (
                  <div key={res.id} className="rounded-2xl border border-border/80 bg-card/60 overflow-hidden">
                    <div className="px-3.5 py-2.5 bg-muted/25 border-b border-border/50 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: res.color || '#6366f1' }}
                        >
                          <IconComp className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-xs font-black text-foreground truncate">{res.name}</span>
                      </div>
                      {evaluatedCount > 0 && (
                        <span className="text-[10.5px] font-bold text-muted-foreground shrink-0">
                          Batidas:{' '}
                          <strong className="font-mono text-foreground">
                            {hitCount}/{evaluatedCount}
                          </strong>
                        </span>
                      )}
                    </div>

                    <div className="divide-y divide-border/40">
                      {entries.map(item => (
                        <div
                          key={item.weekStartStr}
                          className="px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[10.5px]"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-foreground">{item.relativeLabel}</span>
                              <span className="font-mono text-muted-foreground">{item.weekRangeLabel}</span>
                              {item.hasTarget && (
                                <span className="font-mono text-muted-foreground">
                                  · Meta:{' '}
                                  <strong className="text-foreground">
                                    {hideValues ? '••' : formatCurrency(item.weeklyTarget)}
                                  </strong>
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 font-mono text-[10px] text-muted-foreground">
                              <span>
                                Sugestão:{' '}
                                <strong className="text-indigo-600 dark:text-indigo-400">
                                  {hideValues ? '••' : formatCurrency(item.weeklyRuleAportes)}
                                </strong>{' '}
                                ({item.weeklyRuleAportesCount})
                              </span>
                              <span>
                                Manual:{' '}
                                <strong className="text-teal-600 dark:text-teal-400">
                                  {hideValues ? '••' : formatCurrency(item.weeklyManualAportes)}
                                </strong>{' '}
                                ({item.weeklyManualAportesCount})
                              </span>
                              <span>
                                Considerado:{' '}
                                <strong className="text-foreground">
                                  {hideValues ? '••' : formatCurrency(item.weeklyCountedAportes)}
                                </strong>
                              </span>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {item.hasTarget ? (
                              item.isWeeklyGoalReached ? (
                                <span className="inline-flex items-center gap-1 font-extrabold text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Batida ({item.weeklyProgressPct}%)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-extrabold text-rose-500">
                                  <XCircle className="w-3.5 h-3.5" />
                                  Faltou {hideValues ? '••' : formatCurrency(item.weeklyRemaining)} ({item.weeklyProgressPct}%)
                                </span>
                              )
                            ) : (
                              <span className="text-muted-foreground">Sem meta</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-border/80 bg-muted/20 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="h-9 rounded-xl text-xs font-bold cursor-pointer"
          >
            {activeTab === 'history' ? 'Fechar' : 'Cancelar'}
          </Button>
          {activeTab === 'config' && (
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={handleSave}
              className="h-9 px-4 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Salvando...' : 'Salvar Metas Semanais'}</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
