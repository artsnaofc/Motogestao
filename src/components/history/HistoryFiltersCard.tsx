import React from 'react';
import { motion } from 'motion/react';
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  EyeOff,
  Filter,
  Globe,
  Navigation,
  PiggyBank,
  Search,
  Trash,
  TrendingUp,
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
  SelectValue,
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
}: HistoryFiltersCardProps) {
  return (
    <>
      <Card className="border border-border/80 shadow-xs bg-card overflow-hidden rounded-2xl">
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
            <div className="relative flex-1 w-full flex items-center">
              <Search className="absolute left-3.5 h-4 w-4 text-muted-foreground/75 pointer-events-none" />
              <Input
                placeholder="Pesquisar por descrição, categoria, valor (ex: >100, 50..200), data (15/10), dia ou ativo..."
                className="pl-10 pr-36 h-11 border-border bg-muted/10 font-semibold focus-visible:ring-primary text-xs sm:text-sm rounded-xl"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <div className="absolute right-1.5 flex items-center gap-1">
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
                    title="Limpar pesquisa"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSearchAllPeriods(!searchAllPeriods)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border transition-all flex items-center gap-1 cursor-pointer ${
                    searchAllPeriods
                      ? 'bg-primary/10 text-primary border-primary/30'
                      : 'bg-muted/50 text-muted-foreground border-border/60 hover:text-foreground'
                  }`}
                  title={
                    searchAllPeriods
                      ? 'Buscando em todo o histórico (passado, presente e futuro). Clique para restringir ao período selecionado.'
                      : 'Buscando apenas no período selecionado. Clique para buscar em todo o histórico.'
                  }
                >
                  <Globe className="w-3 h-3" />
                  <span>{searchAllPeriods ? 'Em Tudo' : 'No Período'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 w-full md:w-auto shrink-0 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={handleToggleShowFuture}
                className={`h-11 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 px-3.5 select-none transition-colors border cursor-pointer ${
                  showFuture
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                }`}
                title={
                  showFuture
                    ? 'Ocultar lançamentos e contas futuras (padrão)'
                    : 'Exibir lançamentos, liquidações D+2, parcelas e contas futuras no extrato'
                }
              >
                <CalendarClock className="w-4 h-4 shrink-0" />
                <span>{showFuture ? 'Exibindo futuras' : 'Exibir futuras'}</span>
                {futureCount > 0 && (
                  <span
                    className={`font-black text-[10px] px-1.5 py-0.5 rounded-full ${
                      showFuture ? 'bg-amber-500 text-zinc-950' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {futureCount}
                  </span>
                )}
              </Button>

              {(ignoredCount > 0 || hideIgnored) && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setHideIgnored((prev) => !prev)}
                  className={`h-11 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 px-3.5 select-none transition-colors border cursor-pointer ${
                    hideIgnored
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  }`}
                  title={
                    hideIgnored
                      ? 'Mostrar na listagem abaixo lançamentos marcados como ignorados nos gráficos'
                      : 'Ocultar da listagem abaixo lançamentos marcados como ignorados (os quadrados informativos continuam somando tudo)'
                  }
                >
                  {hideIgnored ? (
                    <EyeOff className="w-4 h-4 shrink-0" />
                  ) : (
                    <Eye className="w-4 h-4 shrink-0" />
                  )}
                  <span>{hideIgnored ? 'Ignorados ocultos' : 'Ocultar ignorados'}</span>
                  {ignoredCount > 0 && (
                    <span
                      className={`font-black text-[10px] px-1.5 py-0.5 rounded-full ${
                        hideIgnored ? 'bg-amber-500 text-zinc-950' : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {ignoredCount}
                    </span>
                  )}
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className={`h-11 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 px-4 select-none transition-colors border cursor-pointer ${
                  showAdvanced || activeFiltersCount > 0
                    ? 'border-primary/30 bg-primary/5 text-primary'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                }`}
              >
                <Filter className="w-4 h-4 shrink-0" />
                <span>Filtros Avançados</span>
                {activeFiltersCount > 0 && (
                  <span className="bg-primary text-primary-foreground font-black text-[10px] w-5 h-5 rounded-full flex items-center justify-center shadow-xs">
                    {activeFiltersCount}
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform duration-250 ${
                    showAdvanced ? 'rotate-180' : ''
                  }`}
                />
              </Button>

              {(activeFiltersCount > 0 || searchTerm.trim() !== '') && (
                <Button
                  type="button"
                  onClick={clearAllFilters}
                  variant="outline"
                  className="h-11 text-xs font-bold border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/10 text-rose-500 hover:text-rose-600 rounded-xl px-3 transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Limpar todos os filtros ativos"
                >
                  <Trash className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Limpar</span>
                </Button>
              )}
            </div>
          </div>

          {/* Dynamic Filter Presets */}
          <div className="space-y-2 pt-2 border-t border-border/30">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground shrink-0 mr-1">
                Padrões:
              </span>
              {[
                { id: 'all', label: 'Tudo' },
                {
                  id: 'pending_expenses',
                  label: `Despesas Pendentes ⏳${pendingSummary.pendingCount > 0 ? ` (${pendingSummary.pendingCount})` : ''}`,
                  highlight: pendingSummary.pendingCount > 0,
                },
                ...(pendingSummary.overdueCount > 0
                  ? [
                      {
                        id: 'overdue',
                        label: `Vencidos ⚠️ (${pendingSummary.overdueCount})`,
                        danger: true,
                      },
                    ]
                  : []),
                {
                  id: 'future_scheduled',
                  label: `Futuros & Agendados 📅${futureCount > 0 ? ` (${futureCount})` : ''}`,
                  highlight: futureCount > 0,
                },
                {
                  id: 'future_receivables',
                  label: `D+2 / A Receber 💸${pendingSummary.receivableCount > 0 ? ` (${pendingSummary.receivableCount})` : ''}`,
                  highlight: pendingSummary.receivableCount > 0,
                },
                { id: 'income', label: 'Receitas 🟢' },
                { id: 'expense', label: 'Despesas 🔴' },
                { id: 'reservas', label: 'Reservas 🐷' },
                { id: 'investimentos', label: 'Investimentos 📈' },
                { id: 'combustivel', label: 'Combustível ⛽' },
                { id: 'uber_ifood', label: 'Uber / iFood 🚗' },
                { id: 'pizzaria', label: 'Pizzaria 🍕' },
              ].map((chip: any) => {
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
                    className={`px-3 py-1.5 text-xs font-extrabold rounded-xl shrink-0 transition-all cursor-pointer border flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                        : chip.danger
                          ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
                          : chip.highlight
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                            : 'bg-muted/30 text-muted-foreground border-border/60 hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Smart Search Shortcuts */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none text-[11px]">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground shrink-0">
                Busca Rápida:
              </span>
              {[
                { label: 'Acima de R$ 100', query: '>100', future: false },
                { label: 'Até R$ 50', query: '<=50', future: false },
                { label: 'Recorrentes 🔄', query: 'recorrente', future: true },
                { label: 'Liquidação D+2 💸', query: 'd+2', future: true },
                { label: 'Operacional ⛽', query: 'operacional', future: false },
                { label: 'Pessoal ❤️', query: 'pessoal', future: false },
                { label: 'Proventos 💰', query: 'provento', future: true },
              ].map((suggestion) => {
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
                    className={`px-2.5 py-1 rounded-lg font-bold shrink-0 border transition-all cursor-pointer ${
                      isSelectedQuery
                        ? 'bg-primary/15 text-primary border-primary/40 font-extrabold'
                        : 'bg-muted/20 hover:bg-muted/60 text-muted-foreground hover:text-foreground border-border/40'
                    }`}
                  >
                    {suggestion.label}
                  </button>
                );
              })}
            </div>

            {/* Active Removable Filter Pills */}
            {(activeFiltersCount > 0 || searchTerm.trim() !== '') && (
              <div className="flex items-center flex-wrap gap-1.5 pt-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground mr-0.5">
                  Ativos:
                </span>
                {showFuture && (
                  <button
                    type="button"
                    onClick={handleToggleShowFuture}
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1 cursor-pointer hover:bg-amber-500/25"
                  >
                    <span>Exibindo futuras</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {hideIgnored && (
                  <button
                    type="button"
                    onClick={() => setHideIgnored(false)}
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1 cursor-pointer hover:bg-amber-500/25"
                  >
                    <span>Ignorados ocultos{ignoredCount > 0 ? ` (${ignoredCount})` : ''}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {filterPaymentStatus !== 'all' && (
                  <button
                    type="button"
                    onClick={() => handlePaymentStatusChange('all')}
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-primary/10 text-primary border border-primary/30 flex items-center gap-1 cursor-pointer hover:bg-primary/20"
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
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-primary/10 text-primary border border-primary/30 flex items-center gap-1 cursor-pointer hover:bg-primary/20"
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
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-primary/10 text-primary border border-primary/30 flex items-center gap-1 cursor-pointer hover:bg-primary/20"
                  >
                    <span>Cat: {filterCategory}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {filterStatus !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setFilterStatus('all')}
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-primary/10 text-primary border border-primary/30 flex items-center gap-1 cursor-pointer hover:bg-primary/20"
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
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 flex items-center gap-1 cursor-pointer hover:bg-indigo-500/20"
                  >
                    <span>Fontes filtradas</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {searchTerm.trim() !== '' && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-muted text-foreground border border-border flex items-center gap-1 cursor-pointer hover:bg-muted/80"
                  >
                    <span>Busca: &quot;{searchTerm.trim()}&quot;</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Advanced collapsible section */}
          {showAdvanced && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className="pt-4 border-t border-border/40 mt-1 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground block">
                    Origem dos Lançamentos (Fontes de Dados)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setIncludeCash(!includeCash)}
                      className={`flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-xl border select-none transition-all ${
                        includeCash
                          ? 'border-primary/40 bg-primary/10 text-primary shadow-xs font-extrabold'
                          : 'border-border/60 bg-muted/5 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Wallet className="w-3.5 h-3.5 shrink-0" />
                      <span>Conta / Caixa</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIncludeReserves(!includeReserves)}
                      className={`flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-xl border select-none transition-all ${
                        includeReserves
                          ? 'border-pink-500/40 bg-pink-500/10 text-pink-500 shadow-xs font-extrabold'
                          : 'border-border/60 bg-muted/5 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <PiggyBank className="w-3.5 h-3.5 shrink-0" />
                      <span>Reservas / Cofrinhos</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIncludeInvestments(!includeInvestments)}
                      className={`flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-xl border select-none transition-all ${
                        includeInvestments
                          ? 'border-blue-500/40 bg-blue-500/10 text-blue-500 shadow-xs font-extrabold'
                          : 'border-border/60 bg-muted/5 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                      <span>Investimentos / Ativos</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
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
                            {filterType === 'transfers' && 'Transferências (Caixa ⇄ Reservas)'}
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
                        <SelectItem value="transfers">Transferências (Caixa ⇄ Reservas)</SelectItem>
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
                            {filterPaymentStatus === 'pending' && '⏳ Somente Pendentes'}
                            {filterPaymentStatus === 'overdue' && '⚠️ Vencidos / Em Atraso'}
                            {filterPaymentStatus === 'paid' && '✅ Somente Pagos'}
                          </span>
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos (Pagos e Pendentes)</SelectItem>
                        <SelectItem value="pending">⏳ Somente Pendentes</SelectItem>
                        <SelectItem value="overdue">⚠️ Vencidos / Em Atraso</SelectItem>
                        <SelectItem value="paid">✅ Somente Pagos</SelectItem>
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
                            {filterStatus === 'scheduled' && '📅 Todos os Agendados (Futuros)'}
                            {filterStatus === 'scheduled_30' && '📅 Futuros (Próx. 30 dias)'}
                            {filterStatus === 'scheduled_90' && '📅 Futuros (Próx. 90 dias)'}
                          </span>
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas as Datas</SelectItem>
                        <SelectItem value="confirmed">Hoje e Passados</SelectItem>
                        <SelectItem value="scheduled">📅 Todos os Agendados (Futuros)</SelectItem>
                        <SelectItem value="scheduled_30">📅 Futuros (Próximos 30 dias)</SelectItem>
                        <SelectItem value="scheduled_90">📅 Futuros (Próximos 90 dias)</SelectItem>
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
                        className="h-10 border-border bg-card text-xs font-semibold rounded-xl"
                        value={minAmount}
                        onChange={(e) => setMinAmount(e.target.value)}
                      />
                      <span className="text-muted-foreground text-xs font-extrabold">à</span>
                      <Input
                        type="number"
                        placeholder="Máximo"
                        className="h-10 border-border bg-card text-xs font-semibold rounded-xl"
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
                          <Navigation className="w-3.5 h-3.5 text-muted-foreground shrink-0 rotate-90" />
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
          className="p-3.5 bg-card border border-primary/20 rounded-2xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary/10 text-primary rounded-xl shrink-0">
              <Filter className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-foreground">
                  Resumo Financeiro dos Filtros
                </span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                  {activeFiltersCount} ativo(s)
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground font-medium">
                {filteredTotals.count} lançamento(s) correspondem ao seu filtro atual
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-3 text-xs font-mono">
              <div className="flex flex-col">
                <span className="text-[9px] uppercase font-extrabold text-muted-foreground">Entradas</span>
                <span className="font-extrabold text-emerald-500">
                  {formatCompactValue(filteredTotals.income)}
                </span>
              </div>
              <div className="h-6 w-px bg-border/60" />
              <div className="flex flex-col">
                <span className="text-[9px] uppercase font-extrabold text-muted-foreground">Saídas</span>
                <span className="font-extrabold text-rose-500">
                  -{formatCompactValue(filteredTotals.expense)}
                </span>
              </div>
              <div className="h-6 w-px bg-border/60" />
              <div className="flex flex-col">
                <span className="text-[9px] uppercase font-extrabold text-muted-foreground">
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
              className="h-8 text-xs font-bold text-rose-500 hover:bg-rose-500/10 rounded-xl px-2.5 cursor-pointer"
            >
              Limpar Filtros
            </Button>
          </div>
        </motion.div>
      )}
    </>
  );
}
