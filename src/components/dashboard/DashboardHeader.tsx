import { Button } from '@/components/ui/button';
import {
  Eye,
  EyeOff,
  BarChart,
  LogOut,
  Calendar,
  AlertTriangle,
  CalendarRange,
} from 'lucide-react';
import { format } from 'date-fns';

interface DashboardHeaderProps {
  ignoredAllCount: number;
  showIgnoredInCharts: boolean;
  onToggleIgnored: () => void;
  hideValues: boolean;
  onToggleHideValues: () => void;
  onOpenReport: () => void;
  onLogout: () => void;
  globalPeriod: string;
  onSelectPeriod: (period: string) => void;
  periodLabel: string;
  currentStart: Date;
  currentEnd: Date;
  urgentBillsAlert: {
    overdueCount: number;
    overdueAmount: number;
    dueSoonCount: number;
    dueSoonAmount: number;
    totalCount: number;
  };
  formatCurrency: (val: any, ignoreHide?: boolean) => string;
  onNavigatePending: () => void;
  onNavigatePlanning: () => void;
}

const QUICK_PERIODS = [
  { id: 'today', label: 'Hoje' },
  { id: 'last7Days', label: '7 dias' },
  { id: 'last30Days', label: '30 dias' },
  { id: 'month', label: 'Mês Atual' },
  { id: 'lastMonth', label: 'Mês Passado' },
  { id: 'thisYear', label: 'Ano Corrente' },
];

export function DashboardHeader({
  ignoredAllCount,
  showIgnoredInCharts,
  onToggleIgnored,
  hideValues,
  onToggleHideValues,
  onOpenReport,
  onLogout,
  globalPeriod,
  onSelectPeriod,
  periodLabel,
  currentStart,
  currentEnd,
  urgentBillsAlert,
  formatCurrency,
  onNavigatePending,
  onNavigatePlanning,
}: DashboardHeaderProps) {
  return (
    <>
      <header className="flex flex-col gap-3 border-b border-border/40 pb-4 sm:pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-3xl font-black tracking-tight text-foreground">
              Painel Geral
            </h1>
            <p className="text-muted-foreground text-xs sm:text-sm font-medium mt-0.5">
              Analise seu faturamento, metas financeiras e rentabilidade por quilômetro.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0">
            <div className="flex items-center gap-2">
              {ignoredAllCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onToggleIgnored}
                  className={`rounded-full h-9 px-3 shrink-0 font-bold text-xs active:scale-95 transition-all cursor-pointer ${
                    showIgnoredInCharts
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25'
                      : 'bg-muted/20 border-border/50 hover:bg-muted/40 text-muted-foreground hover:text-foreground'
                  }`}
                  title={showIgnoredInCharts ? 'Ocultar lançamentos/despesas ignorados dos gráficos' : 'Mostrar lançamentos/despesas ignorados nos gráficos'}
                >
                  {showIgnoredInCharts ? <Eye className="w-3.5 h-3.5 mr-1.5" /> : <EyeOff className="w-3.5 h-3.5 mr-1.5" />}
                  <span className="hidden md:inline">{showIgnoredInCharts ? 'Mostrando ignorados' : 'Ignorados'}</span>
                  <span className="ml-1 px-1.5 py-0.2 rounded-full bg-background/80 text-[10px] font-mono font-black border border-border/50">
                    {ignoredAllCount}
                  </span>
                </Button>
              )}
              <Button
                variant="outline"
                size="icon"
                onClick={onToggleHideValues}
                className="rounded-full h-9 w-9 shrink-0 bg-muted/20 border-border/50 hover:bg-muted/40 text-muted-foreground hover:text-foreground active:scale-95 transition-all"
                title={hideValues ? 'Mostrar valores' : 'Ocultar valores'}
              >
                {hideValues ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onOpenReport}
                className="rounded-full h-9 px-3.5 shrink-0 bg-muted/20 border-border/50 hover:bg-muted/40 font-bold text-xs active:scale-95 transition-all"
              >
                <BarChart className="w-3.5 h-3.5 mr-1.5 text-primary" />
                Relatório
              </Button>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onLogout}
              className="rounded-full h-9 px-3 shrink-0 bg-rose-500/10 border-rose-500/30 text-rose-500 hover:bg-rose-500/20 font-bold text-xs active:scale-95 transition-all"
              title="Sair da Conta (Logout Temporário)"
            >
              <LogOut className="w-3.5 h-3.5 mr-1.5" />
              Sair
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1 p-1 bg-muted/30 border border-border/50 rounded-xl overflow-x-auto scrollbar-none max-w-full">
            {QUICK_PERIODS.map((p) => {
              const active = globalPeriod === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPeriod(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-background text-foreground shadow-2xs border border-border/70 font-black'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
            <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>{periodLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {format(currentStart, 'dd/MM')} — {format(currentEnd, 'dd/MM/yyyy')}
            </span>
          </div>
        </div>
      </header>

      {urgentBillsAlert.totalCount > 0 && (
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl border transition-all ${
            urgentBillsAlert.overdueCount > 0
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`p-1.5 rounded-lg shrink-0 ${
                urgentBillsAlert.overdueCount > 0
                  ? 'bg-rose-500/20 text-rose-500'
                  : 'bg-amber-500/20 text-amber-500'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold leading-snug">
              {urgentBillsAlert.overdueCount > 0 && (
                <span>
                  <strong className="font-black">
                    {urgentBillsAlert.overdueCount}{' '}
                    {urgentBillsAlert.overdueCount === 1 ? 'conta vencida' : 'contas vencidas'}
                  </strong>{' '}
                  ({hideValues ? 'R$ •••' : formatCurrency(urgentBillsAlert.overdueAmount)})
                  {urgentBillsAlert.dueSoonCount > 0 ? ' • ' : ''}
                </span>
              )}
              {urgentBillsAlert.dueSoonCount > 0 && (
                <span>
                  <strong className="font-black">
                    {urgentBillsAlert.dueSoonCount}{' '}
                    {urgentBillsAlert.dueSoonCount === 1 ? 'vence até 3 dias' : 'vencem até 3 dias'}
                  </strong>{' '}
                  ({hideValues ? 'R$ •••' : formatCurrency(urgentBillsAlert.dueSoonAmount)})
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onNavigatePending}
              className="h-7 px-2.5 rounded-lg text-[11px] font-bold border border-current/25 bg-background/60 hover:bg-background transition-all cursor-pointer"
            >
              Ver pendentes
            </button>
            <button
              type="button"
              onClick={onNavigatePlanning}
              className="h-7 px-2.5 rounded-lg text-[11px] font-bold bg-primary text-primary-foreground hover:opacity-90 transition-all cursor-pointer inline-flex items-center gap-1"
            >
              <CalendarRange className="w-3 h-3" />
              Calendário
            </button>
          </div>
        </div>
      )}
    </>
  );
}
