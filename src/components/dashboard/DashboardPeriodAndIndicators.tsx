import React from 'react';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Eye,
  EyeOff,
  TrendingUp,
  TrendingDown,
  Calculator,
  Fuel,
  Landmark,
  Wallet,
  Home,
  SlidersHorizontal,
  PiggyBank,
  MapPin,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { format, isWithinInterval } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { getTodayLocalDateStr } from '../../lib/utils';
import { IndicatorType } from '../IndicatorHistoryModal';
import { parseLocalDate, getCategoryBarColor } from './dashboardUtils';

interface DashboardPeriodAndIndicatorsProps {
  now: Date;
  globalPeriod: string;
  setGlobalPeriod: (p: string) => void;
  customDateRange: { start: string; end: string };
  setCustomDateRange: (r: { start: string; end: string }) => void;
  currentStart: Date;
  currentEnd: Date;
  pastStart: Date;
  pastEnd: Date;
  periodLabel: string;
  onStepPeriod: (dir: -1 | 1) => void;
  showIgnoredInCharts: boolean;
  onToggleShowIgnored: () => void;
  onOpenIgnoredModal: () => void;
  ignoredSummary: any;
  summary: any;
  past: any;
  reserves: any[];
  reserveTransactions: any[];
  settings: any;
  pastPeriodTx: any[];
  totalInReserves: number;
  totalUtilizadosInReservesPeriod: number;
  pastTotalUtilizadosInReservesPeriod: number;
  reserveMovimentacaoPeriod: number;
  totalInvestedInPeriodCurrent: number;
  pastPeriodInvBuysTotal: number;
  totalInvestmentEquity: number;
  currentPeriodDivSum: number;
  currentPeriodInvSells: number;
  actualFuelCost: number;
  estimatedFuelCost: number;
  personalBarCategories: string[];
  groupUnselectedCategories: boolean;
  availablePersonalCategories: string[];
  currentPeriodPersonalCategoryAmounts: Record<string, number>;
  hideValues: boolean;
  formatCurrency: (val: any, ignoreHide?: boolean) => string;
  formatCompactValue: (val: number) => string;
  getTrend: (curr: number, prev: number) => number | null;
  onSelectIndicator: (ind: IndicatorType) => void;
  onOpenPersonalBarConfig: () => void;
  onNavigateReservesHistory: () => void;
  onNavigateInvestmentsHistory: () => void;
}

const PERIOD_BUTTONS = [
  { id: 'today', label: 'Hoje' },
  { id: 'last7Days', label: '7 dias' },
  { id: 'last30Days', label: '30 dias' },
  { id: 'last90Days', label: '90 dias' },
  { id: 'lastMonth', label: 'Mês Passado' },
  { id: 'month', label: 'Mês Atual' },
  { id: 'nextMonth', label: 'Próx. Mês' },
  { id: 'thisYear', label: 'Este Ano' },
  { id: 'lastYear', label: 'Ano Passado' },
  { id: 'custom', label: 'Personalizado' },
];

