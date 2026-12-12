import React, { useState } from 'react';
import { 
  X, 
  Calculator, 
  Sparkles, 
  Info, 
  Calendar, 
  CheckCircle2, 
  TrendingUp, 
  AlertCircle, 
  ArrowRight, 
  Plus, 
  ChevronDown, 
  ChevronUp, 
  ShieldCheck, 
  Layers,
  Receipt,
  CalendarDays,
  Rocket
} from 'lucide-react';
import { Reserve, Transaction, ReserveTransaction, UserSettings } from '../../types';
import { getSuggestionAudit, SuggestionAuditResult, formatCurrency, calculateReserveGoalProjection, calculateReserveWeeklyProgress, getRuleBoostDeltaLabel } from './reserveUtils';
import { Button } from '@/components/ui/button';

interface SuggestionAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  reserve: Reserve | null;
  transactions: Transaction[];
  reserveTransactions: ReserveTransaction[];
  settings?: UserSettings | null;
  globalPeriod: string;
  customDateRange: { start: string; end: string };
  onApplyAporte?: (reserve: Reserve, amount: number) => void;
}

export function SuggestionAuditModal({
  isOpen,
  onClose,
  reserve,
  transactions,
  reserveTransactions,
  settings,
  globalPeriod,
  customDateRange,
  onApplyAporte
}: SuggestionAuditModalProps) {
  const [showAllTxs, setShowAllTxs] = useState(false);
  const [showAllExpenses, setShowAllExpenses] = useState(false);

  if (!isOpen || !reserve) return null;

  const audit: SuggestionAuditResult = getSuggestionAudit(
    reserve,
    transactions,
    reserveTransactions,
    globalPeriod,
    customDateRange,
    { operationalCategories: settings?.operational_expense_categories }
  );

  const getRuleLabel = () => {
    if (!reserve.regra_ativa || !reserve.regra_tipo) return 'Sem Regra Ativa';
    const val = audit.boostActive ? audit.effectiveRuleValue : audit.baseRuleValue;
    switch (reserve.regra_tipo as string) {
      case 'km':
        return `R$ ${val.toFixed(2)} por KM${audit.boostActive ? ` (${getRuleBoostDeltaLabel(reserve)})` : ''}`;
      case 'bruto':
        return `${val}% do Faturamento Bruto${audit.boostActive ? ` (${getRuleBoostDeltaLabel(reserve)})` : ''}`;
      case 'liquido':
        return `${val}% do ${audit.liquidoMode === 'operacional' ? 'Lucro Operacional' : 'Lucro Líquido Geral'}${audit.boostActive ? ` (${getRuleBoostDeltaLabel(reserve)})` : ''}`;
      case 'fixo':
      case 'fixo_diario':
        return `R$ ${val.toFixed(2)} fixos por dia${audit.boostActive ? ` (${getRuleBoostDeltaLabel(reserve)})` : ''}`;
      default:
        return reserve.regra_tipo;
    }
  };

  const visibleTxs = showAllTxs ? audit.eligibleTxs : audit.eligibleTxs.slice(0, 5);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl p-5 sm:p-6 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Line */}
        <div 
          className="absolute top-0 left-0 right-0 h-1.5"
          style={{ backgroundColor: reserve.color || '#6366f1' }}
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-xs shrink-0"
              style={{ backgroundColor: reserve.color || '#6366f1' }}
            >
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-foreground tracking-tight">
                  Auditoria de Sugestão de Aporte
                </h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                  {reserve.name}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Detalhamento da memória de cálculo e regras aplicadas
              </p>
            </div>
          </div>

          <button 
            type="button" 
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="py-4 space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          
          {/* Status Alert if Paused or Goal Reached */}
          {audit.isPaused && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <span className="font-bold text-amber-700 dark:text-amber-300">Automação em Pausa: </span>
                <span className="text-muted-foreground">Esta reserva está pausada ou inativa, por isso a sugestão é R$ 0,00.</span>
              </div>
            </div>
          )}

          {audit.isGoalReached && !audit.isPaused && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs">
                <span className="font-bold text-emerald-700 dark:text-emerald-300">Meta Concluída: </span>
                <span className="text-muted-foreground">O saldo atual atingiu a meta estipulada ({formatCurrency(reserve.meta_objetivo || 0)}).</span>
              </div>
            </div>
          )}

          {!audit.isGoalReached && (reserve.meta_objetivo || 0) > 0 && (() => {
            const proj = calculateReserveGoalProjection(reserve, transactions, reserveTransactions, {
              operationalCategories: settings?.operational_expense_categories,
            });
            if (!proj.hasGoal) return null;
            return (
              <div className="space-y-2">
                {proj.estimatedDays !== null && (
                  <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5 min-w-0">
                      <span className="font-bold text-indigo-700 dark:text-indigo-300 block">
                        Previsão de Conclusão: {proj.timelineLabel}{proj.estimatedDateStr ? ` (${proj.estimatedDateStr})` : ''}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {proj.paceSourceLabel}: <strong className="font-mono text-foreground">{formatCurrency(proj.weeklyPace)}/sem</strong>
                        {' '}· Faltam <strong className="font-mono text-foreground">{formatCurrency(proj.remaining)}</strong>
                      </span>
                    </div>
                  </div>
                )}

                {proj.targetDateDisplay && proj.requiredDailyForDeadline !== null && (
                  <div className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                    proj.isDeadlineExpired
                      ? 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300'
                      : proj.isOnTrackForDeadline === true
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                        : proj.isOnTrackForDeadline === false
                          ? 'bg-amber-500/10 border-amber-500/25 text-amber-800 dark:text-amber-300'
                          : 'bg-indigo-500/10 border-indigo-500/25 text-indigo-700 dark:text-indigo-300'
                  }`}>
                    <div className="flex items-center gap-2 min-w-0">
                      <Calendar className="w-4 h-4 shrink-0" />
                      <span className="font-semibold">
                        Meta com prazo fixo até <strong>{proj.targetDateDisplay}</strong>
                        {proj.daysUntilTarget !== null && proj.daysUntilTarget > 0 ? ` (${proj.daysUntilTarget} dias restantes)` : ' (prazo expirado)'}
                      </span>
                    </div>
                    <span className="font-mono font-black shrink-0">
                      {proj.requiredWeeklyForDeadline !== null && (proj.daysUntilTarget ?? 0) >= 7
                        ? `${formatCurrency(proj.requiredWeeklyForDeadline)}/sem`
                        : `${formatCurrency(proj.requiredDailyForDeadline)}/dia`}
                    </span>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Key Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-muted/40 border border-border">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                Total Sugerido (Bruto)
              </span>
              <span className="text-lg font-black text-foreground font-mono mt-0.5 block">
                {formatCurrency(audit.totalSuggested)}
              </span>
              <span className="text-[10px] text-muted-foreground">
                Base calculada pelas regras
              </span>
            </div>

            <div className="p-3 rounded-xl bg-muted/40 border border-border">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                Aportes das Regras
              </span>
              <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono mt-0.5 block">
                {formatCurrency(audit.effectiveAportes)}
              </span>
              <span className="text-[10px] text-muted-foreground">
                Sugestões quitadas no ciclo
              </span>
            </div>

            <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
              <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">
                Pendente Sugerido
              </span>
              <span className="text-lg font-black text-indigo-600 dark:text-indigo-400 font-mono mt-0.5 block">
                {formatCurrency(audit.pendingSuggestion)}
              </span>
              <span className="text-[10px] text-indigo-600/80 dark:text-indigo-400/80">
                Saldo restante para aportar
              </span>
            </div>
          </div>

          {/* Boost Breakdown Notice */}
          {audit.boostActive && !audit.isPaused && !audit.isGoalReached && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Rocket className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <span className="font-black text-amber-800 dark:text-amber-300 block">
                    Modo Boost Ativo ({getRuleBoostDeltaLabel(reserve)})
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Regra base geraria {formatCurrency(audit.baseSuggested)} • Boost adicionou{' '}
                    <strong className="text-amber-600 dark:text-amber-400 font-mono">
                      +{formatCurrency(audit.boostSuggestedExtra)}
                    </strong>
                  </span>
                </div>
              </div>
            </div>
          )}

          {!audit.boostActive && audit.boostExtraAportes > 0 && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-200 font-medium">
                <Rocket className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Extras já aportados via Boost (isolados da regra normal):</span>
              </div>
              <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                {formatCurrency(audit.boostExtraAportes)}
              </span>
            </div>
          )}

          {/* Destaque para Aportes Manuais do Período */}
          {audit.manualAportes !== undefined && audit.manualAportes > 0 && (
            <div className="p-2.5 rounded-xl bg-muted/30 border border-border/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span>Aportes manuais realizados no período:</span>
              </div>
              <span className="font-mono font-bold text-foreground">
                {formatCurrency(audit.manualAportes)}{' '}
                <span className="text-[10px] text-muted-foreground font-normal">(não abatem a sugestão)</span>
              </span>
            </div>
          )}

          {/* Meta Semanal & Aportes da Semana */}
          {(() => {
            const wp = calculateReserveWeeklyProgress(reserve, transactions, reserveTransactions, {
              operationalCategories: settings?.operational_expense_categories,
            });
            if (!wp.hasTarget && wp.weeklyTotalAportes <= 0) return null;
            return (
              <div className="p-3 rounded-xl bg-indigo-500/[0.06] border border-indigo-500/20 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold text-foreground">
                    <CalendarDays className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Semana Atual ({wp.weekRangeLabel})</span>
                    {wp.hasTarget && (
                      <span className="px-1.5 py-0.2 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-[9.5px] font-extrabold">
                        {wp.sourceLabel}
                      </span>
                    )}
                  </div>
                  {wp.hasTarget && (
                    <span className="font-mono font-black text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(wp.weeklyCountedAportes)} / {formatCurrency(wp.weeklyTarget)} ({wp.weeklyProgressPct}%)
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span>
                    Aportado na semana: <strong className="text-foreground font-mono">{formatCurrency(wp.weeklyTotalAportes)}</strong>
                    {(wp.weeklyRuleAportes > 0 || wp.weeklyManualAportes > 0) && (
                      <> (Regra: {formatCurrency(wp.weeklyRuleAportes)} · Manual: {formatCurrency(wp.weeklyManualAportes)})</>
                    )}
                  </span>
                  {wp.hasTarget && (
                    <span className={`font-bold font-mono ${wp.isWeeklyGoalReached ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                      {wp.isWeeklyGoalReached ? '✓ Meta semanal batida' : `Faltam ${formatCurrency(wp.weeklyRemaining)}`}
                    </span>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Formula & Rule Memory Box */}
          <div className="p-3.5 rounded-xl bg-card border border-border shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span className="text-xs font-bold text-foreground">Fórmula e Regra Ativa</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                {getRuleLabel()}
              </span>
            </div>

            <div className="p-2.5 rounded-lg bg-muted/60 border border-border/80 font-mono text-xs font-semibold text-foreground break-words">
              {audit.formulaExplanation}
            </div>

            {reserve.regra_tipo === 'liquido' && (
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <span className="text-[9.5px] font-bold text-muted-foreground uppercase block">Receitas</span>
                    <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                      +{formatCurrency(audit.grossRevenue)}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20">
                    <span className="text-[9.5px] font-bold text-muted-foreground uppercase block">
                      {audit.liquidoMode === 'operacional' ? 'Custos Operac.' : 'Despesas Caixa'}
                    </span>
                    <span className="font-mono font-black text-rose-600 dark:text-rose-400">
                      -{formatCurrency(audit.totalExpense)}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
                    <span className="text-[9.5px] font-bold text-muted-foreground uppercase block">Base Líquida</span>
                    <span className="font-mono font-black text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(audit.netProfit)}
                    </span>
                  </div>
                </div>

                {(audit.ignoredReserveExpensesCount > 0 || (audit.liquidoMode === 'operacional' && audit.ignoredPersonalExpensesCount > 0)) && (
                  <div className="p-2.5 rounded-lg bg-emerald-500/[0.07] border border-emerald-500/20 text-[11px] text-emerald-800 dark:text-emerald-200 space-y-1">
                    {audit.ignoredReserveExpensesCount > 0 && (
                      <div>
                        • <strong>Resgates / usos de reserva / ignorados desconsiderados:</strong> {audit.ignoredReserveExpensesCount} item(ns) ({formatCurrency(audit.ignoredReserveExpensesTotal)}) não abateram seu lucro.
                      </div>
                    )}
                    {audit.liquidoMode === 'operacional' && audit.ignoredPersonalExpensesCount > 0 && (
                      <div>
                        • <strong>Despesas pessoais protegidas (Modo Operacional):</strong> {audit.ignoredPersonalExpensesCount} gasto(s) ({formatCurrency(audit.ignoredPersonalExpensesTotal)}) não zeraram a sugestão do trabalho.
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Categorias e Regras */}
            {audit.categories.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[11px]">
                <span className="text-muted-foreground font-medium">Categorias elegíveis:</span>
                {audit.categories.map((cat, idx) => (
                  <span key={idx} className="px-1.5 py-0.5 rounded bg-muted text-foreground text-[10px] font-semibold">
                    {cat}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Marco Temporal & Resgates */}
          <div className="p-3.5 rounded-xl bg-muted/20 border border-border space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Controle de Marco Temporal e Resgates</span>
            </div>

            <ul className="space-y-1.5 text-muted-foreground text-[11px]">
              <li className="flex items-start gap-2">
                <span className="text-indigo-500 font-bold">•</span>
                <span>
                  <strong>Período avaliado:</strong> {globalPeriod === 'custom' ? `${customDateRange.start} até ${customDateRange.end}` : globalPeriod}.
                </span>
              </li>
              {audit.ruleStartDate && (
                <li className="flex items-start gap-2 text-indigo-600 dark:text-indigo-400 font-semibold">
                  <span className="font-bold">•</span>
                  <span>
                    <strong>Início da vigência da regra:</strong> {new Date(audit.ruleStartDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                    {audit.ruleStartTime
                      ? ` às ${audit.ruleStartTime}`
                      : audit.cutoffAt
                        ? ` às ${new Date(audit.cutoffAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
                        : ''} (Sugestões reiniciadas a partir deste momento).
                  </span>
                </li>
              )}
              {reserve.regra_tipo === 'liquido' ? (
                <li className="flex items-start gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <span className="font-bold">•</span>
                  <span>
                    <strong>Proteção Lucro Líquido:</strong> resgates desta ou de outras reservas e despesas pagas via reserva nunca zeram nem reduzem a sugestão calculada.
                  </span>
                </li>
              ) : !audit.resetOnWithdraw ? (
                <li className="flex items-start gap-2 text-indigo-600 dark:text-indigo-400 font-semibold">
                  <span className="font-bold">•</span>
                  <span>
                    <strong>Resgates não zeram a sugestão:</strong> opção configurada para manter os cálculos acumulados mesmo após realizar resgates.
                  </span>
                </li>
              ) : audit.lastWithdrawalDate ? (
                <li className="flex items-start gap-2 text-foreground">
                  <span className="text-amber-500 font-bold">•</span>
                  <span>
                    <strong>Último resgate pago (quitado):</strong> {new Date(audit.lastWithdrawalDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                    {audit.lastWithdrawalTime ? ` às ${audit.lastWithdrawalTime}` : ''}. Apenas transações posteriores a este momento são somadas para sugestão.
                  </span>
                </li>
              ) : (
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span>Nenhum resgate pago registrado no período. Todas as transações do ciclo estão elegíveis.</span>
                </li>
              )}
              {audit.pendingWithdrawalsIgnored > 0 && (
                <li className="flex items-start gap-2 text-amber-600 dark:text-amber-400">
                  <span className="font-bold">•</span>
                  <span>
                    <strong>{audit.pendingWithdrawalsIgnored} resgate(s) recorrente(s) pendente(s)</strong> foram desconsiderados e não reiniciam a contagem até que sejam efetivamente marcados como pagos.
                  </span>
                </li>
              )}
            </ul>
          </div>

          {/* Despesas Deduzidas (para Lucro Líquido) */}
          {reserve.regra_tipo === 'liquido' && audit.deductedExpenses.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Receipt className="w-3.5 h-3.5 text-rose-500" />
                  <span>
                    Despesas Deduzidas na Base ({audit.deductedExpenses.length})
                  </span>
                </div>
                {audit.deductedExpenses.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllExpenses(!showAllExpenses)}
                    className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-0.5 cursor-pointer"
                  >
                    {showAllExpenses ? (
                      <>Ver menos <ChevronUp className="w-3 h-3" /></>
                    ) : (
                      <>Ver todas ({audit.deductedExpenses.length}) <ChevronDown className="w-3 h-3" /></>
                    )}
                  </button>
                )}
              </div>

              <div className="border border-border rounded-xl overflow-hidden divide-y divide-border/60">
                {(showAllExpenses ? audit.deductedExpenses : audit.deductedExpenses.slice(0, 4)).map((exp) => (
                  <div key={exp.id} className="p-2.5 flex items-center justify-between gap-2 text-xs hover:bg-muted/30 transition-colors">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-foreground truncate">{exp.description}</span>
                        <span className="px-1.5 py-0.2 rounded text-[9px] bg-muted text-muted-foreground">{exp.category}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(exp.date + 'T00:00:00').toLocaleDateString('pt-BR')}
                        {exp.time ? ` às ${exp.time}` : ''}
                      </span>
                    </div>
                    <span className="font-bold text-rose-600 dark:text-rose-400 font-mono shrink-0">
                      -{formatCurrency(exp.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Transações Elegíveis na Base de Cálculo */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Receipt className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Transações que Compõem a Base ({audit.txCount})</span>
              </div>
              {audit.txCount > 5 && (
                <button
                  type="button"
                  onClick={() => setShowAllTxs(!showAllTxs)}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-0.5 cursor-pointer"
                >
                  {showAllTxs ? (
                    <>Ver menos <ChevronUp className="w-3 h-3" /></>
                  ) : (
                    <>Ver todas ({audit.txCount}) <ChevronDown className="w-3 h-3" /></>
                  )}
                </button>
              )}
            </div>

            {audit.eligibleTxs.length === 0 ? (
              <div className="p-4 rounded-xl bg-muted/30 border border-dashed border-border text-center text-xs text-muted-foreground">
                Nenhuma transação de receita elegível encontrada no período para os critérios da regra.
              </div>
            ) : (
              <div className="border border-border rounded-xl overflow-hidden divide-y divide-border/60">
                {visibleTxs.map((tx) => (
                  <div key={tx.id} className="p-2.5 flex items-center justify-between gap-2 text-xs hover:bg-muted/30 transition-colors">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-foreground truncate">
                          {tx.description}
                        </span>
                        <span className="px-1.5 py-0.2 rounded text-[9px] bg-muted text-muted-foreground">
                          {tx.category}
                        </span>
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(tx.date + 'T00:00:00').toLocaleDateString('pt-BR')}
                        {tx.time ? ` às ${tx.time}` : ''}
                        {tx.km ? ` • ${tx.km} km` : ''}
                      </span>
                    </div>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono shrink-0">
                      +{formatCurrency(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 pt-4 border-t border-border mt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs"
          >
            Fechar
          </Button>

          {onApplyAporte && audit.pendingSuggestion > 0 && !audit.isPaused && (
            <Button
              size="sm"
              onClick={() => {
                onApplyAporte(reserve, audit.pendingSuggestion);
                onClose();
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Aportar Sugestão ({formatCurrency(audit.pendingSuggestion)})</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
