import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Target, Settings, History, ChevronDown, ChevronUp, CheckCircle2, XCircle } from 'lucide-react';

export interface WeeklyGoalHistoryItem {
  weekStartStr: string;
  weekEndStr: string;
  rangeLabel: string;
  relativeLabel: string;
  income: number;
  net: number;
  grossGoal: number;
  netGoal: number;
  grossProgressPct: number;
  netProgressPct: number;
  grossCompleted: boolean;
  netCompleted: boolean;
  grossDiff: number;
  netDiff: number;
  hasActivity: boolean;
}

interface DashboardWeeklyGoalsCardProps {
  weeklyGoalStats: {
    income: number;
    lastIncome: number;
    net: number;
    lastNet: number;
    todayIncome: number;
    todayNet: number;
    daysRemainingInclusive: number;
    neededDailyGross: number;
    neededDailyNet: number;
    goal: number;
    netGoal: number;
    lastGoal?: number;
    lastNetGoal?: number;
    currentWeekRangeLabel?: string;
    lastWeekRangeLabel?: string;
    progress: number;
    lastProgress: number;
    netProgress: number;
    lastNetProgress: number;
    isCompleted: boolean;
    lastIsCompleted: boolean;
    isNetCompleted: boolean;
    lastIsNetCompleted: boolean;
    evolution: number;
    netEvolution: number;
    history?: WeeklyGoalHistoryItem[];
    historySummary?: {
      evaluatedGrossWeeks: number;
      hitGrossWeeks: number;
      evaluatedNetWeeks: number;
      hitNetWeeks: number;
    };
  };
  hideValues: boolean;
  formatCurrency: (val: any, ignoreHide?: boolean) => string;
  onConfigure: () => void;
}

