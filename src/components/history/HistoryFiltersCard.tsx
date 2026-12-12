import React from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpDown,
  CalendarClock,
  Car,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  EyeOff,
  Filter,
  Fuel,
  Globe,
  Layers,
  LayoutGrid,
  PiggyBank,
  Search,
  SlidersHorizontal,
  Trash,
  TrendingDown,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select';

export interface HistoryFiltersCardProps {
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  searchAllPeriods: boolean;
  setSearchAllPeriods: (v: boolean) => void;
  showFuture: boolean;
  setShowFuture: (v: boolean) => void;
  handleToggleShowFuture: () => void;
  futureCount: number;
  ignoredCount: number;
  hideIgnored: boolean;
  setHideIgnored: React.Dispatch<React.SetStateAction<boolean>>;
  showAdvanced: boolean;
  setShowAdvanced: (v: boolean) => void;
  activeFiltersCount: number;
  clearAllFilters: () => void;
  activeQuickChip: string;
  setActiveQuickChip: (v: string) => void;
  handleQuickChipClick: (chipId: string) => void;
  pendingSummary: {
    pendingCount: number;
    overdueCount: number;
    receivableCount: number;
  };
  filterPaymentStatus: string;
  handlePaymentStatusChange: (val: string) => void;
  filterType: string;
  setFilterType: (v: string) => void;
  filterCategory: string;
  setFilterCategory: (v: string) => void;
  uniqueCategories: string[];
  filterStatus: string;
  setFilterStatus: (v: string) => void;
  sortBy: string;
  setSortBy: (v: string) => void;
  includeCash: boolean;
  setIncludeCash: (v: boolean) => void;
  includeReserves: boolean;
  setIncludeReserves: (v: boolean) => void;
  includeInvestments: boolean;
  setIncludeInvestments: (v: boolean) => void;
  minAmount: string;
  setMinAmount: (v: string) => void;
  maxAmount: string;
  setMaxAmount: (v: string) => void;
  filteredTotals: {
    count: number;
    income: number;
    expense: number;
    net: number;
  };
  formatCompactValue: (val: number) => string;
  onOpenIgnoredModal?: () => void;
}

