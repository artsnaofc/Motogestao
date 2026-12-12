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
  onOpenIgnoredModal?: () => void;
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
  onOpenIgnoredModal,
  formatCurrency,
}: Pick<
  DashboardChartsGridProps,
  | 'monthlyTrendPeriod'
  | 'onSetMonthlyTrendPeriod'
  | 'monthlyTrend'
  | 'ignoredSummary'
  | 'showIgnoredInCharts'
  | 'onToggleShowIgnored'
  | 'onOpenIgnoredModal'
  | 'formatCurrency'
>) {
  const [monthlyViewMode, setMonthlyViewMode] = useState<'default' | 'ignored_only'>('default');
  const [monthlyVisibleLines, setMonthlyVisibleLines] = useState<Record<string, boolean>>({
    fat: true,
    desp: true,
    lucro: true,
    fatIgn: true,
    despIgn: true,
    lucroIgn: true,
  });

  const toggleMonthlyLine = (key: string) => {
    setMonthlyVisibleLines((prev) => ({
      ...prev,
      [key]: prev[key] === false,
    }));
  };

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

  const renderMonthlyDot = (color: string) => (props: any) => {
    const { cx, cy, payload, index } = props;
    if (cx == null || cy == null) return <g key={`dot-empty-${index}`} />;
    const hasIgn =
      (payload?.ignoredCount || 0) > 0 ||
      (payload?.faturamentoIgnorado || 0) > 0 ||
      (payload?.despesasIgnoradas || 0) > 0;
    return (
      <g key={`dot-${color}-${index}`}>
        {hasIgn && (
          <circle cx={cx} cy={cy} r={6.5} fill="none" stroke="#f59e0b" strokeWidth={1.75} opacity={0.9} />
        )}
        <circle cx={cx} cy={cy} r={4} stroke={color} strokeWidth={2} fill="#18181b" />
      </g>
    );
  };

  const monthlyLegendItems =
    monthlyViewMode === 'ignored_only'
      ? [
          { key: 'fatIgn', label: 'Ganhos Ignorados', color: '#f59e0b', dashed: false },
          { key: 'despIgn', label: 'Gastos Ignorados', color: '#fb923c', dashed: false },
          { key: 'lucroIgn', label: 'Resultado Ignorado', color: '#06b6d4', dashed: false },
        ]
      : [
          {
            key: 'fat',
            label: showIgnoredInCharts && hasIgnoredInMonths ? 'Faturamento Total' : 'Faturamento Bruto',
            color: '#10b981',
            dashed: false,
          },
          {
            key: 'desp',
            label: showIgnoredInCharts && hasIgnoredInMonths ? 'Gasto Total (c/ Ign.)' : 'Gasto Total',
            color: '#ef4444',
            dashed: false,
          },
          {
            key: 'lucro',
            label: showIgnoredInCharts && hasIgnoredInMonths ? 'Lucro Total' : 'Lucro Líquido',
            color: '#06b6d4',
            dashed: false,
          },
          ...(showIgnoredInCharts && hasIgnoredInMonths
            ? [
                { key: 'fatIgn', label: 'Ganhos Ignorados', color: '#34d399', dashed: true },
                { key: 'despIgn', label: 'Gastos Ignorados', color: '#fb923c', dashed: true },
                { key: 'lucroIgn', label: 'Lucro Ignorado', color: '#38bdf8', dashed: true },
              ]
            : []),
        ];

  return (
    <Card className="border border-border/80 shadow-xs rounded-2xl overflow-hidden">
      <CardHeader className="pb-3 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <CardTitle className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
              Evolução Mensal
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              {monthlyViewMode === 'ignored_only'
                ? 'Exibindo exclusivamente lançamentos marcados como ignorados por mês.'
                : showIgnoredInCharts && hasIgnoredInMonths
                  ? 'Linha principal com Total (Normal + Ignorado) e linha tracejada destacando os Ignorados.'
                  : monthlyTrendPeriod === '6m'
                    ? 'Faturamento bruto, gasto total e lucro líquido nos últimos 6 meses.'
                    : monthlyTrendPeriod === '12m'
                      ? 'Faturamento bruto, gasto total e lucro líquido nos últimos 12 meses.'
                      : 'Histórico completo de faturamento bruto, gasto total e lucro líquido.'}
            </CardDescription>
          </div>

          <div className="h-8 flex items-center gap-0.5 bg-muted/60 p-0.5 rounded-xl border border-border/60 shrink-0 self-start sm:self-auto">
            {(['6m', '12m', 'all'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onSetMonthlyTrendPeriod(p)}
                className={`h-7 px-2.5 text-[11px] font-black rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  monthlyTrendPeriod === p
                    ? 'bg-background text-foreground shadow-xs ring-1 ring-border/50'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {p === '6m' ? '6 Meses' : p === '12m' ? '12 Meses' : 'Desde o Início'}
              </button>
            ))}
          </div>
        </div>

        {/* Aligned Control Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border/40">
          <div className="h-8 inline-flex items-center gap-0.5 bg-muted/60 p-0.5 rounded-xl border border-border/60 shrink-0">
            {(
              [
                { id: 'default', label: 'Padrão' },
                { id: 'ignored_only', label: `Só Ignorados${ignoredSummary.allCount > 0 ? ` (${ignoredSummary.allCount})` : ''}` },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setMonthlyViewMode(mode.id)}
                className={`h-7 px-2.5 text-[11px] font-extrabold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  monthlyViewMode === mode.id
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

          <div className="flex flex-wrap items-center gap-1.5">
            {ignoredSummary.allCount > 0 && monthlyViewMode === 'default' && (
              <button
                type="button"
                onClick={onToggleShowIgnored}
                className={`h-8 inline-flex items-center gap-1.5 px-2.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  showIgnoredInCharts
                    ? 'bg-amber-500/15 border-amber-500/45 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25'
                    : 'bg-muted/40 border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/70'
                }`}
                title={
                  showIgnoredInCharts
                    ? 'Ocultar lançamentos/despesas ignorados deste gráfico'
                    : 'Mostrar Total (c/ Ignorados) na linha principal e Ignorados tracejados'
                }
              >
                {showIgnoredInCharts ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
                <span>{showIgnoredInCharts ? `Com ignorados (${ignoredSummary.allCount})` : `Mostrar ignorados (${ignoredSummary.allCount})`}</span>
              </button>
            )}

            {onOpenIgnoredModal && (
              <button
                type="button"
                onClick={onOpenIgnoredModal}
                className={`h-8 inline-flex items-center gap-1.5 px-2.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  ignoredSummary.allCount > 0
                    ? 'bg-amber-500/10 border-amber-500/35 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20'
                    : 'bg-muted/30 border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/60'
                }`}
                title="Abrir lista e gerenciar lançamentos ignorados"
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Ignorados ({ignoredSummary.allCount})</span>
              </button>
            )}
          </div>
        </div>

        {hasIgnoredInMonths && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-muted/25 border border-border/40">
              <span className="font-bold text-muted-foreground">Normal (Base)</span>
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
              <span className="font-bold text-emerald-600 dark:text-emerald-400">Total (c/ Ign.)</span>
              <span className="font-mono tabular-nums font-extrabold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(trendSummary.fatTotal)} · -{formatCurrency(trendSummary.despTotal)}
              </span>
            </div>
          </div>
        )}
      </CardHeader>

      <CardContent className="w-full pt-2 pb-4 space-y-2.5">
        {monthlyViewMode === 'ignored_only' && !hasIgnoredInMonths ? (
          <div className="h-[290px] flex flex-col items-center justify-center gap-2.5 border border-dashed border-border/50 rounded-2xl bg-muted/10 px-4 text-center">
            <EyeOff className="w-6 h-6 text-muted-foreground/60" />
            <p className="text-xs font-semibold text-muted-foreground">
              Nenhum lançamento marcado como ignorado nos meses exibidos.
            </p>
            {onOpenIgnoredModal && (
              <button
                type="button"
                onClick={onOpenIgnoredModal}
                className="h-8 px-3 rounded-xl border border-border bg-card hover:bg-muted text-xs font-bold text-foreground cursor-pointer"
              >
                Gerenciar ignorados
              </button>
            )}
          </div>
        ) : (
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthlyTrend} margin={{ top: 12, right: 14, left: -14, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} tickFormatter={(val) => `R$ ${Math.round(val).toLocaleString('pt-BR')}`} />
                <RechartsTooltip
                  allowEscapeViewBox={{ x: false, y: false }}
                  wrapperStyle={{ zIndex: 50, maxWidth: 'calc(100vw - 24px)', pointerEvents: 'none' }}
                  cursor={{ stroke: '#3f3f46', strokeWidth: 1 }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload || !payload.length) return null;
                    const d = payload[0].payload;
                    const hasMonthIgnored =
                      (d.ignoredCount || 0) > 0 || (d.faturamentoIgnorado || 0) > 0 || (d.despesasIgnoradas || 0) > 0;

                    return (
                      <div className="bg-zinc-950/95 backdrop-blur-md border border-zinc-800/90 p-3 rounded-2xl shadow-2xl space-y-2 w-[238px] sm:w-[276px] max-w-[calc(100vw-28px)] overflow-hidden">
                        <div className="flex items-center justify-between gap-2 border-b border-zinc-800/80 pb-1.5">
                          <p className="text-xs font-black text-zinc-100 truncate">{d.fullMonth || label}</p>
                          {hasMonthIgnored && (
                            <span className="text-[10px] font-bold text-amber-400 tabular-nums shrink-0">
                              {d.ignoredCount} ign.
                            </span>
                          )}
                        </div>

                        {!hasMonthIgnored ? (
                          <div className="space-y-1.5 text-[11px]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-emerald-400 font-bold truncate">Faturamento Bruto</span>
                              <span className="font-mono tabular-nums font-black text-zinc-100 shrink-0">{formatCurrency(d.faturamentoTotal)}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-rose-400 font-bold truncate">Gasto Total</span>
                              <span className="font-mono tabular-nums font-black text-zinc-100 shrink-0">{formatCurrency(d.despesasTotal)}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-zinc-800/70">
                              <span className="text-cyan-400 font-bold truncate">Lucro Líquido</span>
                              <span className="font-mono tabular-nums font-black text-cyan-300 shrink-0">{formatCurrency(d.lucroTotal)}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2 text-[10.5px]">
                            <div className="space-y-0.5">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-bold text-emerald-400">Ganhos (Total)</span>
                                <span className="font-mono tabular-nums font-black text-emerald-300 shrink-0">{formatCurrency(d.faturamentoTotal)}</span>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 pl-2 border-l-2 border-amber-500/45 text-[9.5px] font-mono tabular-nums">
                                <span className="text-zinc-400">Norm: <strong className="text-zinc-200">{formatCurrency(d.faturamentoNormal)}</strong></span>
                                <span className="text-amber-400 font-bold">Ign: +{formatCurrency(d.faturamentoIgnorado)}</span>
                              </div>
                            </div>

                            <div className="space-y-0.5">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-bold text-rose-400">Gastos (Total)</span>
                                <span className="font-mono tabular-nums font-black text-rose-300 shrink-0">{formatCurrency(d.despesasTotal)}</span>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 pl-2 border-l-2 border-amber-500/45 text-[9.5px] font-mono tabular-nums">
                                <span className="text-zinc-400">Norm: <strong className="text-zinc-200">{formatCurrency(d.despesasNormal)}</strong></span>
                                <span className="text-amber-400 font-bold">Ign: +{formatCurrency(d.despesasIgnoradas)}</span>
                              </div>
                            </div>

                            <div className="space-y-0.5 pt-1.5 border-t border-zinc-800/80">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-bold text-cyan-400">Lucro (Total)</span>
                                <span className="font-mono tabular-nums font-black text-cyan-300 shrink-0">{formatCurrency(d.lucroTotal)}</span>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 pl-2 border-l-2 border-amber-500/45 text-[9.5px] font-mono tabular-nums">
                                <span className="text-zinc-400">Norm: <strong className="text-zinc-200">{formatCurrency(d.lucroNormal)}</strong></span>
                                <span className={`font-bold ${d.lucroIgnorado >= 0 ? 'text-amber-400' : 'text-orange-400'}`}>
                                  Ign: {d.lucroIgnorado >= 0 ? '+' : ''}{formatCurrency(d.lucroIgnorado)}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  }}
                />

                {monthlyViewMode === 'ignored_only' ? (
                  <>
                    <Bar dataKey="faturamentoIgnorado" name="Ganhos Ignorados" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={24} hide={monthlyVisibleLines.fatIgn === false} />
                    <Bar dataKey="despesasIgnoradas" name="Gastos Ignorados" fill="#fb923c" radius={[4, 4, 0, 0]} maxBarSize={24} hide={monthlyVisibleLines.despIgn === false} />
                    <Line type="monotone" dataKey="lucroIgnorado" name="Resultado Ignorado" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 4, stroke: '#06b6d4', strokeWidth: 2, fill: '#18181b' }} hide={monthlyVisibleLines.lucroIgn === false} />
                  </>
                ) : showIgnoredInCharts && hasIgnoredInMonths ? (
                  <>
                    <Line type="monotone" dataKey="faturamentoTotal" name="Faturamento Total" stroke="#10b981" strokeWidth={3} dot={renderMonthlyDot('#10b981')} activeDot={{ r: 6 }} hide={monthlyVisibleLines.fat === false} />
                    <Line type="monotone" dataKey="faturamentoIgnorado" name="Ganhos Ignorados" stroke="#34d399" strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 5 }} hide={monthlyVisibleLines.fatIgn === false} />
                    <Line type="monotone" dataKey="despesasTotal" name="Gasto Total (c/ Ign.)" stroke="#ef4444" strokeWidth={3} dot={renderMonthlyDot('#ef4444')} activeDot={{ r: 6 }} hide={monthlyVisibleLines.desp === false} />
                    <Line type="monotone" dataKey="despesasIgnoradas" name="Gastos Ignorados" stroke="#fb923c" strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 5 }} hide={monthlyVisibleLines.despIgn === false} />
                    <Line type="monotone" dataKey="lucroTotal" name="Lucro Total" stroke="#06b6d4" strokeWidth={3} dot={renderMonthlyDot('#06b6d4')} activeDot={{ r: 6 }} hide={monthlyVisibleLines.lucro === false} />
                    <Line type="monotone" dataKey="lucroIgnorado" name="Lucro Ignorado" stroke="#38bdf8" strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 5 }} hide={monthlyVisibleLines.lucroIgn === false} />
                  </>
                ) : (
                  <>
                    <Line type="monotone" dataKey="faturamentoNormal" name="Faturamento Bruto" stroke="#10b981" strokeWidth={3} dot={renderMonthlyDot('#10b981')} activeDot={{ r: 6 }} hide={monthlyVisibleLines.fat === false} />
                    <Line type="monotone" dataKey="despesasNormal" name="Gasto Total" stroke="#ef4444" strokeWidth={3} dot={renderMonthlyDot('#ef4444')} activeDot={{ r: 6 }} hide={monthlyVisibleLines.desp === false} />
                    <Line type="monotone" dataKey="lucroNormal" name="Lucro Líquido" stroke="#06b6d4" strokeWidth={3} dot={renderMonthlyDot('#06b6d4')} activeDot={{ r: 6 }} hide={monthlyVisibleLines.lucro === false} />
                  </>
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Interactive Legend Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 border-t border-border/35">
          {monthlyLegendItems.map((item) => {
            const isActive = monthlyVisibleLines[item.key] !== false;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleMonthlyLine(item.key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer select-none whitespace-nowrap ${
                  isActive
                    ? 'bg-muted/35 border-border/70 text-foreground hover:bg-muted/70'
                    : 'bg-transparent border-border/30 text-muted-foreground opacity-45 line-through hover:opacity-75'
                }`}
                title={isActive ? `Clique para ocultar ${item.label}` : `Clique para mostrar ${item.label}`}
              >
                {item.dashed ? (
                  <span
                    className="w-3.5 h-0 border-t-2 border-dashed shrink-0"
                    style={{ borderColor: item.color }}
                  />
                ) : (
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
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
  onOpenIgnoredModal,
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
  | 'onOpenIgnoredModal'
  | 'periodLabel'
  | 'onCyclePeriod'
  | 'hideValues'
  | 'formatCurrency'
>) {
  const [dailyViewMode, setDailyViewMode] = useState<'default' | 'compare' | 'ignored_only'>('default');

  const lastDailyPoint = dailyTrendData.length > 0 ? dailyTrendData[dailyTrendData.length - 1] : null;
  const hasIgnoredCurrent =
    ignoredSummary.periodCount > 0 ||
    Boolean(
      lastDailyPoint &&
        ((lastDailyPoint.ignoredCountCum || 0) > 0 ||
          (lastDailyPoint.FaturamentoIgnorado || 0) > 0 ||
          (lastDailyPoint.DespesasTotaisIgnoradas || 0) > 0)
    );
  const hasIgnoredPast = Boolean(
    lastDailyPoint &&
      ((lastDailyPoint.ignoredCountAntCum || 0) > 0 ||
        (lastDailyPoint.FaturamentoAntIgnorado || 0) > 0 ||
        (lastDailyPoint.DespesasTotaisAntIgnoradas || 0) > 0)
  );
  const hasAnyIgnoredInCompare = hasIgnoredCurrent || hasIgnoredPast;

  const showPastOverlay = visibleLines.ShowPastComparison !== false;

  const dailyLegendItems = useMemo(() => {
    if (dailyViewMode === 'ignored_only') {
      return [
        { key: 'FaturamentoIgnorado', label: 'Ganhos Ignorados', color: '#f59e0b', dashed: false },
        { key: 'DespesasTotaisIgnoradas', label: 'Despesas Ignoradas', color: '#fb923c', dashed: false },
        { key: 'LucroPatrimonioIgnorado', label: 'Resultado Ignorado', color: '#06b6d4', dashed: false },
      ];
    }

    const baseSeries = [
      {
        key: 'Faturamento',
        label: showIgnoredInCharts && hasIgnoredCurrent ? 'Faturamento Total' : 'Faturamento',
        color: '#10b981',
        dashed: false,
      },
      {
        key: 'DespesasTotais',
        label: showIgnoredInCharts && hasIgnoredCurrent ? 'Despesas Totais (c/ Ign.)' : 'Despesas Totais',
        color: '#ef4444',
        dashed: false,
      },
      {
        key: 'LucroPatrimonio',
        label: showIgnoredInCharts && hasIgnoredCurrent ? 'Lucro Líquido Total' : 'Lucro Líquido',
        color: '#06b6d4',
        dashed: false,
      },
      {
        key: 'DespesasOperacionais',
        label: 'Despesas Op.',
        color: '#f59e0b',
        dashed: false,
      },
      {
        key: 'DespesasPessoais',
        label: 'Despesas Pess.',
        color: '#a855f7',
        dashed: false,
      },
      {
        key: 'LucroLiquido',
        label: 'Lucro do Caixa',
        color: '#3b82f6',
        dashed: false,
      },
    ];

    if (dailyViewMode === 'default' && showIgnoredInCharts && hasIgnoredCurrent) {
      return [
        ...baseSeries,
        { key: 'FaturamentoIgnorado', label: 'Fat. Ignorado', color: '#34d399', dashed: true },
        { key: 'DespesasTotaisIgnoradas', label: 'Desp. Ignoradas', color: '#fb923c', dashed: true },
        { key: 'LucroPatrimonioIgnorado', label: 'Lucro Ignorado', color: '#38bdf8', dashed: true },
      ];
    }

    if (dailyViewMode === 'compare') {
      return [
        ...baseSeries,
        { key: 'ShowPastComparison', label: 'Período Anterior', color: '#94a3b8', dashed: true },
      ];
    }

    return baseSeries;
  }, [dailyViewMode, showIgnoredInCharts, hasIgnoredCurrent]);

  const formatDeltaPct = (curr: number, prev: number) => {
    if (prev === 0) return curr > 0 ? '+100%' : '0%';
    const pct = ((curr - prev) / Math.abs(prev)) * 100;
    return `${pct >= 0 ? '+' : ''}${pct.toFixed(0)}%`;
  };

  return (
    <>
      {/* Daily/Weekly Trend */}
      <Card className="border border-border/80 shadow-xs rounded-2xl overflow-hidden">
        <CardHeader className="pb-3 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-violet-500 shrink-0" />
                <CardTitle className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
                  Evolução {chartDataResult.scaleLabel === 'Semanal' ? 'Semanal' : 'Diária'}
                </CardTitle>
              </div>
              <CardDescription className="text-xs mt-0.5">
                {dailyViewMode === 'ignored_only'
                  ? 'Evolução acumulada apenas dos lançamentos ignorados no período. Clique na legenda para alternar linhas.'
                  : dailyViewMode === 'compare'
                    ? showIgnoredInCharts
                      ? 'Comparando Período Atual vs Anterior considerando os ignorados em ambos os períodos.'
                      : 'Comparando Período Atual vs Anterior (somente lançamentos normais, sem ignorados).'
                    : showIgnoredInCharts && hasIgnoredCurrent
                      ? 'Linha principal com o Total (Normal + Ignorado) e linha tracejada separada para os Ignorados.'
                      : 'Faturamento, despesas e lucro acumulado no período. Clique na legenda abaixo para ativar ou desativar linhas.'}
              </CardDescription>
            </div>

            <button
              type="button"
              onClick={onCyclePeriod}
              title="Clique para alternar período (30 dias ➔ 90 dias ➔ Este Ano)"
              className="h-8 group inline-flex items-center gap-1.5 px-3 bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/30 hover:border-violet-500/60 text-violet-600 dark:text-violet-400 text-[11px] font-black rounded-xl transition-all duration-200 cursor-pointer active:scale-95 select-none shrink-0 whitespace-nowrap self-start sm:self-auto"
            >
              <span>{periodLabel} • {chartDataResult.scaleLabel}</span>
              <RotateCw className="w-3 h-3 opacity-75 group-hover:rotate-180 transition-transform duration-500" />
            </button>
          </div>

          {/* Aligned Control Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border/40">
            <div className="h-8 inline-flex items-center gap-0.5 bg-muted/60 p-0.5 rounded-xl border border-border/60 shrink-0">
              {(
                [
                  { id: 'default', label: 'Padrão' },
                  { id: 'compare', label: 'Comparar' },
                  {
                    id: 'ignored_only',
                    label: `Só Ignorados${(ignoredSummary.periodCount || ignoredSummary.allCount) > 0 ? ` (${ignoredSummary.periodCount || ignoredSummary.allCount})` : ''}`,
                  },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setDailyViewMode(mode.id)}
                  className={`h-7 px-2.5 text-[11px] font-extrabold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    dailyViewMode === mode.id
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

            <div className="flex flex-wrap items-center gap-1.5">
              {(hasAnyIgnoredInCompare || ignoredSummary.allCount > 0) && dailyViewMode !== 'ignored_only' && (
                <button
                  type="button"
                  onClick={onToggleShowIgnored}
                  className={`h-8 inline-flex items-center gap-1.5 px-2.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    showIgnoredInCharts
                      ? 'bg-amber-500/15 border-amber-500/45 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25'
                      : 'bg-muted/40 border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/70'
                  }`}
                  title={
                    dailyViewMode === 'compare'
                      ? showIgnoredInCharts
                        ? 'Desativar ignorados na comparação entre períodos'
                        : 'Incluir lançamentos ignorados tanto no período atual quanto no anterior'
                      : showIgnoredInCharts
                        ? 'Ocultar lançamentos ignorados deste gráfico'
                        : 'Mostrar Total na linha principal e Ignorados tracejados'
                  }
                >
                  {showIgnoredInCharts ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
                  <span>
                    {showIgnoredInCharts
                      ? `Com ignorados (${ignoredSummary.periodCount || ignoredSummary.allCount})`
                      : `Mostrar ignorados (${ignoredSummary.periodCount || ignoredSummary.allCount})`}
                  </span>
                </button>
              )}

              {onOpenIgnoredModal && (
                <button
                  type="button"
                  onClick={onOpenIgnoredModal}
                  className={`h-8 inline-flex items-center gap-1.5 px-2.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    ignoredSummary.periodCount > 0 || ignoredSummary.allCount > 0
                      ? 'bg-amber-500/10 border-amber-500/35 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20'
                      : 'bg-muted/30 border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/60'
                  }`}
                  title="Abrir lista e gerenciar lançamentos ignorados"
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>Ignorados ({ignoredSummary.periodCount || ignoredSummary.allCount})</span>
                </button>
              )}
            </div>
          </div>

          {/* Context Summary Strip */}
          {lastDailyPoint && dailyViewMode === 'compare' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
              {(() => {
                const currFat = showIgnoredInCharts ? lastDailyPoint.FaturamentoTotal : lastDailyPoint.FaturamentoNormal;
                const currDesp = showIgnoredInCharts ? lastDailyPoint.DespesasTotaisTotal : lastDailyPoint.DespesasTotaisNormal;
                const pastFat = showIgnoredInCharts ? lastDailyPoint.FaturamentoAntTotal : lastDailyPoint.FaturamentoAntNormal;
                const pastDesp = showIgnoredInCharts ? lastDailyPoint.DespesasTotaisAntTotal : lastDailyPoint.DespesasTotaisAntNormal;
                const currLuc = showIgnoredInCharts ? lastDailyPoint.LucroPatrimonioTotal : lastDailyPoint.LucroPatrimonioNormal;
                const pastLuc = showIgnoredInCharts ? lastDailyPoint.LucroPatrimonioAntTotal : lastDailyPoint.LucroPatrimonioAntNormal;
                return (
                  <>
                    <div className="flex flex-col gap-0.5 px-2.5 py-1.5 rounded-xl bg-muted/25 border border-border/50">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-foreground">
                          Período Atual {showIgnoredInCharts && hasIgnoredCurrent ? '(c/ Ign.)' : ''}
                        </span>
                        <span className="font-mono tabular-nums text-[10px] font-black text-emerald-500">
                          {formatDeltaPct(currFat, pastFat)} fat.
                        </span>
                      </div>
                      <span className="font-mono tabular-nums font-extrabold text-foreground">
                        {formatCurrency(currFat)} · -{formatCurrency(currDesp)}
                      </span>
                    </div>

                    <div className="flex flex-col gap-0.5 px-2.5 py-1.5 rounded-xl bg-muted/20 border border-border/40">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-muted-foreground">
                          Período Anterior {showIgnoredInCharts && hasIgnoredPast ? '(c/ Ign.)' : ''}
                        </span>
                        {showIgnoredInCharts && (hasIgnoredCurrent || hasIgnoredPast) && (
                          <span className="text-[9.5px] font-bold text-amber-500 tabular-nums">
                            {lastDailyPoint.ignoredCountCum || 0} / {lastDailyPoint.ignoredCountAntCum || 0} ign.
                          </span>
                        )}
                      </div>
                      <span className="font-mono tabular-nums font-extrabold text-muted-foreground">
                        {formatCurrency(pastFat)} · -{formatCurrency(pastDesp)}
                      </span>
                    </div>

                    <div
                      className={`flex flex-col gap-0.5 px-2.5 py-1.5 rounded-xl border ${
                        showIgnoredInCharts && hasAnyIgnoredInCompare
                          ? 'bg-amber-500/10 border-amber-500/25'
                          : 'bg-cyan-500/10 border-cyan-500/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-foreground">
                          Lucro Atual vs Anterior
                        </span>
                        <span
                          className={`font-mono tabular-nums text-[10px] font-black ${
                            currLuc >= pastLuc ? 'text-emerald-500' : 'text-rose-500'
                          }`}
                        >
                          {formatDeltaPct(currLuc, pastLuc)}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums font-extrabold text-cyan-600 dark:text-cyan-400">
                        {formatCurrency(currLuc)} vs {formatCurrency(pastLuc)}
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>
          ) : (
            hasIgnoredCurrent &&
            lastDailyPoint && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-muted/25 border border-border/40">
                  <span className="font-bold text-muted-foreground">Normal (Base)</span>
                  <span className="font-mono tabular-nums font-extrabold text-foreground">
                    {formatCurrency(lastDailyPoint.FaturamentoNormal)} · -{formatCurrency(lastDailyPoint.DespesasTotaisNormal)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25">
                  <span className="font-bold text-amber-600 dark:text-amber-400">
                    Ignorado ({lastDailyPoint.ignoredCountCum || ignoredSummary.periodCount})
                  </span>
                  <span className="font-mono tabular-nums font-extrabold text-amber-600 dark:text-amber-400">
                    +{formatCurrency(lastDailyPoint.FaturamentoIgnorado)} · -{formatCurrency(lastDailyPoint.DespesasTotaisIgnoradas)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">Total (c/ Ign.)</span>
                  <span className="font-mono tabular-nums font-extrabold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(lastDailyPoint.FaturamentoTotal)} · -{formatCurrency(lastDailyPoint.DespesasTotaisTotal)}
                  </span>
                </div>
              </div>
            )
          )}
        </CardHeader>

        <CardContent className="w-full pt-2 pb-4 space-y-2.5">
          {dailyViewMode === 'ignored_only' && !hasIgnoredCurrent ? (
            <div className="h-[290px] flex flex-col items-center justify-center gap-2.5 border border-dashed border-border/50 rounded-2xl bg-muted/10 px-4 text-center">
              <EyeOff className="w-6 h-6 text-muted-foreground/60" />
              <p className="text-xs font-semibold text-muted-foreground">
                Nenhum lançamento marcado como ignorado no período selecionado.
              </p>
              {onOpenIgnoredModal && (
                <button
                  type="button"
                  onClick={onOpenIgnoredModal}
                  className="h-8 px-3 rounded-xl border border-border bg-card hover:bg-muted text-xs font-bold text-foreground cursor-pointer"
                >
                  Ver todos os ignorados ({ignoredSummary.allCount})
                </button>
              )}
            </div>
          ) : (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailyTrendData} margin={{ top: 12, right: 14, left: -14, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} tickFormatter={(val) => `R$ ${Math.round(val).toLocaleString('pt-BR')}`} />
                  <RechartsTooltip
                    allowEscapeViewBox={{ x: false, y: false }}
                    wrapperStyle={{ zIndex: 50, maxWidth: 'calc(100vw - 24px)', pointerEvents: 'none' }}
                    cursor={{ stroke: '#27272a', strokeWidth: 1 }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload || !payload.length) return null;
                      const data = payload[0].payload;
                      const showCompare = dailyViewMode === 'compare';
                      const showIgnOnly = dailyViewMode === 'ignored_only';
                      const dayHasIgn =
                        (data.ignoredCountCum || 0) > 0 ||
                        (data.FaturamentoIgnorado || 0) > 0 ||
                        (data.DespesasTotaisIgnoradas || 0) > 0;
                      const pastHasIgn =
                        (data.ignoredCountAntCum || 0) > 0 ||
                        (data.FaturamentoAntIgnorado || 0) > 0 ||
                        (data.DespesasTotaisAntIgnoradas || 0) > 0;

                      const currFatVal = showIgnoredInCharts ? data.FaturamentoTotal : data.FaturamentoNormal;
                      const currDespVal = showIgnoredInCharts ? data.DespesasTotaisTotal : data.DespesasTotaisNormal;
                      const currLucVal = showIgnoredInCharts ? data.LucroPatrimonioTotal : data.LucroPatrimonioNormal;
                      const currOpVal = showIgnoredInCharts ? data.DespesasOperacionaisTotal : data.DespesasOperacionaisNormal;
                      const currPerVal = showIgnoredInCharts ? data.DespesasPessoaisTotal : data.DespesasPessoaisNormal;
                      const currCaixaVal = showIgnoredInCharts ? data.LucroLiquidoTotal : data.LucroLiquidoNormal;

                      const pastFatVal = showIgnoredInCharts ? data.FaturamentoAntTotal : data.FaturamentoAntNormal;
                      const pastDespVal = showIgnoredInCharts ? data.DespesasTotaisAntTotal : data.DespesasTotaisAntNormal;
                      const pastLucVal = showIgnoredInCharts ? data.LucroPatrimonioAntTotal : data.LucroPatrimonioAntNormal;
                      const pastOpVal = showIgnoredInCharts ? data.DespesasOperacionaisAntTotal : data.DespesasOperacionaisAntNormal;
                      const pastPerVal = showIgnoredInCharts ? data.DespesasPessoaisAntTotal : data.DespesasPessoaisAntNormal;
                      const pastCaixaVal = showIgnoredInCharts ? data.LucroLiquidoAntTotal : data.LucroLiquidoAntNormal;

                      return (
                        <div className="bg-zinc-950/95 backdrop-blur-md border border-zinc-800/90 p-3 rounded-2xl shadow-2xl space-y-2 w-[242px] sm:w-[282px] max-w-[calc(100vw-28px)] overflow-hidden">
                          <div className="flex items-center justify-between gap-2 border-b border-zinc-800/80 pb-1.5">
                            <p className="text-[11px] font-black text-zinc-100 tracking-wide uppercase truncate">
                              {chartDataResult.scaleLabel === 'Semanal' ? `Semana: ${label}` : `Dia: ${label}`}
                            </p>
                            {dayHasIgn && (
                              <span className="text-[10px] font-bold text-amber-400 tabular-nums shrink-0">
                                {data.ignoredCountCum || 0} ign.
                              </span>
                            )}
                          </div>

                          {showIgnOnly ? (
                            <div className="space-y-1.5 text-[10.5px]">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-amber-400 font-bold">Ganhos Ignorados</span>
                                <span className="font-mono tabular-nums font-black text-amber-300 shrink-0">
                                  +{formatCurrency(data.FaturamentoIgnorado)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-orange-400 font-bold">Despesas Ignoradas</span>
                                <span className="font-mono tabular-nums font-black text-orange-300 shrink-0">
                                  -{formatCurrency(data.DespesasTotaisIgnoradas)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2 pt-1 border-t border-zinc-800/70">
                                <span className="text-cyan-400 font-bold">Resultado Ignorado</span>
                                <span className="font-mono tabular-nums font-black text-cyan-300 shrink-0">
                                  {formatCurrency(data.LucroPatrimonioIgnorado)}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <>
                              {/* Período Atual */}
                              <div className="space-y-1.5 text-[10.5px]">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-[9.5px] font-black text-zinc-400 uppercase tracking-wide">
                                    Período Atual {showIgnoredInCharts && dayHasIgn ? '(Total c/ Ign.)' : '(Normal)'}
                                  </p>
                                </div>

                                {visibleLines.Faturamento !== false && (
                                  <div className="space-y-0.5">
                                    <div className="flex items-baseline justify-between gap-2">
                                      <span className="font-bold text-emerald-400">Faturamento</span>
                                      <span className="font-mono tabular-nums font-black text-emerald-300 shrink-0">
                                        {formatCurrency(currFatVal)}
                                      </span>
                                    </div>
                                    {showIgnoredInCharts && dayHasIgn && (
                                      <div className="flex flex-wrap items-center justify-between gap-x-2 pl-2 border-l-2 border-amber-500/45 text-[9.5px] font-mono tabular-nums">
                                        <span className="text-zinc-400">Norm: <strong className="text-zinc-200">{formatCurrency(data.FaturamentoNormal)}</strong></span>
                                        <span className="text-amber-400 font-bold">Ign: +{formatCurrency(data.FaturamentoIgnorado)}</span>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {visibleLines.DespesasTotais !== false && (
                                  <div className="space-y-0.5">
                                    <div className="flex items-baseline justify-between gap-2">
                                      <span className="font-bold text-rose-400">Despesas Totais</span>
                                      <span className="font-mono tabular-nums font-black text-rose-300 shrink-0">
                                        {formatCurrency(currDespVal)}
                                      </span>
                                    </div>
                                    {showIgnoredInCharts && dayHasIgn && (
                                      <div className="flex flex-wrap items-center justify-between gap-x-2 pl-2 border-l-2 border-amber-500/45 text-[9.5px] font-mono tabular-nums">
                                        <span className="text-zinc-400">Norm: <strong className="text-zinc-200">{formatCurrency(data.DespesasTotaisNormal)}</strong></span>
                                        <span className="text-amber-400 font-bold">Ign: +{formatCurrency(data.DespesasTotaisIgnoradas)}</span>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {visibleLines.LucroPatrimonio !== false && (
                                  <div className="space-y-0.5 pt-1 border-t border-zinc-800/70">
                                    <div className="flex items-baseline justify-between gap-2">
                                      <span className="font-bold text-cyan-400">Lucro Líquido</span>
                                      <span className="font-mono tabular-nums font-black text-cyan-300 shrink-0">
                                        {formatCurrency(currLucVal)}
                                      </span>
                                    </div>
                                    {showIgnoredInCharts && dayHasIgn && (
                                      <div className="flex flex-wrap items-center justify-between gap-x-2 pl-2 border-l-2 border-amber-500/45 text-[9.5px] font-mono tabular-nums">
                                        <span className="text-zinc-400">Norm: <strong className="text-zinc-200">{formatCurrency(data.LucroPatrimonioNormal)}</strong></span>
                                        <span className={`font-bold ${(data.LucroPatrimonioIgnorado || 0) >= 0 ? 'text-amber-400' : 'text-orange-400'}`}>
                                          Ign: {(data.LucroPatrimonioIgnorado || 0) >= 0 ? '+' : ''}{formatCurrency(data.LucroPatrimonioIgnorado)}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {(visibleLines.DespesasOperacionais || visibleLines.DespesasPessoais || visibleLines.LucroLiquido) && (
                                  <div className="pt-1 border-t border-zinc-800/60 space-y-0.5 text-[9.5px]">
                                    {visibleLines.DespesasOperacionais && (
                                      <p className="flex items-center justify-between gap-2">
                                        <span className="text-zinc-400 truncate">Despesas Op.:</span>
                                        <span className="font-mono tabular-nums text-amber-400 font-bold shrink-0">{formatCurrency(currOpVal)}</span>
                                      </p>
                                    )}
                                    {visibleLines.DespesasPessoais && (
                                      <p className="flex items-center justify-between gap-2">
                                        <span className="text-zinc-400 truncate">Despesas Pess.:</span>
                                        <span className="font-mono tabular-nums text-purple-400 font-bold shrink-0">{formatCurrency(currPerVal)}</span>
                                      </p>
                                    )}
                                    {visibleLines.LucroLiquido && (
                                      <p className="flex items-center justify-between gap-2">
                                        <span className="text-zinc-400 truncate">Lucro do Caixa:</span>
                                        <span className="font-mono tabular-nums text-blue-400 font-bold shrink-0">{formatCurrency(currCaixaVal)}</span>
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Período Anterior (Somente no modo Comparar) */}
                              {showCompare && showPastOverlay && (
                                <div className="space-y-1.5 pt-1.5 border-t border-zinc-800/80 text-[10px]">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-[9.5px] font-black text-zinc-500 uppercase tracking-wide">
                                      Período Anterior {showIgnoredInCharts && pastHasIgn ? '(c/ Ign.)' : '(Base)'}
                                    </p>
                                    {showIgnoredInCharts && pastHasIgn && (
                                      <span className="text-[9.5px] font-bold text-amber-400/90 tabular-nums">
                                        {data.ignoredCountAntCum} ign.
                                      </span>
                                    )}
                                  </div>

                                  <div className="pl-2 border-l border-zinc-800 space-y-1">
                                    {visibleLines.Faturamento !== false && (
                                      <div>
                                        <p className="font-bold flex items-center justify-between gap-2">
                                          <span className="text-zinc-400 truncate">Faturamento:</span>
                                          <span className="font-mono tabular-nums text-emerald-400/80 font-bold shrink-0">
                                            {formatCurrency(pastFatVal)} ({formatDeltaPct(currFatVal, pastFatVal)})
                                          </span>
                                        </p>
                                        {showIgnoredInCharts && pastHasIgn && (
                                          <p className="text-[9px] font-mono tabular-nums text-zinc-500">
                                            Norm: {formatCurrency(data.FaturamentoAntNormal)} · Ign: +{formatCurrency(data.FaturamentoAntIgnorado)}
                                          </p>
                                        )}
                                      </div>
                                    )}

                                    {visibleLines.DespesasTotais !== false && (
                                      <div>
                                        <p className="font-bold flex items-center justify-between gap-2">
                                          <span className="text-zinc-400 truncate">Despesas Totais:</span>
                                          <span className="font-mono tabular-nums text-rose-400/80 font-bold shrink-0">
                                            {formatCurrency(pastDespVal)} ({formatDeltaPct(currDespVal, pastDespVal)})
                                          </span>
                                        </p>
                                        {showIgnoredInCharts && pastHasIgn && (
                                          <p className="text-[9px] font-mono tabular-nums text-zinc-500">
                                            Norm: {formatCurrency(data.DespesasTotaisAntNormal)} · Ign: +{formatCurrency(data.DespesasTotaisAntIgnoradas)}
                                          </p>
                                        )}
                                      </div>
                                    )}

                                    {visibleLines.LucroPatrimonio !== false && (
                                      <div>
                                        <p className="font-bold flex items-center justify-between gap-2">
                                          <span className="text-zinc-400 truncate">Lucro Líquido:</span>
                                          <span className="font-mono tabular-nums text-cyan-400/80 font-bold shrink-0">
                                            {formatCurrency(pastLucVal)} ({formatDeltaPct(currLucVal, pastLucVal)})
                                          </span>
                                        </p>
                                        {showIgnoredInCharts && pastHasIgn && (
                                          <p className="text-[9px] font-mono tabular-nums text-zinc-500">
                                            Norm: {formatCurrency(data.LucroPatrimonioAntNormal)} · Ign: {data.LucroPatrimonioAntIgnorado >= 0 ? '+' : ''}{formatCurrency(data.LucroPatrimonioAntIgnorado)}
                                          </p>
                                        )}
                                      </div>
                                    )}

                                    {visibleLines.DespesasOperacionais && (
                                      <p className="font-bold flex items-center justify-between gap-2">
                                        <span className="text-zinc-500 truncate">Despesas Op.:</span>
                                        <span className="font-mono tabular-nums text-amber-500/80 font-bold shrink-0">{formatCurrency(pastOpVal)}</span>
                                      </p>
                                    )}
                                    {visibleLines.DespesasPessoais && (
                                      <p className="font-bold flex items-center justify-between gap-2">
                                        <span className="text-zinc-500 truncate">Despesas Pess.:</span>
                                        <span className="font-mono tabular-nums text-purple-500/80 font-bold shrink-0">{formatCurrency(pastPerVal)}</span>
                                      </p>
                                    )}
                                    {visibleLines.LucroLiquido && (
                                      <p className="font-bold flex items-center justify-between gap-2">
                                        <span className="text-zinc-500 truncate">Lucro do Caixa:</span>
                                        <span className="font-mono tabular-nums text-blue-500/80 font-bold shrink-0">{formatCurrency(pastCaixaVal)}</span>
                                      </p>
                                    )}
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    }}
                  />

                  {dailyViewMode === 'ignored_only' ? (
                    <>
                      <Line type="monotone" name="Ganhos Ignorados" dataKey="FaturamentoIgnorado" stroke="#f59e0b" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} hide={visibleLines.FaturamentoIgnorado === false} />
                      <Line type="monotone" name="Despesas Ignoradas" dataKey="DespesasTotaisIgnoradas" stroke="#fb923c" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} hide={visibleLines.DespesasTotaisIgnoradas === false} />
                      <Line type="monotone" name="Resultado Ignorado" dataKey="LucroPatrimonioIgnorado" stroke="#06b6d4" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} hide={visibleLines.LucroPatrimonioIgnorado === false} />
                    </>
                  ) : dailyViewMode === 'compare' ? (
                    <>
                      {/* Atual: Total se showIgnoredInCharts ativo, senão Normal */}
                      <Line type="monotone" name="Faturamento" dataKey={showIgnoredInCharts ? 'FaturamentoTotal' : 'FaturamentoNormal'} stroke="#10b981" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} hide={visibleLines.Faturamento === false} />
                      <Line type="monotone" name="Faturamento (Ant)" dataKey={showIgnoredInCharts ? 'FaturamentoAntTotal' : 'FaturamentoAntNormal'} stroke="#10b981" strokeWidth={2} opacity={0.4} strokeDasharray="5 5" dot={false} activeDot={{ r: 4 }} hide={visibleLines.Faturamento === false || !showPastOverlay} />

                      <Line type="monotone" name="Despesas Totais" dataKey={showIgnoredInCharts ? 'DespesasTotaisTotal' : 'DespesasTotaisNormal'} stroke="#ef4444" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} hide={visibleLines.DespesasTotais === false} />
                      <Line type="monotone" name="Despesas Totais (Ant)" dataKey={showIgnoredInCharts ? 'DespesasTotaisAntTotal' : 'DespesasTotaisAntNormal'} stroke="#ef4444" strokeWidth={2} opacity={0.4} strokeDasharray="5 5" dot={false} activeDot={{ r: 4 }} hide={visibleLines.DespesasTotais === false || !showPastOverlay} />

                      <Line type="monotone" name="Lucro Líquido" dataKey={showIgnoredInCharts ? 'LucroPatrimonioTotal' : 'LucroPatrimonioNormal'} stroke="#06b6d4" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} hide={visibleLines.LucroPatrimonio === false} />
                      <Line type="monotone" name="Lucro Líquido (Ant)" dataKey={showIgnoredInCharts ? 'LucroPatrimonioAntTotal' : 'LucroPatrimonioAntNormal'} stroke="#06b6d4" strokeWidth={2} opacity={0.4} strokeDasharray="5 5" dot={false} activeDot={{ r: 4 }} hide={visibleLines.LucroPatrimonio === false || !showPastOverlay} />

                      <Line type="monotone" name="Despesas Op." dataKey={showIgnoredInCharts ? 'DespesasOperacionaisTotal' : 'DespesasOperacionaisNormal'} stroke="#f59e0b" strokeWidth={2.2} dot={false} activeDot={{ r: 4 }} hide={!visibleLines.DespesasOperacionais} />
                      <Line type="monotone" name="Despesas Op. (Ant)" dataKey={showIgnoredInCharts ? 'DespesasOperacionaisAntTotal' : 'DespesasOperacionaisAntNormal'} stroke="#f59e0b" strokeWidth={1.8} opacity={0.4} strokeDasharray="5 5" dot={false} hide={!visibleLines.DespesasOperacionais || !showPastOverlay} />

                      <Line type="monotone" name="Despesas Pess." dataKey={showIgnoredInCharts ? 'DespesasPessoaisTotal' : 'DespesasPessoaisNormal'} stroke="#a855f7" strokeWidth={2.2} dot={false} activeDot={{ r: 4 }} hide={!visibleLines.DespesasPessoais} />
                      <Line type="monotone" name="Despesas Pess. (Ant)" dataKey={showIgnoredInCharts ? 'DespesasPessoaisAntTotal' : 'DespesasPessoaisAntNormal'} stroke="#a855f7" strokeWidth={1.8} opacity={0.4} strokeDasharray="5 5" dot={false} hide={!visibleLines.DespesasPessoais || !showPastOverlay} />

                      <Line type="monotone" name="Lucro do Caixa" dataKey={showIgnoredInCharts ? 'LucroLiquidoTotal' : 'LucroLiquidoNormal'} stroke="#3b82f6" strokeWidth={2.2} dot={false} activeDot={{ r: 4 }} hide={!visibleLines.LucroLiquido} />
                      <Line type="monotone" name="Lucro do Caixa (Ant)" dataKey={showIgnoredInCharts ? 'LucroLiquidoAntTotal' : 'LucroLiquidoAntNormal'} stroke="#3b82f6" strokeWidth={1.8} opacity={0.4} strokeDasharray="5 5" dot={false} hide={!visibleLines.LucroLiquido || !showPastOverlay} />
                    </>
                  ) : (
                    <>
                      {/* Modo Padrão: se showIgnoredInCharts ativo -> Total na linha principal e Ignorado na linha traçada */}
                      <Line type="monotone" name="Faturamento" dataKey={showIgnoredInCharts ? 'FaturamentoTotal' : 'FaturamentoNormal'} stroke="#10b981" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} hide={visibleLines.Faturamento === false} />
                      {showIgnoredInCharts && hasIgnoredCurrent && (
                        <Line type="monotone" name="Fat. Ignorado" dataKey="FaturamentoIgnorado" stroke="#34d399" strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 4 }} hide={visibleLines.FaturamentoIgnorado === false} />
                      )}

                      <Line type="monotone" name="Despesas Totais" dataKey={showIgnoredInCharts ? 'DespesasTotaisTotal' : 'DespesasTotaisNormal'} stroke="#ef4444" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} hide={visibleLines.DespesasTotais === false} />
                      {showIgnoredInCharts && hasIgnoredCurrent && (
                        <Line type="monotone" name="Desp. Ignoradas" dataKey="DespesasTotaisIgnoradas" stroke="#fb923c" strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 4 }} hide={visibleLines.DespesasTotaisIgnoradas === false} />
                      )}

                      <Line type="monotone" name="Lucro Líquido" dataKey={showIgnoredInCharts ? 'LucroPatrimonioTotal' : 'LucroPatrimonioNormal'} stroke="#06b6d4" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} hide={visibleLines.LucroPatrimonio === false} />
                      {showIgnoredInCharts && hasIgnoredCurrent && (
                        <Line type="monotone" name="Lucro Ignorado" dataKey="LucroPatrimonioIgnorado" stroke="#38bdf8" strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 4 }} hide={visibleLines.LucroPatrimonioIgnorado === false} />
                      )}

                      <Line type="monotone" name="Despesas Operacionais" dataKey={showIgnoredInCharts ? 'DespesasOperacionaisTotal' : 'DespesasOperacionaisNormal'} stroke="#f59e0b" strokeWidth={2.2} dot={false} activeDot={{ r: 4 }} hide={!visibleLines.DespesasOperacionais} />
                      <Line type="monotone" name="Despesas Pessoais" dataKey={showIgnoredInCharts ? 'DespesasPessoaisTotal' : 'DespesasPessoaisNormal'} stroke="#a855f7" strokeWidth={2.2} dot={false} activeDot={{ r: 4 }} hide={!visibleLines.DespesasPessoais} />
                      <Line type="monotone" name="Lucro do Caixa" dataKey={showIgnoredInCharts ? 'LucroLiquidoTotal' : 'LucroLiquidoNormal'} stroke="#3b82f6" strokeWidth={2.2} dot={false} activeDot={{ r: 4 }} hide={!visibleLines.LucroLiquido} />
                    </>
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Interactive Clickable Legend */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 border-t border-border/35">
            {dailyLegendItems.map((item) => {
              const isActive =
                item.key === 'DespesasOperacionais' || item.key === 'DespesasPessoais' || item.key === 'LucroLiquido'
                  ? Boolean(visibleLines[item.key])
                  : visibleLines[item.key] !== false;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onToggleVisibleLine({ dataKey: item.key })}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer select-none whitespace-nowrap ${
                    isActive
                      ? 'bg-muted/35 border-border/70 text-foreground hover:bg-muted/70'
                      : 'bg-transparent border-border/30 text-muted-foreground opacity-45 line-through hover:opacity-75'
                  }`}
                  title={isActive ? `Clique para desativar ${item.label}` : `Clique para ativar ${item.label}`}
                >
                  {item.dashed ? (
                    <span
                      className="w-3.5 h-0 border-t-2 border-dashed shrink-0"
                      style={{ borderColor: item.color }}
                    />
                  ) : (
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                  )}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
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
                      allowEscapeViewBox={{ x: false, y: false }}
                      wrapperStyle={{ zIndex: 50, maxWidth: 'calc(100vw - 24px)', pointerEvents: 'none' }}
                      cursor={{ stroke: '#27272a', strokeWidth: 1 }}
                      content={({ active, payload, label }) => {
                        if (!active || !payload || !payload.length) return null;
                        const data = payload[0].payload;
                        return (
                          <div className="bg-zinc-950/95 backdrop-blur-md border border-zinc-800/80 p-3 rounded-2xl shadow-xl space-y-2 w-[225px] max-w-[calc(100vw-28px)]">
                            <p className="text-[11px] font-black text-zinc-100 tracking-wide uppercase truncate">{label}</p>
                            <div className="space-y-1.5">
                              <p className="text-[10px] font-bold flex items-center justify-between gap-2"><span className="text-zinc-400">Faturamento:</span><span className="font-mono text-zinc-100 shrink-0">{hideValues ? 'R$ •••••' : formatCurrency(data.income)}</span></p>
                              <p className="text-[10px] font-bold flex items-center justify-between gap-2"><span className="text-zinc-400">Gasto Pessoal:</span><span className="font-mono text-zinc-100 shrink-0">{hideValues ? 'R$ •••••' : formatCurrency(data.personalExp)}</span></p>
                              <p className="text-[10px] font-bold flex items-center justify-between gap-2"><span className="text-zinc-400">Gasto Operacional:</span><span className="font-mono text-zinc-100 shrink-0">{hideValues ? 'R$ •••••' : formatCurrency(data.opExpPuro)}</span></p>
                              <div className="border-t border-zinc-800/80 my-1.5" />
                              <p className="text-[10px] font-bold flex items-center justify-between gap-2"><span className="text-sky-400">M. Operacional:</span><span className="font-mono text-sky-300 font-extrabold shrink-0">{data.opMargin.toFixed(1)}%</span></p>
                              <p className="text-[10px] font-bold flex items-center justify-between gap-2"><span className="text-amber-400">M. Pessoal:</span><span className="font-mono text-amber-300 font-extrabold shrink-0">{data.perMargin.toFixed(1)}%</span></p>
                              <p className="text-[10px] font-black flex items-center justify-between gap-2 bg-emerald-500/10 p-1.5 rounded-lg border border-emerald-500/20"><span className="text-emerald-400 font-extrabold">★ M. Líquida:</span><span className="font-mono text-emerald-300 font-black text-xs shrink-0">{data.totalMargin.toFixed(1)}%</span></p>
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
                allowEscapeViewBox={{ x: false, y: false }}
                wrapperStyle={{ zIndex: 50, maxWidth: 'calc(100vw - 24px)', pointerEvents: 'none' }}
                cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                content={({ active, payload, label }) => {
                  if (!active || !payload || !payload.length) return null;
                  const d = payload[0].payload;
                  const hasIgn = (d.incomeIgnored || 0) > 0 || (d.expenseIgnored || 0) > 0 || (d.ignoredCount || 0) > 0;
                  return (
                    <div className="bg-zinc-950/95 backdrop-blur-md border border-zinc-800/90 p-3 rounded-2xl shadow-2xl space-y-2 w-[238px] sm:w-[270px] max-w-[calc(100vw-28px)] overflow-hidden">
                      <div className="flex items-center justify-between gap-2 border-b border-zinc-800/80 pb-1">
                        <p className="text-xs font-black text-zinc-100 truncate">{label}</p>
                        {hasIgn && (
                          <span className="text-[10px] font-bold text-amber-400 shrink-0">{d.ignoredCount} ign.</span>
                        )}
                      </div>
                      {!hasIgn ? (
                        <div className="space-y-1 text-[11px] font-mono tabular-nums">
                          <div className="flex justify-between gap-2">
                            <span className="font-sans text-emerald-400 font-bold">Ganhos Brutos</span>
                            <span className="text-zinc-100 font-black shrink-0">{formatCurrency(d.incomeTotal)}</span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="font-sans text-rose-400 font-bold">Despesas Totais</span>
                            <span className="text-zinc-100 font-black shrink-0">{formatCurrency(d.expenseTotal)}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2 text-[10.5px]">
                          <div className="space-y-0.5">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-bold text-emerald-400">Ganhos (Total)</span>
                              <span className="font-mono tabular-nums font-black text-emerald-300 shrink-0">{formatCurrency(d.incomeTotal)}</span>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 pl-2 border-l-2 border-amber-500/45 text-[9.5px] font-mono tabular-nums">
                              <span className="text-zinc-400">Norm: <strong className="text-zinc-200">{formatCurrency(d.incomeNormal)}</strong></span>
                              <span className="text-amber-400 font-bold">Ign: +{formatCurrency(d.incomeIgnored)}</span>
                            </div>
                          </div>
                          <div className="space-y-0.5">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-bold text-rose-400">Despesas (Total)</span>
                              <span className="font-mono tabular-nums font-black text-rose-300 shrink-0">{formatCurrency(d.expenseTotal)}</span>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 pl-2 border-l-2 border-amber-500/45 text-[9.5px] font-mono tabular-nums">
                              <span className="text-zinc-400">Norm: <strong className="text-zinc-200">{formatCurrency(d.expenseNormal)}</strong></span>
                              <span className="text-amber-400 font-bold">Ign: +{formatCurrency(d.expenseIgnored)}</span>
                            </div>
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
                      allowEscapeViewBox={{ x: false, y: false }}
                      wrapperStyle={{ zIndex: 50, maxWidth: 'calc(100vw - 24px)', pointerEvents: 'none' }}
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const entry = payload[0].payload;
                        const hasIgn = (entry.ignoredValue || 0) > 0;
                        return (
                          <div className="bg-zinc-950/95 backdrop-blur-md border border-zinc-800 p-2.5 rounded-xl shadow-xl text-[11px] space-y-1 w-[205px] max-w-[calc(100vw-28px)] overflow-hidden">
                            <p className="font-black text-zinc-100 truncate">{entry.name}</p>
                            {!hasIgn ? (
                              <p className="font-mono tabular-nums text-emerald-400 font-bold">{formatCurrency(entry.value)}</p>
                            ) : (
                              <div className="space-y-0.5 font-mono tabular-nums text-[10px]">
                                <div className="flex justify-between gap-2"><span className="text-zinc-400 font-sans">Normal:</span><span className="text-zinc-200 shrink-0">{formatCurrency(entry.normalValue)}</span></div>
                                <div className="flex justify-between gap-2"><span className="text-amber-400 font-sans">Ignorado:</span><span className="text-amber-400 font-bold shrink-0">+{formatCurrency(entry.ignoredValue)}</span></div>
                                <div className="flex justify-between gap-2 border-t border-zinc-800 pt-0.5"><span className="text-emerald-400 font-sans font-bold">Total:</span><span className="text-emerald-300 font-black shrink-0">{formatCurrency(entry.totalValue)}</span></div>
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
                      allowEscapeViewBox={{ x: false, y: false }}
                      wrapperStyle={{ zIndex: 50, maxWidth: 'calc(100vw - 24px)', pointerEvents: 'none' }}
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const entry = payload[0].payload;
                        const hasIgn = (entry.ignoredValue || 0) > 0;
                        return (
                          <div className="bg-zinc-950/95 backdrop-blur-md border border-zinc-800 p-2.5 rounded-xl shadow-xl text-[11px] space-y-1 w-[205px] max-w-[calc(100vw-28px)] overflow-hidden">
                            <p className="font-black text-zinc-100 truncate">{entry.name}</p>
                            {!hasIgn ? (
                              <p className="font-mono tabular-nums text-rose-400 font-bold">{formatCurrency(entry.value)}</p>
                            ) : (
                              <div className="space-y-0.5 font-mono tabular-nums text-[10px]">
                                <div className="flex justify-between gap-2"><span className="text-zinc-400 font-sans">Normal:</span><span className="text-zinc-200 shrink-0">{formatCurrency(entry.normalValue)}</span></div>
                                <div className="flex justify-between gap-2"><span className="text-amber-400 font-sans">Ignorado:</span><span className="text-amber-400 font-bold shrink-0">+{formatCurrency(entry.ignoredValue)}</span></div>
                                <div className="flex justify-between gap-2 border-t border-zinc-800 pt-0.5"><span className="text-rose-400 font-sans font-bold">Total:</span><span className="text-rose-300 font-black shrink-0">{formatCurrency(entry.totalValue)}</span></div>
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
