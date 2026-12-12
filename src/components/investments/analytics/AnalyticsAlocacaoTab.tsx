import React from 'react';
import {
  Wallet,
  ShieldCheck,
  Target,
  Building2,
  AlertTriangle,
  PieChart as PieIcon,
  Layers,
  Search,
  BarChart3,
  Edit3,
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

interface AnalyticsAlocacaoTabProps {
  allocationData: any;
  allocationViewMode: 'charts' | 'sectors' | 'risk' | 'table';
  setAllocationViewMode: (mode: 'charts' | 'sectors' | 'risk' | 'table') => void;
  allocationSearch: string;
  setAllocationSearch: (search: string) => void;
  formatCurrency: (val: number) => string;
  hideValues: boolean;
  onOpenEditMetadata: (ticker: string) => void;
}

export function AnalyticsAlocacaoTab({
  allocationData,
  allocationViewMode,
  setAllocationViewMode,
  allocationSearch,
  setAllocationSearch,
  formatCurrency,
  hideValues,
  onOpenEditMetadata,
}: AnalyticsAlocacaoTabProps) {
  return (
    <div className="space-y-6 w-full min-w-0">
      {/* TOP KPI SUMMARY BAR */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* CARD 1: TOTAL ALOCADO */}
        <div className="p-3 sm:p-4 rounded-2xl sm:rounded-3xl border border-border/50 bg-card shadow-xs flex items-center gap-2.5 sm:gap-3.5 min-w-0 overflow-hidden">
          <div className="p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-primary/10 text-primary shrink-0">
            <Wallet className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground truncate">
              Patrimônio Alocado
            </p>
            <p className="text-sm sm:text-base font-black font-mono tabular-nums text-foreground truncate">
              {hideValues ? '••••••' : formatCurrency(allocationData.totalPortfolio)}
            </p>
            <p className="text-[10px] text-muted-foreground font-semibold truncate">
              {allocationData.activePositionsCount} posições ativas
            </p>
          </div>
        </div>

        {/* CARD 2: DIVERSIFICAÇÃO */}
        <div className="p-3 sm:p-4 rounded-2xl sm:rounded-3xl border border-border/50 bg-card shadow-xs flex items-center gap-2.5 sm:gap-3.5 min-w-0 overflow-hidden">
          <div className="p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-emerald-500/10 text-emerald-500 shrink-0">
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground truncate">
              Índice HHI
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              <span
                className={`text-xs font-black px-2 py-0.5 rounded-lg border ${allocationData.diversificationBg} ${allocationData.diversificationColor}`}
              >
                {allocationData.diversificationGrade}
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground font-semibold mt-1 truncate font-mono tabular-nums">
              HHI: <strong className="text-foreground">{allocationData.hhiScore}</strong> pts
            </p>
          </div>
        </div>

        {/* CARD 3: MAIOR ATIVO */}
        <div className="p-3 sm:p-4 rounded-2xl sm:rounded-3xl border border-border/50 bg-card shadow-xs flex items-center gap-2.5 sm:gap-3.5 min-w-0 overflow-hidden">
          <div className="p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-amber-500/10 text-amber-500 shrink-0">
            <Target className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground truncate">
              Maior Posição
            </p>
            <p className="text-xs sm:text-sm font-black text-foreground truncate">
              {allocationData.topAsset ? allocationData.topAsset.ticker : 'N/A'}
              {allocationData.topAsset && (
                <span className="text-[11px] font-bold font-mono tabular-nums text-muted-foreground ml-1">
                  ({allocationData.topAsset.percent.toFixed(1)}%)
                </span>
              )}
            </p>
            <p className="text-[10px] text-muted-foreground font-semibold font-mono tabular-nums truncate">
              {allocationData.topAsset ? formatCurrency(allocationData.topAsset.currentValue) : '-'}
            </p>
          </div>
        </div>

        {/* CARD 4: MAIOR SETOR */}
        <div className="p-3 sm:p-4 rounded-2xl sm:rounded-3xl border border-border/50 bg-card shadow-xs flex items-center gap-2.5 sm:gap-3.5 min-w-0 overflow-hidden">
          <div className="p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-indigo-500/10 text-indigo-500 shrink-0">
            <Building2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground truncate">
              Maior Setor
            </p>
            <p
              className="text-xs sm:text-sm font-black text-foreground truncate"
              title={allocationData.topSector?.name}
            >
              {allocationData.topSector ? allocationData.topSector.name : 'N/A'}
            </p>
            <p className="text-[10px] text-muted-foreground font-semibold truncate font-mono tabular-nums">
              {allocationData.topSector
                ? `${allocationData.topSector.percent.toFixed(1)}% (${
                    allocationData.topSector.count
                  } ativos)`
                : '-'}
            </p>
          </div>
        </div>
      </div>

      {/* UNCLASSIFIED ASSETS BANNER */}
      {allocationData.unclassifiedCount > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400 font-bold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Existem <strong>{allocationData.unclassifiedCount} ativos</strong> sem CNPJ ou setor
              B3 classificado na sua carteira.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setAllocationViewMode('table')}
            className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-black text-[11px] hover:bg-amber-400 transition-colors shrink-0 shadow-xs cursor-pointer"
          >
            Categorizar Ativos Pendentes
          </button>
        </div>
      )}

      {/* NAVIGATION SUB-TABS FOR ALLOCATION */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 bg-muted/30 p-1.5 rounded-2xl border border-border/40 min-w-0">
        <div className="grid grid-cols-2 sm:flex items-center gap-1 w-full lg:w-auto min-w-0">
          <button
            type="button"
            onClick={() => setAllocationViewMode('charts')}
            className={`min-w-0 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center sm:justify-start gap-1.5 cursor-pointer ${
              allocationViewMode === 'charts'
                ? 'bg-card text-foreground shadow-xs border border-border/50'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <PieIcon className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate">Gráficos Donut</span>
          </button>

          <button
            type="button"
            onClick={() => setAllocationViewMode('sectors')}
            className={`min-w-0 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center sm:justify-start gap-1.5 cursor-pointer ${
              allocationViewMode === 'sectors'
                ? 'bg-card text-foreground shadow-xs border border-border/50'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span className="truncate">Setores ({allocationData.bySector.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setAllocationViewMode('risk')}
            className={`min-w-0 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center sm:justify-start gap-1.5 cursor-pointer ${
              allocationViewMode === 'risk'
                ? 'bg-card text-foreground shadow-xs border border-border/50'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Target className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate">Concentração & Risco</span>
          </button>

          <button
            type="button"
            onClick={() => setAllocationViewMode('table')}
            className={`min-w-0 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center sm:justify-start gap-1.5 cursor-pointer ${
              allocationViewMode === 'table'
                ? 'bg-card text-foreground shadow-xs border border-border/50'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span className="truncate">Posições ({allocationData.sortedPositions.length})</span>
          </button>
        </div>

        {allocationViewMode === 'table' && (
          <div className="relative w-full lg:w-52 min-w-0">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={allocationSearch}
              onChange={(e) => setAllocationSearch(e.target.value)}
              placeholder="Buscar ticker ou setor..."
              className="w-full h-9 sm:h-8 bg-card border border-border/50 rounded-xl pl-8 pr-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        )}
      </div>

      {/* VIEW 1: CHARTS */}
      {allocationViewMode === 'charts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
          {/* DONUT 1: CATEGORY */}
          <div className="p-3.5 sm:p-5 rounded-3xl border border-border/50 bg-card shadow-xs space-y-4 flex flex-col justify-between min-w-0 overflow-hidden">
            <div>
              <h3 className="text-sm font-bold tracking-tight flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-primary" />
                Classe de Ativos
              </h3>
              <p className="text-xs text-muted-foreground">
                Distribuição percentual por categoria principal
              </p>
            </div>

            {allocationData.byCategory.length > 0 ? (
              <div className="space-y-4">
                <div className="h-48 w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={allocationData.byCategory}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {allocationData.byCategory.map((entry: any, index: number) => (
                          <Cell key={`cell-cat-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any) => [formatCurrency(Number(val)), 'Valor']} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">
                      Categorias
                    </span>
                    <span className="text-sm font-black text-foreground">
                      {allocationData.byCategory.length}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {allocationData.byCategory.map((c: any) => (
                    <div
                      key={c.name}
                      className="flex items-center justify-between text-xs py-0.5 gap-2 min-w-0"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: c.color }}
                        />
                        <span className="font-semibold text-foreground truncate">{c.name}</span>
                        <span className="text-[10px] text-muted-foreground shrink-0">({c.count})</span>
                      </div>
                      <div className="text-right flex items-center gap-2 shrink-0 font-mono tabular-nums">
                        <span className="text-muted-foreground font-medium text-[11px]">
                          {formatCurrency(c.value)}
                        </span>
                        <span className="font-bold text-foreground w-12 text-right">
                          {c.percent.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-muted-foreground border border-dashed border-border/50 rounded-2xl">
                Sem posições ativas para exibir.
              </div>
            )}
          </div>

          {/* DONUT 2: SECTOR */}
          <div className="p-3.5 sm:p-5 rounded-3xl border border-border/50 bg-card shadow-xs space-y-4 flex flex-col justify-between min-w-0 overflow-hidden">
            <div>
              <h3 className="text-sm font-bold tracking-tight flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-500 shrink-0" />
                Setores B3 / Segmentos
              </h3>
              <p className="text-xs text-muted-foreground">
                Diversificação setorial dos ativos na B3
              </p>
            </div>

            {allocationData.bySector.length > 0 ? (
              <div className="space-y-4">
                <div className="h-48 w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={allocationData.bySector}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {allocationData.bySector.map((entry: any, index: number) => (
                          <Cell key={`cell-sec-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any) => [formatCurrency(Number(val)), 'Valor']} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">
                      Setores
                    </span>
                    <span className="text-sm font-black text-foreground">
                      {allocationData.bySector.length}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {allocationData.bySector.map((c: any) => (
                    <div
                      key={c.name}
                      className="flex items-center justify-between text-xs py-0.5 gap-2 min-w-0"
                    >
                      <div
                        className="flex items-center gap-2 min-w-0 flex-1"
                        title={c.name}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: c.color }}
                        />
                        <span className="font-semibold text-foreground truncate">{c.name}</span>
                      </div>
                      <div className="text-right flex items-center gap-2 shrink-0 font-mono tabular-nums">
                        <span className="text-muted-foreground font-medium text-[11px]">
                          {formatCurrency(c.value)}
                        </span>
                        <span className="font-bold text-foreground w-12 text-right">
                          {c.percent.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-muted-foreground border border-dashed border-border/50 rounded-2xl">
                Sem dados de setor para exibir.
              </div>
            )}
          </div>

          {/* DONUT 3: FII TYPE */}
          <div className="p-3.5 sm:p-5 rounded-3xl border border-border/50 bg-card shadow-xs space-y-4 flex flex-col justify-between min-w-0 overflow-hidden">
            <div>
              <h3 className="text-sm font-bold tracking-tight flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-rose-500 shrink-0" />
                Segmentação por Tipo de FII
              </h3>
              <p className="text-xs text-muted-foreground">
                Distribuição por papel, tijolo, híbrido, etc.
              </p>
            </div>

            {allocationData.totalFiiValue > 0 ? (
              <div className="space-y-4">
                <div className="h-48 w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={allocationData.byFiiType}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {allocationData.byFiiType.map((entry: any, index: number) => (
                          <Cell key={`cell-fii-type-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any) => [formatCurrency(Number(val)), 'Valor']} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">
                      FIIs
                    </span>
                    <span className="text-sm font-black text-foreground">
                      {allocationData.byFiiType.length}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {allocationData.byFiiType.map((c: any) => (
                    <div
                      key={c.name}
                      className="flex items-center justify-between text-xs py-0.5 gap-2 min-w-0"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: c.color }}
                        />
                        <span className="font-semibold text-foreground truncate">{c.name}</span>
                        <span className="text-[10px] text-muted-foreground shrink-0">({c.count})</span>
                      </div>
                      <div className="text-right flex items-center gap-2 shrink-0 font-mono tabular-nums">
                        <span className="text-muted-foreground font-medium text-[11px]">
                          {formatCurrency(c.value)}
                        </span>
                        <span className="font-bold text-foreground w-12 text-right">
                          {c.percent.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-12 px-4 text-center text-xs text-muted-foreground border border-dashed border-border/50 rounded-2xl flex-1 flex flex-col items-center justify-center gap-2 min-h-[220px]">
                <span className="font-bold text-muted-foreground">Sem FIIs na Carteira</span>
                <p className="text-[10px] leading-relaxed text-muted-foreground/80 max-w-[180px]">
                  A segmentação por tipo estará disponível ao adicionar fundos imobiliários.
                </p>
              </div>
            )}
          </div>

          {/* PROGRESS BAR: TOP TICKERS */}
          <div className="p-3.5 sm:p-5 rounded-3xl border border-border/50 bg-card shadow-xs space-y-4 flex flex-col justify-between min-w-0 overflow-hidden">
            <div>
              <h3 className="text-sm font-bold tracking-tight flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-500" />
                Maiores Ativos na Carteira
              </h3>
              <p className="text-xs text-muted-foreground">Ranking de participação individual</p>
            </div>

            {allocationData.topTickers.length > 0 ? (
              <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                {allocationData.topTickers.map((t: any) => (
                  <div key={t.name} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: t.color }}
                        />
                        <span className="font-bold text-foreground">{t.name}</span>
                        {t.type && t.type !== 'Outros' && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground font-medium">
                            {t.type}
                          </span>
                        )}
                      </span>
                      <span className="text-muted-foreground text-[11px]">
                        {formatCurrency(t.value)}{' '}
                        <strong className="text-foreground font-bold ml-1">
                          {t.percent.toFixed(1)}%
                        </strong>
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-muted/50 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, t.percent)}%`,
                          backgroundColor: t.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-muted-foreground border border-dashed border-border/50 rounded-2xl">
                Sem posições ativas para exibir concentração.
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: SECTORS BREAKDOWN */}
      {allocationViewMode === 'sectors' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allocationData.bySector.map((sector: any) => (
              <div
                key={sector.name}
                className="p-5 rounded-3xl border border-border/50 bg-card shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between border-b border-border/40 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: sector.color }}
                    />
                    <div>
                      <h4 className="text-sm font-black text-foreground">{sector.name}</h4>
                      <p className="text-[10px] text-muted-foreground font-medium">
                        {sector.count} ativos nesta categoria
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-black text-foreground">
                      {formatCurrency(sector.value)}
                    </p>
                    <p className="text-xs font-bold text-emerald-500">
                      {sector.percent.toFixed(1)}% da carteira
                    </p>
                  </div>
                </div>

                <div className="w-full h-2 rounded-full bg-muted/50 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, sector.percent)}%`,
                      backgroundColor: sector.color,
                    }}
                  />
                </div>

                <div className="space-y-2 pt-1">
                  {sector.assets.map((asset: any) => (
                    <div
                      key={asset.ticker}
                      className="flex items-center justify-between text-xs p-2 rounded-xl bg-muted/20 hover:bg-muted/40 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-foreground">{asset.ticker}</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground uppercase font-bold">
                          {asset.type}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="font-bold text-foreground block">
                            {formatCurrency(asset.value)}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-semibold">
                            {asset.percent.toFixed(1)}% do total
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenEditMetadata(asset.ticker)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                          title={`Editar CNPJ / Setor de ${asset.ticker}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 3: RISK & CONCENTRATION */}
      {allocationViewMode === 'risk' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-3xl border border-border/50 bg-card shadow-xs space-y-2">
              <div className="flex items-center gap-2 text-primary">
                <ShieldCheck className="w-5 h-5" />
                <h4 className="text-xs font-black uppercase tracking-wider">
                  Score de Diversificação
                </h4>
              </div>
              <p className="text-2xl font-black text-foreground">
                {10000 - allocationData.hhiScore}{' '}
                <span className="text-xs text-muted-foreground font-normal">/ 10000</span>
              </p>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                Calculado pelo modelo estatístico Herfindahl-Hirschman (HHI).
              </p>
            </div>

            <div className="p-5 rounded-3xl border border-border/50 bg-card shadow-xs space-y-2">
              <div className="flex items-center gap-2 text-amber-500">
                <AlertTriangle className="w-5 h-5" />
                <h4 className="text-xs font-black uppercase tracking-wider">
                  Atenção no Maior Ativo
                </h4>
              </div>
              {allocationData.topAsset && allocationData.topAsset.percent > 20 ? (
                <div>
                  <p className="text-sm font-black text-rose-500">
                    Concentração Elevada ({allocationData.topAsset.ticker})
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    O ativo {allocationData.topAsset.ticker} representa{' '}
                    {allocationData.topAsset.percent.toFixed(1)}% do seu patrimônio.
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-black text-emerald-500">
                    Limite Seguro ({allocationData.topAsset?.ticker || '-'})
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Nenhum ativo individual ultrapassa 20% do patrimônio.
                  </p>
                </div>
              )}
            </div>

            <div className="p-5 rounded-3xl border border-border/50 bg-card shadow-xs space-y-2">
              <div className="flex items-center gap-2 text-indigo-500">
                <Building2 className="w-5 h-5" />
                <h4 className="text-xs font-black uppercase tracking-wider">Risco Setorial</h4>
              </div>
              {allocationData.topSector && allocationData.topSector.percent > 35 ? (
                <div>
                  <p className="text-sm font-black text-amber-500">
                    Setor {allocationData.topSector.name} Dominante
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Representa {allocationData.topSector.percent.toFixed(1)}% da carteira.
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-black text-emerald-500">Setores Equilibrados</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Sua carteira possui {allocationData.bySector.length} setores sem concentração
                    crítica.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: DETAILED ALLOCATION TABLE */}
      {allocationViewMode === 'table' && (
        <div className="p-3.5 sm:p-5 rounded-3xl border border-border/50 bg-card shadow-xs space-y-4 min-w-0 overflow-hidden">
          <div className="w-full max-w-full overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap tabular-nums">
              <thead className="bg-muted/40 text-muted-foreground border-b border-border/50 font-semibold">
                <tr>
                  <th className="px-3 py-2.5">Ativo</th>
                  <th className="px-3 py-2.5">Classe</th>
                  <th className="px-3 py-2.5">Setor B3</th>
                  <th className="px-3 py-2.5 text-right">Qtd</th>
                  <th className="px-3 py-2.5 text-right">Valor Atual</th>
                  <th className="px-3 py-2.5 text-right">% Carteira</th>
                  <th className="px-3 py-2.5 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-medium">
                {allocationData.sortedPositions
                  .filter((p: any) => {
                    if (!allocationSearch.trim()) return true;
                    const q = allocationSearch.toUpperCase().trim();
                    return p.ticker.includes(q) || (p.sector || '').toUpperCase().includes(q);
                  })
                  .map((pos: any) => (
                    <tr key={pos.ticker} className="hover:bg-muted/20 transition-colors">
                      <td className="px-3 py-3 font-bold text-foreground">{pos.ticker}</td>
                      <td className="px-3 py-3">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground uppercase">
                          {pos.type}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {pos.sector || 'Não classificado'}
                      </td>
                      <td className="px-3 py-3 text-right font-mono">{pos.quantity}</td>
                      <td className="px-3 py-3 text-right font-mono font-bold text-foreground">
                        {formatCurrency(pos.currentValue)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold text-primary">
                        {pos.percent.toFixed(1)}%
                      </td>
                      <td className="px-3 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => onOpenEditMetadata(pos.ticker)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                          title="Editar CNPJ / Setor"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
