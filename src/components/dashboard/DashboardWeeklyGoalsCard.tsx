import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Target, Settings } from 'lucide-react';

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
  return (
    <Card className="border border-border/70 shadow-2xs hover:shadow-xs transition-all duration-200 overflow-hidden relative group bg-card/95 rounded-2xl">
      <div className="absolute top-0 right-0 w-28 h-28 bg-indigo-500/5 rounded-full blur-3xl group-hover:bg-indigo-500/10 transition-all pointer-events-none" />
      <CardContent className="p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 bg-indigo-500/10 border border-indigo-500/20 rounded-lg flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Target className="w-4 h-4 text-indigo-500" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-foreground uppercase tracking-wider">Metas Semanais</h3>
              <p className="text-[9.5px] sm:text-[10px] text-muted-foreground font-medium">Acompanhe seu desempenho de segunda a domingo</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onConfigure}
            className="h-7 px-2.5 text-xs font-extrabold text-indigo-500 bg-indigo-500/10 hover:bg-indigo-500/20 border-indigo-500/20 rounded-lg transition-all active:scale-95 gap-1.5 shadow-2xs"
          >
            <Settings className="w-3 h-3" />
            <span className="hidden sm:inline">Configurar</span> Metas
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
          {/* Faturamento Goal Column */}
          <div className="bg-muted/20 border border-border/50 hover:border-indigo-500/30 rounded-xl p-2.5 sm:p-3 space-y-2 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Faturamento (Bruto)</span>
              </div>
              {weeklyGoalStats.goal > 0 && (
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.25 rounded-full border ${
                    weeklyGoalStats.evolution >= 0
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                  }`}
                >
                  {weeklyGoalStats.evolution > 0 ? '+' : ''}{weeklyGoalStats.evolution.toFixed(1)}% vs ant.
                </span>
              )}
            </div>

            {weeklyGoalStats.goal > 0 ? (
              <div className="space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg sm:text-xl font-black text-foreground tracking-tight font-mono">
                      {hideValues ? '•••••' : formatCurrency(weeklyGoalStats.income)}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-semibold">
                      / {hideValues ? '•••••' : formatCurrency(weeklyGoalStats.goal)}
                    </span>
                  </div>
                  <span
                    className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md ${
                      weeklyGoalStats.income >= weeklyGoalStats.goal
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                    }`}
                  >
                    {weeklyGoalStats.income >= weeklyGoalStats.goal ? 'Meta Batida 🎉' : `${weeklyGoalStats.progress.toFixed(0)}% Atingido`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9.5px] font-bold text-muted-foreground">
                  {weeklyGoalStats.income < weeklyGoalStats.goal ? (
                    <span>
                      Falta{' '}
                      <span className="text-rose-500 font-extrabold">
                        {hideValues ? '•••••' : formatCurrency(weeklyGoalStats.goal - weeklyGoalStats.income)}
                      </span>{' '}
                      ({weeklyGoalStats.daysRemainingInclusive}d rest. ·{' '}
                      <span className="text-indigo-500 font-extrabold">
                        {hideValues ? '•••' : formatCurrency(weeklyGoalStats.neededDailyGross)}/dia
                      </span>
                      )
                    </span>
                  ) : (
                    <span className="text-emerald-500 font-extrabold">
                      Excedente: +{hideValues ? '•••••' : formatCurrency(weeklyGoalStats.income - weeklyGoalStats.goal)}
                    </span>
                  )}
                  <span className="font-mono text-foreground/80">
                    Hoje: {hideValues ? '•••' : formatCurrency(weeklyGoalStats.todayIncome)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-xs font-semibold text-muted-foreground py-1.5">Meta de faturamento não definida</div>
            )}

            {weeklyGoalStats.goal > 0 && (
              <div className="space-y-1 pt-0.5">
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
                <div className="flex justify-between items-center text-[9px] text-muted-foreground font-semibold">
                  <span>Progresso: <strong className="text-foreground">{weeklyGoalStats.progress.toFixed(1)}%</strong></span>
                  <span>Ant: <strong className="text-foreground">{hideValues ? '••••' : formatCurrency(weeklyGoalStats.lastIncome)}</strong></span>
                </div>
              </div>
            )}
          </div>

          {/* Lucro Liquido Goal Column */}
          <div className="bg-muted/20 border border-border/50 hover:border-emerald-500/30 rounded-xl p-2.5 sm:p-3 space-y-2 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Lucro Líquido</span>
              </div>
              {weeklyGoalStats.netGoal > 0 && (
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.25 rounded-full border ${
                    weeklyGoalStats.netEvolution >= 0
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                  }`}
                >
                  {weeklyGoalStats.netEvolution > 0 ? '+' : ''}{weeklyGoalStats.netEvolution.toFixed(1)}% vs ant.
                </span>
              )}
            </div>

            {weeklyGoalStats.netGoal > 0 ? (
              <div className="space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg sm:text-xl font-black text-foreground tracking-tight font-mono">
                      {hideValues ? '•••••' : formatCurrency(weeklyGoalStats.net)}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-semibold">
                      / {hideValues ? '•••••' : formatCurrency(weeklyGoalStats.netGoal)}
                    </span>
                  </div>
                  <span
                    className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md ${
                      weeklyGoalStats.net >= weeklyGoalStats.netGoal
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                    }`}
                  >
                    {weeklyGoalStats.net >= weeklyGoalStats.netGoal ? 'Meta Batida 🎉' : `${weeklyGoalStats.netProgress.toFixed(0)}% Atingido`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9.5px] font-bold text-muted-foreground">
                  {weeklyGoalStats.net < weeklyGoalStats.netGoal ? (
                    <span>
                      Falta{' '}
                      <span className="text-rose-500 font-extrabold">
                        {hideValues ? '•••••' : formatCurrency(weeklyGoalStats.netGoal - weeklyGoalStats.net)}
                      </span>{' '}
                      ({weeklyGoalStats.daysRemainingInclusive}d rest. ·{' '}
                      <span className="text-emerald-500 font-extrabold">
                        {hideValues ? '•••' : formatCurrency(weeklyGoalStats.neededDailyNet)}/dia
                      </span>
                      )
                    </span>
                  ) : (
                    <span className="text-emerald-500 font-extrabold">
                      Excedente: +{hideValues ? '•••••' : formatCurrency(weeklyGoalStats.net - weeklyGoalStats.netGoal)}
                    </span>
                  )}
                  <span className="font-mono text-foreground/80">
                    Hoje: {hideValues ? '•••' : formatCurrency(weeklyGoalStats.todayNet)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-xs font-semibold text-muted-foreground py-1.5">Meta de lucro não definida</div>
            )}

            {weeklyGoalStats.netGoal > 0 && (
              <div className="space-y-1 pt-0.5">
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
                <div className="flex justify-between items-center text-[9px] text-muted-foreground font-semibold">
                  <span>Progresso: <strong className="text-foreground">{weeklyGoalStats.netProgress.toFixed(1)}%</strong></span>
                  <span>Ant: <strong className="text-foreground">{hideValues ? '••••' : formatCurrency(weeklyGoalStats.lastNet)}</strong></span>
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
