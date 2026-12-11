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
    <div className="space-y-6">
      {/* ROW 1: TOTAL INVESTED, CURRENT VALUE, PROJECTED YIELD, YIELD ON COST */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {/* Total Investido */}
        <div className="p-4 rounded-2xl bg-card border border-border/50 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Total Investido
            </span>
            <Wallet className="w-4 h-4 text-muted-foreground/80" />
          </div>
          <div className="mt-2">
            <p className="text-xl font-black tracking-tight text-foreground">
              {formatCurrency(totalInvested)}
            </p>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5">
              Custo de aquisição em carteira.
            </p>
          </div>
        </div>

        {/* Saldo Atual / Patrimônio */}
        <div className="p-4 rounded-2xl bg-card border border-border/50 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Patrimônio em Ativos
            </span>
            <Activity className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-2">
            <p className="text-xl font-black tracking-tight text-foreground">
              {formatCurrency(currentPortfolioValue)}
            </p>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5">
              Valor a mercado atualizado.
            </p>
          </div>
        </div>

        {/* Dividend Yield Projetado */}
        <div className="p-4 rounded-2xl bg-card border border-border/50 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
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
              {dividendAnalysisMode === 'include_provisioned' ? 'Base: + Provis.' : 'Base: Recebidos'}
            </button>
          </div>
          <div className="mt-2">
            <p className="text-xl font-black tracking-tight text-amber-500">
              {portfolioProjections.portfolioProjectedDividendYield.toFixed(2)}%{' '}
              <span className="text-xs font-semibold text-muted-foreground">a.a.</span>
            </p>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5">
              Projeção histórica: {formatCurrency(portfolioProjections.totalProjectedAnnualIncome)}/ano •{' '}
              {formatCurrency(portfolioProjections.totalProjectedMonthlyIncome)}/mês
            </p>
          </div>
        </div>

        {/* Yield on Cost */}
        <div className="p-4 rounded-2xl bg-amber-500/[0.04] border border-amber-500/20 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Yield on Cost (YoC)
            </span>
            <DollarSign className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2">
            <p className="text-xl font-black tracking-tight text-amber-600 dark:text-amber-400">
              {formatPercent(overallYieldOnCost)}
            </p>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5">
              {formatCurrency(divTotals.considered)} em proventos{' '}
              {dividendAnalysisMode === 'include_provisioned' ? '(c/ provisionados)' : '(recebidos)'}.
            </p>
          </div>
        </div>
      </div>

      {/* ROW 2: TWR, TIR, GANHO DE CAPITAL, RETORNO TOTAL */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {/* TWR */}
        <div className="p-4 rounded-2xl bg-indigo-500/[0.04] border border-indigo-500/20 flex flex-col justify-between relative group shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              TWR (Retorno Temporal)
              <button
                type="button"
                onClick={() => setShowTooltipInfo(showTooltipInfo === 'twr' ? null : 'twr')}
                className="text-muted-foreground/70 hover:text-indigo-500 transition-colors cursor-pointer"
              >
                <Info className="w-3 h-3" />
              </button>
            </span>
            <Percent className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2">
            <p
              className={`text-xl font-black tracking-tight ${
                performanceMetrics.twrPercent >= 0
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-rose-500'
              }`}
            >
              {formatPercent(performanceMetrics.twrPercent)}
            </p>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5">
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
            <div className="p-4 rounded-2xl bg-emerald-500/[0.04] border border-emerald-500/20 flex flex-col justify-between relative group shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  TIR / IRR {effectiveMode === 'period' ? '(Período)' : '(Anualizada)'}
                  <button
                    type="button"
                    onClick={() => setShowTooltipInfo(showTooltipInfo === 'tir' ? null : 'tir')}
                    className="text-muted-foreground/70 hover:text-emerald-500 transition-colors cursor-pointer"
                  >
                    <Info className="w-3 h-3" />
                  </button>
                </span>
                <Award className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="mt-2">
                <p
                  className={`text-xl font-black tracking-tight ${
                    (activeTirVal ?? 0) >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-500'
                  }`}
                >
                  {activeTirVal !== null
                    ? `${formatPercent(activeTirVal)}${effectiveMode === 'period' ? '' : ' a.a.'}`
                    : 'N/A'}
                </p>
                <p className="text-[10px] text-muted-foreground font-medium mt-0.5">
                  {effectiveMode === 'period'
                    ? `Taxa no período (${performanceMetrics.daysElapsed}d)`
                    : `Anualizada (${performanceMetrics.yearsElapsed.toFixed(1)} anos)`}
                </p>

                {/* Quick Mode Toggle */}
                <div className="flex items-center gap-1 mt-2 pt-1 border-t border-border/30">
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
        <div className="p-4 rounded-2xl bg-sky-500/[0.04] border border-sky-500/20 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Ganho de Capital
            </span>
            <TrendingUp className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-2">
            <p
              className={`text-xl font-black tracking-tight ${
                totalCapitalGain >= 0 ? 'text-sky-600 dark:text-sky-400' : 'text-rose-500'
              }`}
            >
              {formatCurrency(totalCapitalGain)}
            </p>
            <p className="text-[10px] text-muted-foreground font-medium mt-0.5">
              {formatPercent(capitalGainPercent)} sobre o valor investido.
            </p>
          </div>
        </div>

        {/* Retorno Total da Carteira */}
        <div className="p-4 rounded-2xl border border-border/50 bg-card shadow-xs flex flex-col justify-between relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Retorno Total da Carteira
            </span>
            <Award className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2">
            <p
              className={`text-xl font-black tracking-tight ${
                totalReturnWithDividends >= 0 ? 'text-emerald-500' : 'text-rose-500'
              }`}
            >
              {formatCurrency(totalReturnWithDividends)}
            </p>
            <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              Lucro: {formatPercent(totalReturnPercent)} • Total em proventos
            </p>
          </div>
        </div>
      </div>

      {/* SUB-MODULES NAVIGATION TABS */}
      <div className="flex p-1.5 bg-muted/40 rounded-2xl border border-border/40 w-full overflow-x-auto scrollbar-none gap-1">
        <button
          onClick={() => setCarteiraSubTab('carteira')}
          className={`flex-1 min-w-[130px] px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            carteiraSubTab === 'carteira'
              ? 'bg-card text-foreground shadow-xs border border-border/50'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5 text-primary" />
          Minha Carteira
        </button>

        <button
          onClick={() => setCarteiraSubTab('geral')}
          className={`flex-1 min-w-[120px] px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            carteiraSubTab === 'geral'
              ? 'bg-card text-foreground shadow-xs border border-border/50'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          Geral & Visão
        </button>

        <button
          onClick={() => setCarteiraSubTab('alocacao')}
          className={`flex-1 min-w-[120px] px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            carteiraSubTab === 'alocacao'
              ? 'bg-card text-foreground shadow-xs border border-border/50'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <PieIcon className="w-3.5 h-3.5 text-indigo-500" />
          Alocação
        </button>
      </div>

      {/* DYNAMIC MODULE CONTENTS */}
      {carteiraSubTab === 'carteira' ? (
        <div className="space-y-6">
          {/* ALLOCATION PROGRESS BAR */}
          {allocationBreakdown.length > 0 && (
            <div className="p-4 rounded-2xl border border-border/50 bg-card shadow-xs space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <PieIcon className="w-3.5 h-3.5 text-primary" />
                  Alocação por Classe de Ativo (Clique para filtrar)
                </span>
                <span className="text-foreground">{positions.length} posições ativas</span>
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={portfolioSearch}
                  onChange={(e) => setPortfolioSearch(e.target.value)}
                  placeholder="Buscar por ticker (Ex: PETR4, MXRF11)..."
                  className="w-full bg-card border border-border/50 rounded-xl pl-9 pr-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all min-h-[40px]"
                />
                {portfolioSearch && (
                  <button
                    onClick={() => setPortfolioSearch('')}
                    className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={portfolioTypeFilter}
                onChange={(e) => setPortfolioTypeFilter(e.target.value)}
                className="bg-card border border-border/50 rounded-xl px-3 py-2 text-xs font-bold text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all min-h-[40px]"
              >
                <option value="all">Todas as Classes</option>
                {ASSET_CLASS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground" />
                <select
                  value={portfolioSort}
                  onChange={(e) => setPortfolioSort(e.target.value as any)}
                  className="bg-card border border-border/50 rounded-xl px-3 py-2 text-xs font-bold text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                >
                  <option value="value_desc">Maior Valor</option>
                  <option value="value_asc">Menor Valor</option>
                  <option value="gain_desc">Maior Lucro %</option>
                  <option value="gain_asc">Menor Lucro %</option>
                  <option value="div_desc">Maior Provento</option>
                  <option value="ticker_asc">Nome (A-Z)</option>
                </select>
              </div>

              <div className="flex p-0.5 bg-muted/40 rounded-xl border border-border/40">
                <button
                  onClick={() => setPortfolioViewMode('grid')}
                  className={`p-1.5 rounded-lg transition-all ${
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
                  className={`p-1.5 rounded-lg transition-all ${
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
                className="h-10 px-4 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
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
                    className="p-4 rounded-2xl border border-border/60 bg-card hover:border-primary/40 transition-all shadow-xs space-y-3 relative group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenRaioXModal(p.ticker)}
                          className="text-base font-black text-foreground hover:text-primary transition-colors cursor-pointer flex items-center gap-1.5"
                          title="Abrir Raio-X Detalhado do Ativo"
                        >
                          {p.ticker}
                        </button>
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border/40">
                          {p.type}
                        </span>
                      </div>
                      <CvmDocumentButton ticker={p.ticker} />
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-border/40">
                      <div>
                        <span className="text-[10px] text-muted-foreground block">Custódia</span>
                        <strong className="font-bold text-foreground">
                          {p.totalQuantity} cotas
                        </strong>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-muted-foreground block">Preço Médio</span>
                        <strong className="font-bold text-foreground">
                          {formatCurrency(p.averagePrice)}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block">Cotação Atual</span>
                        <strong className="font-black text-foreground">
                          {formatCurrency(curPrice)}
                        </strong>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-muted-foreground block">Valor Atual</span>
                        <strong className="font-black text-foreground">
                          {formatCurrency(curVal)}
                        </strong>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-muted/30 border border-border/40 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[10px] text-muted-foreground block">Variação</span>
                        <span
                          className={`font-black flex items-center gap-0.5 ${
                            gainAmount >= 0 ? 'text-emerald-500' : 'text-rose-500'
                          }`}
                        >
                          {gainAmount >= 0 ? (
                            <TrendingUp className="w-3.5 h-3.5" />
                          ) : (
                            <TrendingDown className="w-3.5 h-3.5" />
                          )}
                          {formatCurrency(gainAmount)} ({formatPercent(gainPct)})
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-muted-foreground block">Proventos / YoC</span>
                        <strong className="font-bold text-amber-500">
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
                        className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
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
            <div className="rounded-2xl border border-border/50 bg-card overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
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
