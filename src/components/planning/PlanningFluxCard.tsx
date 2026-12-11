import React from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export interface PlanningFluxCardProps {
  bancaLivre: number;
  monthCoveragePct: number;
  viewedMonthLabel: string;
  monthSummary: {
    incomesPending: number;
    realIncomesPending: number;
    simulatedIncomesPending: number;
    incomesPaid: number;
    totalPending: number;
    cashBillsPending: number;
    realCashPending: number;
    simulatedCashPending: number;
    reserveBillsPending: number;
    totalPaid: number;
  };
  globalPendingSummary: {
    totalPendingAll: number;
    overdueAllCount: number;
    overdueAllAmount: number;
  };
  dailyCashflow: {
    openingBalance: number;
    openingBalanceRealOnly: number;
    priorBacklogNet: number;
    priorBacklogRealNet: number;
    totalIncomesInMonth: number;
    totalRealIncomesInMonth: number;
    totalCashExpensesInMonth: number;
    totalRealCashExpensesInMonth: number;
    endingBalance: number;
    endingBalanceRealOnly: number;
    lowestPoint: { dateStr: string; closing: number } | null;
    lowestRealPoint: { dateStr: string; closing: number } | null;
    peakPoint: { dateStr: string; closing: number } | null;
    peakRealPoint: { dateStr: string; closing: number } | null;
    negativeDays: Set<string>;
    negativeDaysRealOnly: Set<string>;
    timeline: Array<{
      day: number;
      dateStr: string;
      closing: number;
      realClosing: number;
      incomes: number;
      realIncomes: number;
      cashExpenses: number;
      realCashExpenses: number;
      reserveExpenses: number;
    }>;
    balanceByDate: Record<string, any>;
  };
  includeSimulatedInFlux: boolean;
  setIncludeSimulatedInFlux: (v: boolean) => void;
  showCashflowChart: boolean;
  setShowCashflowChart: React.Dispatch<React.SetStateAction<boolean>>;
  selectedDayStr: string;
  todayStr: string;
  formatCurrency: (val: number) => string;
  onJumpToDate: (dateStr: string) => void;
  onOpenPendingTab: () => void;
}