export function DashboardPeriodAndIndicators({
  now,
  globalPeriod,
  setGlobalPeriod,
  customDateRange,
  setCustomDateRange,
  currentStart,
  currentEnd,
  pastStart,
  pastEnd,
  periodLabel,
  onStepPeriod,
  showIgnoredInCharts,
  onToggleShowIgnored,
  onOpenIgnoredModal,
  ignoredSummary,
  summary,
  past,
  reserves,
  reserveTransactions,
  settings,
  pastPeriodTx,
  totalInReserves,
  totalUtilizadosInReservesPeriod,
  pastTotalUtilizadosInReservesPeriod,
  reserveMovimentacaoPeriod,
  totalInvestedInPeriodCurrent,
  pastPeriodInvBuysTotal,
  totalInvestmentEquity,
  currentPeriodDivSum,
  currentPeriodInvSells,
  actualFuelCost,
  estimatedFuelCost,
  personalBarCategories,
  groupUnselectedCategories,
  availablePersonalCategories,
  currentPeriodPersonalCategoryAmounts,
  hideValues,
  formatCurrency,
  formatCompactValue,
  getTrend,
  onSelectIndicator,
  onOpenPersonalBarConfig,
  onNavigateReservesHistory,
  onNavigateInvestmentsHistory,
}: DashboardPeriodAndIndicatorsProps) {
  const renderTrend = (value: number | null, isExpense = false) => {
    if (value === null) return null;
    const isPositive = value >= 0;
    const Icon = isPositive ? ArrowUpRight : ArrowDownRight;
    const isGood = isExpense ? !isPositive : isPositive;
    const color = isGood ? 'text-emerald-500' : 'text-red-500';
    return (
      <div className={`flex items-center text-xs mt-1 ${color}`}>
        <Icon className="w-3 h-3 mr-1" />
        <span>{isPositive ? '+' : ''}{value.toFixed(1)}% vs período anterior</span>
      </div>
    );
  };

  return (
    <>
      <div className="bg-card border border-border/70 p-3.5 sm:p-4 rounded-2xl shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-border/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-black text-foreground tracking-tight">
                  {periodLabel}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  {format(currentStart, 'dd/MM/yyyy')} — {format(currentEnd, 'dd/MM/yyyy')}
                </span>
              </div>
              <p className="text-[10.5px] text-muted-foreground font-medium capitalize mt-0.5">
                Hoje: {format(now, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => onStepPeriod(-1)}
              className="h-8 px-2.5 rounded-xl border border-border/70 bg-muted/20 hover:bg-muted text-xs font-bold text-foreground flex items-center gap-1 transition-all cursor-pointer"
              title="Período / Mês Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden xs:inline">Anterior</span>
            </button>

            {globalPeriod !== 'month' && (
              <button
                type="button"
                onClick={() => setGlobalPeriod('month')}
                className="h-8 px-2.5 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary/20 text-[11px] font-extrabold text-primary flex items-center gap-1 transition-all cursor-pointer"
                title="Voltar para o Mês Atual"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Mês Atual</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onStepPeriod(1)}
              className="h-8 px-2.5 rounded-xl border border-border/70 bg-muted/20 hover:bg-muted text-xs font-bold text-foreground flex items-center gap-1 transition-all cursor-pointer"
              title="Próximo Período / Mês"
            >
              <span className="hidden xs:inline">Próximo</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex overflow-x-auto scrollbar-none gap-1.5 p-1 bg-muted/25 border border-border/40 rounded-xl w-full max-w-full">
          {PERIOD_BUTTONS.map((period) => {
            const isSelected = globalPeriod === period.id;
            return (
              <button
                key={period.id}
                type="button"
                onClick={() => setGlobalPeriod(period.id)}
                className="relative px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap focus:outline-none shrink-0 text-center active:scale-95 cursor-pointer"
                style={{ WebkitTapHighlightColor: 'transparent' }}
              >
                {isSelected && (
                  <motion.span
                    layoutId="dashboard-active-period"
                    className="absolute inset-0 bg-background border border-border/60 shadow-xs rounded-lg"
                    transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  />
                )}
                <span className={`relative z-10 transition-colors duration-200 ${isSelected ? 'text-foreground font-black' : 'text-muted-foreground hover:text-foreground'}`}>
                  {period.label}
                </span>
              </button>
            );
          })}
        </div>

        {globalPeriod === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/40 animate-in fade-in slide-in-from-top-2">
            <span className="text-muted-foreground text-xs font-bold">Intervalo de Datas:</span>
            <input
              type="date"
              className="bg-background border border-border/60 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary outline-none"
              value={customDateRange?.start || ''}
              onChange={(e) => setCustomDateRange({ start: e.target.value, end: customDateRange?.end || getTodayLocalDateStr() })}
            />
            <span className="text-muted-foreground text-xs font-bold">até</span>
            <input
              type="date"
              className="bg-background border border-border/60 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary outline-none"
              value={customDateRange?.end || ''}
              onChange={(e) => setCustomDateRange({ start: customDateRange?.start || getTodayLocalDateStr(), end: e.target.value })}
            />
          </div>
        )}

        <div
          className={`flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border/40 ${
            showIgnoredInCharts ? 'text-amber-700 dark:text-amber-300' : 'text-muted-foreground'
          }`}
        >
          <div className="flex items-center gap-2 text-xs min-w-0">
            {showIgnoredInCharts ? (
              <Eye className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            )}
            <span className="font-semibold leading-snug">
              {ignoredSummary.allCount === 0 ? (
                'Nenhum lançamento ou despesa ignorado nos gráficos no momento.'
              ) : showIgnoredInCharts ? (
                <>
                  <strong>Gráficos incluem ignorados</strong> (separados por série/detalhe)
                  {ignoredSummary.periodCount > 0 && (
                    <span className="text-muted-foreground font-medium ml-1 font-mono tabular-nums">
                      · {ignoredSummary.periodIncomeItems.length > 0 ? `+${formatCurrency(ignoredSummary.periodIncomeTotal)} ganhos ign.` : ''}
                      {ignoredSummary.periodIncomeItems.length > 0 && ignoredSummary.periodExpenseItems.length > 0 ? ' · ' : ''}
                      {ignoredSummary.periodExpenseItems.length > 0 ? `${formatCurrency(ignoredSummary.periodExpenseTotal)} desp. ign.` : ''}
                    </span>
                  )}
                </>
              ) : ignoredSummary.periodCount > 0 ? (
                <>
                  <strong>{ignoredSummary.periodCount}</strong> {ignoredSummary.periodCount === 1 ? 'item ignorado' : 'itens ignorados'} neste período{' '}
                  <span className="font-mono tabular-nums">
                    ({ignoredSummary.periodIncomeItems.length > 0 ? `+${formatCurrency(ignoredSummary.periodIncomeTotal)} ganhos` : ''}
                    {ignoredSummary.periodIncomeItems.length > 0 && ignoredSummary.periodExpenseItems.length > 0 ? ' · ' : ''}
                    {ignoredSummary.periodExpenseItems.length > 0 ? `-${formatCurrency(ignoredSummary.periodExpenseTotal)} desp.` : ''})
                  </span>
                </>
              ) : (
                <>
                  <strong>{ignoredSummary.allCount}</strong> {ignoredSummary.allCount === 1 ? 'item ignorado' : 'itens ignorados'} em outros períodos
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {ignoredSummary.allCount > 0 && (
              <button
                type="button"
                onClick={onOpenIgnoredModal}
                className="h-7 px-2.5 rounded-lg border border-border/70 bg-muted/30 hover:bg-muted text-[11px] font-bold text-foreground transition-colors cursor-pointer"
              >
                Ver lista ({ignoredSummary.allCount})
              </button>
            )}
            <button
              type="button"
              onClick={onToggleShowIgnored}
              className={`h-7 px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                showIgnoredInCharts
                  ? 'bg-amber-500 text-white border-amber-500 shadow-2xs hover:bg-amber-600'
                  : 'bg-card border-border/70 text-foreground hover:bg-muted/50'
              }`}
            >
              {showIgnoredInCharts ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              <span>{showIgnoredInCharts ? 'Ocultar ignorados' : 'Mostrar ignorados nos gráficos'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Analytics Main Indicators */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-2.5">
        {/* 1. Faturamento Bruto */}
        {(() => {
          const totalInflow = summary.totalIncome + (summary.rendimentosReserva || 0);
          const segments = [
            { label: 'Caixa', val: summary.totalIncome, pct: totalInflow > 0 ? (summary.totalIncome / totalInflow) * 100 : 0, color: 'bg-emerald-500', textColor: 'text-emerald-500', textBoldColor: 'text-emerald-600 dark:text-emerald-400', format: formatCompactValue(summary.totalIncome) },
            { label: 'Proventos', val: summary.rendimentosReserva || 0, pct: totalInflow > 0 ? ((summary.rendimentosReserva || 0) / totalInflow) * 100 : 0, color: 'bg-purple-500', textColor: 'text-purple-500', textBoldColor: 'text-purple-600 dark:text-purple-400', format: formatCompactValue(summary.rendimentosReserva || 0) },
          ]
            .filter((s) => s.val > 0)
            .sort((a, b) => b.val - a.val);
          return (
            <Card
              onClick={() => onSelectIndicator('faturamento_bruto')}
              className="border border-border/70 hover:border-emerald-500/50 shadow-2xs hover:shadow-md transition-all duration-200 bg-card/95 flex flex-col justify-between rounded-xl overflow-hidden group cursor-pointer active:scale-[0.99]"
              title="Clique para ver o histórico mensal de Faturamento (Bruto)"
            >
              <CardHeader className="p-2.5 pb-1 sm:p-3 sm:pb-1 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-500 w-[85%] truncate">
                  Faturamento (Bruto)
                </CardTitle>
                <div className="p-1 bg-emerald-500/10 border border-emerald-500/20 rounded-lg shrink-0 group-hover:scale-105 transition-transform">
                  <TrendingUp className="w-3 h-3 text-emerald-500" />
                </div>
              </CardHeader>
              <CardContent className="p-2.5 pt-0 sm:p-3 sm:pt-0 flex-1 flex flex-col justify-between space-y-1.5">
                <div>
                  <div className="text-base sm:text-lg font-black text-emerald-500 tracking-tight font-mono leading-tight">
                    {formatCurrency(totalInflow)}
                  </div>
                  {renderTrend(summary.incomeTrend)}
                </div>
                <div className="pt-1.5 border-t border-border/40 space-y-1">
                  <div className="w-full h-1 bg-muted/80 rounded-full overflow-hidden flex">
                    {segments.map((s, i) => <div key={i} className={`${s.color} h-full transition-all duration-300`} style={{ width: `${s.pct}%` }} />)}
                  </div>
                  <div className="grid gap-0.5 text-center leading-tight" style={{ gridTemplateColumns: `repeat(${segments.length || 1}, minmax(0, 1fr))` }}>
                    {segments.map((s, i) => (
                      <div key={i} className={i > 0 ? 'border-l border-border/40 pl-0.5' : ''}>
                        <span className={`text-[6.5px] sm:text-[7px] uppercase font-black ${s.textColor} block truncate`}>{s.label} ({Math.round(s.pct)}%)</span>
                        <span className={`text-[8px] sm:text-[8.5px] font-mono font-bold ${s.textBoldColor} block truncate`}>{s.format}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })()}

        {/* 2. Fat. Líquido (Pós-Op) */}
        {(() => {
          const fatLiquidoOp = summary.netOperatingProfit;
          const margemOp = summary.totalIncome > 0 ? (fatLiquidoOp / summary.totalIncome) * 100 : 0;
          return (
            <Card
              onClick={() => onSelectIndicator('fat_liquido_op')}
              className="border border-emerald-500/30 hover:border-emerald-500/60 shadow-2xs hover:shadow-md transition-all duration-200 bg-emerald-500/[0.02] flex flex-col justify-between rounded-xl overflow-hidden group cursor-pointer active:scale-[0.99]"
              title="Clique para ver o histórico mensal de Fat. Líquido (Pós-Op)"
            >
              <CardHeader className="p-2.5 pb-1 sm:p-3 sm:pb-1 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-[10px] sm:text-[10.5px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 w-[85%] truncate flex items-center gap-1">
                  Fat. Líquido (Pós-Op)
                </CardTitle>
                <div className="p-1 bg-emerald-500/10 border border-emerald-500/20 rounded-lg shrink-0 group-hover:scale-105 transition-transform">
                  <Calculator className="w-3 h-3 text-emerald-500" />
                </div>
              </CardHeader>
              <CardContent className="p-2.5 pt-0 sm:p-3 sm:pt-0 flex-1 flex flex-col justify-between space-y-1.5">
                <div>
                  <div className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400 tracking-tight font-mono leading-tight">
                    {formatCurrency(fatLiquidoOp)}
                  </div>
                  {renderTrend(summary.netOperatingProfitTrend)}
                </div>
                <div className="pt-1.5 border-t border-border/40 grid grid-cols-2 gap-1 text-[8.5px] font-bold text-muted-foreground leading-none">
                  <div className="truncate">
                    <span className="text-[6.5px] sm:text-[7px] uppercase font-black text-amber-500 block">Custos Op</span>
                    <span className="font-mono text-amber-600 dark:text-amber-400 font-bold text-[8px] sm:text-[8.5px]">-{formatCompactValue(summary.opExpensePuro)}</span>
                  </div>
                  <div className="truncate text-right border-l border-border/40 pl-1">
                    <span className="text-[6.5px] sm:text-[7px] uppercase font-black text-emerald-500 block">Margem Op</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold text-[8px] sm:text-[8.5px]">{margemOp.toFixed(1)}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })()}

        {/* 3. Gastos Totais */}
        {(() => {
          const valOperacional = summary.opExpensePuro || 0;
          const investmentReserve = (reserves || []).find(
            (r) =>
              (settings?.default_investment_reserve_id && r.id === settings.default_investment_reserve_id) ||
              r.name.toLowerCase().includes('invest') ||
              r.name.toLowerCase().includes('ativo') ||
              r.name.toLowerCase().includes('carteira')
          );
          const investmentReserveId = investmentReserve?.id;
          const valResgatesInv = (reserveTransactions || [])
            .filter((rt) => {
              const isMatch = investmentReserveId
                ? rt.reserve_id === investmentReserveId
                : rt.description?.toLowerCase().includes('invest') || rt.description?.toLowerCase().includes('ativo');
              const isAssetPurchase = rt.linked_investment_id || rt.description?.toLowerCase().includes('compra');
              return isMatch && rt.type === 'utilizacao' && !isAssetPurchase && (globalPeriod === 'all' || isWithinInterval(parseLocalDate(rt.payment_date || rt.date), { start: currentStart, end: currentEnd }));
            })
            .reduce((sum, rt) => sum + Number(rt.amount), 0);
          const valPessoal = Math.max(0, (summary.perExpense || 0) - valResgatesInv);
          const totalSum = valOperacional + valPessoal;

          const pastOperacional = past.opExpPuro || 0;
          const pastResgatesInv = (reserveTransactions || [])
            .filter((rt) => {
              const isMatch = investmentReserveId
                ? rt.reserve_id === investmentReserveId
                : rt.description?.toLowerCase().includes('invest') || rt.description?.toLowerCase().includes('ativo');
              const isAssetPurchase = rt.linked_investment_id || rt.description?.toLowerCase().includes('compra');
              return isMatch && rt.type === 'utilizacao' && !isAssetPurchase && (globalPeriod === 'all' || isWithinInterval(parseLocalDate(rt.payment_date || rt.date), { start: pastStart, end: pastEnd }));
            })
            .reduce((sum, rt) => sum + Number(rt.amount), 0);
          const pastPessoal = Math.max(0, (past.perExp || 0) - pastResgatesInv);
          const trendGastos = getTrend(totalSum, pastOperacional + pastPessoal);

          const segments = [
            { label: 'Operacional', val: valOperacional, pct: totalSum > 0 ? (valOperacional / totalSum) * 100 : 0, color: 'bg-amber-500', textColor: 'text-amber-500', textBoldColor: 'text-amber-600 dark:text-amber-400', format: formatCompactValue(valOperacional) },
            { label: 'Pessoal', val: valPessoal, pct: totalSum > 0 ? (valPessoal / totalSum) * 100 : 0, color: 'bg-rose-500', textColor: 'text-rose-500', textBoldColor: 'text-rose-600 dark:text-rose-400', format: formatCompactValue(valPessoal) },
          ]
            .filter((s) => s.val > 0)
            .sort((a, b) => b.val - a.val);

          return (
            <Card
              onClick={() => onSelectIndicator('gastos_totais')}
              className="border border-border/70 hover:border-rose-500/50 shadow-2xs hover:shadow-md transition-all duration-200 bg-card/95 flex flex-col justify-between rounded-xl overflow-hidden group cursor-pointer active:scale-[0.99]"
              title="Clique para ver o histórico mensal de Gastos Totais"
            >
              <CardHeader className="p-2.5 pb-1 sm:p-3 sm:pb-1 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-rose-500 w-[85%] truncate">
                  Gastos Totais
                </CardTitle>
                <div className="p-1 bg-rose-500/10 border border-rose-500/20 rounded-lg shrink-0 group-hover:scale-105 transition-transform">
                  <TrendingDown className="w-3 h-3 text-rose-500" />
                </div>
              </CardHeader>
              <CardContent className="p-2.5 pt-0 sm:p-3 sm:pt-0 flex-1 flex flex-col justify-between space-y-1.5">
                <div>
                  <div className="text-base sm:text-lg font-black text-rose-600 dark:text-rose-500 tracking-tight font-mono leading-tight">
                    {formatCurrency(totalSum)}
                  </div>
                  {renderTrend(trendGastos, true)}
                </div>
                <div className="pt-1.5 border-t border-border/40 space-y-1">
                  <div className="w-full h-1 bg-muted/80 rounded-full overflow-hidden flex">
                    {segments.map((s, i) => <div key={i} className={`${s.color} h-full transition-all duration-300`} style={{ width: `${s.pct}%` }} />)}
                  </div>
                  <div className="grid gap-0.5 text-center leading-tight" style={{ gridTemplateColumns: `repeat(${segments.length || 1}, minmax(0, 1fr))` }}>
                    {segments.map((s, i) => (
                      <div key={i} className={i > 0 ? 'border-l border-border/40 pl-0.5' : ''}>
                        <span className={`text-[6.5px] sm:text-[7px] uppercase font-black ${s.textColor} block truncate`}>
                          {s.label === 'Operacional' ? 'Operac.' : s.label} ({Math.round(s.pct)}%)
                        </span>
                        <span className={`text-[8px] sm:text-[8.5px] font-mono font-bold ${s.textBoldColor} block truncate`}>{s.format}</span>
                      </div>
                    ))}
                    {segments.length === 0 && (
                      <div className="text-center py-0.5">
                        <span className="text-[7.5px] text-muted-foreground block">Sem gastos</span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })()}

        {/* 4. Operacional Puro */}
        {(() => {
          const valReserve = Math.max(0, summary.opExpReserve - summary.fuelReserve);
          const valCaixa = Math.max(0, summary.opExpensePuro - valReserve);
          const segments = [
            { label: 'Caixa', val: valCaixa, pct: summary.opExpensePuro > 0 ? (valCaixa / summary.opExpensePuro) * 100 : 0, color: 'bg-amber-500', textColor: 'text-amber-500', textBoldColor: 'text-amber-600 dark:text-amber-400', format: formatCurrency(valCaixa) },
            { label: 'Resgate', val: valReserve, pct: summary.opExpensePuro > 0 ? (valReserve / summary.opExpensePuro) * 100 : 0, color: 'bg-pink-500', textColor: 'text-pink-500', textBoldColor: 'text-pink-600 dark:text-pink-400', format: formatCurrency(valReserve) },
          ]
            .filter((s) => s.val > 0)
            .sort((a, b) => b.val - a.val);

          return (
            <Card
              onClick={() => onSelectIndicator('operacional_puro')}
              className="border border-border/70 hover:border-amber-500/50 shadow-2xs hover:shadow-md transition-all duration-200 bg-card/95 flex flex-col justify-between rounded-xl overflow-hidden group cursor-pointer active:scale-[0.99]"
              title="Clique para ver o histórico mensal de Operacional (Puro)"
            >
              <CardHeader className="p-2.5 pb-1 sm:p-3 sm:pb-1 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-amber-500 w-[85%] truncate">
                  Operacional (Puro)
                </CardTitle>
                <div className="p-1 bg-amber-500/10 border border-amber-500/20 rounded-lg shrink-0 group-hover:scale-105 transition-transform">
                  <Fuel className="w-3 h-3 text-amber-500" />
                </div>
              </CardHeader>
              <CardContent className="p-2.5 pt-0 sm:p-3 sm:pt-0 flex-1 flex flex-col justify-between space-y-1.5">
                <div>
                  <div className="text-base sm:text-lg font-black text-amber-600 dark:text-amber-500 tracking-tight font-mono leading-tight">
                    {formatCurrency(summary.opExpensePuro || 0)}
                  </div>
                  {renderTrend(summary.opPuroTrend, true)}
                </div>
                <div className="pt-1.5 border-t border-border/40 space-y-1">
                  <div className="w-full h-1 bg-muted/80 rounded-full overflow-hidden flex">
                    {segments.map((s, i) => <div key={i} className={`${s.color} h-full transition-all duration-300`} style={{ width: `${s.pct}%` }} />)}
                  </div>
                  <div className="grid gap-0.5 text-center leading-tight" style={{ gridTemplateColumns: `repeat(${segments.length || 1}, minmax(0, 1fr))` }}>
                    {segments.map((s, i) => (
                      <div key={i} className={i > 0 ? 'border-l border-border/40 pl-0.5' : ''}>
                        <span className={`text-[6.5px] sm:text-[7px] uppercase font-black ${s.textColor} block truncate`}>{s.label} ({Math.round(s.pct)}%)</span>
                        <span className={`text-[8px] sm:text-[8.5px] font-mono font-bold ${s.textBoldColor} block truncate`}>{s.format}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })()}

        {/* 5. Lucro Líquido */}
        {(() => {
          const valEntradas = summary.totalIncome;
          const valSaidas = summary.totalExpense;
          const segments = [
            { label: 'Entradas', val: valEntradas, color: 'bg-emerald-500', textColor: 'text-emerald-500', textBoldColor: 'text-emerald-600 dark:text-emerald-400', format: formatCurrency(valEntradas) },
            { label: 'Saídas', val: valSaidas, color: 'bg-rose-500', textColor: 'text-rose-500', textBoldColor: 'text-rose-600 dark:text-rose-400', format: formatCurrency(valSaidas) },
          ].filter((s) => s.val > 0);
          const totalSum = valEntradas + valSaidas;
          const segmentsWithPct = segments.map((s) => ({ ...s, pct: totalSum > 0 ? (s.val / totalSum) * 100 : 0 }));

          return (
            <Card
              onClick={() => onSelectIndicator('lucro_liquido')}
              className={`border shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between rounded-xl overflow-hidden group cursor-pointer active:scale-[0.99] ${
                summary.netProfitPatrimony >= 0 ? 'border-indigo-500/25 bg-indigo-500/[0.02] hover:border-indigo-500/50' : 'border-rose-500/25 bg-rose-500/[0.02] hover:border-rose-500/50'
              }`}
              title="Clique para ver o histórico mensal de Lucro Líquido"
            >
              <CardHeader className="p-2.5 pb-1 sm:p-3 sm:pb-1 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground w-[85%] truncate">
                  Lucro Líquido
                </CardTitle>
                <div className={`p-1 border rounded-lg shrink-0 group-hover:scale-105 transition-transform ${summary.netProfitPatrimony >= 0 ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-rose-500/10 border-rose-500/20'}`}>
                  <Landmark className={`w-3 h-3 ${summary.netProfitPatrimony >= 0 ? 'text-indigo-500' : 'text-rose-500'}`} />
                </div>
              </CardHeader>
              <CardContent className="p-2.5 pt-0 sm:p-3 sm:pt-0 flex-1 flex flex-col justify-between space-y-1.5">
                <div>
                  <div className={`text-base sm:text-lg font-black tracking-tight font-mono leading-tight ${summary.netProfitPatrimony >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-500'}`}>
                    {formatCurrency(summary.netProfitPatrimony)}
                  </div>
                  {renderTrend(summary.netPatrimonyTrend)}
                </div>
                <div className="pt-1.5 border-t border-border/40 space-y-1">
                  <div className="w-full h-1 bg-muted/80 rounded-full overflow-hidden flex">
                    {segmentsWithPct.map((s, i) => <div key={i} className={`${s.color} h-full transition-all duration-300`} style={{ width: `${s.pct}%` }} />)}
                  </div>
                  <div className="grid gap-0.5 text-center leading-tight" style={{ gridTemplateColumns: `repeat(${segmentsWithPct.length || 1}, minmax(0, 1fr))` }}>
                    {segmentsWithPct.map((s, i) => (
                      <div key={i} className={i > 0 ? 'border-l border-border/40 pl-0.5' : ''}>
                        <span className={`text-[6.5px] sm:text-[7px] uppercase font-black ${s.textColor} block truncate`}>{s.label}</span>
                        <span className={`text-[8px] sm:text-[8.5px] font-mono font-bold ${s.textBoldColor} block truncate`}>{s.format}</span>
                      </div>
                    ))}
                    {segmentsWithPct.length === 0 && (
                      <div className="text-center py-0.5">
                        <span className="text-[7.5px] text-muted-foreground block">Sem movimentações</span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })()}

        {/* 6. Balanço do Caixa */}
        {(() => {
          const valEntradas = summary.totalIncome;
          const valGastos = summary.opExpensePuro + summary.perExpense;
          const valReserva = summary.reserveAporte;
          const segments = [
            { label: 'Entradas', val: valEntradas, color: 'bg-emerald-500', textColor: 'text-emerald-500', textBoldColor: 'text-emerald-600 dark:text-emerald-400', format: formatCompactValue(valEntradas) },
            { label: 'Gastos', val: valGastos, color: 'bg-rose-500', textColor: 'text-rose-500', textBoldColor: 'text-rose-600 dark:text-rose-400', format: formatCompactValue(valGastos) },
            { label: 'Aportes', val: valReserva, color: 'bg-amber-500', textColor: 'text-amber-500', textBoldColor: 'text-amber-600 dark:text-amber-400', format: formatCompactValue(valReserva) },
          ].filter((s) => s.val !== 0);
          const totalAbs = segments.reduce((sum, s) => sum + Math.abs(s.val), 0);
          const segmentsWithPct = segments.map((s) => ({ ...s, pct: totalAbs > 0 ? (Math.abs(s.val) / totalAbs) * 100 : 0 }));

          return (
            <Card
              onClick={() => onSelectIndicator('balanco_caixa')}
              className={`border shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between rounded-xl overflow-hidden group cursor-pointer active:scale-[0.99] ${
                summary.netProfit >= 0 ? 'border-primary/25 bg-primary/[0.02] hover:border-primary/50' : 'border-rose-500/25 bg-rose-500/[0.02] hover:border-rose-500/50'
              }`}
              title="Clique para ver o histórico mensal de Balanço do Caixa"
            >
              <CardHeader className="p-2.5 pb-1 sm:p-3 sm:pb-1 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground w-[85%] truncate">
                  Balanço do Caixa
                </CardTitle>
                <div className={`p-1 border rounded-lg shrink-0 group-hover:scale-105 transition-transform ${summary.netProfit >= 0 ? 'bg-primary/10 border-primary/20' : 'bg-rose-500/10 border-rose-500/20'}`}>
                  <Wallet className={`w-3 h-3 ${summary.netProfit >= 0 ? 'text-primary' : 'text-rose-500'}`} />
                </div>
              </CardHeader>
              <CardContent className="p-2.5 pt-0 sm:p-3 sm:pt-0 flex-1 flex flex-col justify-between space-y-1.5">
                <div>
                  <div className={`text-base sm:text-lg font-black tracking-tight font-mono leading-tight ${summary.netProfit >= 0 ? 'text-primary' : 'text-rose-500'}`}>
                    {formatCurrency(summary.netProfit)}
                  </div>
                  {renderTrend(summary.profitTrend)}
                </div>
                <div className="pt-1.5 border-t border-border/40 space-y-1">
                  <div className="w-full h-1 bg-muted/80 rounded-full overflow-hidden flex">
                    {segmentsWithPct.map((s, i) => <div key={i} className={`${s.color} h-full transition-all duration-300`} style={{ width: `${s.pct}%` }} />)}
                  </div>
                  <div className="grid gap-0.5 text-center leading-tight" style={{ gridTemplateColumns: `repeat(${segmentsWithPct.length || 1}, minmax(0, 1fr))` }}>
                    {segmentsWithPct.map((s, i) => (
                      <div key={i} className={i > 0 ? 'border-l border-border/40 pl-0.5' : ''}>
                        <span className={`text-[6.5px] sm:text-[7px] uppercase font-black ${s.textColor} block truncate`}>{s.label}</span>
                        <span className={`text-[8px] sm:text-[8.5px] font-mono font-bold ${s.textBoldColor} block truncate`}>{s.format}</span>
                      </div>
                    ))}
                    {segmentsWithPct.length === 0 && (
                      <div className="text-center py-0.5">
                        <span className="text-[7.5px] text-muted-foreground block">Sem movimentações</span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })()}

        {/* 7. Gasto Pessoal */}
        {(() => {
          const valReserva = summary.perExpReserve || 0;
          const valCaixa = Math.max(0, summary.perExpense - valReserva);
          const totalExcludingAtivos = valCaixa + valReserva;
          const trendExcludingAtivos = getTrend(summary.perExpense, past.perExp);

          const categoriesWithExpense = Object.keys(currentPeriodPersonalCategoryAmounts).filter(
            (c) => (currentPeriodPersonalCategoryAmounts[c] || 0) > 0
          );
          const categoriesToConsider =
            personalBarCategories.length > 0
              ? personalBarCategories
              : categoriesWithExpense.length > 0
                ? categoriesWithExpense
                : availablePersonalCategories.slice(0, 5);

          const segments: Array<{
            label: string;
            val: number;
            pct: number;
            color: string;
            textColor: string;
            textBoldColor: string;
            dotColor: string;
            format: string;
          }> = [];

          let sumSelected = 0;
          categoriesToConsider.forEach((cat, idx) => {
            const amt = currentPeriodPersonalCategoryAmounts[cat] || 0;
            if (amt > 0 || (personalBarCategories.length > 0 && personalBarCategories.includes(cat))) {
              sumSelected += amt;
              const colorInfo = getCategoryBarColor(cat, idx);
              segments.push({
                label: cat,
                val: amt,
                pct: totalExcludingAtivos > 0 ? (amt / totalExcludingAtivos) * 100 : 0,
                color: colorInfo.color,
                textColor: colorInfo.textColor,
                textBoldColor: colorInfo.textBoldColor,
                dotColor: colorInfo.dotColor,
                format: formatCurrency(amt),
              });
            }
          });

          if (groupUnselectedCategories && totalExcludingAtivos > sumSelected) {
            const remainingAmt = Math.max(0, totalExcludingAtivos - sumSelected);
            if (remainingAmt > 0) {
              const otherColor = getCategoryBarColor('Outros', segments.length);
              segments.push({
                label: 'Outros',
                val: remainingAmt,
                pct: totalExcludingAtivos > 0 ? (remainingAmt / totalExcludingAtivos) * 100 : 0,
                color: otherColor.color,
                textColor: otherColor.textColor,
                textBoldColor: otherColor.textBoldColor,
                dotColor: otherColor.dotColor,
                format: formatCurrency(remainingAmt),
              });
            }
          }

          segments.sort((a, b) => {
            const isAOther = a.label.includes('Outros') || a.label.includes('Demais');
            const isBOther = b.label.includes('Outros') || b.label.includes('Demais');
            if (isAOther && !isBOther) return 1;
            if (!isAOther && isBOther) return -1;
            return b.val - a.val;
          });

          return (
            <Card
              onClick={() => onSelectIndicator('gasto_pessoal')}
              className="col-span-2 border border-border/70 hover:border-rose-500/50 shadow-2xs hover:shadow-md transition-all duration-200 bg-card/95 flex flex-col justify-between rounded-xl overflow-hidden group cursor-pointer active:scale-[0.99]"
              title="Clique para ver o histórico mensal de Gasto Pessoal"
            >
              <CardHeader className="p-2.5 pb-1 sm:p-3 sm:pb-1 flex flex-row items-center justify-between space-y-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <CardTitle className="text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-rose-500 truncate">
                    Gasto Pessoal
                  </CardTitle>
                  <span className="text-[7px] sm:text-[7.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 shrink-0">
                    {segments.length} {segments.length === 1 ? 'categoria' : 'categorias'}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenPersonalBarConfig();
                    }}
                    className="p-1 rounded-md border border-border/60 hover:border-rose-500/40 bg-muted/40 hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 transition-colors cursor-pointer"
                    title="Configurar categorias da barra de gastos pessoais"
                  >
                    <SlidersHorizontal className="w-3 h-3 text-muted-foreground hover:text-rose-500" />
                  </button>
                  <div className="p-1 bg-rose-500/10 border border-rose-500/20 rounded-lg shrink-0 group-hover:scale-105 transition-transform">
                    <Home className="w-3 h-3 text-rose-500" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-2.5 pt-0 sm:p-3 sm:pt-0 flex-1 flex flex-col justify-between space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <div className="flex items-baseline gap-2">
                    <div className="text-base sm:text-lg font-black text-rose-500 tracking-tight font-mono leading-tight">
                      {hideValues ? '•••••' : formatCurrency(totalExcludingAtivos)}
                    </div>
                    {renderTrend(trendExcludingAtivos, true)}
                  </div>
                  <div className="text-[8px] sm:text-[8.5px] text-muted-foreground font-semibold flex items-center gap-1.5">
                    <span>Caixa: <strong className="text-foreground font-mono">{hideValues ? '•••' : formatCurrency(valCaixa)}</strong></span>
                    <span>•</span>
                    <span>Resgate: <strong className="text-foreground font-mono">{hideValues ? '•••' : formatCurrency(valReserva)}</strong></span>
                  </div>
                </div>

                <div className="pt-1.5 border-t border-border/40 space-y-1.5">
                  <div className="w-full h-1.5 bg-muted/80 rounded-full overflow-hidden flex shadow-inner">
                    {segments.length > 0 ? (
                      segments.map((s, i) => (
                        <div
                          key={i}
                          className={`${s.color} h-full transition-all duration-300 hover:brightness-110`}
                          style={{ width: `${s.pct}%` }}
                          title={`${s.label}: ${s.format} (${s.pct.toFixed(1)}%)`}
                        />
                      ))
                    ) : (
                      <div className="w-full h-full bg-muted/60" />
                    )}
                  </div>

                  {segments.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1 pt-0.5">
                      {segments.map((s, i) => (
                        <div
                          key={i}
                          className="flex flex-col min-w-0 p-1 rounded-md bg-muted/20 hover:bg-muted/40 transition-colors"
                          title={`${s.label}: ${s.format} (${s.pct.toFixed(1)}%)`}
                        >
                          <div className="flex items-center justify-between gap-1 min-w-0">
                            <div className="flex items-center gap-1 min-w-0">
                              <span className={`w-1.5 h-1.5 rounded-full ${s.dotColor} shrink-0`} />
                              <span className={`text-[6.5px] sm:text-[7px] uppercase font-black ${s.textColor} truncate`}>{s.label}</span>
                            </div>
                            <span className="text-[6.5px] sm:text-[7px] font-mono text-muted-foreground font-bold shrink-0">{Math.round(s.pct)}%</span>
                          </div>
                          <span className={`text-[8px] sm:text-[8.5px] font-mono font-bold ${s.textBoldColor} truncate mt-0.5`}>
                            {hideValues ? '•••••' : s.format}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[7.5px] sm:text-[8px] text-muted-foreground italic text-center py-1">
                      Nenhum gasto pessoal registrado no período.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })()}

        {/* 8. Reservas (Despesas) */}
        <Card
          onClick={onNavigateReservesHistory}
          className="border border-border/70 hover:border-pink-500/40 shadow-2xs hover:shadow-sm transition-all duration-200 bg-card/95 flex flex-col justify-between rounded-xl overflow-hidden group cursor-pointer active:scale-[0.99]"
          title="Ver Extrato e Movimentações das Reservas"
        >
          <CardHeader className="p-2.5 pb-1 sm:p-3 sm:pb-1 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-pink-500 w-[85%] truncate">
              Reservas (Despesas)
            </CardTitle>
            <div className="p-1 bg-pink-500/10 border border-pink-500/20 rounded-lg shrink-0 group-hover:scale-105 transition-transform">
              <PiggyBank className="w-3 h-3 text-pink-500" />
            </div>
          </CardHeader>
          <CardContent className="p-2.5 pt-0 sm:p-3 sm:pt-0 space-y-1.5">
            <div>
              <div className="text-base sm:text-lg font-black text-pink-600 dark:text-pink-500 tracking-tight font-mono leading-tight">
                {formatCurrency(totalUtilizadosInReservesPeriod)}
              </div>
              {renderTrend(getTrend(totalUtilizadosInReservesPeriod, pastTotalUtilizadosInReservesPeriod), true)}
            </div>
            <div className="pt-1.5 border-t border-border/40 grid grid-cols-2 gap-1 text-[8.5px] font-bold text-muted-foreground leading-none">
              <div className="truncate">
                <span className="text-[6.5px] sm:text-[7px] uppercase font-black text-emerald-500 block">Saldo</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold text-[8px] sm:text-[8.5px]">{formatCurrency(Math.abs(totalInReserves))}</span>
              </div>
              <div className="truncate text-right border-l border-border/40 pl-1">
                <span className="text-[6.5px] sm:text-[7px] uppercase font-black text-indigo-500 block">Movimentado</span>
                <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold text-[8px] sm:text-[8.5px]">{formatCurrency(reserveMovimentacaoPeriod)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 9. Investimentos */}
        <Card
          onClick={onNavigateInvestmentsHistory}
          className="border border-border/70 hover:border-indigo-500/40 shadow-2xs hover:shadow-sm transition-all duration-200 bg-card/95 flex flex-col justify-between rounded-xl overflow-hidden group cursor-pointer active:scale-[0.99]"
          title="Ver Lançamentos de Investimentos"
        >
          <CardHeader className="p-2.5 pb-1 sm:p-3 sm:pb-1 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-indigo-500 w-[85%] truncate flex items-center gap-1">
              Investimentos
            </CardTitle>
            <div className="p-1 bg-indigo-500/10 border border-indigo-500/20 rounded-lg shrink-0 group-hover:scale-105 transition-transform">
              <TrendingUp className="w-3 h-3 text-indigo-500" />
            </div>
          </CardHeader>
          <CardContent className="p-2.5 pt-0 sm:p-3 sm:pt-0 space-y-1.5">
            <div>
              <div className="text-base sm:text-lg font-black text-indigo-600 dark:text-indigo-400 tracking-tight font-mono leading-tight">
                {formatCurrency(totalInvestedInPeriodCurrent)}
              </div>
              <div className="flex items-center justify-between gap-1">
                {renderTrend(getTrend(totalInvestedInPeriodCurrent, pastPeriodInvBuysTotal), true)}
                <span className="text-[7.5px] text-muted-foreground font-semibold truncate">Aportado no período</span>
              </div>
            </div>
            <div className="pt-1.5 border-t border-border/40 grid grid-cols-3 gap-1 text-[8.5px] font-bold text-muted-foreground leading-none">
              <div className="truncate">
                <span className="text-[6.5px] sm:text-[7px] uppercase font-black text-indigo-500 block">Total Carteira</span>
                <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold text-[8px] sm:text-[8.5px]">{formatCurrency(totalInvestmentEquity)}</span>
              </div>
              <div className="truncate text-center border-l border-border/40 pl-0.5">
                <span className="text-[6.5px] sm:text-[7px] uppercase font-black text-emerald-500 block">Proventos</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold text-[8px] sm:text-[8.5px]">{formatCurrency(currentPeriodDivSum)}</span>
              </div>
              <div className="truncate text-right border-l border-border/40 pl-0.5">
                <span className="text-[6.5px] sm:text-[7px] uppercase font-black text-rose-500 block">Vendas</span>
                <span className="font-mono text-rose-600 dark:text-rose-400 font-bold text-[8px] sm:text-[8.5px]">{formatCurrency(currentPeriodInvSells)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 10. KM Rodado */}
        <Card
          onClick={() => onSelectIndicator('km_rodado')}
          className="border border-border/70 hover:border-cyan-500/50 shadow-2xs hover:shadow-md transition-all duration-200 bg-card/95 flex flex-col justify-between rounded-xl overflow-hidden group cursor-pointer active:scale-[0.99]"
          title="Clique para ver o histórico mensal de KM Rodado"
        >
          <CardHeader className="p-2.5 pb-1 sm:p-3 sm:pb-1 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-cyan-500 w-[85%] truncate">
              KM Rodado
            </CardTitle>
            <div className="p-1 bg-cyan-500/10 border border-cyan-500/20 rounded-lg shrink-0 group-hover:scale-105 transition-transform">
              <MapPin className="w-3 h-3 text-cyan-500" />
            </div>
          </CardHeader>
          <CardContent className="p-2.5 pt-0 sm:p-3 sm:pt-0 space-y-1.5">
            <div>
              <div className="text-base sm:text-lg font-black text-cyan-600 dark:text-cyan-400 tracking-tight font-mono leading-tight">
                {hideValues ? '•••••' : `${summary.km} km`}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1">{renderTrend(summary.kmTrend)}</div>
            </div>
            <div className="pt-1.5 border-t border-border/40 flex items-center justify-between gap-1 text-[8.5px] font-bold text-muted-foreground leading-none">
              <div className="truncate">
                <span className="text-[6.5px] sm:text-[7px] uppercase font-black text-indigo-500 block">Op/km</span>
                <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold text-[8px] sm:text-[8.5px]">
                  {hideValues ? 'R$ •••••' : formatCurrency(summary.km > 0 ? summary.opExpensePuro / summary.km : 0)}
                </span>
              </div>
              <div className="truncate border-l border-border/40 pl-1">
                <span className="text-[6.5px] sm:text-[7px] uppercase font-black text-emerald-500 block">Fat/km</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold text-[8px] sm:text-[8.5px]">
                  {hideValues ? 'R$ •••••' : formatCurrency(summary.km > 0 ? summary.totalIncome / summary.km : 0)}
                </span>
              </div>
              <div className="truncate text-right border-l border-border/40 pl-1">
                <span className="text-[6.5px] sm:text-[7px] uppercase font-black text-cyan-500 block">Lucro/km</span>
                <span className="font-mono text-cyan-600 dark:text-cyan-400 font-bold text-[8px] sm:text-[8.5px]">
                  {hideValues ? 'R$ •••••' : formatCurrency(summary.km > 0 ? (summary.totalIncome - summary.opExpensePuro) / summary.km : 0)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 11. Combustível */}
        {(() => {
          const diffFuel = actualFuelCost - estimatedFuelCost;
          const pastActualFuel = pastPeriodTx
            .filter((t) => t.type === 'expense' && (t.category === 'Combustível' || t.category === 'Combustivel'))
            .reduce((acc, t) => acc + Number(t.amount), 0);
          const fuelTrend = getTrend(actualFuelCost, pastActualFuel);
          const fuelPrice = settings?.fuel_price && settings.fuel_price > 0 ? settings.fuel_price : 0;
          const calculatedKmL = actualFuelCost > 0 && fuelPrice > 0 && summary.km > 0 ? summary.km / (actualFuelCost / fuelPrice) : null;

          return (
            <Card
              onClick={() => onSelectIndicator('combustivel')}
              className="border border-border/70 hover:border-amber-500/50 shadow-2xs hover:shadow-md transition-all duration-200 bg-card/95 flex flex-col justify-between rounded-xl overflow-hidden group cursor-pointer active:scale-[0.99]"
              title="Clique para ver o histórico mensal de Combustível"
            >
              <CardHeader className="p-2.5 pb-1 sm:p-3 sm:pb-1 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-amber-500 w-[85%] truncate">
                  Combustível
                </CardTitle>
                <div className="p-1 bg-amber-500/10 border border-amber-500/20 rounded-lg shrink-0 group-hover:scale-105 transition-transform">
                  <Fuel className="w-3 h-3 text-amber-500" />
                </div>
              </CardHeader>
              <CardContent className="p-2.5 pt-0 sm:p-3 sm:pt-0 space-y-1.5">
                <div>
                  <div className="text-base sm:text-lg font-black text-amber-600 dark:text-amber-500 tracking-tight font-mono leading-tight">
                    {hideValues ? '•••••' : formatCurrency(actualFuelCost)}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1">{renderTrend(fuelTrend, true)}</div>
                </div>
                <div className="pt-1.5 border-t border-border/40 flex items-center justify-between gap-1 text-[8.5px] font-bold text-muted-foreground leading-none">
                  <div className="truncate">
                    <span className="text-[6.5px] sm:text-[7px] uppercase font-black text-amber-500 block">Estimado</span>
                    <span className="font-mono text-amber-600 dark:text-amber-400 font-bold text-[8px] sm:text-[8.5px]">
                      {hideValues ? 'R$ •••••' : formatCurrency(estimatedFuelCost)}
                    </span>
                  </div>
                  <div className="truncate border-l border-border/40 pl-1">
                    <span className="text-[6.5px] sm:text-[7px] uppercase font-black text-muted-foreground block">Diferença</span>
                    <span className={`font-mono font-bold text-[8px] sm:text-[8.5px] ${diffFuel > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                      {hideValues ? 'R$ •••••' : `${diffFuel > 0 ? '+' : ''}${formatCurrency(diffFuel)}`}
                    </span>
                  </div>
                  <div className="truncate text-right border-l border-border/40 pl-1">
                    <span className="text-[6.5px] sm:text-[7px] uppercase font-black text-cyan-500 block">Consumo</span>
                    <span className="font-mono text-foreground font-bold text-[8px] sm:text-[8.5px]">
                      {hideValues ? '••••' : calculatedKmL !== null ? `${calculatedKmL.toFixed(1)} km/L` : '-'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })()}
      </div>
    </>
  );
}
