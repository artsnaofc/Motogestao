import React from 'react';
import { Percent, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface HistoryStatsRowProps {
  summaries: {
    bancaLivre: number;
    patrimonio: number;
    ganhosBrutos: number;
    gastosPeriodo: number;
    opExpensePuro: number;
    perExpense: number;
    lucroLiquido: number;
    lucroReal: number;
    ignoredGanhos?: number;
    ignoredGastos?: number;
    ignoredOpExpense?: number;
    ignoredPerExpense?: number;
    ignoredLucroLiquido?: number;
    ignoredLucroReal?: number;
    ignoredIncomeCount?: number;
    ignoredExpenseCount?: number;
    ignoredCount?: number;
  };
  ignoredAllCount?: number;
  pctBanca: number;
  pctReserva: number;
  pctInvestimento: number;
  totalInvestmentEquity: number;
  avgDailyEarnings: number;
  raceCount: number;
  pctOp: number;
  pctPer: number;
  formatCompactValue: (val: number) => string;
}

export function HistoryStatsRow({
  summaries,
  ignoredAllCount = 0,
  pctBanca,
  pctReserva,
  pctInvestimento,
  totalInvestmentEquity,
  avgDailyEarnings,
  raceCount,
  pctOp,
  pctPer,
  formatCompactValue,
}: HistoryStatsRowProps) {
  const ignoredGanhos = summaries.ignoredGanhos || 0;
  const ignoredGastos = summaries.ignoredGastos || 0;
  const ignoredLucroLiquido = summaries.ignoredLucroLiquido || 0;
  const ignoredIncomeCount = summaries.ignoredIncomeCount || 0;
  const ignoredExpenseCount = summaries.ignoredExpenseCount || 0;
  const ignoredCount = summaries.ignoredCount || 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
      {/* Card 1: Caixa */}
      <Card className="border border-border/80 shadow-sm bg-card hover:shadow-md transition-all flex flex-col justify-between">
        <CardHeader className="p-3 sm:p-4 pb-1.5 flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
            Caixa
          </CardTitle>
          <div className="p-1.5 bg-primary/10 rounded-lg shrink-0">
            <Wallet className="w-3.5 h-3.5 text-primary" />
          </div>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-1 flex-1 flex flex-col justify-between">
          <div>
            <div className="text-base sm:text-xl font-black text-foreground tracking-tight font-mono tabular-nums">
              {formatCompactValue(summaries.bancaLivre)}
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-border/30">
            <div className="w-full h-1 bg-muted rounded-full overflow-hidden flex mb-1">
              <div className="bg-primary h-full transition-all duration-300" style={{ width: `${pctBanca}%` }} />
              <div className="bg-pink-500 h-full transition-all duration-300" style={{ width: `${pctReserva}%` }} />
              <div className="bg-blue-500 h-full transition-all duration-300" style={{ width: `${pctInvestimento}%` }} />
            </div>
            <div className="flex items-center justify-between text-[8px] sm:text-[9px] text-muted-foreground leading-tight">
              <span className="font-bold text-primary">Caixa: {pctBanca.toFixed(0)}%</span>
              <span className="font-bold text-pink-500">Resv: {pctReserva.toFixed(0)}%</span>
              <span className="font-bold text-blue-500">Inv: {pctInvestimento.toFixed(0)}%</span>
            </div>
            <p className="text-[9px] text-muted-foreground mt-1 font-bold flex items-center justify-between gap-1">
              <span>Patrimônio:</span>
              <span className="font-mono tabular-nums text-foreground font-black">
                {formatCompactValue(summaries.patrimonio + totalInvestmentEquity)}
              </span>
            </p>
            {(ignoredAllCount > 0 || ignoredCount > 0) && (
              <p className="text-[8.5px] font-bold text-amber-600 dark:text-amber-400 mt-1 pt-1 border-t border-amber-500/20 flex items-center justify-between gap-1">
                <span>Ignorados no saldo:</span>
                <span className="font-mono tabular-nums">{ignoredAllCount || ignoredCount} item(ns)</span>
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Card 2: Ganhos Brutos */}
      <Card className="border border-border/80 shadow-sm bg-card hover:shadow-md transition-all flex flex-col justify-between">
        <CardHeader className="p-3 sm:p-4 pb-1.5 flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
            Ganhos Brutos
          </CardTitle>
          <div className="p-1.5 bg-emerald-500/10 rounded-lg shrink-0">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
          </div>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-1 flex-1 flex flex-col justify-between">
          <div>
            <div className="text-base sm:text-xl font-black text-emerald-500 tracking-tight font-mono tabular-nums">
              {formatCompactValue(summaries.ganhosBrutos || 0)}
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-border/30 space-y-1">
            <div className="flex items-center justify-between text-[8px] sm:text-[9px] text-muted-foreground leading-tight">
              <span className="font-medium">Média por dia:</span>
              <span className="font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                {formatCompactValue(avgDailyEarnings)}
              </span>
            </div>
            <p className="text-[9px] font-bold text-muted-foreground leading-none">
              {raceCount} lançamentos de ganho
            </p>
            {(ignoredGanhos > 0 || ignoredIncomeCount > 0) && (
              <div className="mt-1.5 pt-1.5 border-t border-amber-500/25 space-y-0.5 text-[8.5px] sm:text-[9px] font-mono tabular-nums">
                <div className="flex items-center justify-between gap-1 text-muted-foreground">
                  <span className="font-sans font-semibold">Normal:</span>
                  <span className="font-bold text-foreground">
                    {formatCompactValue((summaries.ganhosBrutos || 0) - ignoredGanhos)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-1 text-amber-600 dark:text-amber-400 font-bold">
                  <span className="font-sans">Ignorados ({ignoredIncomeCount}):</span>
                  <span>+{formatCompactValue(ignoredGanhos)}</span>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Card 3: Gastos Totais */}
      <Card className="border border-border/80 shadow-sm bg-card hover:shadow-md transition-all flex flex-col justify-between">
        <CardHeader className="p-3 sm:p-4 pb-1.5 flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
            Gastos Totais
          </CardTitle>
          <div className="p-1.5 bg-rose-500/10 rounded-lg shrink-0">
            <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
          </div>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-1 flex-1 flex flex-col justify-between">
          <div>
            <div className="text-base sm:text-xl font-black text-rose-500 tracking-tight font-mono tabular-nums">
              {formatCompactValue(summaries.gastosPeriodo || 0)}
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-border/30 space-y-1">
            <div className="w-full h-1 bg-muted rounded-full overflow-hidden flex mb-1">
              <div className="bg-amber-500 h-full transition-all duration-300" style={{ width: `${pctOp}%` }} />
              <div className="bg-rose-500 h-full transition-all duration-300" style={{ width: `${pctPer}%` }} />
            </div>

            <div className="grid grid-cols-2 gap-0.5 text-center leading-tight">
              <div>
                <span className="text-[7px] uppercase font-black text-amber-500 block">
                  Op ({Math.round(pctOp)}%)
                </span>
                <span className="text-[8.5px] font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400 block truncate">
                  {formatCompactValue(summaries.opExpensePuro)}
                </span>
              </div>
              <div className="border-l border-border/40">
                <span className="text-[7px] uppercase font-black text-rose-500 block">
                  Pes ({Math.round(pctPer)}%)
                </span>
                <span className="text-[8.5px] font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400 block truncate">
                  {formatCompactValue(summaries.perExpense)}
                </span>
              </div>
            </div>

            {(ignoredGastos > 0 || ignoredExpenseCount > 0) && (
              <div className="mt-1.5 pt-1.5 border-t border-amber-500/25 space-y-0.5 text-[8.5px] sm:text-[9px] font-mono tabular-nums">
                <div className="flex items-center justify-between gap-1 text-muted-foreground">
                  <span className="font-sans font-semibold">Normal:</span>
                  <span className="font-bold text-foreground">
                    {formatCompactValue((summaries.gastosPeriodo || 0) - ignoredGastos)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-1 text-amber-600 dark:text-amber-400 font-bold">
                  <span className="font-sans">Ignorados ({ignoredExpenseCount}):</span>
                  <span>+{formatCompactValue(ignoredGastos)}</span>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Card 4: Resultados Período */}
      <Card
        className={`border shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${
          summaries.lucroLiquido >= 0
            ? 'border-emerald-500/20 bg-emerald-500/[0.01]'
            : 'border-rose-500/20 bg-rose-500/[0.01]'
        }`}
      >
        <CardHeader className="p-3 sm:p-4 pb-1.5 flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
            Resultados Período
          </CardTitle>
          <div
            className={`p-1.5 rounded-lg shrink-0 ${
              summaries.lucroLiquido >= 0 ? 'bg-emerald-500/10' : 'bg-rose-500/10'
            }`}
          >
            <Percent
              className={`w-3.5 h-3.5 ${summaries.lucroLiquido >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}
            />
          </div>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-1 flex-1 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-1 leading-none">
              <div>
                <span className="text-[8px] sm:text-[8.5px] font-extrabold text-muted-foreground/80 block uppercase">
                  Caixa Liq.
                </span>
                <div
                  className={`text-sm sm:text-base font-black tracking-tight font-mono tabular-nums ${
                    summaries.lucroLiquido >= 0 ? 'text-teal-600 dark:text-teal-400' : 'text-rose-500'
                  }`}
                >
                  {formatCompactValue(summaries.lucroLiquido)}
                </div>
              </div>
              {summaries.ganhosBrutos > 0 && (
                <span
                  className={`text-[8.5px] sm:text-[9.5px] font-black px-1 py-0.5 rounded font-mono tabular-nums ${
                    summaries.lucroLiquido >= 0
                      ? 'bg-teal-500/10 text-teal-600 dark:text-teal-400'
                      : 'bg-rose-500/10 text-rose-500'
                  }`}
                >
                  {((summaries.lucroLiquido / summaries.ganhosBrutos) * 100).toFixed(0)}%
                </span>
              )}
            </div>

            <div className="pt-1.5 border-t border-border/30 flex items-center justify-between gap-1 leading-none">
              <div>
                <span className="text-[8px] sm:text-[8.5px] font-extrabold text-muted-foreground/80 block uppercase">
                  Líq. Real
                </span>
                <div
                  className={`text-sm sm:text-base font-black tracking-tight font-mono tabular-nums ${
                    summaries.lucroReal >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-500'
                  }`}
                >
                  {formatCompactValue(summaries.lucroReal)}
                </div>
              </div>
              {summaries.ganhosBrutos > 0 && (
                <span
                  className={`text-[8.5px] sm:text-[9.5px] font-black px-1 py-0.5 rounded font-mono tabular-nums ${
                    summaries.lucroReal >= 0
                      ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                      : 'bg-rose-500/10 text-rose-500'
                  }`}
                >
                  {((summaries.lucroReal / summaries.ganhosBrutos) * 100).toFixed(0)}%
                </span>
              )}
            </div>
          </div>

          {ignoredCount > 0 ? (
            <div className="mt-1.5 pt-1.5 border-t border-amber-500/25 space-y-0.5 text-[8.5px] sm:text-[9px] font-mono tabular-nums">
              <div className="flex items-center justify-between gap-1 text-muted-foreground">
                <span className="font-sans font-semibold">Sem ign.:</span>
                <span className="font-bold text-foreground">
                  {formatCompactValue((summaries.lucroLiquido || 0) - ignoredLucroLiquido)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 text-amber-600 dark:text-amber-400 font-bold">
                <span className="font-sans">Ign. ({ignoredCount}):</span>
                <span>
                  {ignoredLucroLiquido >= 0 ? '+' : ''}
                  {formatCompactValue(ignoredLucroLiquido)}
                </span>
              </div>
            </div>
          ) : (
            summaries.ganhosBrutos <= 0 && (
              <p className="text-[8px] text-muted-foreground pt-1 text-center italic">
                Nenhum faturamento registrado
              </p>
            )
          )}
        </CardContent>
      </Card>
    </div>
  );
}
