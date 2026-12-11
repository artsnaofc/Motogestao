import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Transaction, ReserveTransaction, Dividend } from '../../types';
import { addDays, format, startOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  CalendarClock,
  TrendingUp,
  AlertTriangle,
  Wallet,
  Sparkles,
  CalendarRange,
  ArrowRight,
  Layers,
  ShieldCheck,
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceLine,
} from 'recharts';

interface PastMonthsStats {
  hasPastData: boolean;
  avgMonthlyPersonal: number;
  avgMonthlyOpExp: number;
  avgMonthlyTotal: number;
  avgMonthlyIncome: number;
  monthsCount: number;
}

interface FutureCashFlowCardProps {
  bancaLivre: number;
  totalInReserves: number;
  transactions: Transaction[];
  reserveTransactions: ReserveTransaction[];
  dividends?: Dividend[];
  pastMonthsStats: PastMonthsStats;
  fallbackMonthlyIncome: number;
  fallbackMonthlyExpense: number;
  hideValues: boolean;
  formatCurrency: (val: number) => string;
  onOpenPlanning?: () => void;
}

type HorizonDays = 30 | 60 | 90;
type ProjectionMode = 'hybrid' | 'commitments_only' | 'historical';
type IncomeScenario = 'conservative' | 'base' | 'optimistic';

