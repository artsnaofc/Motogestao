import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Eye,
  EyeOff,
  RotateCw,
  Percent,
  Settings,
  TrendingUp,
  TrendingDown,
  Pizza,
  Package,
  Layers,
  SlidersHorizontal,
  Wrench,
  User,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
  LabelList,
} from 'recharts';
import { BudgetOverviewPanel, CategoryBudgetBars } from '../BudgetProgressComponents';
import { WeekdayPerformanceCard } from './WeekdayPerformanceCard';
import { getCategoryMeta } from './dashboardUtils';
import { getCategoryBudgetStatuses } from '../../lib/budgetUtils';
import { ExpenseBudgetsMap } from '../../lib/planningStorage';

interface DashboardChartsGridProps {
  // Monthly trend props
  monthlyTrendPeriod: '6m' | '12m' | 'all';
  onSetMonthlyTrendPeriod: (p: '6m' | '12m' | 'all') => void;
  monthlyTrend: any[];
  // Daily/Weekly trend props
  dailyTrendData: any[];
  chartDataResult: { scaleLabel: string };
  visibleLines: Record<string, boolean>;
  onToggleVisibleLine: (o: any) => void;
  // Margins trend props
  marginsTrendData: any[];
  onOpenMarginConfig: () => void;
  // KM comparison
  kmComparisonData: any[];
  // Gains vs Expenses
  availableGainsExpensesScales: ('daily' | 'weekly' | 'monthly')[];
  activeGainsExpensesScale: 'daily' | 'weekly' | 'monthly';
  onSetGainsExpensesScale: (s: 'daily' | 'weekly' | 'monthly') => void;
  weeklyGainsExpensesData: any[];
  // Weekday
  pizzariaOrFreteTab: 'pizzaria' | 'frete';
  onSetPizzariaOrFreteTab: (t: 'pizzaria' | 'frete') => void;
  weekdayData: any[];
  totalWeeklyPizzaria: number;
  totalWeeklyFrete: number;
  totalWeeklyGanhos: number;
  totalWeeklyGastos: number;
  // Charts & Breakdown
  chartTransactionsAdjusted: any[];
  incomeData: any[];
  expensesData: any[];
  incomeByCategory: Record<string, number>;
  pastIncomeByCategory: Record<string, number>;
  ignoredIncomeByCategory?: Record<string, number>;
  expensesByCategory: Record<string, number>;
  pastExpensesByCategory: Record<string, number>;
  ignoredExpensesByCategory?: Record<string, number>;
  isPersonalOpCategory: (cat: string) => boolean;
  expenseBudgets: ExpenseBudgetsMap;
  expenseWindowTotals: any;
  onOpenBudgetModal: (focusCat: string | null) => void;
  // Shared
  globalPeriod: string;
  periodLabel: string;
  onCyclePeriod: (e?: React.MouseEvent) => void;
  ignoredSummary: any;
  showIgnoredInCharts: boolean;
  onToggleShowIgnored: () => void;
  settings: any;
  hideValues: boolean;
  formatCurrency: (val: any, ignoreHide?: boolean) => string;
  onNavigate: (path: string) => void;
}