export function HistoryFiltersCard({
  searchTerm,
  setSearchTerm,
  searchAllPeriods,
  setSearchAllPeriods,
  showFuture,
  setShowFuture,
  handleToggleShowFuture,
  futureCount,
  ignoredCount,
  hideIgnored,
  setHideIgnored,
  showAdvanced,
  setShowAdvanced,
  activeFiltersCount,
  clearAllFilters,
  activeQuickChip,
  setActiveQuickChip,
  handleQuickChipClick,
  pendingSummary,
  filterPaymentStatus,
  handlePaymentStatusChange,
  filterType,
  setFilterType,
  filterCategory,
  setFilterCategory,
  uniqueCategories,
  filterStatus,
  setFilterStatus,
  sortBy,
  setSortBy,
  includeCash,
  setIncludeCash,
  includeReserves,
  setIncludeReserves,
  includeInvestments,
  setIncludeInvestments,
  minAmount,
  setMinAmount,
  maxAmount,
  setMaxAmount,
  filteredTotals,
  formatCompactValue,
  onOpenIgnoredModal,
}: HistoryFiltersCardProps) {
  const quickViews = [
    { id: 'all', label: 'Tudo', icon: LayoutGrid },
    {
      id: 'pending_expenses',
      label: 'Pendentes',
      count: pendingSummary.pendingCount,
      icon: Clock,
      tone: pendingSummary.pendingCount > 0 ? 'amber' : 'default',
    },
    ...(pendingSummary.overdueCount > 0
      ? [
          {
            id: 'overdue',
            label: 'Vencidos',
            count: pendingSummary.overdueCount,
            icon: AlertTriangle,
            tone: 'rose' as const,
          },
        ]
      : []),
    {
      id: 'future_scheduled',
      label: 'Futuros',
      count: futureCount,
      icon: CalendarClock,
      tone: futureCount > 0 ? 'amber' : 'default',
    },
    {
      id: 'future_receivables',
      label: 'A Receber D+2',
      count: pendingSummary.receivableCount,
      icon: ArrowDownLeft,
      tone: pendingSummary.receivableCount > 0 ? 'amber' : 'default',
    },
    { id: 'income', label: 'Entradas', icon: TrendingUp },
    { id: 'expense', label: 'Saídas', icon: TrendingDown },
    { id: 'reservas', label: 'Reservas', icon: PiggyBank },
    { id: 'investimentos', label: 'Investimentos', icon: Layers },
    { id: 'combustivel', label: 'Combustível', icon: Fuel },
    { id: 'uber_ifood', label: 'Uber / iFood', icon: Car },
    { id: 'pizzaria', label: 'Pizzaria', icon: UtensilsCrossed },
  ];

  const searchShortcuts = [
    { label: '> R$ 100', query: '>100', future: false },
    { label: '<= R$ 50', query: '<=50', future: false },
    { label: 'Recorrentes', query: 'recorrente', future: true },
    { label: 'D+2', query: 'd+2', future: true },
    { label: 'Operacional', query: 'operacional', future: false },
    { label: 'Pessoal', query: 'pessoal', future: false },
    { label: 'Proventos', query: 'provento', future: true },
  ];

  return (
    <>
      <Card className="border border-border/80 shadow-xs bg-card overflow-hidden rounded-2xl">
        <div className="p-3.5 sm:p-4 space-y-3.5">
          {/* Row 1: Search Bar + Primary Toggles */}
          <div className="flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center">
            <div className="flex-1 flex items-center gap-1.5 h-10 rounded-xl border border-border bg-muted/15 px-3 focus-within:ring-2 focus-within:ring-primary/25 focus-within:border-primary/50 transition-all min-w-0">
              <Search className="h-4 w-4 text-muted-foreground/75 shrink-0" />
              <input
                type="text"
                placeholder="Buscar descrição, valor (>100, 50..200), data (15/10) ou ativo..."
                className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm font-medium text-foreground placeholder:text-muted-foreground/65 focus:outline-none"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
                  title="Limpar pesquisa"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchAllPeriods(!searchAllPeriods)}
                className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                  searchAllPeriods
                    ? 'bg-primary text-primary-foreground border-primary shadow-2xs'
                    : 'bg-card text-muted-foreground border-border/70 hover:text-foreground'
                }`}
                title={
                  searchAllPeriods
                    ? 'Buscando em todo o histórico. Clique para restringir ao período selecionado.'
                    : 'Buscando apenas no período selecionado. Clique para buscar em todo o histórico.'
                }
              >
                <Globe className="w-3 h-3 shrink-0" />
                <span>{searchAllPeriods ? 'Em Tudo' : 'No Período'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={handleToggleShowFuture}
                className={`h-10 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 px-3 select-none transition-colors border whitespace-nowrap shrink-0 cursor-pointer ${
                  showFuture
                    ? 'border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                }`}
                title={
                  showFuture
                    ? 'Ocultar lançamentos e contas futuras (padrão)'
                    : 'Exibir lançamentos, liquidações D+2, parcelas e contas futuras no extrato'
                }
              >
                <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                <span>{showFuture ? 'Futuras ativas' : 'Futuras'}</span>
                {futureCount > 0 && (
                  <span
                    className={`font-mono tabular-nums font-black text-[10px] px-1.5 py-0.5 rounded-md ${
                      showFuture ? 'bg-amber-500 text-zinc-950' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {futureCount}
                  </span>
                )}
              </Button>

              {(ignoredCount > 0 || hideIgnored) && (
                <div className="flex items-center rounded-xl border overflow-hidden shrink-0 border-border">
                  <button
                    type="button"
                    onClick={() => setHideIgnored((prev) => !prev)}
                    className={`h-10 px-3 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                      hideIgnored
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-card text-muted-foreground hover:text-foreground hover:bg-muted/40'
                    }`}
                    title={
                      hideIgnored
                        ? 'Mostrar na lista lançamentos ignorados nos gráficos'
                        : 'Ocultar da lista lançamentos ignorados (os cards no topo continuam somando tudo)'
                    }
                  >
                    {hideIgnored ? (
                      <EyeOff className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{hideIgnored ? 'Ignorados ocultos' : 'Ocultar ignorados'}</span>
                  </button>
                  {onOpenIgnoredModal && (
                    <button
                      type="button"
                      onClick={onOpenIgnoredModal}
                      className={`h-10 px-2 border-l border-border/70 text-[10px] font-mono tabular-nums font-black cursor-pointer transition-colors ${
                        hideIgnored
                          ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                          : 'bg-muted/40 text-foreground hover:bg-muted'
                      }`}
                      title="Abrir lista completa de itens ignorados"
                    >
                      {ignoredCount}
                    </button>
                  )}
                </div>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className={`h-10 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 px-3.5 select-none transition-colors border whitespace-nowrap shrink-0 cursor-pointer ${
                  showAdvanced || activeFiltersCount > 0
                    ? 'border-primary/40 bg-primary/10 text-primary'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>Filtros</span>
                {activeFiltersCount > 0 && (
                  <span className="bg-primary text-primary-foreground font-mono tabular-nums font-black text-[10px] px-1.5 py-0.5 rounded-md leading-none">
                    {activeFiltersCount}
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                    showAdvanced ? 'rotate-180' : ''
                  }`}
                />
              </Button>

              {(activeFiltersCount > 0 || searchTerm.trim() !== '') && (
                <Button
                  type="button"
                  onClick={clearAllFilters}
                  variant="outline"
                  className="h-10 text-xs font-bold border-rose-500/25 bg-rose-500/5 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 rounded-xl px-3 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  title="Limpar todos os filtros ativos"
                >
                  <Trash className="w-3.5 h-3.5 shrink-0" />
                  <span>Limpar</span>
                </Button>
              )}
            </div>
          </div>

          {/* Row 2: Clean Segmented Filter Strip */}
          <div className="bg-muted/25 border border-border/50 rounded-xl p-1 flex items-center gap-1 overflow-x-auto scrollbar-none">
            {quickViews.map((chip) => {
              const Icon = chip.icon;
              const isActive =
                activeQuickChip === chip.id ||
                (chip.id === 'future_scheduled' &&
                  filterType === 'all' &&
                  (filterStatus === 'scheduled' ||
                    filterStatus === 'scheduled_30' ||
                    filterStatus === 'scheduled_90')) ||
                (chip.id === 'pending_expenses' &&
                  filterPaymentStatus === 'pending' &&
                  filterType !== 'income') ||
                (chip.id === 'overdue' && filterPaymentStatus === 'overdue');

              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => handleQuickChipClick(chip.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer inline-flex items-center gap-1.5 border ${
                    isActive
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs font-extrabold'
                      : chip.tone === 'rose'
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25 hover:bg-rose-500/20'
                        : chip.tone === 'amber'
                          ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25 hover:bg-amber-500/20'
                          : 'bg-transparent text-muted-foreground border-transparent hover:bg-card hover:text-foreground hover:border-border/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{chip.label}</span>
                  {typeof chip.count === 'number' && chip.count > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] font-mono tabular-nums font-black leading-tight ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : chip.tone === 'rose'
                            ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                            : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {chip.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Row 3: Quick Search Shortcuts */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pt-0.5 text-[11px]">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/80 shrink-0 mr-0.5">
              Atalhos:
            </span>
            {searchShortcuts.map((suggestion) => {
              const isSelectedQuery =
                searchTerm.trim().toLowerCase() === suggestion.query.toLowerCase();
              return (
                <button
                  key={suggestion.query}
                  type="button"
                  onClick={() => {
                    const next = isSelectedQuery ? '' : suggestion.query;
                    setSearchTerm(next);
                    if (next && suggestion.future) {
                      setShowFuture(true);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                    isSelectedQuery
                      ? 'bg-primary/15 text-primary border-primary/40 font-extrabold'
                      : 'bg-muted/20 hover:bg-muted/60 text-muted-foreground hover:text-foreground border-border/50'
                  }`}
                >
                  {suggestion.label}
                </button>
              );
            })}
          </div>

          {/* Row 4: Active Filter Badges (only when filters applied) */}
          {(activeFiltersCount > 0 || searchTerm.trim() !== '') && (
            <div className="flex items-center flex-wrap gap-1.5 pt-2 border-t border-border/40">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground mr-0.5">
                Ativos:
              </span>
              {showFuture && (
                <button
                  type="button"
                  onClick={handleToggleShowFuture}
                  className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 inline-flex items-center gap-1 cursor-pointer hover:bg-amber-500/25"
                >
                  <span>Exibindo futuras</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {hideIgnored && (
                <button
                  type="button"
                  onClick={() => setHideIgnored(false)}
                  className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 inline-flex items-center gap-1 cursor-pointer hover:bg-amber-500/25"
                >
                  <span>Ignorados ocultos{ignoredCount > 0 ? ` (${ignoredCount})` : ''}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {filterPaymentStatus !== 'all' && (
                <button
                  type="button"
                  onClick={() => handlePaymentStatusChange('all')}
                  className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-primary/10 text-primary border border-primary/30 inline-flex items-center gap-1 cursor-pointer hover:bg-primary/20"
                >
                  <span>
                    Status:{' '}
                    {filterPaymentStatus === 'pending'
                      ? 'Pendentes'
                      : filterPaymentStatus === 'overdue'
                        ? 'Vencidos'
                        : 'Pagos'}
                  </span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {filterType !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFilterType('all')}
                  className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-primary/10 text-primary border border-primary/30 inline-flex items-center gap-1 cursor-pointer hover:bg-primary/20"
                >
                  <span>
                    Tipo:{' '}
                    {filterType === 'income'
                      ? 'Receitas'
                      : filterType === 'expense'
                        ? 'Despesas'
                        : filterType}
                  </span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {filterCategory !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFilterCategory('all')}
                  className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-primary/10 text-primary border border-primary/30 inline-flex items-center gap-1 cursor-pointer hover:bg-primary/20"
                >
                  <span>Categoria: {filterCategory}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {filterStatus !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFilterStatus('all')}
                  className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-primary/10 text-primary border border-primary/30 inline-flex items-center gap-1 cursor-pointer hover:bg-primary/20"
                >
                  <span>Data: {filterStatus === 'confirmed' ? 'Ativos' : 'Futuros'}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {(!includeCash || !includeReserves || !includeInvestments) && (
                <button
                  type="button"
                  onClick={() => {
                    setIncludeCash(true);
                    setIncludeReserves(true);
                    setIncludeInvestments(true);
                  }}
                  className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 inline-flex items-center gap-1 cursor-pointer hover:bg-indigo-500/20"
                >
                  <span>Fontes filtradas</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {searchTerm.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-muted text-foreground border border-border inline-flex items-center gap-1 cursor-pointer hover:bg-muted/80"
                >
                  <span>Busca: &quot;{searchTerm.trim()}&quot;</span>
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {/* Row 5: Collapsible Advanced Filters Drawer */}
          {showAdvanced && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className="mt-1 p-3.5 sm:p-4 rounded-xl bg-muted/20 border border-border/60 space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground block">
                    Fontes de Dados
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setIncludeCash(!includeCash)}
                      className={`flex items-center justify-between px-3 py-2.5 text-xs font-bold rounded-xl border select-none transition-all cursor-pointer ${
                        includeCash
                          ? 'border-primary/45 bg-primary/10 text-primary shadow-2xs font-extrabold'
                          : 'border-border/70 bg-card text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Wallet className="w-3.5 h-3.5 shrink-0" />
                        <span>Conta / Caixa</span>
                      </span>
                      <span
                        className={`w-2 h-2 rounded-full ${
                          includeCash ? 'bg-primary' : 'bg-muted-foreground/30'
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIncludeReserves(!includeReserves)}
                      className={`flex items-center justify-between px-3 py-2.5 text-xs font-bold rounded-xl border select-none transition-all cursor-pointer ${
                        includeReserves
                          ? 'border-pink-500/45 bg-pink-500/10 text-pink-600 dark:text-pink-400 shadow-2xs font-extrabold'
                          : 'border-border/70 bg-card text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <PiggyBank className="w-3.5 h-3.5 shrink-0" />
                        <span>Reservas / Cofrinhos</span>
                      </span>
                      <span
                        className={`w-2 h-2 rounded-full ${
                          includeReserves ? 'bg-pink-500' : 'bg-muted-foreground/30'
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIncludeInvestments(!includeInvestments)}
                      className={`flex items-center justify-between px-3 py-2.5 text-xs font-bold rounded-xl border select-none transition-all cursor-pointer ${
                        includeInvestments
                          ? 'border-blue-500/45 bg-blue-500/10 text-blue-600 dark:text-blue-400 shadow-2xs font-extrabold'
                          : 'border-border/70 bg-card text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                        <span>Investimentos / Ativos</span>
                      </span>
                      <span
                        className={`w-2 h-2 rounded-full ${
                          includeInvestments ? 'bg-blue-500' : 'bg-muted-foreground/30'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                      Tipo Geral
                    </label>
                    <Select value={filterType} onValueChange={setFilterType}>
                      <SelectTrigger className="w-full h-10 text-xs font-semibold border-border bg-card rounded-xl">
                        <div className="flex items-center gap-2 truncate text-foreground">
                          <Filter className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span>
                            {filterType === 'all' && 'Todos os Lançamentos'}
                            {filterType === 'income' && 'Receitas (Ganhos)'}
                            {filterType === 'expense' && 'Todas as Despesas'}
                            {filterType === 'opExpense' && 'Despesas Operacionais'}
                            {filterType === 'perExpense' && 'Despesas Pessoais'}
                            {filterType === 'reserveExpense' && 'Despesas de Reserva'}
                            {filterType === 'transfers' && 'Transferências (Caixa / Reservas)'}
                          </span>
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos os Lançamentos</SelectItem>
                        <SelectItem value="income">Receitas (Ganhos)</SelectItem>
                        <SelectItem value="expense">Todas as Despesas</SelectItem>
                        <SelectItem value="opExpense">Despesas Operacionais</SelectItem>
                        <SelectItem value="perExpense">Despesas Pessoais</SelectItem>
                        <SelectItem value="reserveExpense">Despesas de Reserva</SelectItem>
                        <SelectItem value="transfers">Transferências (Caixa / Reservas)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                      Categoria Específica
                    </label>
                    <Select value={filterCategory} onValueChange={setFilterCategory}>
                      <SelectTrigger className="w-full h-10 text-xs font-semibold border-border bg-card rounded-xl">
                        <div className="flex items-center gap-2 truncate text-foreground">
                          <CheckCircle2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span>{filterCategory === 'all' ? 'Todas as Categorias' : filterCategory}</span>
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas as Categorias</SelectItem>
                        {uniqueCategories.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat || 'Sem Categoria'}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                      Pagamento / Quitação
                    </label>
                    <Select value={filterPaymentStatus} onValueChange={handlePaymentStatusChange}>
                      <SelectTrigger className="w-full h-10 text-xs font-semibold border-border bg-card rounded-xl">
                        <div className="flex items-center gap-2 truncate text-foreground">
                          <CalendarClock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span>
                            {filterPaymentStatus === 'all' && 'Todos (Pagos e Pendentes)'}
                            {filterPaymentStatus === 'pending' && 'Somente Pendentes'}
                            {filterPaymentStatus === 'overdue' && 'Vencidos / Em Atraso'}
                            {filterPaymentStatus === 'paid' && 'Somente Pagos'}
                          </span>
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos (Pagos e Pendentes)</SelectItem>
                        <SelectItem value="pending">Somente Pendentes</SelectItem>
                        <SelectItem value="overdue">Vencidos / Em Atraso</SelectItem>
                        <SelectItem value="paid">Somente Pagos</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                      Data (Ativo vs Futuro)
                    </label>
                    <Select
                      value={filterStatus}
                      onValueChange={(val) => {
                        setFilterStatus(val);
                        if (val === 'scheduled' || val === 'scheduled_30' || val === 'scheduled_90') {
                          setShowFuture(true);
                          setSortBy('date-asc');
                          setActiveQuickChip('future_scheduled');
                        } else if (activeQuickChip === 'future_scheduled') {
                          setActiveQuickChip('all');
                          setSortBy('date-desc');
                        }
                      }}
                    >
                      <SelectTrigger className="w-full h-10 text-xs font-semibold border-border bg-card rounded-xl">
                        <div className="flex items-center gap-2 truncate text-foreground">
                          <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span>
                            {filterStatus === 'all' && 'Todas as Datas'}
                            {filterStatus === 'confirmed' && 'Hoje e Passados'}
                            {filterStatus === 'scheduled' && 'Todos os Agendados (Futuros)'}
                            {filterStatus === 'scheduled_30' && 'Futuros (Próx. 30 dias)'}
                            {filterStatus === 'scheduled_90' && 'Futuros (Próx. 90 dias)'}
                          </span>
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas as Datas</SelectItem>
                        <SelectItem value="confirmed">Hoje e Passados</SelectItem>
                        <SelectItem value="scheduled">Todos os Agendados (Futuros)</SelectItem>
                        <SelectItem value="scheduled_30">Futuros (Próximos 30 dias)</SelectItem>
                        <SelectItem value="scheduled_90">Futuros (Próximos 90 dias)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                      Faixa de Valores (R$)
                    </label>
                    <div className="flex gap-2 items-center">
                      <Input
                        type="number"
                        placeholder="Mínimo"
                        className="h-10 border-border bg-card text-xs font-mono tabular-nums font-semibold rounded-xl"
                        value={minAmount}
                        onChange={(e) => setMinAmount(e.target.value)}
                      />
                      <span className="text-muted-foreground text-xs font-bold">—</span>
                      <Input
                        type="number"
                        placeholder="Máximo"
                        className="h-10 border-border bg-card text-xs font-mono tabular-nums font-semibold rounded-xl"
                        value={maxAmount}
                        onChange={(e) => setMaxAmount(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                      Ordenação do Histórico
                    </label>
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className="w-full h-10 text-xs font-semibold border-border bg-card rounded-xl">
                        <div className="flex items-center gap-2 truncate text-foreground">
                          <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span>
                            {sortBy === 'date-desc' && 'Mais Recentes'}
                            {sortBy === 'date-asc' && 'Mais Antigos'}
                            {sortBy === 'amount-desc' && 'Maior Valor'}
                            {sortBy === 'amount-asc' && 'Menor Valor'}
                            {sortBy === 'category-asc' && 'Categoria A-Z'}
                            {sortBy === 'category-desc' && 'Categoria Z-A'}
                          </span>
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="date-desc">Mais Recentes</SelectItem>
                        <SelectItem value="date-asc">Mais Antigos</SelectItem>
                        <SelectItem value="amount-desc">Maior Valor (R$)</SelectItem>
                        <SelectItem value="amount-asc">Menor Valor (R$)</SelectItem>
                        <SelectItem value="category-asc">Categoria A-Z</SelectItem>
                        <SelectItem value="category-desc">Categoria Z-A</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </Card>

      {/* Filter KPI Summary Banner */}
      {activeFiltersCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 bg-card border border-primary/25 rounded-2xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary/10 text-primary rounded-xl shrink-0">
              <Filter className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-foreground">
                  Resumo dos Filtros
                </span>
                <span className="text-[10px] font-mono tabular-nums font-extrabold px-2 py-0.5 rounded-md bg-primary text-primary-foreground">
                  {activeFiltersCount} ativo(s)
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground font-medium">
                {filteredTotals.count} lançamento(s) correspondem ao filtro atual
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 shrink-0">
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
              <div className="flex flex-col">
                <span className="font-sans text-[9px] uppercase font-extrabold text-muted-foreground">
                  Entradas
                </span>
                <span className="font-extrabold text-emerald-500">
                  {formatCompactValue(filteredTotals.income)}
                </span>
              </div>
              <div className="h-6 w-px bg-border/60" />
              <div className="flex flex-col">
                <span className="font-sans text-[9px] uppercase font-extrabold text-muted-foreground">
                  Saídas
                </span>
                <span className="font-extrabold text-rose-500">
                  -{formatCompactValue(filteredTotals.expense)}
                </span>
              </div>
              <div className="h-6 w-px bg-border/60" />
              <div className="flex flex-col">
                <span className="font-sans text-[9px] uppercase font-extrabold text-muted-foreground">
                  Líquido Filtro
                </span>
                <span
                  className={`font-extrabold ${
                    filteredTotals.net >= 0 ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {filteredTotals.net >= 0 ? '+' : ''}
                  {formatCompactValue(filteredTotals.net)}
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearAllFilters}
              className="h-8 text-xs font-bold text-rose-500 hover:bg-rose-500/10 rounded-xl px-2.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Limpar Filtros
            </Button>
          </div>
        </motion.div>
      )}
    </>
  );
}