export function DashboardWeeklyGoalsCard({
  weeklyGoalStats,
  hideValues,
  formatCurrency,
  onConfigure,
}: DashboardWeeklyGoalsCardProps) {
  const [showHistory, setShowHistory] = useState(false);

  const history = weeklyGoalStats.history || [];
  const activeHistory = history.filter(
    (h) => h.hasActivity || h.grossGoal > 0 || h.netGoal > 0
  );
  const summary = weeklyGoalStats.historySummary;
  const lastGrossGoal = weeklyGoalStats.lastGoal ?? weeklyGoalStats.goal;
  const lastNetGoal = weeklyGoalStats.lastNetGoal ?? weeklyGoalStats.netGoal;

  return (
    <Card className="border border-border/70 shadow-2xs hover:shadow-xs transition-all duration-200 overflow-hidden relative group bg-card/95 rounded-2xl">
      <div className="absolute top-0 right-0 w-28 h-28 bg-indigo-500/5 rounded-full blur-3xl group-hover:bg-indigo-500/10 transition-all pointer-events-none" />
      <CardContent className="p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-2.5 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-7 w-7 bg-indigo-500/10 border border-indigo-500/20 rounded-lg flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Target className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-black text-foreground uppercase tracking-wider truncate">
                Metas Semanais
              </h3>
              <p className="text-[9.5px] sm:text-[10px] text-muted-foreground font-medium truncate">
                Segunda a domingo{weeklyGoalStats.currentWeekRangeLabel ? ` · ${weeklyGoalStats.currentWeekRangeLabel}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {activeHistory.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowHistory((prev) => !prev)}
                className={`h-7 px-2.5 text-[11px] font-bold rounded-lg transition-all gap-1.5 cursor-pointer ${
                  showHistory
                    ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/35'
                    : 'bg-muted/30 text-muted-foreground hover:text-foreground border-border/70'
                }`}
              >
                <History className="w-3 h-3" />
                <span>Anteriores</span>
                {summary && (summary.evaluatedGrossWeeks > 0 || summary.evaluatedNetWeeks > 0) && (
                  <span className="font-mono text-[10px] text-foreground">
                    {summary.evaluatedGrossWeeks > 0
                      ? `${summary.hitGrossWeeks}/${summary.evaluatedGrossWeeks}`
                      : `${summary.hitNetWeeks}/${summary.evaluatedNetWeeks}`}
                  </span>
                )}
                {showHistory ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={onConfigure}
              className="h-7 px-2.5 text-xs font-extrabold text-indigo-500 bg-indigo-500/10 hover:bg-indigo-500/20 border-indigo-500/20 rounded-lg transition-all active:scale-95 gap-1.5 shadow-2xs cursor-pointer"
            >
              <Settings className="w-3 h-3" />
              <span className="hidden sm:inline">Configurar</span> Metas
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
          {/* Faturamento Goal Column */}
          <div className="bg-muted/20 border border-border/50 hover:border-indigo-500/30 rounded-xl p-2.5 sm:p-3 space-y-2 transition-all">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Faturamento (Bruto)
                </span>
              </div>
              {weeklyGoalStats.goal > 0 && (
                <span
                  className={`text-[9.5px] font-bold font-mono ${
                    weeklyGoalStats.evolution >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {weeklyGoalStats.evolution > 0 ? '+' : ''}
                  {weeklyGoalStats.evolution.toFixed(1)}% vs ant.
                </span>
              )}
            </div>

            {weeklyGoalStats.goal > 0 ? (
              <div className="space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg sm:text-xl font-black text-foreground tracking-tight font-mono tabular-nums">
                      {hideValues ? '•••••' : formatCurrency(weeklyGoalStats.income)}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-semibold font-mono tabular-nums">
                      / {hideValues ? '•••••' : formatCurrency(weeklyGoalStats.goal)}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-extrabold ${
                      weeklyGoalStats.income >= weeklyGoalStats.goal
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {weeklyGoalStats.income >= weeklyGoalStats.goal
                      ? '✓ Meta Batida'
                      : `${weeklyGoalStats.progress.toFixed(0)}% Atingido`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9.5px] font-bold text-muted-foreground">
                  {weeklyGoalStats.income < weeklyGoalStats.goal ? (
                    <span>
                      Falta{' '}
                      <span className="text-rose-500 font-extrabold font-mono">
                        {hideValues ? '•••••' : formatCurrency(weeklyGoalStats.goal - weeklyGoalStats.income)}
                      </span>{' '}
                      ({weeklyGoalStats.daysRemainingInclusive}d rest. ·{' '}
                      <span className="text-indigo-500 font-extrabold font-mono">
                        {hideValues ? '•••' : formatCurrency(weeklyGoalStats.neededDailyGross)}/dia
                      </span>
                      )
                    </span>
                  ) : (
                    <span className="text-emerald-500 font-extrabold font-mono">
                      Excedente: +{hideValues ? '•••••' : formatCurrency(weeklyGoalStats.income - weeklyGoalStats.goal)}
                    </span>
                  )}
                  <span className="font-mono text-foreground/80">
                    Hoje: {hideValues ? '•••' : formatCurrency(weeklyGoalStats.todayIncome)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-xs font-semibold text-muted-foreground py-1.5">
                Meta de faturamento não definida
              </div>
            )}

            {weeklyGoalStats.goal > 0 && (
              <div className="space-y-1.5 pt-0.5">
                <div className="h-1.5 w-full bg-muted/80 rounded-full overflow-hidden relative">
                  <div
                    className={`absolute top-0 left-0 h-full rounded-full transition-all duration-700 ease-out opacity-25 ${
                      weeklyGoalStats.lastIsCompleted ? 'bg-emerald-500' : 'bg-muted-foreground'
                    }`}
                    style={{ width: `${Math.min(100, weeklyGoalStats.lastProgress)}%` }}
                    title={`Semana anterior: ${weeklyGoalStats.lastProgress.toFixed(1)}%`}
                  />
                  <div
                    className={`absolute top-0 left-0 h-full rounded-full transition-all duration-700 ease-out ${
                      weeklyGoalStats.isCompleted ? 'bg-emerald-500' : 'bg-indigo-500'
                    }`}
                    style={{ width: `${Math.min(100, weeklyGoalStats.progress)}%` }}
                  />
                </div>
                <div className="flex flex-wrap justify-between items-center gap-x-2 gap-y-0.5 text-[9.5px] text-muted-foreground font-semibold">
                  <span>
                    Progresso: <strong className="text-foreground font-mono">{weeklyGoalStats.progress.toFixed(1)}%</strong>
                  </span>
                  <span className="font-mono tabular-nums">
                    Ant:{' '}
                    <strong className="text-foreground">
                      {hideValues ? '••••' : formatCurrency(weeklyGoalStats.lastIncome)}
                    </strong>
                    {lastGrossGoal > 0 && (
                      <>
                        {' / '}
                        <span>Meta {hideValues ? '••••' : formatCurrency(lastGrossGoal)}</span>{' '}
                        <span
                          className={`font-sans font-extrabold ${
                            weeklyGoalStats.lastIsCompleted
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-500'
                          }`}
                        >
                          · {weeklyGoalStats.lastIsCompleted ? 'Batida' : 'Não batida'}
                        </span>
                      </>
                    )}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Lucro Liquido Goal Column */}
          <div className="bg-muted/20 border border-border/50 hover:border-emerald-500/30 rounded-xl p-2.5 sm:p-3 space-y-2 transition-all">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Lucro Líquido
                </span>
              </div>
              {weeklyGoalStats.netGoal > 0 && (
                <span
                  className={`text-[9.5px] font-bold font-mono ${
                    weeklyGoalStats.netEvolution >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {weeklyGoalStats.netEvolution > 0 ? '+' : ''}
                  {weeklyGoalStats.netEvolution.toFixed(1)}% vs ant.
                </span>
              )}
            </div>

            {weeklyGoalStats.netGoal > 0 ? (
              <div className="space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg sm:text-xl font-black text-foreground tracking-tight font-mono tabular-nums">
                      {hideValues ? '•••••' : formatCurrency(weeklyGoalStats.net)}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-semibold font-mono tabular-nums">
                      / {hideValues ? '•••••' : formatCurrency(weeklyGoalStats.netGoal)}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-extrabold ${
                      weeklyGoalStats.net >= weeklyGoalStats.netGoal
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {weeklyGoalStats.net >= weeklyGoalStats.netGoal
                      ? '✓ Meta Batida'
                      : `${weeklyGoalStats.netProgress.toFixed(0)}% Atingido`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9.5px] font-bold text-muted-foreground">
                  {weeklyGoalStats.net < weeklyGoalStats.netGoal ? (
                    <span>
                      Falta{' '}
                      <span className="text-rose-500 font-extrabold font-mono">
                        {hideValues ? '•••••' : formatCurrency(weeklyGoalStats.netGoal - weeklyGoalStats.net)}
                      </span>{' '}
                      ({weeklyGoalStats.daysRemainingInclusive}d rest. ·{' '}
                      <span className="text-emerald-500 font-extrabold font-mono">
                        {hideValues ? '•••' : formatCurrency(weeklyGoalStats.neededDailyNet)}/dia
                      </span>
                      )
                    </span>
                  ) : (
                    <span className="text-emerald-500 font-extrabold font-mono">
                      Excedente: +{hideValues ? '•••••' : formatCurrency(weeklyGoalStats.net - weeklyGoalStats.netGoal)}
                    </span>
                  )}
                  <span className="font-mono text-foreground/80">
                    Hoje: {hideValues ? '•••' : formatCurrency(weeklyGoalStats.todayNet)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-xs font-semibold text-muted-foreground py-1.5">
                Meta de lucro não definida
              </div>
            )}

            {weeklyGoalStats.netGoal > 0 && (
              <div className="space-y-1.5 pt-0.5">
                <div className="h-1.5 w-full bg-muted/80 rounded-full overflow-hidden relative">
                  <div
                    className={`absolute top-0 left-0 h-full rounded-full transition-all duration-700 ease-out opacity-25 ${
                      weeklyGoalStats.lastIsNetCompleted ? 'bg-emerald-500' : 'bg-muted-foreground'
                    }`}
                    style={{ width: `${Math.min(100, weeklyGoalStats.lastNetProgress)}%` }}
                    title={`Semana anterior: ${weeklyGoalStats.lastNetProgress.toFixed(1)}%`}
                  />
                  <div
                    className="absolute top-0 left-0 h-full rounded-full transition-all duration-700 ease-out bg-emerald-500"
                    style={{ width: `${Math.min(100, weeklyGoalStats.netProgress)}%` }}
                  />
                </div>
                <div className="flex flex-wrap justify-between items-center gap-x-2 gap-y-0.5 text-[9.5px] text-muted-foreground font-semibold">
                  <span>
                    Progresso: <strong className="text-foreground font-mono">{weeklyGoalStats.netProgress.toFixed(1)}%</strong>
                  </span>
                  <span className="font-mono tabular-nums">
                    Ant:{' '}
                    <strong className="text-foreground">
                      {hideValues ? '••••' : formatCurrency(weeklyGoalStats.lastNet)}
                    </strong>
                    {lastNetGoal > 0 && (
                      <>
                        {' / '}
                        <span>Meta {hideValues ? '••••' : formatCurrency(lastNetGoal)}</span>{' '}
                        <span
                          className={`font-sans font-extrabold ${
                            weeklyGoalStats.lastIsNetCompleted
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-500'
                          }`}
                        >
                          · {weeklyGoalStats.lastIsNetCompleted ? 'Batida' : 'Não batida'}
                        </span>
                      </>
                    )}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Histórico Expandível de Metas Anteriores */}
        {showHistory && activeHistory.length > 0 && (
          <div className="pt-2.5 border-t border-border/50 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-black text-foreground uppercase tracking-wider">
                Histórico de Metas Anteriores
              </div>
              {summary && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold text-muted-foreground">
                  {summary.evaluatedGrossWeeks > 0 && (
                    <span>
                      Bruto:{' '}
                      <strong className="text-foreground font-mono">
                        {summary.hitGrossWeeks}/{summary.evaluatedGrossWeeks}
                      </strong>{' '}
                      batidas
                    </span>
                  )}
                  {summary.evaluatedNetWeeks > 0 && (
                    <span>
                      Líquido:{' '}
                      <strong className="text-foreground font-mono">
                        {summary.hitNetWeeks}/{summary.evaluatedNetWeeks}
                      </strong>{' '}
                      batidas
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="divide-y divide-border/40 border border-border/50 rounded-xl overflow-hidden bg-muted/10">
              {activeHistory.map((item) => (
                <div
                  key={item.weekStartStr}
                  className="p-2.5 sm:px-3 sm:py-2.5 flex flex-col gap-2 hover:bg-muted/20 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-[10.5px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-extrabold text-foreground">{item.relativeLabel}</span>
                      <span className="text-muted-foreground font-mono">{item.rangeLabel}</span>
                    </div>
                    {!item.hasActivity && (
                      <span className="text-[9.5px] text-muted-foreground">Sem lançamentos</span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10.5px]">
                    {/* Bruto */}
                    {item.grossGoal > 0 && (
                      <div className="flex items-center justify-between gap-2 bg-background/50 px-2.5 py-1.5 rounded-lg border border-border/40">
                        <div className="min-w-0">
                          <div className="text-[9.5px] text-muted-foreground font-bold">
                            Bruto · Meta{' '}
                            <span className="font-mono text-foreground">
                              {hideValues ? '••••' : formatCurrency(item.grossGoal)}
                            </span>
                          </div>
                          <div className="font-mono font-black text-foreground tabular-nums">
                            {hideValues ? '•••••' : formatCurrency(item.income)}
                            <span className="text-[9.5px] font-semibold text-muted-foreground ml-1">
                              ({item.grossProgressPct.toFixed(0)}%)
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          {item.grossCompleted ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Batida
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-rose-500">
                              <XCircle className="w-3.5 h-3.5" />
                              Faltou {hideValues ? '••' : formatCurrency(Math.abs(item.grossDiff))}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Líquido */}
                    {item.netGoal > 0 && (
                      <div className="flex items-center justify-between gap-2 bg-background/50 px-2.5 py-1.5 rounded-lg border border-border/40">
                        <div className="min-w-0">
                          <div className="text-[9.5px] text-muted-foreground font-bold">
                            Líquido · Meta{' '}
                            <span className="font-mono text-foreground">
                              {hideValues ? '••••' : formatCurrency(item.netGoal)}
                            </span>
                          </div>
                          <div className="font-mono font-black text-foreground tabular-nums">
                            {hideValues ? '•••••' : formatCurrency(item.net)}
                            <span className="text-[9.5px] font-semibold text-muted-foreground ml-1">
                              ({item.netProgressPct.toFixed(0)}%)
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          {item.netCompleted ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Batida
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-rose-500">
                              <XCircle className="w-3.5 h-3.5" />
                              Faltou {hideValues ? '••' : formatCurrency(Math.abs(item.netDiff))}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