export function PlanningFluxCard({
  bancaLivre,
  monthCoveragePct,
  viewedMonthLabel,
  monthSummary,
  globalPendingSummary,
  dailyCashflow,
  includeSimulatedInFlux,
  setIncludeSimulatedInFlux,
  showCashflowChart,
  setShowCashflowChart,
  selectedDayStr,
  todayStr,
  formatCurrency,
  onJumpToDate,
  onOpenPendingTab,
}: PlanningFluxCardProps) {
  const hasSimulatedInMonth =
    monthSummary.simulatedIncomesPending > 0 || monthSummary.simulatedCashPending > 0;
  const useSim = includeSimulatedInFlux && hasSimulatedInMonth;

  const fluxOpening = useSim
    ? dailyCashflow.openingBalance
    : dailyCashflow.openingBalanceRealOnly;
  const fluxPriorBacklog = useSim
    ? dailyCashflow.priorBacklogNet
    : dailyCashflow.priorBacklogRealNet;
  const fluxIncomes = useSim
    ? dailyCashflow.totalIncomesInMonth
    : dailyCashflow.totalRealIncomesInMonth;
  const fluxCashOut = useSim
    ? dailyCashflow.totalCashExpensesInMonth
    : dailyCashflow.totalRealCashExpensesInMonth;
  const fluxEnding = useSim
    ? dailyCashflow.endingBalance
    : dailyCashflow.endingBalanceRealOnly;
  const fluxLowest = useSim ? dailyCashflow.lowestPoint : dailyCashflow.lowestRealPoint;
  const fluxPeak = useSim ? dailyCashflow.peakPoint : dailyCashflow.peakRealPoint;
  const fluxNegDays = useSim
    ? dailyCashflow.negativeDays
    : dailyCashflow.negativeDaysRealOnly;

  const selectedFlowDay =
    dailyCashflow.balanceByDate[selectedDayStr] ||
    dailyCashflow.balanceByDate[todayStr] ||
    dailyCashflow.timeline[0] ||
    null;

  const selectedOpening = selectedFlowDay
    ? useSim
      ? selectedFlowDay.opening
      : selectedFlowDay.realOpening
    : 0;
  const selectedIncomes = selectedFlowDay
    ? useSim
      ? selectedFlowDay.incomes
      : selectedFlowDay.realIncomes
    : 0;
  const selectedCashExp = selectedFlowDay
    ? useSim
      ? selectedFlowDay.cashExpenses
      : selectedFlowDay.realCashExpenses
    : 0;
  const selectedClosing = selectedFlowDay
    ? useSim
      ? selectedFlowDay.closing
      : selectedFlowDay.realClosing
    : 0;

  return (
    <Card className="border border-border/80 rounded-2xl bg-card overflow-hidden">
      <CardContent className="p-3.5 sm:p-5 space-y-3.5">
        {/* Row 1: 4 Clear Financial Pillars */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* 1. Caixa Livre Hoje */}
          <div className="rounded-xl border border-border/60 bg-muted/20 p-3 space-y-1">
            <span className="text-[11px] font-bold text-muted-foreground flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-primary shrink-0" /> Caixa Livre Hoje
            </span>
            <p
              className={`text-base sm:text-lg font-black font-mono tabular-nums ${
                bancaLivre >= 0 ? 'text-foreground' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCurrency(bancaLivre)}
            </p>
            <p className="text-[10px] text-muted-foreground font-medium leading-snug tabular-nums">
              Não inclui Reservas · Cobertura:{' '}
              <strong className="text-foreground">{monthCoveragePct}%</strong>
            </p>
          </div>

          {/* 2. A Receber no Mês */}
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.03] p-3 space-y-1">
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" /> A Receber ({viewedMonthLabel})
            </span>
            <p className="text-base sm:text-lg font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
              +{formatCurrency(monthSummary.incomesPending)}
            </p>
            <div className="text-[10px] text-muted-foreground font-medium space-y-0.5 tabular-nums">
              <div className="flex items-center justify-between gap-1">
                <span>Provisionado:</span>
                <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                  +{formatCurrency(monthSummary.realIncomesPending)}
                </strong>
              </div>
              {monthSummary.simulatedIncomesPending > 0 && (
                <div className="flex items-center justify-between gap-1 text-violet-600 dark:text-violet-400">
                  <span>Simulado (rec.):</span>
                  <strong className="font-mono">
                    +{formatCurrency(monthSummary.simulatedIncomesPending)}
                  </strong>
                </div>
              )}
              {monthSummary.incomesPaid > 0 && (
                <div className="flex items-center justify-between gap-1">
                  <span>Já recebido:</span>
                  <span className="font-mono">+{formatCurrency(monthSummary.incomesPaid)}</span>
                </div>
              )}
            </div>
          </div>

          {/* 3. A Pagar no Mês */}
          <button
            type="button"
            onClick={onOpenPendingTab}
            className="text-left rounded-xl border border-amber-500/25 bg-amber-500/[0.03] p-3 space-y-1 group cursor-pointer hover:bg-amber-500/[0.06] transition-colors"
            title="Abrir lista completa de pendências"
          >
            <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 shrink-0" /> A Pagar ({viewedMonthLabel})
            </span>
            <p className="text-base sm:text-lg font-black font-mono tabular-nums text-amber-600 dark:text-amber-400">
              -{formatCurrency(monthSummary.totalPending)}
            </p>
            <div className="text-[10px] text-muted-foreground font-medium space-y-0.5 tabular-nums">
              <div className="flex items-center justify-between gap-1">
                <span>Provisionado (caixa):</span>
                <strong className="font-mono text-foreground">
                  -{formatCurrency(monthSummary.realCashPending)}
                </strong>
              </div>
              {monthSummary.simulatedCashPending > 0 && (
                <div className="flex items-center justify-between gap-1 text-violet-600 dark:text-violet-400">
                  <span>Simulado (rec.):</span>
                  <strong className="font-mono">
                    -{formatCurrency(monthSummary.simulatedCashPending)}
                  </strong>
                </div>
              )}
              {monthSummary.reserveBillsPending > 0 && (
                <div className="flex items-center justify-between gap-1 text-pink-600 dark:text-pink-400">
                  <span>Via Reserva:</span>
                  <span className="font-mono">-{formatCurrency(monthSummary.reserveBillsPending)}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-1">
                <span>Quitado no mês:</span>
                <span className="font-mono">{formatCurrency(monthSummary.totalPaid)}</span>
              </div>
            </div>
          </button>

          {/* 4. Saldo Projetado Fim do Mês */}
          <button
            type="button"
            onClick={() => {
              if (globalPendingSummary.overdueAllCount > 0) {
                onOpenPendingTab();
              } else if (fluxLowest) {
                onJumpToDate(fluxLowest.dateStr);
              }
            }}
            className={`text-left rounded-xl border p-3 space-y-1 group cursor-pointer transition-colors ${
              fluxEnding >= 0
                ? 'border-indigo-500/25 bg-indigo-500/[0.03] hover:bg-indigo-500/[0.06]'
                : 'border-rose-500/35 bg-rose-500/[0.05] hover:bg-rose-500/[0.08]'
            }`}
            title="Inspecionar menor vale ou contas vencidas"
          >
            <span
              className={`text-[11px] font-bold flex items-center gap-1.5 ${
                globalPendingSummary.overdueAllCount > 0 || fluxEnding < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-indigo-600 dark:text-indigo-400'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 shrink-0" /> Saldo Fim do Mês
            </span>
            <p
              className={`text-base sm:text-lg font-black font-mono tabular-nums ${
                fluxEnding >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCurrency(fluxEnding)}
            </p>
            <div className="text-[10px] text-muted-foreground font-medium space-y-0.5 tabular-nums">
              {hasSimulatedInMonth && (
                <div className="flex items-center justify-between gap-1">
                  <span>Só provisionado:</span>
                  <strong className="font-mono text-foreground">
                    {formatCurrency(dailyCashflow.endingBalanceRealOnly)}
                  </strong>
                </div>
              )}
              {globalPendingSummary.overdueAllCount > 0 ? (
                <p className="text-rose-600 dark:text-rose-400 font-bold truncate">
                  {globalPendingSummary.overdueAllCount} vencida(s):{' '}
                  {formatCurrency(globalPendingSummary.overdueAllAmount)}
                </p>
              ) : fluxLowest ? (
                <p className="truncate">
                  Menor vale: <strong className="font-mono">{formatCurrency(fluxLowest.closing)}</strong> (
                  {format(new Date(fluxLowest.dateStr + 'T12:00:00'), 'dd/MM')})
                </p>
              ) : (
                <p>Sem risco no mês</p>
              )}
            </div>
          </button>
        </div>

        {/* Row 2: Formula Strip */}
        <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span className="text-[11px] font-extrabold text-foreground">
                Como o Saldo Fim do Mês é calculado:
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="hidden sm:flex items-center gap-2 text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                <span>
                  Geral em aberto: <strong className="text-foreground font-mono">{formatCurrency(globalPendingSummary.totalPendingAll)}</strong>
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setShowCashflowChart(prev => {
                    const next = !prev;
                    try {
                      localStorage.setItem('planning_show_cashflow_v2', String(next));
                    } catch {}
                    return next;
                  })
                }
                className="h-7 px-2.5 rounded-lg text-[11px] font-bold gap-1 cursor-pointer whitespace-nowrap bg-background/70 border border-border/50 text-foreground hover:bg-muted"
              >
                <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />
                <span>{showCashflowChart ? 'Ocultar Fluxo Diário' : 'Explicar & Ver Fluxo Diário'}</span>
                {showCashflowChart ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold tabular-nums">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-background/80 border border-border/50">
              <span className="text-muted-foreground">Caixa Hoje</span>
              <strong className="font-mono text-foreground">{formatCurrency(bancaLivre)}</strong>
            </span>
            {fluxPriorBacklog !== 0 && (
              <>
                <span className="text-muted-foreground">{fluxPriorBacklog >= 0 ? '+' : '−'}</span>
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-background/80 border border-border/50"
                  title="Saldo líquido de receitas e despesas pendentes antes do início deste mês"
                >
                  <span className="text-muted-foreground">Pend. Anteriores</span>
                  <strong
                    className={`font-mono ${
                      fluxPriorBacklog >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatCurrency(Math.abs(fluxPriorBacklog))}
                  </strong>
                </span>
              </>
            )}
            <span className="text-muted-foreground">+</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20">
              <span className="text-emerald-700 dark:text-emerald-300">Entradas</span>
              <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                {formatCurrency(fluxIncomes)}
              </strong>
            </span>
            <span className="text-muted-foreground">−</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20">
              <span className="text-rose-700 dark:text-rose-300">Saídas do Caixa</span>
              <strong className="font-mono text-rose-600 dark:text-rose-400">
                {formatCurrency(fluxCashOut)}
              </strong>
            </span>
            <span className="text-muted-foreground">=</span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-bold ${
                fluxEnding >= 0
                  ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-700 dark:text-indigo-300'
                  : 'bg-rose-500/15 border-rose-500/35 text-rose-600 dark:text-rose-400'
              }`}
            >
              <span>Saldo Final</span>
              <strong className="font-mono">{formatCurrency(fluxEnding)}</strong>
            </span>
          </div>

          {monthSummary.reserveBillsPending > 0 && (
            <p className="text-[10px] text-pink-600 dark:text-pink-400 font-semibold">
              Nota: {formatCurrency(monthSummary.reserveBillsPending)} em contas vinculadas a Reservas não reduzem o Caixa Livre.
            </p>
          )}
        </div>

        {/* Row 3: Daily Signed Cashflow Bar Chart */}
        {showCashflowChart && dailyCashflow.timeline.length > 0 && (() => {
          const values = dailyCashflow.timeline.map(p => (useSim ? p.closing : p.realClosing));
          const maxVal = Math.max(...values, 0);
          const minVal = Math.min(...values, 0);
          const hasPosAndNeg = maxVal > 0 && minVal < 0;
          const totalSpan = Math.max(1, maxVal - minVal);
          const zeroLineFromTopPct = hasPosAndNeg
            ? Math.round((maxVal / totalSpan) * 100)
            : maxVal <= 0
              ? 0
              : 100;

          return (
            <div className="pt-2 border-t border-border/50 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-foreground">
                      Fluxo Diário do Caixa ({viewedMonthLabel})
                    </span>
                    {fluxNegDays.size > 0 && (
                      <span className="text-[10px] font-extrabold text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/25 px-1.5 py-0.5 rounded-md">
                        {fluxNegDays.size} dia(s) negativo(s)
                      </span>
                    )}
                  </div>
                  <p className="text-[10.5px] text-muted-foreground font-medium">
                    Cada barra mostra com quanto seu Caixa Livre termina aquele dia após somar entradas e descontar as contas. Clique em um dia para inspecionar.
                  </p>
                </div>

                {hasSimulatedInMonth && (
                  <div className="flex items-center p-0.5 bg-muted/60 rounded-xl border border-border/60 shrink-0 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setIncludeSimulatedInFlux(true)}
                      className={`px-2.5 py-1 text-[10.5px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                        includeSimulatedInFlux
                          ? 'bg-background text-foreground shadow-2xs border border-border/50'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Provisionado + Simulado
                    </button>
                    <button
                      type="button"
                      onClick={() => setIncludeSimulatedInFlux(false)}
                      className={`px-2.5 py-1 text-[10.5px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                        !includeSimulatedInFlux
                          ? 'bg-background text-foreground shadow-2xs border border-border/50'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Só Provisionado
                    </button>
                  </div>
                )}
              </div>

              {/* Bar Chart Box */}
              <div className="rounded-xl border border-border/50 bg-muted/15 p-2.5 sm:p-3 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-semibold text-muted-foreground tabular-nums">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-xs bg-emerald-500/80" /> Dia no azul
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-xs bg-rose-500/85" /> Dia no vermelho
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-xs bg-indigo-600" /> Selecionado
                    </span>
                  </div>
                  <span className="font-mono">Topo: {formatCurrency(maxVal)}</span>
                </div>

                <div className="relative h-28 overflow-x-auto pb-1">
                  <div className="relative h-22 min-w-[340px] flex items-stretch gap-0.5 sm:gap-1">
                    <div
                      className="absolute left-0 right-0 border-t border-dashed border-muted-foreground/45 pointer-events-none z-10"
                      style={{ top: `${zeroLineFromTopPct}%` }}
                    />

                    {dailyCashflow.timeline.map(point => {
                      const val = useSim ? point.closing : point.realClosing;
                      const dayIn = useSim ? point.incomes : point.realIncomes;
                      const dayOut = useSim ? point.cashExpenses : point.realCashExpenses;
                      const isNeg = val < 0;
                      const isSelected = point.dateStr === selectedDayStr;
                      const isToday = point.dateStr === todayStr;

                      const barPct = Math.max(6, Math.round((Math.abs(val) / totalSpan) * 100));
                      const barTopPct = isNeg ? zeroLineFromTopPct : Math.max(0, zeroLineFromTopPct - barPct);

                      return (
                        <button
                          key={point.dateStr}
                          type="button"
                          onClick={() => onJumpToDate(point.dateStr)}
                          title={`Dia ${point.day}: Fecha com ${formatCurrency(val)} | Entradas: +${formatCurrency(dayIn)} | Saídas do caixa: -${formatCurrency(dayOut)}`}
                          className="flex-1 min-w-[9px] h-full relative group cursor-pointer focus:outline-none"
                        >
                          {isSelected && (
                            <div className="absolute inset-y-0 left-0 right-0 bg-indigo-500/12 rounded-sm" />
                          )}

                          {(dayIn > 0 || dayOut > 0) && (
                            <span
                              className={`absolute top-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full z-20 ${
                                dayIn > 0 && dayOut > 0
                                  ? 'bg-indigo-500'
                                  : dayIn > 0
                                    ? 'bg-emerald-500'
                                    : 'bg-amber-500'
                              }`}
                            />
                          )}

                          <div
                            className={`absolute left-[10%] right-[10%] rounded-sm transition-all ${
                              isSelected
                                ? isNeg
                                  ? 'bg-rose-600 ring-2 ring-indigo-500'
                                  : 'bg-indigo-600 ring-1 ring-indigo-400'
                                : isNeg
                                  ? 'bg-rose-500/85 group-hover:bg-rose-500'
                                  : isToday
                                    ? 'bg-primary group-hover:opacity-90'
                                    : 'bg-emerald-500/75 group-hover:bg-emerald-500'
                            }`}
                            style={{
                              top: `${barTopPct}%`,
                              height: `${barPct}%`,
                            }}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="min-w-[340px] flex items-center gap-0.5 sm:gap-1 pt-1">
                    {dailyCashflow.timeline.map(point => {
                      const isSelected = point.dateStr === selectedDayStr;
                      const isToday = point.dateStr === todayStr;
                      return (
                        <span
                          key={`lbl_${point.dateStr}`}
                          className={`flex-1 min-w-[9px] text-center text-[8.5px] font-mono tabular-nums leading-none ${
                            isSelected
                              ? 'font-black text-indigo-600 dark:text-indigo-400'
                              : isToday
                                ? 'font-bold text-primary'
                                : 'text-muted-foreground/75'
                          }`}
                        >
                          {point.day % 5 === 0 || point.day === 1 || isSelected || isToday ? point.day : ''}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {selectedFlowDay && (
                  <div className="pt-2 border-t border-border/50 flex flex-col lg:flex-row lg:items-center justify-between gap-2 text-[11px] tabular-nums">
                    <div className="font-bold text-foreground flex items-center gap-1.5 flex-wrap">
                      <span className="text-indigo-600 dark:text-indigo-400 font-black">
                        Dia {format(new Date(selectedFlowDay.dateStr + 'T12:00:00'), 'dd/MM')}:
                      </span>
                      <span className="text-muted-foreground font-medium">
                        Inicia com <strong className="font-mono text-foreground">{formatCurrency(selectedOpening)}</strong>
                      </span>
                      {selectedIncomes > 0 && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          + {formatCurrency(selectedIncomes)} entrada(s)
                        </span>
                      )}
                      {selectedCashExp > 0 && (
                        <span className="text-rose-600 dark:text-rose-400 font-semibold">
                          − {formatCurrency(selectedCashExp)} saída(s)
                        </span>
                      )}
                      {selectedFlowDay.reserveExpenses > 0 && (
                        <span className="text-pink-600 dark:text-pink-400 font-medium">
                          ({formatCurrency(selectedFlowDay.reserveExpenses)} via Reserva)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-muted-foreground font-medium">Fecha o dia:</span>
                      <strong
                        className={`font-mono font-black text-xs ${
                          selectedClosing >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatCurrency(selectedClosing)}
                      </strong>
                    </div>
                  </div>
                )}
              </div>

              {/* 3 Milestones */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] tabular-nums">
                <div className="rounded-lg border border-border/50 bg-muted/15 px-2.5 py-2 flex items-center justify-between gap-2">
                  <span className="text-muted-foreground font-semibold">Início do mês:</span>
                  <strong className="font-mono text-foreground">{formatCurrency(fluxOpening)}</strong>
                </div>

                {fluxPeak && (
                  <button
                    type="button"
                    onClick={() => onJumpToDate(fluxPeak.dateStr)}
                    className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.04] hover:bg-emerald-500/[0.08] px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                      Melhor dia ({format(new Date(fluxPeak.dateStr + 'T12:00:00'), 'dd/MM')}):
                    </span>
                    <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(fluxPeak.closing)}
                    </strong>
                  </button>
                )}

                {fluxLowest && (
                  <button
                    type="button"
                    onClick={() => onJumpToDate(fluxLowest.dateStr)}
                    className={`rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      fluxLowest.closing < 0
                        ? 'border-rose-500/35 bg-rose-500/[0.06] hover:bg-rose-500/[0.1]'
                        : 'border-border/50 bg-muted/15 hover:bg-muted/30'
                    }`}
                  >
                    <span
                      className={`font-semibold ${
                        fluxLowest.closing < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-muted-foreground'
                      }`}
                    >
                      Menor vale ({format(new Date(fluxLowest.dateStr + 'T12:00:00'), 'dd/MM')}):
                    </span>
                    <strong
                      className={`font-mono ${
                        fluxLowest.closing < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-foreground'
                      }`}
                    >
                      {formatCurrency(fluxLowest.closing)}
                    </strong>
                  </button>
                )}
              </div>
            </div>
          );
        })()}
      </CardContent>
    </Card>
  );
}
