import React from 'react';
import {
  Briefcase,
  Sparkles,
  PieChart as PieIcon,
  Search,
  X,
  ArrowUpDown,
  LayoutGrid,
  List,
  PlusCircle,
  TrendingUp,
  TrendingDown,
  Info,
  DollarSign,
  Percent,
  Award,
  Wallet,
  Activity,
} from 'lucide-react';
import { ASSET_CLASS_OPTIONS } from '../../lib/b3Fundamentals';
import { CvmDocumentButton } from '../CvmDocumentButton';
import { Position } from '../../hooks/useInvestmentsData';
import { InvestmentAnalytics } from '../InvestmentAnalytics';

interface InvestmentPortfolioTabProps {
  carteiraSubTab: 'carteira' | 'geral' | 'alocacao';
  setCarteiraSubTab: (tab: 'carteira' | 'geral' | 'alocacao') => void;
  totalInvested: number;
  currentPortfolioValue: number;
  totalCapitalGain: number;
  capitalGainPercent: number;
  overallYieldOnCost: number;
  totalReturnWithDividends: number;
  totalReturnPercent: number;
  portfolioProjections: any;
  performanceMetrics: any;
  allocationBreakdown: Array<{ type: string; val: number; pct: number }>;
  portfolioSearch: string;
  setPortfolioSearch: (val: string) => void;
  portfolioTypeFilter: string;
  setPortfolioTypeFilter: (val: string) => void;
  portfolioSort: string;
  setPortfolioSort: (val: any) => void;
  portfolioViewMode: 'grid' | 'table';
  setPortfolioViewMode: (val: 'grid' | 'table') => void;
  filteredPositions: Position[];
  positions: Position[];
  tirMode: 'dynamic' | 'period' | 'annual';
  setTirMode: (val: 'dynamic' | 'period' | 'annual') => void;
  showTooltipInfo: string | null;
  setShowTooltipInfo: (val: string | null) => void;
  dividendAnalysisMode: 'received_only' | 'include_provisioned';
  setDividendAnalysisMode: (val: 'received_only' | 'include_provisioned') => void;
  divTotals: { received: number; provisioned: number; considered: number };
  hideValues: boolean;
  formatCurrency: (val: number) => string;
  formatPercent: (val: number) => string;
  handleOpenRaioXModal: (ticker: string) => void;
  openAddModal: (ticker?: string, op?: 'buy' | 'sell', type?: string) => void;
  // Investment analytics embedded props
  investmentTransactions: any[];
  dividends: any[];
  quotes: Record<string, number>;
  reserves: any[];
  settings: any;
  analyticsTicker: string;
}