export function DashboardMonthlyTrendCard({
  monthlyTrendPeriod,
  onSetMonthlyTrendPeriod,
  monthlyTrend,
  ignoredSummary,
  showIgnoredInCharts,
  onToggleShowIgnored,
  formatCurrency,
}: Pick<
  DashboardChartsGridProps,
  | 'monthlyTrendPeriod'
  | 'onSetMonthlyTrendPeriod'
  | 'monthlyTrend'
  | 'ignoredSummary'
  | 'showIgnoredInCharts'
  | 'onToggleShowIgnored'
  | 'formatCurrency'
>) {
  const [monthlyViewMode, setMonthlyViewMode] = useState<'auto' | 'compare' | 'ignored_only'>('auto');

  const trendSummary = useMemo(() => {
    return monthlyTrend.reduce(
      (acc, m) => {
        acc.fatNormal += Number(m.faturamentoNormal || 0);
        acc.fatIgn += Number(m.faturamentoIgnorado || 0);
        acc.fatTotal += Number(m.faturamentoTotal || 0);
        acc.despNormal += Number(m.despesasNormal || 0);
        acc.despIgn += Number(m.despesasIgnoradas || 0);
        acc.despTotal += Number(m.despesasTotal || 0);
        acc.lucNormal += Number(m.lucroNormal || 0);
        acc.lucIgn += Number(m.lucroIgnorado || 0);
        acc.lucTotal += Number(m.lucroTotal || 0);
        acc.ignCount += Number(m.ignoredCount || 0);
        return acc;
      },
      {
        fatNormal: 0,
        fatIgn: 0,
        fatTotal: 0,
        despNormal: 0,
        despIgn: 0,
        despTotal: 0,
        lucNormal: 0,
        lucIgn: 0,
        lucTotal: 0,
        ignCount: 0,
      }
    );
  }, [monthlyTrend]);

  const hasIgnoredInMonths =
    trendSummary.ignCount > 0 || trendSummary.fatIgn > 0 || trendSummary.despIgn > 0;
  const effectiveMode = !hasIgnoredInMonths ? 'auto' : monthlyViewMode;
  const isCompareVisual = effectiveMode === 'compare' || (effectiveMode === 'auto' && showIgnoredInCharts && hasIgnoredInMonths);

  const renderMonthlyDot = (color: string) => (props: any) => {
    const { cx, cy, payload, index } = props;
    if (cx == null || cy == null) return <g key={`dot-empty-${index}`} />;
    const hasIgn = (payload?.ignoredCount || 0) > 0 || (payload?.faturamentoIgnorado || 0) > 0 || (payload?.despesasIgnoradas || 0) > 0;
    return (
      <g key={`dot-${color}-${index}`}>
        {hasIgn && (
          <circle cx={cx} cy={cy} r={6.5} fill="none" stroke="#f59e0b" strokeWidth={1.75} opacity={0.9} />
        )}
        <circle cx={cx} cy={cy} r={4} stroke={color} strokeWidth={2} fill="#18181b" />
      </g>
    );
  };

  return (
    <Card className="border border-border/80 shadow-xs rounded-2xl overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
              Evolução Mensal
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              {monthlyTrendPeriod === '6m'
                ? 'Faturamento bruto, gasto total e lucro líquido nos últimos 6 meses.'
                : monthlyTrendPeriod === '12m'
                  ? 'Faturamento bruto, gasto total e lucro líquido nos últimos 12 meses.'
                  : 'Histórico completo de faturamento bruto, gasto total e lucro líquido (incluindo Março e Abril).'}
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {hasIgnoredInMonths && (
              <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border/60 shrink-0">
                {(
                  [
                    { id: 'auto', label: showIgnoredInCharts ? 'Total + Base' : 'Padrão' },
                    { id: 'compare', label: 'Comparar Total' },
                    { id: 'ignored_only', label: 'Só Ignorados' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setMonthlyViewMode(mode.id)}
                    className={`px-2 py-1 text-[10.5px] font-extrabold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      effectiveMode === mode.id
                        ? mode.id === 'ignored_only'
                          ? 'bg-amber-500 text-zinc-950 shadow-xs'
                          : 'bg-background text-foreground shadow-xs ring-1 ring-border/50'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            )}

            {ignoredSummary.allCount > 0 && (
              <button
                type="button"
                onClick={onToggleShowIgnored}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                  showIgnoredInCharts
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25'
                    : 'bg-muted/40 border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/70'
                }`}
                title={showIgnoredInCharts ? 'Ocultar lançamentos/despesas ignorados deste gráfico' : 'Incluir lançamentos/despesas ignorados neste gráfico'}
              >
                {showIgnoredInCharts ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{showIgnoredInCharts ? `Com ignorados (${ignoredSummary.allCount})` : `Ignorados (${ignoredSummary.allCount})`}</span>
              </button>
            )}

            <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border/60 shrink-0">
              {(['6m', '12m', 'all'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSetMonthlyTrendPeriod(p)}
                  className={`px-2.5 py-1 text-[11px] font-black rounded-lg transition-all cursor-pointer ${
                    monthlyTrendPeriod === p ? 'bg-background text-foreground shadow-xs ring-1 ring-border/50' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {p === '6m' ? '6 Meses' : p === '12m' ? '12 Meses' : 'Desde o Início'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {hasIgnoredInMonths && (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2.5 border-t border-border/50 text-[11px]">
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-muted/25 border border-border/40">
              <span className="font-bold text-muted-foreground">Normal (Nos Gráficos)</span>
              <span className="font-mono tabular-nums font-extrabold text-foreground">
                {formatCurrency(trendSummary.fatNormal)} · -{formatCurrency(trendSummary.despNormal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25">
              <span className="font-bold text-amber-600 dark:text-amber-400">
                Ignorado ({trendSummary.ignCount})
              </span>
              <span className="font-mono tabular-nums font-extrabold text-amber-600 dark:text-amber-400">
                +{formatCurrency(trendSummary.fatIgn)} · -{formatCurrency(trendSummary.despIgn)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
              <span className="font-bold text-emerald-600 dark:text-emerald-400">Total Geral (c/ Ign.)</span>
              <span className="font-mono tabular-nums font-extrabold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(trendSummary.fatTotal)} · -{formatCurrency(trendSummary.despTotal)}
              </span>
            </div>
          </div>
        )}
      </CardHeader>
      <CardContent className="h-[360px] w-full pt-3">
        <ResponsiveContainer width="100%" height={340}>
          <ComposedChart data={monthlyTrend} margin={{ top: 15, right: 15, left: -15, bottom: 15 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
            <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} tickFormatter={(val) => `R$ ${Math.round(val).toLocaleString('pt-BR')}`} />
            <RechartsTooltip
              cursor={{ stroke: '#3f3f46', strokeWidth: 1 }}
              content={({ active, payload, label }) => {
                if (!active || !payload || !payload.length) return null;
                const d = payload[0].payload;
                const hasMonthIgnored =
                  (d.ignoredCount || 0) > 0 || (d.faturamentoIgnorado || 0) > 0 || (d.despesasIgnoradas || 0) > 0;

                return (
                  <div className="bg-zinc-950 border border-zinc-800/90 p-3.5 rounded-2xl shadow-2xl space-y-2.5 min-w-[265px] max-w-[330px]">
                    <div className="flex items-center justify-between gap-3 border-b border-zinc-800/80 pb-1.5">
                      <p className="text-xs font-black text-zinc-100">{d.fullMonth || label}</p>
                      {hasMonthIgnored && (
                        <span className="text-[10px] font-bold text-amber-400 tabular-nums">
                          {d.ignoredCount} ignorado{d.ignoredCount === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>

                    {!hasMonthIgnored ? (
                      <div className="space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-emerald-400 font-bold">Faturamento Bruto</span>
                          <span className="font-mono tabular-nums font-black text-zinc-100">{formatCurrency(d.faturamentoTotal)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-rose-400 font-bold">Gasto Total</span>
                          <span className="font-mono tabular-nums font-black text-zinc-100">{formatCurrency(d.despesasTotal)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-6 pt-1 border-t border-zinc-800/70">
                          <span className="text-cyan-400 font-bold">Lucro Líquido</span>
                          <span className="font-mono tabular-nums font-black text-cyan-300">{formatCurrency(d.lucroTotal)}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 text-[10.5px]">
                        <div className="grid grid-cols-4 gap-2 text-[9.5px] font-extrabold uppercase tracking-wider text-zinc-500">
                          <span>Métrica</span>
                          <span className="text-right">Normal</span>
                          <span className="text-right text-amber-400">Ignorado</span>
                          <span className="text-right text-zinc-200">Total</span>
                        </div>

                        <div className="grid grid-cols-4 gap-2 items-center font-mono tabular-nums">
                          <span className="font-sans font-bold text-emerald-400">Ganhos</span>
                          <span className="text-right text-zinc-300">{formatCurrency(d.faturamentoNormal)}</span>
                          <span className="text-right text-amber-400 font-bold">+{formatCurrency(d.faturamentoIgnorado)}</span>
                          <span className="text-right text-emerald-300 font-black">{formatCurrency(d.faturamentoTotal)}</span>
                        </div>

                        <div className="grid grid-cols-4 gap-2 items-center font-mono tabular-nums">
                          <span className="font-sans font-bold text-rose-400">Gastos</span>
                          <span className="text-right text-zinc-300">{formatCurrency(d.despesasNormal)}</span>
                          <span className="text-right text-amber-400 font-bold">+{formatCurrency(d.despesasIgnoradas)}</span>
                          <span className="text-right text-rose-300 font-black">{formatCurrency(d.despesasTotal)}</span>
                        </div>

                        <div className="grid grid-cols-4 gap-2 items-center font-mono tabular-nums pt-1.5 border-t border-zinc-800/80">
                          <span className="font-sans font-bold text-cyan-400">Lucro</span>
                          <span className="text-right text-zinc-300">{formatCurrency(d.lucroNormal)}</span>
                          <span className={`text-right font-bold ${d.lucroIgnorado >= 0 ? 'text-amber-400' : 'text-orange-400'}`}>
                            {d.lucroIgnorado >= 0 ? '+' : ''}{formatCurrency(d.lucroIgnorado)}
                          </span>
                          <span className="text-right text-cyan-300 font-black">{formatCurrency(d.lucroTotal)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }}
            />
            <Legend iconSize={8} iconType="circle" verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: 11, paddingTop: 10, fontWeight: 'bold' }} />

            {effectiveMode === 'ignored_only' ? (
              <>
                <Bar dataKey="faturamentoIgnorado" name="Ganhos Ignorados" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="despesasIgnoradas" name="Gastos Ignorados" fill="#fb923c" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Line type="monotone" dataKey="lucroIgnorado" name="Resultado dos Ignorados" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 4, stroke: '#06b6d4', strokeWidth: 2, fill: '#18181b' }} />
              </>
            ) : isCompareVisual ? (
              <>
                <Bar dataKey="faturamentoIgnorado" name="Ganhos Ignorados" fill="#f59e0b" opacity={0.45} radius={[3, 3, 0, 0]} maxBarSize={14} />
                <Bar dataKey="despesasIgnoradas" name="Gastos Ignorados" fill="#fb923c" opacity={0.45} radius={[3, 3, 0, 0]} maxBarSize={14} />
                <Line type="monotone" dataKey="faturamentoNormal" name="Faturamento (Normal)" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3.5, stroke: '#10b981', strokeWidth: 2, fill: '#18181b' }} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="faturamentoTotal" name="Faturamento Total (c/ Ign.)" stroke="#34d399" strokeWidth={2.5} strokeDasharray="5 4" dot={renderMonthlyDot('#34d399')} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="despesasNormal" name="Gasto (Normal)" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 3.5, stroke: '#ef4444', strokeWidth: 2, fill: '#18181b' }} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="despesasTotal" name="Gasto Total (c/ Ign.)" stroke="#fb7185" strokeWidth={2.5} strokeDasharray="5 4" dot={renderMonthlyDot('#fb7185')} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="lucroTotal" name="Lucro Total (c/ Ign.)" stroke="#06b6d4" strokeWidth={2.5} dot={renderMonthlyDot('#06b6d4')} activeDot={{ r: 6 }} />
              </>
            ) : (
              <>
                <Line type="monotone" dataKey="faturamento" name="Faturamento Bruto" stroke="#10b981" strokeWidth={3} dot={renderMonthlyDot('#10b981')} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="despesas" name="Gasto Total" stroke="#ef4444" strokeWidth={3} dot={renderMonthlyDot('#ef4444')} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="lucroPatrimonio" name="Lucro Líquido" stroke="#06b6d4" strokeWidth={3} dot={renderMonthlyDot('#06b6d4')} activeDot={{ r: 6 }} />
              </>
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function DashboardAnalyticsChartsSection({
  dailyTrendData,
  chartDataResult,
  visibleLines,
  onToggleVisibleLine,
  marginsTrendData,
  onOpenMarginConfig,
  kmComparisonData,
  ignoredSummary,
  showIgnoredInCharts,
  onToggleShowIgnored,
  periodLabel,
  onCyclePeriod,
  hideValues,
  formatCurrency,
}: Pick<
  DashboardChartsGridProps,
  | 'dailyTrendData'
  | 'chartDataResult'
  | 'visibleLines'
  | 'onToggleVisibleLine'
  | 'marginsTrendData'
  | 'onOpenMarginConfig'
  | 'kmComparisonData'
  | 'ignoredSummary'
  | 'showIgnoredInCharts'
  | 'onToggleShowIgnored'
  | 'periodLabel'
  | 'onCyclePeriod'
  | 'hideValues'
  | 'formatCurrency'
>) {
  const formatLegendText = (value: string, entry: any) => {
    const dataKey = entry.dataKey;
    const isActive = visibleLines[dataKey || ''] !== false;
    return (
      <span style={{ color: isActive ? '#f4f4f5' : '#71717a', opacity: isActive ? 1 : 0.4, paddingRight: 8 }} className="select-none inline-flex items-center">
        {value}
      </span>
    );
  };

  return (
    <>
      {/* Daily/Weekly Trend */}
      <Card className="border border-border/80 shadow-xs rounded-2xl overflow-hidden">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-violet-500 shrink-0" />
              <CardTitle className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
                Evolução {chartDataResult.scaleLabel === 'Semanal' ? 'Semanal' : 'Diária'}
              </CardTitle>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(ignoredSummary.periodCount > 0 || (showIgnoredInCharts && ignoredSummary.allCount > 0)) && (
                <button
                  type="button"
                  onClick={onToggleShowIgnored}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer ${
                    showIgnoredInCharts
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25'
                      : 'bg-muted/40 border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/70'
                  }`}
                  title={showIgnoredInCharts ? 'Ocultar lançamentos/despesas ignorados deste gráfico' : 'Mostrar lançamentos/despesas ignorados neste gráfico'}
                >
                  {showIgnoredInCharts ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  <span>
                    {showIgnoredInCharts
                      ? `Com ignorados (${ignoredSummary.periodCount || ignoredSummary.allCount})`
                      : `Mostrar ignorados (${ignoredSummary.periodCount})`}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onCyclePeriod}
                title="Clique para alternar período (30 dias ➔ 90 dias ➔ Este Ano)"
                className="group inline-flex items-center gap-1.5 px-3 py-1 bg-violet-400/10 hover:bg-violet-400/20 border border-violet-400/30 hover:border-violet-400/60 text-violet-400 text-[10px] sm:text-xs font-black rounded-full transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95 select-none"
              >
                <span>{periodLabel} • {chartDataResult.scaleLabel}</span>
                <RotateCw className="w-2.5 h-2.5 opacity-70 group-hover:rotate-180 transition-transform duration-500" />
              </button>
            </div>
          </div>
          <CardDescription className="text-xs">Métricas de Faturamento, Despesas e Lucro Líquido. Clique no nome da linha na legenda para ativar ou desativar.</CardDescription>
        </CardHeader>
        <CardContent className="h-[360px] w-full pt-4">
          <ResponsiveContainer width="100%" height={340}>
            <LineChart data={dailyTrendData} margin={{ top: 15, right: 15, left: -15, bottom: 15 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} tickFormatter={(val) => `R$ ${Math.round(val).toLocaleString('pt-BR')}`} />
              <RechartsTooltip
                cursor={{ stroke: '#27272a', strokeWidth: 1 }}
                content={({ active, payload, label }) => {
                  if (!active || !payload || !payload.length) return null;
                  const data = payload[0].payload;
                  const hasAtual = visibleLines.Faturamento || visibleLines.DespesasTotais || visibleLines.DespesasOperacionais || visibleLines.DespesasPessoais || visibleLines.LucroPatrimonio || visibleLines.LucroLiquido;
                  const hasAnterior =
                    (visibleLines.Faturamento && visibleLines.FaturamentoAnt) ||
                    (visibleLines.DespesasTotais && visibleLines.DespesasTotaisAnt) ||
                    (visibleLines.DespesasOperacionais && visibleLines.DespesasOperacionaisAnt) ||
                    (visibleLines.DespesasPessoais && visibleLines.DespesasPessoaisAnt) ||
                    (visibleLines.LucroPatrimonio && visibleLines.LucroPatrimonioAnt) ||
                    (visibleLines.LucroLiquido && visibleLines.LucroLiquidoAnt);

                  return (
                    <div className="bg-zinc-950 border border-zinc-800/80 p-3.5 rounded-2xl shadow-xl space-y-2.5 min-w-[240px]">
                      <p className="text-[11px] font-black text-zinc-100 tracking-wide uppercase">
                        {chartDataResult.scaleLabel === 'Semanal' ? `Semana: ${label}` : `Dia: ${label}`}
                      </p>
                      {hasAtual && (
                        <div className="space-y-1">
                          <p className="text-[10px] font-black text-zinc-400 uppercase tracking-wide">Período Atual</p>
                          <div className="pl-2 border-l border-zinc-800 space-y-1">
                            {visibleLines.Faturamento && <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-400">Faturamento:</span><span className="font-mono tabular-nums text-emerald-400 font-bold">{hideValues ? 'R$ •••••' : formatCurrency(data.Faturamento)}</span></p>}
                            {visibleLines.DespesasTotais && <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-400">Despesas Totais:</span><span className="font-mono tabular-nums text-rose-400 font-bold">{hideValues ? 'R$ •••••' : formatCurrency(data.DespesasTotais)}</span></p>}
                            {visibleLines.DespesasOperacionais && <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-400">Despesas Op.:</span><span className="font-mono tabular-nums text-amber-400 font-bold">{hideValues ? 'R$ •••••' : formatCurrency(data.DespesasOperacionais)}</span></p>}
                            {visibleLines.DespesasPessoais && <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-400">Despesas Pess.:</span><span className="font-mono tabular-nums text-purple-400 font-bold">{hideValues ? 'R$ •••••' : formatCurrency(data.DespesasPessoais)}</span></p>}
                            {visibleLines.LucroPatrimonio && <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-400">Lucro Líquido:</span><span className="font-mono tabular-nums text-cyan-400 font-bold">{hideValues ? 'R$ •••••' : formatCurrency(data.LucroPatrimonio)}</span></p>}
                            {visibleLines.LucroLiquido && <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-400">Lucro do Caixa:</span><span className="font-mono tabular-nums text-blue-400 font-bold">{hideValues ? 'R$ •••••' : formatCurrency(data.LucroLiquido)}</span></p>}
                          </div>
                        </div>
                      )}
                      {((data.FaturamentoIgnorado || 0) > 0 || (data.DespesasTotaisIgnoradas || 0) > 0) && (
                        <div className="space-y-1 pt-1 border-t border-zinc-800/80">
                          <p className="text-[10px] font-black text-amber-400 uppercase tracking-wide">
                            Detalhe Ignorados (Acumulado · {data.ignoredCountCum || 0})
                          </p>
                          <div className="space-y-0.5 text-[10px] font-mono tabular-nums">
                            <p className="flex items-center justify-between gap-4">
                              <span className="font-sans text-zinc-400 font-semibold">Ganhos (Norm. / Ign. / Total):</span>
                              <span className="text-emerald-300 font-bold">
                                {formatCurrency(data.FaturamentoNormal)} / <span className="text-amber-400">+{formatCurrency(data.FaturamentoIgnorado)}</span> / {formatCurrency(data.FaturamentoTotal)}
                              </span>
                            </p>
                            <p className="flex items-center justify-between gap-4">
                              <span className="font-sans text-zinc-400 font-semibold">Gastos (Norm. / Ign. / Total):</span>
                              <span className="text-rose-300 font-bold">
                                {formatCurrency(data.DespesasTotaisNormal)} / <span className="text-amber-400">+{formatCurrency(data.DespesasTotaisIgnoradas)}</span> / {formatCurrency(data.DespesasTotaisTotal)}
                              </span>
                            </p>
                            <p className="flex items-center justify-between gap-4">
                              <span className="font-sans text-zinc-400 font-semibold">Lucro Total (c/ Ign.):</span>
                              <span className="text-cyan-300 font-black">{formatCurrency(data.LucroPatrimonioTotal)}</span>
                            </p>
                          </div>
                        </div>
                      )}
                      {hasAnterior && (
                        <div className="space-y-1">
                          <p className="text-[10px] font-black text-zinc-500 uppercase tracking-wide">Período Anterior</p>
                          <div className="pl-2 border-l border-zinc-900 space-y-1">
                            {visibleLines.Faturamento && visibleLines.FaturamentoAnt && <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-500">Faturamento:</span><span className="font-mono text-emerald-500/60 font-bold">{hideValues ? 'R$ •••••' : formatCurrency(data.FaturamentoAnt)}</span></p>}
                            {visibleLines.DespesasTotais && visibleLines.DespesasTotaisAnt && <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-500">Despesas Totais:</span><span className="font-mono text-rose-500/60 font-bold">{hideValues ? 'R$ •••••' : formatCurrency(data.DespesasTotaisAnt)}</span></p>}
                            {visibleLines.DespesasOperacionais && visibleLines.DespesasOperacionaisAnt && <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-500">Despesas Op.:</span><span className="font-mono text-amber-500/60 font-bold">{hideValues ? 'R$ •••••' : formatCurrency(data.DespesasOperacionaisAnt)}</span></p>}
                            {visibleLines.DespesasPessoais && visibleLines.DespesasPessoaisAnt && <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-500">Despesas Pess.:</span><span className="font-mono text-purple-500/60 font-bold">{hideValues ? 'R$ •••••' : formatCurrency(data.DespesasPessoaisAnt)}</span></p>}
                            {visibleLines.LucroPatrimonio && visibleLines.LucroPatrimonioAnt && <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-500">Lucro Líquido:</span><span className="font-mono text-cyan-500/60 font-bold">{hideValues ? 'R$ •••••' : formatCurrency(data.LucroPatrimonioAnt)}</span></p>}
                            {visibleLines.LucroLiquido && visibleLines.LucroLiquidoAnt && <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-500">Lucro do Caixa:</span><span className="font-mono text-blue-500/60 font-bold">{hideValues ? 'R$ •••••' : formatCurrency(data.LucroLiquidoAnt)}</span></p>}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }}
              />
              <Legend
                iconType="circle"
                onClick={onToggleVisibleLine}
                formatter={formatLegendText}
                align="center"
                verticalAlign="bottom"
                height={36}
                wrapperStyle={{ fontSize: 11, fontWeight: '600', paddingTop: 8, cursor: 'pointer', display: 'flex', justifyContent: 'center', flexWrap: 'wrap' }}
              />
              <Line type="monotone" name="Faturamento" dataKey="Faturamento" stroke="#10b981" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} hide={!visibleLines.Faturamento} />
              {showIgnoredInCharts && ignoredSummary.periodCount > 0 && (
                <Line type="monotone" name="Faturamento (Base s/ Ign.)" dataKey="FaturamentoNormal" stroke="#34d399" strokeWidth={1.8} strokeDasharray="4 4" dot={false} hide={!visibleLines.Faturamento} />
              )}
              <Line type="monotone" name="Faturamento (Ant)" dataKey="FaturamentoAnt" legendType="none" stroke="#10b981" strokeWidth={2} opacity={0.3} strokeDasharray="5 5" dot={false} activeDot={{ r: 4 }} hide={!visibleLines.Faturamento || !visibleLines.FaturamentoAnt} />
              <Line type="monotone" name="Despesas Totais" dataKey="DespesasTotais" stroke="#ef4444" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} hide={!visibleLines.DespesasTotais} />
              {showIgnoredInCharts && ignoredSummary.periodCount > 0 && (
                <Line type="monotone" name="Despesas (Base s/ Ign.)" dataKey="DespesasTotaisNormal" stroke="#fb7185" strokeWidth={1.8} strokeDasharray="4 4" dot={false} hide={!visibleLines.DespesasTotais} />
              )}
              <Line type="monotone" name="Despesas Totais (Ant)" dataKey="DespesasTotaisAnt" legendType="none" stroke="#ef4444" strokeWidth={2} opacity={0.3} strokeDasharray="5 5" dot={false} activeDot={{ r: 4 }} hide={!visibleLines.DespesasTotais || !visibleLines.DespesasTotaisAnt} />
              <Line type="monotone" name="Despesas Operacionais" dataKey="DespesasOperacionais" stroke="#f59e0b" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} hide={!visibleLines.DespesasOperacionais} />
              <Line type="monotone" name="Despesas Op. (Ant)" dataKey="DespesasOperacionaisAnt" legendType="none" stroke="#f59e0b" strokeWidth={2} opacity={0.3} strokeDasharray="5 5" dot={false} activeDot={{ r: 4 }} hide={!visibleLines.DespesasOperacionais || !visibleLines.DespesasOperacionaisAnt} />
              <Line type="monotone" name="Despesas Pessoais" dataKey="DespesasPessoais" stroke="#a855f7" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} hide={!visibleLines.DespesasPessoais} />
              <Line type="monotone" name="Despesas Pess. (Ant)" dataKey="DespesasPessoaisAnt" legendType="none" stroke="#a855f7" strokeWidth={2} opacity={0.3} strokeDasharray="5 5" dot={false} activeDot={{ r: 4 }} hide={!visibleLines.DespesasPessoais || !visibleLines.DespesasPessoaisAnt} />
              <Line type="monotone" name="Lucro Líquido" dataKey="LucroPatrimonio" stroke="#06b6d4" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} hide={!visibleLines.LucroPatrimonio} />
              <Line type="monotone" name="Lucro Líquido (Ant)" dataKey="LucroPatrimonioAnt" legendType="none" stroke="#06b6d4" strokeWidth={2} opacity={0.3} strokeDasharray="5 5" dot={false} activeDot={{ r: 4 }} hide={!visibleLines.LucroPatrimonio || !visibleLines.LucroPatrimonioAnt} />
              <Line type="monotone" name="Lucro do Caixa" dataKey="LucroLiquido" stroke="#3b82f6" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} hide={!visibleLines.LucroLiquido} />
              <Line type="monotone" name="Lucro do Caixa (Ant)" dataKey="LucroLiquidoAnt" legendType="none" stroke="#3b82f6" strokeWidth={2} opacity={0.3} strokeDasharray="5 5" dot={false} activeDot={{ r: 4 }} hide={!visibleLines.LucroLiquido || !visibleLines.LucroLiquidoAnt} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Margins & Lifestyle Creep */}
      <Card className="border border-border/80 shadow-xs bg-card rounded-2xl overflow-hidden">
        <CardHeader className="p-4 pb-2 border-b border-border/40">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-500/10 text-indigo-500 rounded-xl">
                <Percent className="w-4 h-4" />
              </div>
              <div>
                <CardTitle className="text-xs sm:text-sm font-black text-foreground uppercase tracking-wider">
                  Análise de Margens &amp; Eficiência
                </CardTitle>
                <CardDescription className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 font-semibold">
                  Métricas de desempenho operacional, pessoal e lucratividade sobre o faturamento do período.
                </CardDescription>
              </div>
            </div>
            <Button variant="outline" size="icon" className="h-8 w-8 rounded-xl shrink-0 border-border/40 hover:bg-muted" onClick={onOpenMarginConfig} title="Configurar Metas de Margem">
              <Settings className="w-4 h-4 text-muted-foreground" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />
                  Histórico &amp; Evolução das Margens
                </h3>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  Monitore o comportamento das suas margens ao longo do tempo. Quedas graduais ou persistentes na Margem Pessoal com faturamento estável ou crescente sinalizam <strong>Inflação do Estilo de Vida (Lifestyle Creep)</strong>.
                </p>
              </div>

              <div className="flex items-center gap-3.5 flex-wrap text-[10px] font-bold">
                <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-sky-400" /><span className="text-muted-foreground">M. Operacional</span></div>
                <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /><span className="text-muted-foreground">M. Pessoal</span></div>
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30"><span className="w-3 h-3 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]" /><span className="text-emerald-400 font-black">M. Líquida (Destaque)</span></div>
              </div>
            </div>

            {marginsTrendData.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center border border-dashed border-border/40 rounded-2xl text-xs text-muted-foreground italic font-semibold bg-muted/5">
                Dados insuficientes para renderizar o gráfico histórico neste período.
              </div>
            ) : (
              <div className="h-[220px] w-full pt-2">
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={marginsTrendData} margin={{ top: 15, right: 15, left: -25, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#71717a', fontWeight: 'bold' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#71717a', fontWeight: 'bold' }} tickFormatter={(val) => `${val}%`} domain={['auto', 'auto']} />
                    <RechartsTooltip
                      cursor={{ stroke: '#27272a', strokeWidth: 1 }}
                      content={({ active, payload, label }) => {
                        if (!active || !payload || !payload.length) return null;
                        const data = payload[0].payload;
                        return (
                          <div className="bg-zinc-950 border border-zinc-800/80 p-3.5 rounded-2xl shadow-xl space-y-2 min-w-[210px]">
                            <p className="text-[11px] font-black text-zinc-100 tracking-wide uppercase">{label}</p>
                            <div className="space-y-1.5">
                              <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-400">Faturamento:</span><span className="font-mono text-zinc-100">{hideValues ? 'R$ •••••' : formatCurrency(data.income)}</span></p>
                              <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-400">Gasto Pessoal:</span><span className="font-mono text-zinc-100">{hideValues ? 'R$ •••••' : formatCurrency(data.personalExp)}</span></p>
                              <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-zinc-400">Gasto Operacional:</span><span className="font-mono text-zinc-100">{hideValues ? 'R$ •••••' : formatCurrency(data.opExpPuro)}</span></p>
                              <div className="border-t border-zinc-800/80 my-2" />
                              <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-sky-400">M. Operacional:</span><span className="font-mono text-sky-300 font-extrabold">{data.opMargin.toFixed(1)}%</span></p>
                              <p className="text-[10px] font-bold flex items-center justify-between gap-6"><span className="text-amber-400">M. Pessoal:</span><span className="font-mono text-amber-300 font-extrabold">{data.perMargin.toFixed(1)}%</span></p>
                              <p className="text-[10px] font-black flex items-center justify-between gap-6 bg-emerald-500/10 p-1.5 rounded-lg border border-emerald-500/20"><span className="text-emerald-400 font-extrabold">★ M. Líquida:</span><span className="font-mono text-emerald-300 font-black text-xs">{data.totalMargin.toFixed(1)}%</span></p>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Line type="monotone" dataKey="opMargin" name="opMargin" stroke="#38bdf8" strokeWidth={2} dot={{ r: 3, strokeWidth: 1.5, stroke: '#38bdf8', fill: '#09090b' }} activeDot={{ r: 5 }} />
                    <Line type="monotone" dataKey="perMargin" name="perMargin" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3, strokeWidth: 1.5, stroke: '#f59e0b', fill: '#09090b' }} activeDot={{ r: 5 }} />
                    <Line type="monotone" dataKey="totalMargin" name="totalMargin" stroke="#10b981" strokeWidth={3.5} dot={{ r: 4, strokeWidth: 2, stroke: '#10b981', fill: '#10b981' }} activeDot={{ r: 7, stroke: '#ffffff', strokeWidth: 2, fill: '#10b981' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* KM Evolution */}
      <Card className="border border-border/80 shadow-xs rounded-2xl overflow-hidden">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-cyan-500 shrink-0" />
              <CardTitle className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
                Evolução de Quilometragem
              </CardTitle>
            </div>
            <button
              type="button"
              onClick={onCyclePeriod}
              title="Clique para alternar período (30 dias ➔ 90 dias ➔ Este Ano)"
              className="group inline-flex items-center gap-1.5 px-3 py-1 bg-cyan-400/10 hover:bg-cyan-400/20 border border-cyan-400/30 hover:border-cyan-400/60 text-cyan-400 text-[10px] sm:text-xs font-black rounded-full transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95 select-none"
            >
              <span>{periodLabel}</span>
              <RotateCw className="w-2.5 h-2.5 opacity-70 group-hover:rotate-180 transition-transform duration-500" />
            </button>
          </div>
          <CardDescription className="text-xs">Quilometragem (km) rodada no período atual comparado ao período anterior.</CardDescription>
        </CardHeader>
        <CardContent className="h-[360px] w-full pt-4">
          <ResponsiveContainer width="100%" height={340}>
            <LineChart data={kmComparisonData} margin={{ top: 15, right: 15, left: -20, bottom: 15 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} tickFormatter={(val) => `${val}km`} />
              <RechartsTooltip
                contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px' }}
                labelStyle={{ fontWeight: 'bold', fontSize: 12, color: '#f4f4f5' }}
                itemStyle={{ fontSize: 12, fontWeight: 'medium' }}
                formatter={(value: any, name: any) => [`${Number(value).toFixed(1)} km`, name === 'Período Atual' || name === 'Atual' ? 'Período Atual' : 'Período Anterior']}
              />
              <Legend iconSize={8} iconType="circle" verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: 11, paddingTop: 10, fontWeight: 'bold' }} />
              <Line type="monotone" dataKey="Anterior" name="Período Anterior" stroke="#06b6d4" strokeWidth={2} opacity={0.3} dot={false} activeDot={{ r: 4 }} />
              <Line type="monotone" dataKey="Atual" name="Período Atual" stroke="#06b6d4" strokeWidth={3} dot={{ r: 4, stroke: '#06b6d4', strokeWidth: 2, fill: '#18181b' }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </>
  );
}

export function DashboardChartsGrid(
  props: Omit<
    DashboardChartsGridProps,
    | 'monthlyTrendPeriod'
    | 'onSetMonthlyTrendPeriod'
    | 'monthlyTrend'
    | 'dailyTrendData'
    | 'chartDataResult'
    | 'visibleLines'
    | 'onToggleVisibleLine'
    | 'marginsTrendData'
    | 'onOpenMarginConfig'
    | 'kmComparisonData'
  >
) {
  const {
    availableGainsExpensesScales,
    activeGainsExpensesScale,
    onSetGainsExpensesScale,
    weeklyGainsExpensesData,
    pizzariaOrFreteTab,
    onSetPizzariaOrFreteTab,
    weekdayData,
    totalWeeklyPizzaria,
    totalWeeklyFrete,
    totalWeeklyGanhos,
    totalWeeklyGastos,
    chartTransactionsAdjusted,
    incomeData,
    expensesData,
    incomeByCategory,
    pastIncomeByCategory,
    ignoredIncomeByCategory = {},
    expensesByCategory,
    pastExpensesByCategory,
    ignoredExpensesByCategory = {},
    isPersonalOpCategory,
    expenseBudgets,
    expenseWindowTotals,
    onOpenBudgetModal,
    globalPeriod,
    periodLabel,
    onCyclePeriod,
    ignoredSummary,
    showIgnoredInCharts,
    onToggleShowIgnored,
    settings,
    hideValues,
    formatCurrency,
    onNavigate,
  } = props;

  const hasGainsExpensesIgnored = weeklyGainsExpensesData.some(
    (d) => (d.incomeIgnored || 0) > 0 || (d.expenseIgnored || 0) > 0 || (d.ignoredCount || 0) > 0
  );

  const renderCategoryTrend = (curr: number, prev: number, isExpense = false) => {
    if (globalPeriod === 'all') return null;
    let trend: number;
    let label = '';
    if (prev === 0) {
      if (curr === 0) trend = 0;
      else {
        trend = 100;
        label = 'Novidade';
      }
    } else {
      trend = ((curr - prev) / Math.abs(prev)) * 100;
    }
    const isPositive = trend >= 0;
    const isZero = trend === 0;
    if (isZero && prev === 0 && curr === 0) return null;
    const Icon = isPositive ? ArrowUpRight : ArrowDownRight;
    const isGood = isExpense ? !isPositive : isPositive;
    const color = isZero
      ? 'text-muted-foreground bg-muted/20 border-border'
      : isGood
        ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
        : 'text-rose-500 bg-rose-500/10 border-rose-500/20';

    return (
      <div className={`inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.25 rounded-md border ${color} select-none mt-0.5`}>
        {!isZero && <Icon className="w-2.5 h-2.5 shrink-0" />}
        <span>{label || `${isPositive ? '+' : ''}${trend.toFixed(1)}%`}</span>
        <span className="opacity-70 font-semibold text-[8px]">({formatCurrency(prev)})</span>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Ganhos vs Despesas */}
      <Card className="col-span-1 md:col-span-2 border border-border/80 shadow-xs">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
              Ganhos vs Despesas
            </CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              {(hasGainsExpensesIgnored || (showIgnoredInCharts && ignoredSummary.allCount > 0)) && (
                <button
                  type="button"
                  onClick={onToggleShowIgnored}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer ${
                    showIgnoredInCharts
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25'
                      : 'bg-muted/40 border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/70'
                  }`}
                  title={showIgnoredInCharts ? 'Ocultar barras empilhadas de ignorados' : 'Empilhar valores ignorados para comparar'}
                >
                  {showIgnoredInCharts ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  <span>{showIgnoredInCharts ? 'Ignorados separados' : `Ignorados (${ignoredSummary.periodCount || ignoredSummary.allCount})`}</span>
                </button>
              )}
              <div className="flex items-center p-0.5 bg-muted/60 rounded-xl border border-border/60 shrink-0">
                {availableGainsExpensesScales.map((scale) => {
                  const labels = { daily: 'Diária', weekly: 'Semanal', monthly: 'Mensal' };
                  const isSel = activeGainsExpensesScale === scale;
                  return (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => onSetGainsExpensesScale(scale)}
                      className={`px-2.5 py-0.5 text-[10px] font-extrabold rounded-lg transition-all cursor-pointer ${
                        isSel ? 'bg-emerald-500 text-white shadow-xs' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {labels[scale]}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={onCyclePeriod}
                title="Clique para alternar período (30 dias ➔ 90 dias ➔ Este Ano)"
                className="group inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-400/10 hover:bg-emerald-400/20 border border-emerald-400/30 hover:border-emerald-400/60 text-emerald-400 text-[10px] sm:text-xs font-black rounded-full transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95 select-none"
              >
                <span>{periodLabel}</span>
                <RotateCw className="w-2.5 h-2.5 opacity-70 group-hover:rotate-180 transition-transform duration-500" />
              </button>
            </div>
          </div>
          <CardDescription className="text-xs">
            Visualização do faturamento bruto contra o total de despesas agrupado por{' '}
            {activeGainsExpensesScale === 'daily' ? 'dia' : activeGainsExpensesScale === 'weekly' ? 'semana' : 'mês'}.
          </CardDescription>
        </CardHeader>
        <CardContent className="h-[360px] w-full pt-4">
          <ResponsiveContainer width="100%" height={340}>
            <BarChart data={weeklyGainsExpensesData} margin={{ top: 15, right: 15, left: -15, bottom: 15 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} tickFormatter={(val) => `R$ ${Math.round(val).toLocaleString('pt-BR')}`} />
              <RechartsTooltip
                cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                content={({ active, payload, label }) => {
                  if (!active || !payload || !payload.length) return null;
                  const d = payload[0].payload;
                  const hasIgn = (d.incomeIgnored || 0) > 0 || (d.expenseIgnored || 0) > 0 || (d.ignoredCount || 0) > 0;
                  return (
                    <div className="bg-zinc-950 border border-zinc-800/90 p-3.5 rounded-2xl shadow-2xl space-y-2 min-w-[230px]">
                      <div className="flex items-center justify-between gap-3 border-b border-zinc-800/80 pb-1">
                        <p className="text-xs font-black text-zinc-100">{label}</p>
                        {hasIgn && (
                          <span className="text-[10px] font-bold text-amber-400">{d.ignoredCount} ignorado(s)</span>
                        )}
                      </div>
                      {!hasIgn ? (
                        <div className="space-y-1 text-[11px] font-mono tabular-nums">
                          <div className="flex justify-between gap-4">
                            <span className="font-sans text-emerald-400 font-bold">Ganhos Brutos</span>
                            <span className="text-zinc-100 font-black">{formatCurrency(d.incomeTotal)}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="font-sans text-rose-400 font-bold">Despesas Totais</span>
                            <span className="text-zinc-100 font-black">{formatCurrency(d.expenseTotal)}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1.5 text-[10.5px] font-mono tabular-nums">
                          <div className="grid grid-cols-4 gap-2 text-[9px] font-sans font-extrabold uppercase text-zinc-500">
                            <span>Tipo</span>
                            <span className="text-right">Normal</span>
                            <span className="text-right text-amber-400">Ign.</span>
                            <span className="text-right text-zinc-200">Total</span>
                          </div>
                          <div className="grid grid-cols-4 gap-2 items-center">
                            <span className="font-sans font-bold text-emerald-400">Ganhos</span>
                            <span className="text-right text-zinc-300">{formatCurrency(d.incomeNormal)}</span>
                            <span className="text-right text-amber-400 font-bold">+{formatCurrency(d.incomeIgnored)}</span>
                            <span className="text-right text-emerald-300 font-black">{formatCurrency(d.incomeTotal)}</span>
                          </div>
                          <div className="grid grid-cols-4 gap-2 items-center">
                            <span className="font-sans font-bold text-rose-400">Despesas</span>
                            <span className="text-right text-zinc-300">{formatCurrency(d.expenseNormal)}</span>
                            <span className="text-right text-amber-400 font-bold">+{formatCurrency(d.expenseIgnored)}</span>
                            <span className="text-right text-rose-300 font-black">{formatCurrency(d.expenseTotal)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }}
              />
              <Legend iconSize={8} iconType="circle" verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: 11, paddingTop: 8, fontWeight: 'bold' }} />
              {showIgnoredInCharts && hasGainsExpensesIgnored ? (
                <>
                  <Bar dataKey="incomeNormal" stackId="income" name="Ganhos Normais" fill="#10b981" maxBarSize={28} />
                  <Bar dataKey="incomeIgnored" stackId="income" name="Ganhos Ignorados" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="expenseNormal" stackId="expense" name="Despesas Normais" fill="#ef4444" maxBarSize={28} />
                  <Bar dataKey="expenseIgnored" stackId="expense" name="Despesas Ignoradas" fill="#fb923c" radius={[4, 4, 0, 0]} maxBarSize={28} />
                </>
              ) : (
                <>
                  <Bar dataKey="income" name="Ganhos Brutos" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="expense" name="Despesas Totais" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={28} />
                </>
              )}
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Pizzaria / Frete Dia da Semana */}
      <Card className="border border-border/80 shadow-xs col-span-1">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <div className={`w-2.5 h-2.5 rounded-full shrink-0 transition-colors ${pizzariaOrFreteTab === 'pizzaria' ? 'bg-orange-500' : 'bg-cyan-500'}`} />
              <CardTitle className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
                {pizzariaOrFreteTab === 'pizzaria' ? 'Lançamentos Pizzaria (Dia da Sem)' : 'Lançamentos Frete (Dia da Sem)'}
              </CardTitle>
              <div className="flex items-center p-0.5 bg-muted/60 rounded-xl border border-border/60 shrink-0 ml-1">
                <button
                  type="button"
                  onClick={() => onSetPizzariaOrFreteTab('pizzaria')}
                  className={`px-2.5 py-1 text-[10px] font-extrabold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                    pizzariaOrFreteTab === 'pizzaria' ? 'bg-orange-500 text-white shadow-xs' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Pizza className="w-3 h-3" />
                  Pizzaria
                </button>
                <button
                  type="button"
                  onClick={() => onSetPizzariaOrFreteTab('frete')}
                  className={`px-2.5 py-1 text-[10px] font-extrabold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                    pizzariaOrFreteTab === 'frete' ? 'bg-cyan-500 text-white shadow-xs' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Package className="w-3 h-3" />
                  Frete
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div
                className={`px-2.5 py-1 border text-xs font-black rounded-full select-none flex items-center gap-1.5 transition-colors ${
                  pizzariaOrFreteTab === 'pizzaria' ? 'bg-orange-500/10 border-orange-500/20 text-orange-400' : 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400'
                }`}
              >
                <span className="text-[10px] font-bold opacity-80 uppercase tracking-wider">Média Total Semanal:</span>
                <span>{formatCurrency(pizzariaOrFreteTab === 'pizzaria' ? totalWeeklyPizzaria : totalWeeklyFrete)}</span>
              </div>
              <button
                type="button"
                onClick={onCyclePeriod}
                title="Clique para alternar período (30 dias ➔ 90 dias ➔ Este Ano)"
                className={`group inline-flex items-center gap-1.5 px-3 py-1 border text-[10px] sm:text-xs font-black rounded-full select-none transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95 ${
                  pizzariaOrFreteTab === 'pizzaria'
                    ? 'bg-orange-400/10 hover:bg-orange-400/20 border-orange-400/30 hover:border-orange-400/60 text-orange-400'
                    : 'bg-cyan-400/10 hover:bg-cyan-400/20 border-cyan-400/30 hover:border-cyan-400/60 text-cyan-400'
                }`}
              >
                <span>{periodLabel}</span>
                <RotateCw className="w-2.5 h-2.5 opacity-70 group-hover:rotate-180 transition-transform duration-500" />
              </button>
            </div>
          </div>
          <CardDescription className="text-xs">
            {pizzariaOrFreteTab === 'pizzaria' ? 'Média de ganhos da Pizzaria para cada dia da semana.' : 'Média de ganhos de Frete do Dia para cada dia da semana.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="h-[300px] w-full pt-4">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={weekdayData} margin={{ top: 25, right: 15, left: -15, bottom: 15 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
              <XAxis dataKey="name" interval={0} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} tickFormatter={(val) => `R$ ${Math.round(val).toLocaleString('pt-BR')}`} />
              <RechartsTooltip
                cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)' }}
                labelStyle={{ fontWeight: 'bold', fontSize: 12, color: '#f4f4f5' }}
                itemStyle={{ fontSize: 12, fontWeight: 'medium' }}
                formatter={(value: any) => [formatCurrency(Number(value)), pizzariaOrFreteTab === 'pizzaria' ? 'Média Pizzaria' : 'Média Frete']}
              />
              <Bar dataKey={pizzariaOrFreteTab === 'pizzaria' ? 'Pizzaria' : 'Frete'} fill={pizzariaOrFreteTab === 'pizzaria' ? '#f97316' : '#06b6d4'} radius={[4, 4, 0, 0]} maxBarSize={36}>
                <LabelList
                  dataKey={pizzariaOrFreteTab === 'pizzaria' ? 'Pizzaria' : 'Frete'}
                  position="top"
                  formatter={(val: number) => (val > 0 ? `R$ ${Math.round(val).toLocaleString('pt-BR')}` : '')}
                  style={{ fill: pizzariaOrFreteTab === 'pizzaria' ? '#f97316' : '#06b6d4', fontSize: 9, fontWeight: 'bold' }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Média de Ganhos */}
      <Card className="border border-border/80 shadow-xs col-span-1">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
              <CardTitle className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
                Média de Ganhos (Dia da Sem)
              </CardTitle>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="px-2.5 py-1 bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-black rounded-full select-none flex items-center gap-1.5">
                <span className="text-[10px] font-bold opacity-80 uppercase tracking-wider">Média Total Semanal:</span>
                <span>{formatCurrency(totalWeeklyGanhos)}</span>
              </div>
              <button
                type="button"
                onClick={onCyclePeriod}
                title="Clique para alternar período (30 dias ➔ 90 dias ➔ Este Ano)"
                className="group inline-flex items-center gap-1.5 px-3 py-1 bg-blue-400/10 hover:bg-blue-400/20 border border-blue-400/30 hover:border-blue-400/60 text-blue-400 text-[10px] sm:text-xs font-black rounded-full transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95 select-none"
              >
                <span>{periodLabel}</span>
                <RotateCw className="w-2.5 h-2.5 opacity-70 group-hover:rotate-180 transition-transform duration-500" />
              </button>
            </div>
          </div>
          <CardDescription className="text-xs">Média de ganhos brutos para cada dia da semana.</CardDescription>
        </CardHeader>
        <CardContent className="h-[300px] w-full pt-4">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={weekdayData} margin={{ top: 25, right: 15, left: -15, bottom: 15 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
              <XAxis dataKey="name" interval={0} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} tickFormatter={(val) => `R$ ${Math.round(val).toLocaleString('pt-BR')}`} />
              <RechartsTooltip
                cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)' }}
                labelStyle={{ fontWeight: 'bold', fontSize: 12, color: '#f4f4f5' }}
                itemStyle={{ fontSize: 12, fontWeight: 'medium' }}
                formatter={(value: any) => [formatCurrency(Number(value)), 'Média Ganhos']}
              />
              <Bar dataKey="Ganhos" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={36}>
                <LabelList dataKey="Ganhos" position="top" formatter={(val: number) => (val > 0 ? `R$ ${Math.round(val).toLocaleString('pt-BR')}` : '')} style={{ fill: '#3b82f6', fontSize: 9, fontWeight: 'bold' }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Média de Gastos */}
      <Card className="border border-border/80 shadow-xs col-span-1">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
              <CardTitle className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
                Média de Gastos (Dia da Sem)
              </CardTitle>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="px-2.5 py-1 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-black rounded-full select-none flex items-center gap-1.5">
                <span className="text-[10px] font-bold opacity-80 uppercase tracking-wider">Média Total Semanal:</span>
                <span>{formatCurrency(totalWeeklyGastos)}</span>
              </div>
              <button
                type="button"
                onClick={onCyclePeriod}
                title="Clique para alternar período (30 dias ➔ 90 dias ➔ Este Ano)"
                className="group inline-flex items-center gap-1.5 px-3 py-1 bg-rose-400/10 hover:bg-rose-400/20 border border-rose-400/30 hover:border-rose-400/60 text-rose-400 text-[10px] sm:text-xs font-black rounded-full transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95 select-none"
              >
                <span>{periodLabel}</span>
                <RotateCw className="w-2.5 h-2.5 opacity-70 group-hover:rotate-180 transition-transform duration-500" />
              </button>
            </div>
          </div>
          <CardDescription className="text-xs">Média de despesas totais para cada dia da semana.</CardDescription>
        </CardHeader>
        <CardContent className="h-[300px] w-full pt-4">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={weekdayData} margin={{ top: 25, right: 15, left: -15, bottom: 15 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
              <XAxis dataKey="name" interval={0} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} tickFormatter={(val) => `R$ ${Math.round(val).toLocaleString('pt-BR')}`} />
              <RechartsTooltip
                cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)' }}
                labelStyle={{ fontWeight: 'bold', fontSize: 12, color: '#f4f4f5' }}
                itemStyle={{ fontSize: 12, fontWeight: 'medium' }}
                formatter={(value: any) => [formatCurrency(Number(value)), 'Média Gastos']}
              />
              <Bar dataKey="Despesas" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={36}>
                <LabelList dataKey="Despesas" position="top" formatter={(val: number) => (val > 0 ? `R$ ${Math.round(val).toLocaleString('pt-BR')}` : '')} style={{ fill: '#f43f5e', fontSize: 9, fontWeight: 'bold' }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="col-span-1 md:col-span-2">
        <WeekdayPerformanceCard
          transactions={chartTransactionsAdjusted}
          operationalCategories={settings?.operational_expense_categories}
          hideValues={hideValues}
          formatCurrency={formatCurrency}
        />
      </div>

      {/* Distribuição de Ganhos */}
      <Card className="border border-border/80 shadow-xs">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
              <CardTitle className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
                Distribuição de Ganhos
              </CardTitle>
            </div>
            {ignoredSummary.periodIncomeItems.length > 0 && (
              <button
                type="button"
                onClick={onToggleShowIgnored}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold transition-all cursor-pointer ${
                  showIgnoredInCharts ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400' : 'bg-muted/40 border-border/60 text-muted-foreground hover:text-foreground'
                }`}
                title="Alternar inclusão dos ganhos ignorados neste gráfico"
              >
                {showIgnoredInCharts ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                <span>
                  {showIgnoredInCharts
                    ? `Incluindo +${formatCurrency(ignoredSummary.periodIncomeTotal)}`
                    : `+${formatCurrency(ignoredSummary.periodIncomeTotal)} ignorados (${ignoredSummary.periodIncomeItems.length})`}
                </span>
              </button>
            )}
          </div>
          <CardDescription className="text-xs">Composição das receitas por categoria no período filtrado.</CardDescription>
        </CardHeader>
        <CardContent className="h-[400px] flex flex-col pt-2 pb-4">
          {incomeData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-muted-foreground font-semibold italic text-center">Nenhum ganho registrado</div>
          ) : (
            <div className="flex flex-col h-full justify-between overflow-hidden">
              <div className="h-[200px] shrink-0 relative">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={incomeData} cx="50%" cy="50%" innerRadius={55} outerRadius={75} paddingAngle={3} dataKey="value">
                      {incomeData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />)}
                    </Pie>
                    <RechartsTooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const entry = payload[0].payload;
                        const hasIgn = (entry.ignoredValue || 0) > 0;
                        return (
                          <div className="bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl shadow-xl text-[11px] space-y-1 min-w-[180px]">
                            <p className="font-black text-zinc-100">{entry.name}</p>
                            {!hasIgn ? (
                              <p className="font-mono tabular-nums text-emerald-400 font-bold">{formatCurrency(entry.value)}</p>
                            ) : (
                              <div className="space-y-0.5 font-mono tabular-nums text-[10px]">
                                <div className="flex justify-between gap-3"><span className="text-zinc-400 font-sans">Normal:</span><span className="text-zinc-200">{formatCurrency(entry.normalValue)}</span></div>
                                <div className="flex justify-between gap-3"><span className="text-amber-400 font-sans">Ignorado:</span><span className="text-amber-400 font-bold">+{formatCurrency(entry.ignoredValue)}</span></div>
                                <div className="flex justify-between gap-3 border-t border-zinc-800 pt-0.5"><span className="text-emerald-400 font-sans font-bold">Total:</span><span className="text-emerald-300 font-black">{formatCurrency(entry.totalValue)}</span></div>
                              </div>
                            )}
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground">Total</span>
                  <span className="text-sm font-black text-foreground">{formatCurrency(incomeData.reduce((acc, curr) => acc + curr.value, 0))}</span>
                </div>
              </div>

              <div className="mt-4 flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-2">
                {incomeData.map((entry, idx) => {
                  const totalInc = incomeData.reduce((acc, curr) => acc + curr.value, 0);
                  const percentage = ((entry.value / totalInc) * 100).toFixed(1);
                  return (
                    <div
                      key={idx}
                      onClick={() => onNavigate(entry.name.includes('Investimentos') ? '/investments' : `/history?category=${encodeURIComponent(entry.name)}`)}
                      className="flex items-center justify-between gap-4 p-2.5 rounded-xl bg-muted/20 border border-border/40 hover:bg-muted/40 transition-all cursor-pointer active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-foreground truncate block">{entry.name}</span>
                          {(entry.ignoredValue || 0) > 0 && (
                            <span className="text-[9.5px] font-semibold text-amber-500 block font-mono tabular-nums">
                              {showIgnoredInCharts
                                ? `Normal ${formatCurrency(entry.normalValue)} + Ign. ${formatCurrency(entry.ignoredValue)}`
                                : `+${formatCurrency(entry.ignoredValue)} ign. (Total ${formatCurrency(entry.totalValue)})`}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[10px] font-black text-foreground font-mono tabular-nums">{formatCurrency(entry.value)}</p>
                        <p className="text-[9px] font-bold text-muted-foreground font-mono tabular-nums">{percentage}%</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Distribuição de Saídas */}
      <Card className="border border-border/80 shadow-xs">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
              <CardTitle className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
                Distribuição de Saídas
              </CardTitle>
            </div>
            {ignoredSummary.periodExpenseItems.length > 0 && (
              <button
                type="button"
                onClick={onToggleShowIgnored}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold transition-all cursor-pointer ${
                  showIgnoredInCharts ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400' : 'bg-muted/40 border-border/60 text-muted-foreground hover:text-foreground'
                }`}
                title="Alternar inclusão das despesas ignoradas neste gráfico"
              >
                {showIgnoredInCharts ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                <span>
                  {showIgnoredInCharts
                    ? `Incluindo ${formatCurrency(ignoredSummary.periodExpenseTotal)}`
                    : `${formatCurrency(ignoredSummary.periodExpenseTotal)} ignoradas (${ignoredSummary.periodExpenseItems.length})`}
                </span>
              </button>
            )}
          </div>
          <CardDescription className="text-xs">Concentração de despesas por categoria no período filtrado.</CardDescription>
        </CardHeader>
        <CardContent className="h-[400px] flex flex-col pt-2 pb-4">
          {expensesData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-muted-foreground font-semibold italic text-center">Nenhuma despesa registrada</div>
          ) : (
            <div className="flex flex-col h-full justify-between overflow-hidden">
              <div className="h-[200px] shrink-0 relative">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={expensesData} cx="50%" cy="50%" innerRadius={55} outerRadius={75} paddingAngle={3} dataKey="value">
                      {expensesData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />)}
                    </Pie>
                    <RechartsTooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const entry = payload[0].payload;
                        const hasIgn = (entry.ignoredValue || 0) > 0;
                        return (
                          <div className="bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl shadow-xl text-[11px] space-y-1 min-w-[180px]">
                            <p className="font-black text-zinc-100">{entry.name}</p>
                            {!hasIgn ? (
                              <p className="font-mono tabular-nums text-rose-400 font-bold">{formatCurrency(entry.value)}</p>
                            ) : (
                              <div className="space-y-0.5 font-mono tabular-nums text-[10px]">
                                <div className="flex justify-between gap-3"><span className="text-zinc-400 font-sans">Normal:</span><span className="text-zinc-200">{formatCurrency(entry.normalValue)}</span></div>
                                <div className="flex justify-between gap-3"><span className="text-amber-400 font-sans">Ignorado:</span><span className="text-amber-400 font-bold">+{formatCurrency(entry.ignoredValue)}</span></div>
                                <div className="flex justify-between gap-3 border-t border-zinc-800 pt-0.5"><span className="text-rose-400 font-sans font-bold">Total:</span><span className="text-rose-300 font-black">{formatCurrency(entry.totalValue)}</span></div>
                              </div>
                            )}
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground">Total</span>
                  <span className="text-sm font-black text-foreground">{formatCurrency(expensesData.reduce((acc, curr) => acc + curr.value, 0))}</span>
                </div>
              </div>

              <div className="mt-4 flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-2">
                {expensesData.map((entry, idx) => {
                  const totalExp = expensesData.reduce((acc, curr) => acc + curr.value, 0);
                  const percentage = ((entry.value / totalExp) * 100).toFixed(1);
                  return (
                    <div
                      key={idx}
                      onClick={() => onNavigate(entry.name.includes('Investimentos') ? '/investments' : `/history?category=${encodeURIComponent(entry.name)}`)}
                      className="flex items-center justify-between gap-4 p-2.5 rounded-xl bg-muted/20 border border-border/40 hover:bg-muted/40 transition-all cursor-pointer active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-foreground truncate block">{entry.name}</span>
                          {(entry.ignoredValue || 0) > 0 && (
                            <span className="text-[9.5px] font-semibold text-amber-500 block font-mono tabular-nums">
                              {showIgnoredInCharts
                                ? `Normal ${formatCurrency(entry.normalValue)} + Ign. ${formatCurrency(entry.ignoredValue)}`
                                : `+${formatCurrency(entry.ignoredValue)} ign. (Total ${formatCurrency(entry.totalValue)})`}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[10px] font-black text-foreground font-mono tabular-nums">{formatCurrency(entry.value)}</p>
                        <p className="text-[9px] font-bold text-muted-foreground font-mono tabular-nums">{percentage}%</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detalhamento de Repasses por Categoria */}
      <Card className="col-span-1 md:col-span-2 border border-border/80 shadow-xs">
        <CardHeader className="border-b border-border/55">
          <CardTitle className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-primary" /> Detalhamento de Repasses por Categoria
          </CardTitle>
          <CardDescription className="text-xs">Veja os pormenores dos seus ganhos e suas despesas detalhadas.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="border-b border-emerald-500/10 pb-2 space-y-1">
                <h3 className="font-bold text-xs uppercase text-emerald-500 flex items-center">
                  <TrendingUp className="w-4 h-4 mr-1.5 shrink-0" /> Entradas / Faturamento ({formatCurrency((Object.values(incomeByCategory) as number[]).reduce((a, b) => a + b, 0))})
                </h3>
                {ignoredSummary.periodIncomeTotal > 0 && (
                  <p className="text-[10px] font-mono tabular-nums text-muted-foreground">
                    Normal:{' '}
                    <span className="font-bold text-foreground">
                      {formatCurrency(
                        showIgnoredInCharts
                          ? Math.max(0, (Object.values(incomeByCategory) as number[]).reduce((a, b) => a + b, 0) - ignoredSummary.periodIncomeTotal)
                          : (Object.values(incomeByCategory) as number[]).reduce((a, b) => a + b, 0)
                      )}
                    </span>{' '}
                    · Ignorado:{' '}
                    <span className="font-bold text-amber-500">+{formatCurrency(ignoredSummary.periodIncomeTotal)}</span>{' '}
                    · Total:{' '}
                    <span className="font-bold text-emerald-500">
                      {formatCurrency(
                        showIgnoredInCharts
                          ? (Object.values(incomeByCategory) as number[]).reduce((a, b) => a + b, 0)
                          : (Object.values(incomeByCategory) as number[]).reduce((a, b) => a + b, 0) + ignoredSummary.periodIncomeTotal
                      )}
                    </span>
                  </p>
                )}
              </div>
              <div className="space-y-3">
                {(Object.entries(incomeByCategory) as [string, number][])
                  .sort(([, a], [, b]) => b - a)
                  .map(([cat, val]) => {
                    const meta = getCategoryMeta(cat, 'income', settings);
                    const IconComponent = meta.icon;
                    const totalIncomeSum = (Object.values(incomeByCategory) as number[]).reduce((a, b) => a + b, 0);
                    const percentage = totalIncomeSum > 0 ? (val / totalIncomeSum) * 100 : 0;
                    const pastVal = pastIncomeByCategory[cat] || 0;
                    const ignVal = ignoredIncomeByCategory[cat] || 0;
                    const normVal = showIgnoredInCharts ? Math.max(0, val - ignVal) : val;
                    const totVal = showIgnoredInCharts ? val : val + ignVal;
                    return (
                      <div key={cat} onClick={() => onNavigate(cat.includes('Investimentos') ? '/investments' : `/history?category=${encodeURIComponent(cat)}`)} className="space-y-1.5 cursor-pointer group">
                        <div className="flex justify-between items-center bg-muted/10 p-2 border border-border/50 rounded-xl group-hover:border-emerald-500/30 group-hover:bg-muted/30 transition-all active:scale-[0.99]">
                          <div className="flex items-center gap-2 overflow-hidden">
                            <div className={`p-1.5 rounded-lg border ${meta.color} shrink-0`}><IconComponent className="w-3.5 h-3.5" /></div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-bold text-foreground truncate group-hover:text-emerald-500 transition-all">{cat}</span>
                              {ignVal > 0 && (
                                <span className="text-[9.5px] font-mono tabular-nums text-amber-500 font-semibold">
                                  Normal {formatCurrency(normVal)} · Ign. +{formatCurrency(ignVal)} · Total {formatCurrency(totVal)}
                                </span>
                              )}
                              {globalPeriod !== 'all' && renderCategoryTrend(val, pastVal, false)}
                            </div>
                          </div>
                          <div className="text-right shrink-0 flex flex-col items-end">
                            <span className="font-extrabold text-xs text-emerald-500 font-mono tabular-nums">{formatCurrency(val)}</span>
                            <span className="text-[10px] text-muted-foreground font-medium font-mono tabular-nums">{percentage.toFixed(1)}% do fat.</span>
                          </div>
                        </div>
                        <div className="w-full bg-muted h-1 rounded-full overflow-hidden px-1">
                          <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${percentage}%` }} />
                        </div>
                      </div>
                    );
                  })}
                {Object.keys(incomeByCategory).length === 0 && (
                  <div className="text-xs text-muted-foreground italic py-6 text-center">Nenhum faturamento registrado no período</div>
                )}
              </div>
            </div>

            <div className="space-y-5">
              <div className="border-b border-rose-500/10 pb-2 space-y-1">
                <h3 className="font-bold text-xs uppercase text-rose-500 flex items-center justify-between gap-2">
                  <span className="flex items-center">
                    <TrendingDown className="w-4 h-4 mr-1.5 shrink-0" /> Saídas / Despesas ({formatCurrency((Object.values(expensesByCategory) as number[]).reduce((a, b) => a + b, 0))})
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenBudgetModal(null)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-border/70 bg-muted/30 hover:bg-muted text-[10px] font-bold text-foreground normal-case tracking-normal cursor-pointer transition-all"
                    title="Configurar tetos diário, semanal e mensal por categoria"
                  >
                    <SlidersHorizontal className="w-3 h-3 text-primary" />
                    <span>Tetos de Gastos</span>
                  </button>
                </h3>
                {ignoredSummary.periodExpenseTotal > 0 && (
                  <p className="text-[10px] font-mono tabular-nums text-muted-foreground">
                    Normal:{' '}
                    <span className="font-bold text-foreground">
                      {formatCurrency(
                        showIgnoredInCharts
                          ? Math.max(0, (Object.values(expensesByCategory) as number[]).reduce((a, b) => a + b, 0) - ignoredSummary.periodExpenseTotal)
                          : (Object.values(expensesByCategory) as number[]).reduce((a, b) => a + b, 0)
                      )}
                    </span>{' '}
                    · Ignorado:{' '}
                    <span className="font-bold text-amber-500">+{formatCurrency(ignoredSummary.periodExpenseTotal)}</span>{' '}
                    · Total:{' '}
                    <span className="font-bold text-rose-500">
                      {formatCurrency(
                        showIgnoredInCharts
                          ? (Object.values(expensesByCategory) as number[]).reduce((a, b) => a + b, 0)
                          : (Object.values(expensesByCategory) as number[]).reduce((a, b) => a + b, 0) + ignoredSummary.periodExpenseTotal
                      )}
                    </span>
                  </p>
                )}
              </div>

              <BudgetOverviewPanel budgets={expenseBudgets} totals={expenseWindowTotals} formatCurrency={formatCurrency} hideValues={hideValues} onOpenConfig={(focusCat) => onOpenBudgetModal(focusCat ?? null)} />

              {Object.keys(expensesByCategory).length === 0 ? (
                <div className="text-xs text-muted-foreground italic py-6 text-center">Nenhuma despesa registrada no período</div>
              ) : (
                (() => {
                  const allExpenseEntries = Object.entries(expensesByCategory) as [string, number][];
                  const opEntries = allExpenseEntries.filter(([cat]) => isPersonalOpCategory(cat)).sort(([, a], [, b]) => b - a);
                  const personalEntries = allExpenseEntries.filter(([cat]) => !isPersonalOpCategory(cat)).sort(([, a], [, b]) => b - a);
                  const totalExpenseSum = allExpenseEntries.reduce((acc, [, v]) => acc + v, 0);
                  const totalOpSum = opEntries.reduce((acc, [, v]) => acc + v, 0);
                  const totalPersonalSum = personalEntries.reduce((acc, [, v]) => acc + v, 0);
                  const totalIncomeSum = (Object.values(incomeByCategory) as number[]).reduce((a, b) => a + b, 0);
                  const opBillingPct = totalIncomeSum > 0 ? (totalOpSum / totalIncomeSum) * 100 : 0;
                  const personalBillingPct = totalIncomeSum > 0 ? (totalPersonalSum / totalIncomeSum) * 100 : 0;
                  const opSharePct = totalExpenseSum > 0 ? (totalOpSum / totalExpenseSum) * 100 : 0;
                  const personalSharePct = totalExpenseSum > 0 ? (totalPersonalSum / totalExpenseSum) * 100 : 0;

                  return (
                    <div className="space-y-6">
                      <div className="space-y-3 rounded-2xl border border-amber-500/20 bg-amber-500/[0.03] p-3.5">
                        <div className="flex items-center justify-between gap-2 border-b border-amber-500/15 pb-2">
                          <div className="flex items-center gap-1.5">
                            <div className="p-1 rounded-md bg-amber-500/15 text-amber-500"><Wrench className="w-3.5 h-3.5 shrink-0" /></div>
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-500">Gastos Operacionais</span>
                            <span className="text-[10px] font-bold text-muted-foreground bg-muted/40 px-1.5 py-0.5 rounded-md">{opSharePct.toFixed(0)}% das saídas</span>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-black text-amber-500 font-mono block">{formatCurrency(totalOpSum)}</span>
                            <span className="text-[9px] text-muted-foreground font-mono">{opBillingPct.toFixed(1)}% do fat.</span>
                          </div>
                        </div>

                        {opEntries.length === 0 ? (
                          <div className="text-xs text-muted-foreground italic py-3 text-center">Nenhum gasto operacional no período</div>
                        ) : (
                          <div className="space-y-3">
                            {opEntries.map(([cat, val]) => {
                              const meta = getCategoryMeta(cat, 'expense', settings);
                              const IconComponent = meta.icon;
                              const percentageOfGroup = totalOpSum > 0 ? (val / totalOpSum) * 100 : 0;
                              const pastVal = pastExpensesByCategory[cat] || 0;
                              const percentageOfBilling = totalIncomeSum > 0 ? (val / totalIncomeSum) * 100 : 0;
                              const catStatuses = getCategoryBudgetStatuses(cat, expenseBudgets, expenseWindowTotals);
                              const ignVal = ignoredExpensesByCategory[cat] || 0;
                              const normVal = showIgnoredInCharts ? Math.max(0, val - ignVal) : val;
                              const totVal = showIgnoredInCharts ? val : val + ignVal;
                              return (
                                <div key={cat} onClick={() => onNavigate(cat.includes('Investimentos') ? '/investments' : `/history?category=${encodeURIComponent(cat)}`)} className="space-y-1.5 cursor-pointer group">
                                  <div className="flex justify-between items-center bg-card/70 p-2 border border-border/50 rounded-xl group-hover:border-amber-500/40 group-hover:bg-muted/30 transition-all active:scale-[0.99]">
                                    <div className="flex items-center gap-2 overflow-hidden">
                                      <div className={`p-1.5 rounded-lg border ${meta.color} shrink-0`}><IconComponent className="w-3.5 h-3.5" /></div>
                                      <div className="flex flex-col min-w-0">
                                        <span className="text-xs font-bold text-foreground truncate flex items-center gap-1.5 group-hover:text-amber-500 transition-all">
                                          {cat}
                                          <span className="text-[9px] font-extrabold bg-amber-500/10 text-amber-500 border border-amber-500/20 px-1 py-0.2 rounded-sm uppercase tracking-wider shrink-0 scale-95">Op</span>
                                        </span>
                                        {ignVal > 0 && (
                                          <span className="text-[9.5px] font-mono tabular-nums text-amber-500 font-semibold">
                                            Normal {formatCurrency(normVal)} · Ign. +{formatCurrency(ignVal)} · Total {formatCurrency(totVal)}
                                          </span>
                                        )}
                                        {globalPeriod !== 'all' && renderCategoryTrend(val, pastVal, true)}
                                      </div>
                                    </div>
                                    <div className="text-right shrink-0 flex flex-col items-end">
                                      <span className="font-extrabold text-xs text-amber-500 font-mono">{formatCurrency(val)}</span>
                                      <span className="text-[10px] text-muted-foreground font-medium font-mono">{percentageOfBilling.toFixed(1)}% do fat.</span>
                                    </div>
                                  </div>
                                  <div className="w-full bg-muted h-1 rounded-full overflow-hidden px-1"><div className="h-full rounded-full transition-all bg-amber-500" style={{ width: `${percentageOfGroup}%` }} /></div>
                                  {catStatuses.length > 0 && <div className="px-1 pt-0.5"><CategoryBudgetBars statuses={catStatuses} formatCurrency={formatCurrency} hideValues={hideValues} compact /></div>}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="space-y-3 rounded-2xl border border-rose-500/20 bg-rose-500/[0.03] p-3.5">
                        <div className="flex items-center justify-between gap-2 border-b border-rose-500/15 pb-2">
                          <div className="flex items-center gap-1.5">
                            <div className="p-1 rounded-md bg-rose-500/15 text-rose-500"><User className="w-3.5 h-3.5 shrink-0" /></div>
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-500">Gastos Pessoais</span>
                            <span className="text-[10px] font-bold text-muted-foreground bg-muted/40 px-1.5 py-0.5 rounded-md">{personalSharePct.toFixed(0)}% das saídas</span>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-black text-rose-500 font-mono block">{formatCurrency(totalPersonalSum)}</span>
                            <span className="text-[9px] text-muted-foreground font-mono">{personalBillingPct.toFixed(1)}% do fat.</span>
                          </div>
                        </div>

                        {personalEntries.length === 0 ? (
                          <div className="text-xs text-muted-foreground italic py-3 text-center">Nenhum gasto pessoal no período</div>
                        ) : (
                          <div className="space-y-3">
                            {personalEntries.map(([cat, val]) => {
                              const meta = getCategoryMeta(cat, 'expense', settings);
                              const IconComponent = meta.icon;
                              const percentageOfGroup = totalPersonalSum > 0 ? (val / totalPersonalSum) * 100 : 0;
                              const pastVal = pastExpensesByCategory[cat] || 0;
                              const percentageOfBilling = totalIncomeSum > 0 ? (val / totalIncomeSum) * 100 : 0;
                              const catStatuses = getCategoryBudgetStatuses(cat, expenseBudgets, expenseWindowTotals);
                              const ignVal = ignoredExpensesByCategory[cat] || 0;
                              const normVal = showIgnoredInCharts ? Math.max(0, val - ignVal) : val;
                              const totVal = showIgnoredInCharts ? val : val + ignVal;
                              return (
                                <div key={cat} onClick={() => onNavigate(cat.includes('Investimentos') ? '/investments' : `/history?category=${encodeURIComponent(cat)}`)} className="space-y-1.5 cursor-pointer group">
                                  <div className="flex justify-between items-center bg-card/70 p-2 border border-border/50 rounded-xl group-hover:border-rose-500/40 group-hover:bg-muted/30 transition-all active:scale-[0.99]">
                                    <div className="flex items-center gap-2 overflow-hidden">
                                      <div className={`p-1.5 rounded-lg border ${meta.color} shrink-0`}><IconComponent className="w-3.5 h-3.5" /></div>
                                      <div className="flex flex-col min-w-0">
                                        <span className="text-xs font-bold text-foreground truncate flex items-center gap-1.5 group-hover:text-rose-500 transition-all">
                                          {cat}
                                          {cat === 'Aporte Reserva' && (
                                            <span className="text-[9px] font-extrabold bg-pink-500/10 text-pink-500 border border-pink-500/20 px-1 py-0.2 rounded-sm uppercase tracking-wider shrink-0 scale-95">RES</span>
                                          )}
                                        </span>
                                        {ignVal > 0 && (
                                          <span className="text-[9.5px] font-mono tabular-nums text-amber-500 font-semibold">
                                            Normal {formatCurrency(normVal)} · Ign. +{formatCurrency(ignVal)} · Total {formatCurrency(totVal)}
                                          </span>
                                        )}
                                        {globalPeriod !== 'all' && renderCategoryTrend(val, pastVal, true)}
                                      </div>
                                    </div>
                                    <div className="text-right shrink-0 flex flex-col items-end">
                                      <span className="font-extrabold text-xs text-rose-500 font-mono">{formatCurrency(val)}</span>
                                      <span className="text-[10px] text-muted-foreground font-medium font-mono">{percentageOfBilling.toFixed(1)}% do fat.</span>
                                    </div>
                                  </div>
                                  <div className="w-full bg-muted h-1 rounded-full overflow-hidden px-1"><div className={`h-full rounded-full transition-all ${cat === 'Aporte Reserva' ? 'bg-pink-500' : 'bg-rose-500'}`} style={{ width: `${percentageOfGroup}%` }} /></div>
                                  {catStatuses.length > 0 && <div className="px-1 pt-0.5"><CategoryBudgetBars statuses={catStatuses} formatCurrency={formatCurrency} hideValues={hideValues} compact /></div>}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