export const FutureCashFlowCard: React.FC<FutureCashFlowCardProps> = ({
  bancaLivre,
  totalInReserves,
  transactions,
  reserveTransactions,
  dividends = [],
  pastMonthsStats,
  fallbackMonthlyIncome,
  fallbackMonthlyExpense,
  hideValues,
  formatCurrency,
  onOpenPlanning,
}) => {
  const [horizonDays, setHorizonDays] = useState<HorizonDays>(30);
  const [mode, setMode] = useState<ProjectionMode>('hybrid');
  const [scenario, setScenario] = useState<IncomeScenario>('base');
  const [includeReserves, setIncludeReserves] = useState<boolean>(false);

  const scenarioMultiplier =
    scenario === 'conservative' ? 0.8 : scenario === 'optimistic' ? 1.15 : 1.0;

  const projection = useMemo(() => {
    const today = startOfDay(new Date());
    const todayStr = format(today, 'yyyy-MM-dd');
    const currentMonthStr = todayStr.slice(0, 7);
    const horizonEnd = addDays(today, horizonDays);
    const horizonEndStr = format(horizonEnd, 'yyyy-MM-dd');

    // 1. HISTORICAL AVERAGES (Used ONLY for the SIMULATED component)
    const baseMonthlyIncome =
      pastMonthsStats.hasPastData && pastMonthsStats.avgMonthlyIncome > 0
        ? pastMonthsStats.avgMonthlyIncome
        : fallbackMonthlyIncome;

    const baseMonthlyExpense =
      pastMonthsStats.hasPastData && pastMonthsStats.avgMonthlyTotal > 0
        ? pastMonthsStats.avgMonthlyTotal
        : fallbackMonthlyExpense;

    const pastMonthBuckets: Record<string, { recurring: number; variable: number }> = {};
    (transactions || []).forEach(t => {
      if (t.type !== 'expense' || t.payment_status === 'pending' || t.ignore_in_charts) return;
      if (
        t.category === 'Aporte Reserva' ||
        t.category === 'Resgate Reserva' ||
        t.category === 'Resgate de Reserva'
      ) {
        return;
      }
      const dStr = (t.payment_date || t.date || '').split('T')[0];
      const mStr = dStr.slice(0, 7);
      if (!mStr || mStr >= currentMonthStr) return;

      if (!pastMonthBuckets[mStr]) pastMonthBuckets[mStr] = { recurring: 0, variable: 0 };
      const isFixedOrCard =
        Boolean(t.is_recurring) ||
        Boolean((t.notes || '').includes('[card:')) ||
        Boolean((t.description || '').includes('[Cartão'));

      if (isFixedOrCard) {
        pastMonthBuckets[mStr].recurring += Number(t.amount) || 0;
      } else {
        pastMonthBuckets[mStr].variable += Number(t.amount) || 0;
      }
    });

    const bucketKeys = Object.keys(pastMonthBuckets);
    const avgMonthlyVariableHistorical =
      bucketKeys.length > 0
        ? bucketKeys.reduce((acc, k) => acc + pastMonthBuckets[k].variable, 0) / bucketKeys.length
        : baseMonthlyExpense;

    // 2. REAL PROVISIONED ITEMS (Saved future incomes, dividends, bills & card statements)
    interface ScheduledRadarItem {
      id: string;
      kind: 'income' | 'expense';
      dateStr: string;
      amount: number;
      title: string;
      category: string;
      isCard: boolean;
      isReserve: boolean;
      isDividend: boolean;
      isOverdue: boolean;
    }

    const scheduledItems: ScheduledRadarItem[] = [];
    const scheduledCashOutByDate: Record<string, number> = {};
    const scheduledReserveOutByDate: Record<string, number> = {};
    const scheduledIncomeByDate: Record<string, number> = {};

    let overdueCashOutTotal = 0;
    let overdueCashOutCount = 0;
    let overdueReserveOutTotal = 0;
    let overdueIncomeTotal = 0;

    let horizonCashOutTotal = 0;
    let horizonReserveOutTotal = 0;
    let horizonCardTotal = 0;
    let horizonScheduledIncomeTotal = 0;
    let horizonProvisionedDividendTotal = 0;

    const pendingTxIds = new Set<string>();

    const registerProvisionedItem = (
      id: string,
      kind: 'income' | 'expense',
      dueDateStr: string,
      amount: number,
      title: string,
      category: string,
      flags: { isCard?: boolean; isReserve?: boolean; isDividend?: boolean } = {}
    ) => {
      if (!dueDateStr || amount <= 0) return;
      const isCard = Boolean(flags.isCard);
      const isReserve = Boolean(flags.isReserve);
      const isDividend = Boolean(flags.isDividend);

      if (dueDateStr < todayStr) {
        if (kind === 'income') {
          overdueIncomeTotal += amount;
        } else if (isReserve) {
          overdueReserveOutTotal += amount;
        } else {
          overdueCashOutTotal += amount;
          overdueCashOutCount += 1;
        }
        scheduledItems.push({
          id,
          kind,
          dateStr: dueDateStr,
          amount,
          title,
          category,
          isCard,
          isReserve,
          isDividend,
          isOverdue: true,
        });
      } else if (dueDateStr <= horizonEndStr) {
        if (kind === 'income') {
          horizonScheduledIncomeTotal += amount;
          if (isDividend) horizonProvisionedDividendTotal += amount;
          scheduledIncomeByDate[dueDateStr] = (scheduledIncomeByDate[dueDateStr] || 0) + amount;
        } else if (isReserve) {
          horizonReserveOutTotal += amount;
          scheduledReserveOutByDate[dueDateStr] = (scheduledReserveOutByDate[dueDateStr] || 0) + amount;
        } else {
          horizonCashOutTotal += amount;
          if (isCard) horizonCardTotal += amount;
          scheduledCashOutByDate[dueDateStr] = (scheduledCashOutByDate[dueDateStr] || 0) + amount;
        }
        scheduledItems.push({
          id,
          kind,
          dateStr: dueDateStr,
          amount,
          title,
          category,
          isCard,
          isReserve,
          isDividend,
          isOverdue: false,
        });
      }
    };

    (transactions || []).forEach(t => {
      if (t.payment_status !== 'pending') return;
      if (
        t.category === 'Aporte Reserva' ||
        t.category === 'Resgate Reserva' ||
        t.category === 'Resgate de Reserva'
      ) {
        return;
      }
      pendingTxIds.add(t.id);
      const dueStr = (t.due_date || t.date || '').split('T')[0];

      if (t.type === 'income') {
        registerProvisionedItem(
          t.id,
          'income',
          dueStr,
          Number(t.amount) || 0,
          t.description || t.category || 'Receita provisionada',
          t.category || 'Receita'
        );
        return;
      }

      if (t.type === 'expense') {
        const isCard =
          Boolean((t.notes || '').includes('[card:')) ||
          Boolean((t.description || '').includes('[Cartão'));
        registerProvisionedItem(
          t.id,
          'expense',
          dueStr,
          Number(t.amount) || 0,
          t.description || t.category || 'Conta provisionada',
          t.category || 'Outros',
          { isCard }
        );
      }
    });

    (reserveTransactions || []).forEach(rt => {
      if (rt.payment_status !== 'pending' || rt.type !== 'utilizacao') return;
      const dueStr = (rt.due_date || rt.date || '').split('T')[0];
      registerProvisionedItem(
        rt.id,
        'expense',
        dueStr,
        Number(rt.amount) || 0,
        rt.description || rt.category || 'Despesa de Reserva',
        rt.category || 'Reserva',
        { isReserve: true }
      );
    });

    (dividends || []).forEach(d => {
      if (d.status !== 'provisioned') return;
      if (d.transaction_id && pendingTxIds.has(d.transaction_id)) return;
      const payDate = (d.date || '').split('T')[0];
      if (!payDate || payDate < todayStr) return;
      registerProvisionedItem(
        `div_${d.id}`,
        'income',
        payDate,
        Number(d.amount) || 0,
        `${d.ticker} (${d.type || 'Provento'})`,
        'Provento Provisionado',
        { isDividend: true }
      );
    });

    scheduledItems.sort((a, b) => a.dateStr.localeCompare(b.dateStr));

    // 3. SIMULATED PARAMETERS
    const variableMonthlyEstimate =
      horizonCashOutTotal > 0 ? avgMonthlyVariableHistorical : baseMonthlyExpense;

    const dailySimulatedIncome =
      mode === 'commitments_only' ? 0 : (baseMonthlyIncome * scenarioMultiplier) / 30;
    const dailySimulatedExpense =
      mode === 'commitments_only'
        ? 0
        : mode === 'historical'
          ? baseMonthlyExpense / 30
          : variableMonthlyEstimate / 30;

    // 4. BUILD DUAL TRAJECTORIES:
    //    - `runningProvisioned`: ONLY Real saved future entries (provisioned)
    //    - `runningCombined`: Active mode projection (Hybrid = Real + Simulated; Historical = Simulated only; Commitments = Real only)
    const startCash = bancaLivre + (includeReserves ? totalInReserves : 0);

    const overdueNetReal =
      overdueIncomeTotal -
      overdueCashOutTotal -
      (includeReserves ? overdueReserveOutTotal : 0);

    let runningProvisioned = startCash + overdueNetReal;
    let runningCombined =
      mode === 'historical'
        ? startCash
        : mode === 'commitments_only'
          ? runningProvisioned
          : startCash + overdueNetReal;

    let lowestCombined = runningCombined;
    let lowestCombinedDateStr = todayStr;
    let lowestProvisioned = runningProvisioned;
    let totalSimulatedInflows = 0;
    let totalSimulatedOutflows = 0;

    const chartPoints: {
      dateStr: string;
      label: string;
      saldo: number;
      saldoProvisionado: number;
      entradasReais: number;
      saidasReais: number;
    }[] = [
      {
        dateStr: todayStr,
        label: 'Hoje',
        saldo: Number(runningCombined.toFixed(2)),
        saldoProvisionado: Number(runningProvisioned.toFixed(2)),
        entradasReais: overdueIncomeTotal,
        saidasReais: overdueCashOutTotal + (includeReserves ? overdueReserveOutTotal : 0),
      },
    ];

    for (let i = 1; i <= horizonDays; i++) {
      const d = addDays(today, i);
      const dStr = format(d, 'yyyy-MM-dd');

      const dayRealIn = scheduledIncomeByDate[dStr] || 0;
      const dayRealOut =
        (scheduledCashOutByDate[dStr] || 0) +
        (includeReserves ? scheduledReserveOutByDate[dStr] || 0 : 0);

      runningProvisioned += dayRealIn - dayRealOut;
      if (runningProvisioned < lowestProvisioned) {
        lowestProvisioned = runningProvisioned;
      }

      if (mode === 'commitments_only') {
        runningCombined = runningProvisioned;
      } else if (mode === 'historical') {
        runningCombined += dailySimulatedIncome - dailySimulatedExpense;
      } else {
        // Hybrid: combine real scheduled items + daily simulated rhythm
        runningCombined += dayRealIn - dayRealOut + dailySimulatedIncome - dailySimulatedExpense;
      }

      totalSimulatedInflows += dailySimulatedIncome;
      totalSimulatedOutflows += dailySimulatedExpense;

      if (runningCombined < lowestCombined) {
        lowestCombined = runningCombined;
        lowestCombinedDateStr = dStr;
      }

      const stepInterval = horizonDays === 30 ? 2 : horizonDays === 60 ? 4 : 6;
      if (i % stepInterval === 0 || i === horizonDays || dayRealIn > 0 || dayRealOut > 0) {
        chartPoints.push({
          dateStr: dStr,
          label: format(d, 'dd/MM'),
          saldo: Number(runningCombined.toFixed(2)),
          saldoProvisionado: Number(runningProvisioned.toFixed(2)),
          entradasReais: dayRealIn,
          saidasReais: dayRealOut,
        });
      }
    }

    const totalProvisionedInflows = overdueIncomeTotal + horizonScheduledIncomeTotal;
    const totalProvisionedCashOutflows = overdueCashOutTotal + horizonCashOutTotal;
    const totalProvisionedReserveOutflows = overdueReserveOutTotal + horizonReserveOutTotal;

    return {
      startCash,
      endBalance: runningCombined,
      endProvisionedBalance: runningProvisioned,
      lowestBalance: lowestCombined,
      lowestDateStr: lowestCombinedDateStr,
      lowestProvisioned,
      // Real Provisioned metrics
      totalProvisionedInflows,
      horizonProvisionedDividendTotal,
      totalProvisionedCashOutflows,
      totalProvisionedReserveOutflows,
      horizonCardTotal,
      overdueCashOutTotal,
      overdueCashOutCount,
      overdueIncomeTotal,
      // Simulated mathematical metrics
      totalSimulatedInflows,
      totalSimulatedOutflows,
      baseMonthlyIncome,
      baseMonthlyExpense,
      variableMonthlyEstimate,
      chartPoints,
      upcomingItems: scheduledItems.slice(0, 8),
      totalScheduledCount: scheduledItems.length,
    };
  }, [
    bancaLivre,
    totalInReserves,
    includeReserves,
    transactions,
    reserveTransactions,
    dividends,
    pastMonthsStats,
    fallbackMonthlyIncome,
    fallbackMonthlyExpense,
    horizonDays,
    mode,
    scenarioMultiplier,
  ]);

  const isHealthyEnd = projection.endBalance >= 0;
  const hasLowCashRisk = projection.lowestBalance < 0;
  const hasProvisionedEntries =
    projection.totalProvisionedInflows > 0 ||
    projection.totalProvisionedCashOutflows > 0 ||
    projection.totalProvisionedReserveOutflows > 0;

  return (
    <Card className="border border-border/80 shadow-xs rounded-2xl bg-card/95 overflow-hidden">
      <CardHeader className="pb-3 border-b border-border/40 bg-gradient-to-r from-indigo-500/[0.04] via-transparent to-cyan-500/[0.04]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0 mt-0.5">
              <CalendarClock className="w-4.5 h-4.5 text-indigo-500" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-sm sm:text-base font-black text-foreground tracking-tight">
                  Fluxo Futuro: Provisionado vs. Simulado
                </CardTitle>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${
                    hasLowCashRisk
                      ? 'bg-rose-500/10 text-rose-500 border-rose-500/25'
                      : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25'
                  }`}
                >
                  {hasLowCashRisk ? 'Risco de Saldo Negativo' : 'Fluxo Sustentável'}
                </span>
              </div>
              <CardDescription className="text-xs mt-0.5">
                Separa claramente o que já está <strong>provisionado/agendado no app</strong> (real) do que é{' '}
                <strong>simulado pela média</strong> dos seus últimos{' '}
                {pastMonthsStats.hasPastData ? `${pastMonthsStats.monthsCount} meses` : 'lançamentos'}.
              </CardDescription>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Horizon Toggle */}
            <div className="flex items-center p-0.5 bg-muted/60 rounded-xl border border-border/60">
              {([30, 60, 90] as HorizonDays[]).map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setHorizonDays(d)}
                  className={`px-2.5 py-1 text-[11px] font-black rounded-lg transition-all cursor-pointer ${
                    horizonDays === d
                      ? 'bg-background text-foreground shadow-2xs border border-border/50'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>

            {onOpenPlanning && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenPlanning}
                className="h-8 px-3 rounded-xl text-[11px] font-extrabold border-indigo-500/30 bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500/20 gap-1.5 cursor-pointer"
              >
                <CalendarRange className="w-3.5 h-3.5" />
                <span>Calendário & Cartões</span>
              </Button>
            )}
          </div>
        </div>

        {/* Model & Scenario Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground mr-1">
              Visão:
            </span>
            {(
              [
                { id: 'hybrid', label: 'Híbrido (Provisionado + Simulado)' },
                { id: 'commitments_only', label: 'Só Provisionado (Reais)' },
                { id: 'historical', label: 'Só Simulado (Média)' },
              ] as { id: ProjectionMode; label: string }[]
            ).map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
                  mode === m.id
                    ? 'bg-primary text-primary-foreground border-primary shadow-2xs'
                    : 'bg-muted/30 text-muted-foreground border-border/60 hover:text-foreground'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {mode !== 'commitments_only' && (
              <div className="flex items-center p-0.5 bg-muted/50 rounded-lg border border-border/50">
                {(
                  [
                    { id: 'conservative', label: '80%' },
                    { id: 'base', label: '100%' },
                    { id: 'optimistic', label: '115%' },
                  ] as { id: IncomeScenario; label: string }[]
                ).map(s => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setScenario(s.id)}
                    title="Cenário simulado de ganhos em relação à média mensal"
                    className={`px-2 py-0.5 text-[10px] font-black rounded-md transition-all cursor-pointer ${
                      scenario === s.id
                        ? 'bg-violet-600 text-white shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Simul. {s.label}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setIncludeReserves(prev => !prev)}
              className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                includeReserves
                  ? 'bg-pink-500/15 border-pink-500/40 text-pink-500'
                  : 'bg-muted/30 border-border/60 text-muted-foreground hover:text-foreground'
              }`}
            >
              <Wallet className="w-3 h-3" />
              <span>{includeReserves ? 'Caixa + Reservas' : 'Só Caixa Livre'}</span>
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 space-y-4">
        {/* Separated KPI Grid: Result | Provisionado Real | Simulado Histórico | Faturas & Radar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* 1. Projected Balance */}
          <div className="rounded-xl border border-border/70 bg-muted/20 p-3 space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-indigo-500" />
              {mode === 'commitments_only'
                ? `Saldo Provisionado (${horizonDays}d)`
                : mode === 'historical'
                  ? `Saldo Simulado (${horizonDays}d)`
                  : `Saldo Projetado (${horizonDays}d)`}
            </span>
            <p
              className={`text-base sm:text-lg font-black font-mono tracking-tight ${
                isHealthyEnd ? 'text-emerald-500' : 'text-rose-500'
              }`}
            >
              {hideValues ? 'R$ •••••' : formatCurrency(projection.endBalance)}
            </p>
            <div className="text-[10px] text-muted-foreground font-medium space-y-0.5 tabular-nums">
              <p>Partindo de {hideValues ? '•••' : formatCurrency(projection.startCash)}</p>
              {mode !== 'commitments_only' && (
                <p className="text-foreground/85">
                  Só provisionado:{' '}
                  <strong
                    className={`font-mono ${
                      projection.endProvisionedBalance >= 0 ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {hideValues ? '•••' : formatCurrency(projection.endProvisionedBalance)}
                  </strong>
                </p>
              )}
            </div>
          </div>

          {/* 2. Provisionado (Real no App) */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.04] p-3 space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Provisionado Real ({horizonDays}d)
            </span>
            <div className="space-y-0.5 text-[11px] font-mono tabular-nums pt-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans text-[10.5px] font-semibold text-muted-foreground">
                  A receber / prov.:
                </span>
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {hideValues ? '•••' : `+${formatCurrency(projection.totalProvisionedInflows)}`}
                </strong>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans text-[10.5px] font-semibold text-muted-foreground">
                  Saídas do caixa:
                </span>
                <strong className="text-rose-500">
                  {hideValues ? '•••' : `-${formatCurrency(projection.totalProvisionedCashOutflows)}`}
                </strong>
              </div>
              {projection.totalProvisionedReserveOutflows > 0 && (
                <div className="flex items-center justify-between gap-2 text-pink-600 dark:text-pink-400">
                  <span className="font-sans text-[10px] font-semibold">Via Reserva:</span>
                  <span>
                    {hideValues ? '•••' : `-${formatCurrency(projection.totalProvisionedReserveOutflows)}`}
                  </span>
                </div>
              )}
            </div>
            <p className="text-[9.5px] text-muted-foreground font-medium pt-0.5">
              {projection.horizonProvisionedDividendTotal > 0
                ? `Inclui ${hideValues ? '•••' : formatCurrency(projection.horizonProvisionedDividendTotal)} em proventos anunciados`
                : 'Apenas lançamentos e faturas já salvos'}
            </p>
          </div>

          {/* 3. Simulado (Estimativa Matemática) */}
          <div
            className={`rounded-xl border border-dashed p-3 space-y-1 ${
              mode === 'commitments_only'
                ? 'border-border/50 bg-muted/10 opacity-65'
                : 'border-violet-500/40 bg-violet-500/[0.04]'
            }`}
          >
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-400 flex items-center gap-1">
              <SlidersHorizontal className="w-3 h-3" /> Simulado (Média {horizonDays}d)
            </span>
            {mode === 'commitments_only' ? (
              <div className="pt-1 space-y-0.5">
                <p className="text-xs font-black text-muted-foreground">Desativado neste modo</p>
                <p className="text-[10px] text-muted-foreground font-medium leading-snug">
                  Mostrando somente receitas e contas reais agendadas.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-0.5 text-[11px] font-mono tabular-nums pt-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans text-[10.5px] font-semibold text-muted-foreground">
                      Ganhos estim.:
                    </span>
                    <strong className="text-teal-600 dark:text-teal-400">
                      {hideValues ? '•••' : `+${formatCurrency(projection.totalSimulatedInflows)}`}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans text-[10.5px] font-semibold text-muted-foreground">
                      {mode === 'hybrid' ? 'Variáveis estim.:' : 'Gastos estim.:'}
                    </span>
                    <strong className="text-violet-600 dark:text-violet-400">
                      {hideValues ? '•••' : `-${formatCurrency(projection.totalSimulatedOutflows)}`}
                    </strong>
                  </div>
                </div>
                <p className="text-[9.5px] text-muted-foreground font-medium pt-0.5">
                  Projeção estatística ({scenario === 'conservative' ? '80%' : scenario === 'optimistic' ? '115%' : '100%'} da média)
                </p>
              </>
            )}
          </div>

          {/* 4. Compromissos & Cartões no Radar */}
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.03] p-3 space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <CreditCard className="w-3 h-3" /> Contas & Faturas Reais
            </span>
            <p className="text-base sm:text-lg font-black font-mono tracking-tight text-amber-500">
              {hideValues ? 'R$ •••••' : formatCurrency(projection.totalProvisionedCashOutflows)}
            </p>
            <p className="text-[10px] text-muted-foreground font-medium leading-snug">
              {projection.horizonCardTotal > 0
                ? `Inclui ${hideValues ? '•••' : formatCurrency(projection.horizonCardTotal)} em cartões (${projection.totalScheduledCount} item(ns) no radar)`
                : `${projection.totalScheduledCount} lançamento(s) real(is) nos próx. ${horizonDays} dias`}
            </p>
          </div>
        </div>

        {/* Low balance / overdue warning */}
        {(hasLowCashRisk || projection.overdueCashOutCount > 0) && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-start sm:items-center gap-2 text-rose-600 dark:text-rose-400 font-bold">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                {hasLowCashRisk &&
                  `Vale mínimo projetado de ${hideValues ? 'R$ •••' : formatCurrency(projection.lowestBalance)} em ${format(new Date(projection.lowestDateStr + 'T12:00:00'), 'dd/MM')}. `}
                {projection.overdueCashOutCount > 0 &&
                  `Há ${projection.overdueCashOutCount} conta(s) vencida(s) totalizando ${hideValues ? 'R$ •••' : formatCurrency(projection.overdueCashOutTotal)}.`}
              </span>
            </div>
            {onOpenPlanning && (
              <button
                type="button"
                onClick={onOpenPlanning}
                className="text-[11px] font-black underline shrink-0 text-rose-600 dark:text-rose-300 cursor-pointer"
              >
                Ajustar no Calendário →
              </button>
            )}
          </div>
        )}

        {/* Chart + Provisioned Radar Split */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          <div className="lg:col-span-2 flex flex-col rounded-xl border border-border/50 bg-muted/10 p-2.5 sm:p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 text-[10.5px] font-bold text-muted-foreground">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-foreground">
                  <span
                    className={`w-3 h-0.5 rounded-full ${
                      isHealthyEnd ? 'bg-indigo-500' : 'bg-rose-500'
                    }`}
                  />
                  {mode === 'commitments_only'
                    ? 'Só Provisionado (Real)'
                    : mode === 'historical'
                      ? 'Simulação pela Média'
                      : 'Projetado (Provisionado + Simulado)'}
                </span>
                {mode !== 'commitments_only' && hasProvisionedEntries && (
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <span className="w-3 border-t-2 border-dashed border-emerald-500" />
                    Base Só Provisionada
                  </span>
                )}
              </div>
              <span className="text-[10px]">
                Comparativo diário ({horizonDays}d)
              </span>
            </div>

            <div className="h-[210px] sm:h-[225px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={projection.chartPoints} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="futureSaldoGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={isHealthyEnd ? '#6366f1' : '#f43f5e'} stopOpacity={0.32} />
                      <stop offset="95%" stopColor={isHealthyEnd ? '#6366f1' : '#f43f5e'} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#71717a', fontWeight: 700 }}
                    minTickGap={22}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#71717a', fontWeight: 700 }}
                    tickFormatter={v => (hideValues ? '•••' : `R$${Math.round(v)}`)}
                  />
                  <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="4 4" />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      borderColor: '#27272a',
                      borderRadius: '12px',
                    }}
                    labelStyle={{ fontWeight: 'bold', fontSize: 12, color: '#f4f4f5' }}
                    formatter={(value: any, name: any) => {
                      const label =
                        name === 'saldoProvisionado'
                          ? 'Base Só Provisionada'
                          : mode === 'commitments_only'
                            ? 'Saldo Provisionado'
                            : mode === 'historical'
                              ? 'Saldo Simulado'
                              : 'Projetado (Prov. + Sim.)';
                      return [hideValues ? 'R$ •••••' : formatCurrency(Number(value)), label];
                    }}
                    labelFormatter={(_, payload) => {
                      const p = payload?.[0]?.payload;
                      if (!p?.dateStr) return '';
                      return format(new Date(p.dateStr + 'T12:00:00'), "EEEE, dd 'de' MMM", { locale: ptBR });
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="saldo"
                    stroke={isHealthyEnd ? '#6366f1' : '#f43f5e'}
                    strokeWidth={2.5}
                    fill="url(#futureSaldoGrad)"
                  />
                  {mode !== 'commitments_only' && (
                    <Line
                      type="monotone"
                      dataKey="saldoProvisionado"
                      stroke="#10b981"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={false}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Right Panel: Real Provisioned Radar */}
          <div className="rounded-xl border border-border/50 bg-muted/15 p-3 flex flex-col justify-between space-y-2.5">
            <div className="flex items-center justify-between border-b border-border/40 pb-2">
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-[11px] font-black uppercase tracking-wider text-foreground">
                  Radar Provisionado (Reais)
                </span>
              </div>
              <span className="text-[10px] font-bold text-muted-foreground">
                {projection.totalScheduledCount} total
              </span>
            </div>

            {projection.upcomingItems.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-4 space-y-2">
                <ShieldCheck className="w-7 h-7 text-emerald-500/60" />
                <p className="text-[11px] font-semibold text-muted-foreground leading-snug">
                  Nenhuma receita, provento, fatura ou conta real agendada nos próximos {horizonDays} dias.
                </p>
                {onOpenPlanning && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onOpenPlanning}
                    className="h-7 text-[10.5px] font-bold rounded-lg cursor-pointer"
                  >
                    + Agendar conta ou receita
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-1.5 flex-1 overflow-y-auto max-h-[195px] pr-0.5 custom-scrollbar">
                {projection.upcomingItems.map(item => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] ${
                      item.isOverdue
                        ? 'bg-rose-500/10 border-rose-500/30'
                        : item.kind === 'income'
                          ? 'bg-emerald-500/[0.06] border-emerald-500/25'
                          : 'bg-card/80 border-border/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-foreground truncate flex items-center gap-1">
                        {item.kind === 'income' ? (
                          <ArrowUpRight className="w-3 h-3 text-emerald-500 shrink-0" />
                        ) : item.isCard ? (
                          <CreditCard className="w-3 h-3 text-purple-500 shrink-0" />
                        ) : (
                          <ArrowDownRight className="w-3 h-3 text-rose-500 shrink-0" />
                        )}
                        <span className="truncate">{item.title}</span>
                      </p>
                      <p className="text-[9.5px] font-semibold text-muted-foreground truncate">
                        {item.isOverdue
                          ? '⚠️ Vencida em '
                          : item.kind === 'income'
                            ? 'Previsto '
                            : 'Vence '}
                        {format(new Date(item.dateStr + 'T12:00:00'), 'dd/MM')} •{' '}
                        {item.isReserve ? 'Reserva' : item.category}
                      </p>
                    </div>
                    <span
                      className={`font-mono font-black shrink-0 ${
                        item.kind === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : item.isReserve
                            ? 'text-pink-600 dark:text-pink-400'
                            : 'text-rose-500'
                      }`}
                    >
                      {hideValues
                        ? '•••'
                        : `${item.kind === 'income' ? '+' : '-'}${formatCurrency(item.amount)}`}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {onOpenPlanning && (
              <button
                type="button"
                onClick={onOpenPlanning}
                className="w-full pt-1.5 border-t border-border/40 text-[11px] font-extrabold text-indigo-500 hover:text-indigo-400 flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>Gerenciar no Calendário</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