export function InvestmentPortfolioTab({
  carteiraSubTab,
  setCarteiraSubTab,
  totalInvested,
  currentPortfolioValue,
  totalCapitalGain,
  capitalGainPercent,
  overallYieldOnCost,
  totalReturnWithDividends,
  totalReturnPercent,
  portfolioProjections,
  performanceMetrics,
  allocationBreakdown,
  portfolioSearch,
  setPortfolioSearch,
  portfolioTypeFilter,
  setPortfolioTypeFilter,
  portfolioSort,
  setPortfolioSort,
  portfolioViewMode,
  setPortfolioViewMode,
  filteredPositions,
  positions,
  tirMode,
  setTirMode,
  showTooltipInfo,
  setShowTooltipInfo,
  dividendAnalysisMode,
  setDividendAnalysisMode,
  divTotals,
  hideValues,
  formatCurrency,
  formatPercent,
  handleOpenRaioXModal,
  openAddModal,
  investmentTransactions,
  dividends,
  quotes,
  reserves,
  settings,
  analyticsTicker,
}: InvestmentPortfolioTabProps) {
  return (
    <div className="space-y-5 sm:space-y-6 w-full min-w-0">
      {/* ROW 1: TOTAL INVESTED, CURRENT VALUE, PROJECTED YIELD, YIELD ON COST */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3.5">
        {/* Total Investido */}
        <div className="p-3 sm:p-4 rounded-2xl bg-card border border-border/50 flex flex-col justify-between shadow-2xs min-w-0">
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider truncate">
              Total Investido
            </span>
            <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground/80 shrink-0" />
          </div>
          <div className="mt-2 min-w-0">
            <p className="text-base sm:text-xl font-black tracking-tight text-foreground font-mono tabular-nums truncate">
              {formatCurrency(totalInvested)}
            </p>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5 leading-snug">
              Custo de aquisição em carteira.
            </p>
          </div>
        </div>

        {/* Saldo Atual / Patrimônio */}
        <div className="p-3 sm:p-4 rounded-2xl bg-card border border-border/50 flex flex-col justify-between shadow-2xs min-w-0">
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider truncate">
              Patrimônio
            </span>
            <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary shrink-0" />
          </div>
          <div className="mt-2 min-w-0">
            <p className="text-base sm:text-xl font-black tracking-tight text-foreground font-mono tabular-nums truncate">
              {formatCurrency(currentPortfolioValue)}
            </p>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5 leading-snug">
              Valor a mercado atualizado.
            </p>
          </div>
        </div>

        {/* Dividend Yield Projetado */}
        <div className="p-3 sm:p-4 rounded-2xl bg-card border border-border/50 flex flex-col justify-between shadow-2xs min-w-0">
          <div className="flex items-center justify-between gap-1 min-w-0 flex-wrap">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider truncate">
              DY Projetado
            </span>
            <button
              onClick={() =>
                setDividendAnalysisMode(
                  dividendAnalysisMode === 'received_only'
                    ? 'include_provisioned'
                    : 'received_only'
                )
              }
              className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 transition-all border border-amber-500/20 cursor-pointer shrink-0"
              title="Clique para alternar entre simular usando apenas Recebidos ou Recebidos + Provisionados"
            >
              {dividendAnalysisMode === 'include_provisioned' ? '+ Provis.' : 'Recebidos'}
            </button>
          </div>
          <div className="mt-2 min-w-0">
            <p className="text-base sm:text-xl font-black tracking-tight text-amber-500 font-mono tabular-nums truncate">
              {portfolioProjections.portfolioProjectedDividendYield.toFixed(2)}%{' '}
              <span className="text-[11px] sm:text-xs font-semibold text-muted-foreground">a.a.</span>
            </p>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5 leading-snug">
              {formatCurrency(portfolioProjections.totalProjectedAnnualIncome)}/ano •{' '}
              {formatCurrency(portfolioProjections.totalProjectedMonthlyIncome)}/mês
            </p>
          </div>
        </div>

        {/* Yield on Cost */}
        <div className="p-3 sm:p-4 rounded-2xl bg-amber-500/[0.04] border border-amber-500/20 flex flex-col justify-between shadow-2xs min-w-0">
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider truncate">
              Yield on Cost
            </span>
            <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 shrink-0" />
          </div>
          <div className="mt-2 min-w-0">
            <p className="text-base sm:text-xl font-black tracking-tight text-amber-600 dark:text-amber-400 font-mono tabular-nums truncate">
              {formatPercent(overallYieldOnCost)}
            </p>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5 leading-snug">
              {formatCurrency(divTotals.considered)} em proventos{' '}
              {dividendAnalysisMode === 'include_provisioned' ? '(c/ provis.)' : '(receb.)'}.
            </p>
          </div>
        </div>
      </div>

      {/* ROW 2: TWR, TIR, GANHO DE CAPITAL, RETORNO TOTAL */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3.5">
        {/* TWR */}
        <div className="p-3 sm:p-4 rounded-2xl bg-indigo-500/[0.04] border border-indigo-500/20 flex flex-col justify-between relative group shadow-2xs min-w-0">
          <div className="flex items-center justify-between gap-1 min-w-0">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1 min-w-0 truncate">
              <span className="truncate">TWR (Temporal)</span>
              <button
                type="button"
                onClick={() => setShowTooltipInfo(showTooltipInfo === 'twr' ? null : 'twr')}
                className="text-muted-foreground/70 hover:text-indigo-500 transition-colors cursor-pointer shrink-0"
              >
                <Info className="w-3 h-3" />
              </button>
            </span>
            <Percent className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-500 shrink-0" />
          </div>
          <div className="mt-2 min-w-0">
            <p
              className={`text-base sm:text-xl font-black tracking-tight font-mono tabular-nums truncate ${
                performanceMetrics.twrPercent >= 0
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-rose-500'
              }`}
            >
              {formatPercent(performanceMetrics.twrPercent)}
            </p>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5 leading-snug">
              Crescimento real sem ruído de aportes.
            </p>
          </div>
          {showTooltipInfo === 'twr' && (
            <div className="absolute top-12 left-2 right-2 p-3 bg-card border border-border shadow-xl rounded-xl z-30 text-[11px] text-foreground leading-relaxed animate-in fade-in zoom-in-95">
              <strong>TWR (Time-Weighted Rate of Return):</strong> Desconsidera os valores e datas de aportes e resgates, medindo puramente a qualidade da alocação de ativos.
            </div>
          )}
        </div>

        {/* TIR / IRR (DINÂMICA) */}
        {(() => {
          const isLessThanYear = performanceMetrics.daysElapsed < 365;
          const effectiveMode =
            tirMode === 'dynamic' ? (isLessThanYear ? 'period' : 'annual') : tirMode;
          const activeTirVal =
            effectiveMode === 'period'
              ? performanceMetrics.tirPeriodPercent
              : performanceMetrics.tirAnnualPercent;

          return (
            <div className="p-3 sm:p-4 rounded-2xl bg-emerald-500/[0.04] border border-emerald-500/20 flex flex-col justify-between relative group shadow-2xs min-w-0">
              <div className="flex items-center justify-between gap-1 min-w-0">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1 min-w-0 truncate">
                  <span className="truncate">TIR {effectiveMode === 'period' ? '(Período)' : '(Anual)'}</span>
                  <button
                    type="button"
                    onClick={() => setShowTooltipInfo(showTooltipInfo === 'tir' ? null : 'tir')}
                    className="text-muted-foreground/70 hover:text-emerald-500 transition-colors cursor-pointer shrink-0"
                  >
                    <Info className="w-3 h-3" />
                  </button>
                </span>
                <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0" />
              </div>
              <div className="mt-2 min-w-0">
                <p
                  className={`text-base sm:text-xl font-black tracking-tight font-mono tabular-nums truncate ${
                    (activeTirVal ?? 0) >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-500'
                  }`}
                >
                  {activeTirVal !== null
                    ? `${formatPercent(activeTirVal)}${effectiveMode === 'period' ? '' : ' a.a.'}`
                    : 'N/A'}
                </p>
                <p className="text-[10px] text-muted-foreground font-medium mt-0.5 leading-snug">
                  {effectiveMode === 'period'
                    ? `Taxa no período (${performanceMetrics.daysElapsed}d)`
                    : `Anualizada (${performanceMetrics.yearsElapsed.toFixed(1)} anos)`}
                </p>

                {/* Quick Mode Toggle */}
                <div className="flex items-center flex-wrap gap-1 mt-2 pt-1 border-t border-border/30">
                  <button
                    type="button"
                    onClick={() => setTirMode('dynamic')}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer ${
                      tirMode === 'dynamic'
                        ? 'bg-emerald-500 text-white shadow-2xs'
                        : 'bg-muted/60 text-muted-foreground hover:text-foreground'
                    }`}
                    title="Ajuste automático: Período se < 1 ano, Anualizado se ≥ 1 ano"
                  >
                    Auto
                  </button>
                  <button
                    type="button"
                    onClick={() => setTirMode('period')}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer ${
                      tirMode === 'period'
                        ? 'bg-emerald-500 text-white shadow-2xs'
                        : 'bg-muted/60 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Período
                  </button>
                  <button
                    type="button"
                    onClick={() => setTirMode('annual')}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer ${
                      tirMode === 'annual'
                        ? 'bg-emerald-500 text-white shadow-2xs'
                        : 'bg-muted/60 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Anual
                  </button>
                </div>
              </div>
              {showTooltipInfo === 'tir' && (
                <div className="absolute top-12 left-2 right-2 p-3 bg-card border border-border shadow-xl rounded-xl z-30 text-[11px] text-foreground leading-relaxed animate-in fade-in zoom-in-95">
                  <strong>TIR Dinâmica (XIRR):</strong>
                  <p className="mt-1 text-[10.5px]">
                    Calcula a Taxa Interna de Retorno considerando o tempo exato dos aportes. Para carteiras recentes (&lt; 1 ano), exibe o retorno real acumulado no período de {performanceMetrics.daysElapsed} dias para evitar distorções de anualização.
                  </p>
                </div>
              )}
            </div>
          );
        })()}

        {/* Ganho de Capital */}
        <div className="p-3 sm:p-4 rounded-2xl bg-sky-500/[0.04] border border-sky-500/20 flex flex-col justify-between shadow-2xs min-w-0">
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider truncate">
              Ganho de Capital
            </span>
            <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-500 shrink-0" />
          </div>
          <div className="mt-2 min-w-0">
            <p
              className={`text-base sm:text-xl font-black tracking-tight font-mono tabular-nums truncate ${
                totalCapitalGain >= 0 ? 'text-sky-600 dark:text-sky-400' : 'text-rose-500'
              }`}
            >
              {formatCurrency(totalCapitalGain)}
            </p>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5 leading-snug">
              {formatPercent(capitalGainPercent)} sobre o investido.
            </p>
          </div>
        </div>

        {/* Retorno Total da Carteira */}
        <div className="p-3 sm:p-4 rounded-2xl border border-border/50 bg-card shadow-xs flex flex-col justify-between relative overflow-hidden group min-w-0">
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider truncate">
              Retorno Total
            </span>
            <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0" />
          </div>
          <div className="mt-2 min-w-0">
            <p
              className={`text-base sm:text-xl font-black tracking-tight font-mono tabular-nums truncate ${
                totalReturnWithDividends >= 0 ? 'text-emerald-500' : 'text-rose-500'
              }`}
            >
              {formatCurrency(totalReturnWithDividends)}
            </p>
            <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 leading-snug">
              Lucro: {formatPercent(totalReturnPercent)} c/ proventos
            </p>
          </div>
        </div>
      </div>

      {/* SUB-MODULES NAVIGATION TABS */}
      <div className="grid grid-cols-3 sm:flex p-1 sm:p-1.5 bg-muted/40 rounded-2xl border border-border/40 w-full min-w-0 gap-1">
        <button
          onClick={() => setCarteiraSubTab('carteira')}
          className={`min-w-0 sm:flex-1 px-2 sm:px-3.5 py-2 text-[11px] sm:text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer ${
            carteiraSubTab === 'carteira'
              ? 'bg-card text-foreground shadow-xs border border-border/50'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="truncate">Carteira</span>
        </button>

        <button
          onClick={() => setCarteiraSubTab('geral')}
          className={`min-w-0 sm:flex-1 px-2 sm:px-3.5 py-2 text-[11px] sm:text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer ${
            carteiraSubTab === 'geral'
              ? 'bg-card text-foreground shadow-xs border border-border/50'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="truncate">Visão Geral</span>
        </button>

        <button
          onClick={() => setCarteiraSubTab('alocacao')}
          className={`min-w-0 sm:flex-1 px-2 sm:px-3.5 py-2 text-[11px] sm:text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer ${
            carteiraSubTab === 'alocacao'
              ? 'bg-card text-foreground shadow-xs border border-border/50'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <PieIcon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span className="truncate">Alocação</span>
        </button>
      </div>

      {/* DYNAMIC MODULE CONTENTS */}
      {carteiraSubTab === 'carteira' ? (
        <div className="space-y-5 sm:space-y-6 w-full min-w-0">
          {/* ALLOCATION PROGRESS BAR */}
          {allocationBreakdown.length > 0 && (
            <div className="p-3.5 sm:p-4 rounded-2xl border border-border/50 bg-card shadow-xs space-y-2.5 w-full min-w-0">
              <div className="flex items-center justify-between gap-2 flex-wrap text-xs font-bold">
                <span className="text-muted-foreground flex items-center gap-1.5 min-w-0">
                  <PieIcon className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="truncate">Alocação por Classe (Clique para filtrar)</span>
                </span>
                <span className="text-foreground shrink-0 tabular-nums">{positions.length} posições ativas</span>
              </div>

              {/* Multi-segment bar */}
              <div className="w-full h-3 rounded-full bg-muted/50 overflow-hidden flex cursor-pointer">
                {allocationBreakdown.map((item, idx) => {
                  const colors = [
                    'bg-blue-500',
                    'bg-emerald-500',
                    'bg-amber-500',
                    'bg-purple-500',
                    'bg-teal-500',
                    'bg-cyan-500',
                    'bg-orange-500',
                    'bg-slate-500',
                  ];
                  const colorClass = colors[idx % colors.length];
                  const isSelected = portfolioTypeFilter.toLowerCase() === item.type.toLowerCase();
                  return (
                    <div
                      key={item.type}
                      onClick={() => setPortfolioTypeFilter(isSelected ? 'all' : item.type)}
                      className={`h-full transition-all duration-300 hover:opacity-80 ${colorClass} ${
                        isSelected ? 'ring-2 ring-foreground z-10' : ''
                      }`}
                      style={{ width: `${item.pct}%` }}
                      title={`${item.type}: ${formatCurrency(item.val)} (${item.pct.toFixed(
                        1
                      )}%) - Clique para filtrar`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-3 text-xs flex-wrap pt-1">
                <button
                  type="button"
                  onClick={() => setPortfolioTypeFilter('all')}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                    portfolioTypeFilter === 'all'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Todas ({positions.length})
                </button>
                {allocationBreakdown.map((item, idx) => {
                  const bgColors = [
                    'bg-blue-500',
                    'bg-emerald-500',
                    'bg-amber-500',
                    'bg-purple-500',
                    'bg-teal-500',
                    'bg-cyan-500',
                    'bg-orange-500',
                    'bg-slate-500',
                  ];
                  const isSelected = portfolioTypeFilter.toLowerCase() === item.type.toLowerCase();
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => setPortfolioTypeFilter(isSelected ? 'all' : item.type)}
                      className={`flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-lg transition-all border ${
                        isSelected
                          ? 'bg-secondary border-primary/40 text-foreground font-black shadow-xs'
                          : 'border-transparent text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${bgColors[idx % bgColors.length]}`}
                      />
                      <span>{item.type}:</span>
                      <span>
                        {formatCurrency(item.val)} ({item.pct.toFixed(1)}%)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* CONTROLS: SEARCH, FILTER, SORT, VIEW TOGGLE */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 w-full min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:flex-1 sm:max-w-md min-w-0">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={portfolioSearch}
                  onChange={(e) => setPortfolioSearch(e.target.value)}
                  placeholder="Buscar ticker (Ex: PETR4)..."
                  className="w-full min-w-0 bg-card border border-border/50 rounded-xl pl-9 pr-8 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all h-10"
                />
                {portfolioSearch && (
                  <button
                    onClick={() => setPortfolioSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={portfolioTypeFilter}
                onChange={(e) => setPortfolioTypeFilter(e.target.value)}
                className="w-full sm:w-auto min-w-0 bg-card border border-border/50 rounded-xl px-3 py-2 text-xs font-bold text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all h-10"
              >
                <option value="all">Todas as Classes</option>
                {ASSET_CLASS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto min-w-0">
              <div className="flex items-center gap-1.5 flex-1 sm:flex-none min-w-0">
                <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <select
                  value={portfolioSort}
                  onChange={(e) => setPortfolioSort(e.target.value as any)}
                  className="w-full sm:w-auto min-w-0 bg-card border border-border/50 rounded-xl px-2.5 sm:px-3 py-2 text-xs font-bold text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all h-10"
                >
                  <option value="value_desc">Maior Valor</option>
                  <option value="value_asc">Menor Valor</option>
                  <option value="gain_desc">Maior Lucro %</option>
                  <option value="gain_asc">Menor Lucro %</option>
                  <option value="div_desc">Maior Provento</option>
                  <option value="ticker_asc">Nome (A-Z)</option>
                </select>
              </div>

              <div className="flex p-0.5 bg-muted/40 rounded-xl border border-border/40 shrink-0">
                <button
                  onClick={() => setPortfolioViewMode('grid')}
                  className={`p-2 sm:p-1.5 rounded-lg transition-all ${
                    portfolioViewMode === 'grid'
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                  title="Modo Grade"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setPortfolioViewMode('table')}
                  className={`p-2 sm:p-1.5 rounded-lg transition-all ${
                    portfolioViewMode === 'table'
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                  title="Modo Tabela"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                onClick={() => openAddModal()}
                className="h-10 px-3 sm:px-4 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0 whitespace-nowrap"
              >
                <PlusCircle className="w-4 h-4" />
                <span className="hidden sm:inline">Novo Aporte</span>
              </button>
            </div>
          </div>

          {/* POSITIONS RENDER */}
          {filteredPositions.length === 0 ? (
            <div className="p-10 text-center rounded-3xl border border-dashed border-border/60 bg-muted/10 space-y-3">
              <Briefcase className="w-10 h-10 text-muted-foreground/30 mx-auto" />
              <p className="text-sm font-bold text-muted-foreground">
                Nenhum ativo encontrado em custódia.
              </p>
              <p className="text-xs text-muted-foreground/70">
                Adicione seu primeiro aporte ou ajuste os filtros acima.
              </p>
            </div>
          ) : portfolioViewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPositions.map((p) => {
                const curPrice = p.currentPrice || p.averagePrice || 0;
                const curVal = curPrice * p.totalQuantity;
                const gainAmount = curVal - p.totalInvested;
                const gainPct = p.totalInvested > 0 ? (gainAmount / p.totalInvested) * 100 : 0;
                const totalWithDivs = gainAmount + p.dividendsReceived;
                const totalPctWithDivs =
                  p.totalInvested > 0 ? (totalWithDivs / p.totalInvested) * 100 : 0;

                return (
                  <div
                    key={p.ticker}
                    className="p-3.5 sm:p-4 rounded-2xl border border-border/60 bg-card hover:border-primary/40 transition-all shadow-xs space-y-3 relative group min-w-0 overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleOpenRaioXModal(p.ticker)}
                          className="text-base font-black text-foreground hover:text-primary transition-colors cursor-pointer flex items-center gap-1.5 truncate"
                          title="Abrir Raio-X Detalhado do Ativo"
                        >
                          {p.ticker}
                        </button>
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border/40 shrink-0">
                          {p.type}
                        </span>
                      </div>
                      <CvmDocumentButton ticker={p.ticker} />
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-border/40 font-mono tabular-nums">
                      <div className="min-w-0">
                        <span className="text-[10px] font-sans text-muted-foreground block">Custódia</span>
                        <strong className="font-bold text-foreground truncate block">
                          {p.totalQuantity} cotas
                        </strong>
                      </div>
                      <div className="text-right min-w-0">
                        <span className="text-[10px] font-sans text-muted-foreground block">Preço Médio</span>
                        <strong className="font-bold text-foreground truncate block">
                          {formatCurrency(p.averagePrice)}
                        </strong>
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-sans text-muted-foreground block">Cotação Atual</span>
                        <strong className="font-black text-foreground truncate block">
                          {formatCurrency(curPrice)}
                        </strong>
                      </div>
                      <div className="text-right min-w-0">
                        <span className="text-[10px] font-sans text-muted-foreground block">Valor Atual</span>
                        <strong className="font-black text-foreground truncate block">
                          {formatCurrency(curVal)}
                        </strong>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-muted/30 border border-border/40 flex items-center justify-between gap-2 text-xs min-w-0">
                      <div className="min-w-0">
                        <span className="text-[10px] text-muted-foreground block">Variação</span>
                        <span
                          className={`font-black font-mono tabular-nums flex items-center gap-0.5 truncate ${
                            gainAmount >= 0 ? 'text-emerald-500' : 'text-rose-500'
                          }`}
                        >
                          {gainAmount >= 0 ? (
                            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span className="truncate">{formatCurrency(gainAmount)} ({formatPercent(gainPct)})</span>
                        </span>
                      </div>
                      <div className="text-right min-w-0">
                        <span className="text-[10px] text-muted-foreground block">Proventos / YoC</span>
                        <strong className="font-bold font-mono tabular-nums text-amber-500 truncate block">
                          {formatCurrency(p.dividendsReceived)} ({formatPercent(p.yieldOnCost)})
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => openAddModal(p.ticker, 'buy', p.type)}
                        className="flex-1 py-1.5 rounded-xl text-xs font-bold bg-primary/10 text-primary hover:bg-primary/20 transition-all cursor-pointer flex items-center justify-center gap-1"
                      >
                        <PlusCircle className="w-3.5 h-3.5" /> Aporte
                      </button>
                      <button
                        type="button"
                        onClick={() => openAddModal(p.ticker, 'sell', p.type)}
                        className="flex-1 py-1.5 rounded-xl text-xs font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-all cursor-pointer flex items-center justify-center gap-1"
                      >
                        Vender
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenRaioXModal(p.ticker)}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer shrink-0"
                        title="Ver Raio-X Completo"
                      >
                        Raio-X
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="w-full max-w-full rounded-2xl border border-border/50 bg-card overflow-hidden shadow-xs">
              <div className="w-full overflow-x-auto">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-muted/40 text-muted-foreground font-bold border-b border-border/50 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="px-4 py-3">Ativo</th>
                      <th className="px-4 py-3">Classe</th>
                      <th className="px-4 py-3 text-right">Qtd</th>
                      <th className="px-4 py-3 text-right">Preço Médio</th>
                      <th className="px-4 py-3 text-right">Cotação</th>
                      <th className="px-4 py-3 text-right">Valor Total</th>
                      <th className="px-4 py-3 text-right">Ganho Capital</th>
                      <th className="px-4 py-3 text-right">Proventos</th>
                      <th className="px-4 py-3 text-right">YoC</th>
                      <th className="px-4 py-3 text-center">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40 font-medium">
                    {filteredPositions.map((p) => {
                      const curPrice = p.currentPrice || p.averagePrice || 0;
                      const curVal = curPrice * p.totalQuantity;
                      const gainAmount = curVal - p.totalInvested;
                      const gainPct =
                        p.totalInvested > 0 ? (gainAmount / p.totalInvested) * 100 : 0;

                      return (
                        <tr key={p.ticker} className="hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => handleOpenRaioXModal(p.ticker)}
                              className="font-black text-foreground hover:text-primary transition-colors cursor-pointer"
                            >
                              {p.ticker}
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-secondary text-secondary-foreground">
                              {p.type}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-bold">{p.totalQuantity}</td>
                          <td className="px-4 py-3 text-right text-muted-foreground">
                            {formatCurrency(p.averagePrice)}
                          </td>
                          <td className="px-4 py-3 text-right font-bold">
                            {formatCurrency(curPrice)}
                          </td>
                          <td className="px-4 py-3 text-right font-black text-foreground">
                            {formatCurrency(curVal)}
                          </td>
                          <td
                            className={`px-4 py-3 text-right font-bold ${
                              gainAmount >= 0 ? 'text-emerald-500' : 'text-rose-500'
                            }`}
                          >
                            {formatCurrency(gainAmount)} ({formatPercent(gainPct)})
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-amber-500">
                            {formatCurrency(p.dividendsReceived)}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-amber-500">
                            {formatPercent(p.yieldOnCost)}
                          </td>
                          <td className="px-4 py-3 text-center space-x-1">
                            <button
                              type="button"
                              onClick={() => openAddModal(p.ticker, 'buy', p.type)}
                              className="px-2 py-1 rounded-lg text-[10px] font-bold bg-primary/10 text-primary hover:bg-primary/20 transition-all cursor-pointer"
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenRaioXModal(p.ticker)}
                              className="px-2 py-1 rounded-lg text-[10px] font-bold bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                            >
                              Raio-X
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* EMBEDDED INVESTMENT ANALYTICS WHEN SUBTAB IS GERAL OR ALOCACAO */
        <InvestmentAnalytics
          investmentTransactions={investmentTransactions}
          dividends={dividends}
          quotes={quotes}
          reserves={reserves}
          settings={settings}
          hideValues={hideValues}
          activeSubTab={carteiraSubTab}
          onSubTabChange={setCarteiraSubTab as any}
          initialTicker={analyticsTicker}
          hideTopCards={true}
          hideSubTabButtons={true}
          includeProvisioned={dividendAnalysisMode === 'include_provisioned'}
          onIncludeProvisionedChange={(incl) =>
            setDividendAnalysisMode(incl ? 'include_provisioned' : 'received_only')
          }
        />
      )}
    </div>
  );
}
