import { Card, CardContent } from '@/components/ui/card';
import { Crown, Wallet, PiggyBank, TrendingUp, Flame } from 'lucide-react';

interface DashboardPatrimonySectionProps {
  totalPatrimony: number;
  bancaLivre: number;
  totalInReserves: number;
  totalInvestmentEquity: number;
  dayListLength: number;
  summaryPerExpense: number;
  summaryOpExpensePuro: number;
  pastMonthsStats: {
    hasPastData: boolean;
    avgMonthlyTotal: number;
    monthsCount: number;
  };
  hideValues: boolean;
  formatCurrency: (val: any, ignoreHide?: boolean) => string;
  formatCompactValue: (val: number) => string;
  onNavigateReserves: () => void;
  onNavigateInvestments: () => void;
}

export function DashboardPatrimonySection({
  totalPatrimony,
  bancaLivre,
  totalInReserves,
  totalInvestmentEquity,
  dayListLength,
  summaryPerExpense,
  summaryOpExpensePuro,
  pastMonthsStats,
  hideValues,
  formatCurrency,
  formatCompactValue,
  onNavigateReserves,
  onNavigateInvestments,
}: DashboardPatrimonySectionProps) {
  const periodDaysSpan = Math.max(1, dayListLength);
  const fallbackDailyBurn = periodDaysSpan > 0 ? ((summaryPerExpense || 0) + (summaryOpExpensePuro || 0)) / periodDaysSpan : 0;
  const dailyBurnRate =
    pastMonthsStats.hasPastData && pastMonthsStats.avgMonthlyTotal > 0
      ? pastMonthsStats.avgMonthlyTotal / 30
      : fallbackDailyBurn;

  const cashDays = dailyBurnRate > 0.5 ? Math.max(0, Math.floor(bancaLivre / dailyBurnRate)) : null;
  const totalDays = dailyBurnRate > 0.5 ? Math.max(0, Math.floor((bancaLivre + totalInReserves) / dailyBurnRate)) : null;

  const formatAutonomy = (days: number | null) => {
    if (days === null) return 'Sem histórico';
    if (days <= 0) return '0 dias';
    if (days < 60) return `${days} ${days === 1 ? 'dia' : 'dias'}`;
    const months = (days / 30).toFixed(1).replace('.0', '').replace('.', ',');
    return `${months} meses (${days}d)`;
  };

  const statusInfo =
    cashDays === null
      ? { label: 'Aguardando base', tone: 'text-muted-foreground border-border/60 bg-muted/20' }
      : cashDays < 15
        ? { label: 'Crítico (< 15d)', tone: 'text-rose-600 dark:text-rose-400 border-rose-500/30 bg-rose-500/10' }
        : cashDays < 30
          ? { label: 'Atenção (< 30d)', tone: 'text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10' }
          : { label: 'Saudável (≥ 30d)', tone: 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10' };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="border border-border/70 hover:border-amber-500/30 shadow-2xs hover:shadow-sm transition-all duration-200 overflow-hidden relative group rounded-2xl bg-card/95">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/10 transition-all pointer-events-none" />
          <CardContent className="p-4 sm:p-4.5 flex flex-col justify-between h-full space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Patrimônio Total</p>
              <div className="h-8.5 w-8.5 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Crown className="w-4 h-4 text-amber-500" />
              </div>
            </div>
            <div>
              <div className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-500 font-mono tracking-tight truncate">
                {formatCurrency(totalPatrimony)}
              </div>
              <div className="flex items-center gap-1.5 flex-wrap text-[9.5px] text-muted-foreground font-semibold mt-1">
                <span className="truncate">Cx: {formatCompactValue(bancaLivre)}</span>
                <span>•</span>
                <span className="truncate">Res: {formatCompactValue(totalInReserves)}</span>
                <span>•</span>
                <span className="truncate">Inv: {formatCompactValue(totalInvestmentEquity)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/70 hover:border-emerald-500/30 shadow-2xs hover:shadow-sm transition-all duration-200 overflow-hidden relative group rounded-2xl bg-card/95">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-all pointer-events-none" />
          <CardContent className="p-4 sm:p-4.5 flex flex-col justify-between h-full space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Caixa</p>
              <div className="h-8.5 w-8.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Wallet className="w-4 h-4 text-emerald-500" />
              </div>
            </div>
            <div>
              <div className="text-lg sm:text-xl font-black text-foreground font-mono tracking-tight truncate">
                {formatCurrency(bancaLivre)}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-semibold mt-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="truncate">Livre p/ uso</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className="border border-border/70 hover:border-pink-500/30 shadow-2xs hover:shadow-sm transition-all duration-200 overflow-hidden relative group cursor-pointer rounded-2xl bg-card/95 active:scale-[0.98]"
          onClick={onNavigateReserves}
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-pink-500/5 rounded-full blur-2xl group-hover:bg-pink-500/10 transition-all pointer-events-none" />
          <CardContent className="p-4 sm:p-4.5 flex flex-col justify-between h-full space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Total Reservas</p>
              <div className="h-8.5 w-8.5 bg-pink-500/10 border border-pink-500/20 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <PiggyBank className="w-4 h-4 text-pink-500" />
              </div>
            </div>
            <div>
              <div className="text-lg sm:text-xl font-black text-pink-500 font-mono tracking-tight truncate">
                {formatCurrency(totalInReserves)}
              </div>
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-semibold mt-1">
                <span className="h-1.5 w-1.5 rounded-full bg-pink-500 shrink-0" />
                <span className="truncate">Fundos reservados</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          onClick={onNavigateInvestments}
          className="border border-border/70 hover:border-blue-500/40 shadow-2xs hover:shadow-sm transition-all duration-200 overflow-hidden relative group cursor-pointer rounded-2xl bg-card/95 active:scale-[0.98]"
          title="Abrir Carteira de Investimentos"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl group-hover:bg-blue-500/10 transition-all pointer-events-none" />
          <CardContent className="p-4 sm:p-4.5 flex flex-col justify-between h-full space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Investimentos</p>
              <div className="h-8.5 w-8.5 bg-blue-500/10 border border-blue-500/20 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <TrendingUp className="w-4 h-4 text-blue-500" />
              </div>
            </div>
            <div>
              <div className="text-lg sm:text-xl font-black text-blue-500 font-mono tracking-tight truncate">
                {formatCurrency(totalInvestmentEquity)}
              </div>
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-semibold mt-1">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" />
                <span className="truncate">Valor de mercado</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border border-border/70 shadow-2xs rounded-2xl bg-card/95">
        <CardContent className="p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 text-orange-500" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-black text-foreground tracking-tight">
                  Burn Rate &amp; Autonomia do Caixa
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${statusInfo.tone}`}>
                  {statusInfo.label}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
                Se você ficasse sem faturar hoje, no ritmo de consumo de{' '}
                <strong className="font-mono text-foreground tabular-nums">
                  {hideValues ? 'R$ •••' : formatCurrency(dailyBurnRate)}/dia
                </strong>
                {pastMonthsStats.hasPastData ? ` (média de ${pastMonthsStats.monthsCount} meses anteriores)` : ' (período atual)'}.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 shrink-0 border-t md:border-t-0 pt-2.5 md:pt-0 border-border/40">
            <div className="text-left md:text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                Só Caixa Livre
              </span>
              <span
                className={`text-sm sm:text-base font-black font-mono tabular-nums ${
                  cashDays !== null && cashDays < 15
                    ? 'text-rose-500'
                    : cashDays !== null && cashDays < 30
                      ? 'text-amber-500'
                      : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {hideValues ? '•• dias' : formatAutonomy(cashDays)}
              </span>
            </div>
            <div className="text-left md:text-right border-l border-border/50 pl-3 sm:pl-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                Caixa + Reservas
              </span>
              <span className="text-sm sm:text-base font-black font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                {hideValues ? '•• dias' : formatAutonomy(totalDays)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
