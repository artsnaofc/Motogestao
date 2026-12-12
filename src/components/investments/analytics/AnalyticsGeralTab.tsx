import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  CartesianGrid,
  ReferenceLine,
  Cell,
} from 'recharts';

interface AnalyticsGeralTabProps {
  timelineData: Array<{ dateStr: string; date: string; totalInvested: number }>;
  priceComparisonData: any[];
  filteredPriceComparisonData: any[];
  priceChartMode: 'percent' | 'totalReturn' | 'base100' | 'absolute';
  setPriceChartMode: (mode: 'percent' | 'totalReturn' | 'base100' | 'absolute') => void;
  availableAssetTypes: string[];
  perfTypeFilter: string;
  setPerfTypeFilter: (type: string) => void;
  activePositions: any[];
  totalCurrentPortfolio: number;
  formatCurrency: (val: number) => string;
  formatPercent: (val: number) => string;
  hideValues: boolean;
  onSelectTickerForValuation: (ticker: string) => void;
}

export function AnalyticsGeralTab({
  timelineData,
  priceComparisonData,
  filteredPriceComparisonData,
  priceChartMode,
  setPriceChartMode,
  availableAssetTypes,
  perfTypeFilter,
  setPerfTypeFilter,
  activePositions,
  totalCurrentPortfolio,
  formatCurrency,
  formatPercent,
  hideValues,
  onSelectTickerForValuation,
}: AnalyticsGeralTabProps) {
  return (
    <div className="space-y-6 w-full min-w-0">
      {/* TIMELINE CHART */}
      <div className="p-3.5 sm:p-5 rounded-3xl border border-border/50 bg-card shadow-xs space-y-4 min-w-0 overflow-hidden">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <h3 className="text-sm font-bold tracking-tight">Evolução do Capital Investido</h3>
            <p className="text-xs text-muted-foreground">
              Histórico de aportes acumulados na carteira
            </p>
          </div>
        </div>

        {timelineData.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="investedGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(val) => (hideValues ? '••••' : `R$ ${val}`)}
                />
                <Tooltip
                  formatter={(val: any) => [formatCurrency(val), 'Capital Investido']}
                  labelFormatter={(lbl) => `Data: ${lbl}`}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    borderRadius: '12px',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    fontSize: '12px',
                    color: '#fff',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="totalInvested"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#investedGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-44 flex items-center justify-center text-xs text-muted-foreground">
            Sem dados suficientes para gerar a linha do tempo.
          </div>
        )}
      </div>

      {/* GRÁFICO PRINCIPAL DE COMPARATIVO COM FILTROS E MODO DE ESCALA */}
      <div className="p-3.5 sm:p-5 rounded-3xl border border-border/50 bg-card shadow-xs space-y-4 min-w-0 overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0">
          <div className="min-w-0">
            <h3 className="text-sm font-bold tracking-tight">
              Comparativo: Preço Médio vs Cotação Atual
            </h3>
            <p className="text-xs text-muted-foreground">
              {priceChartMode === 'percent' &&
                'Variação percentual do Preço Atual em relação ao seu Preço Médio'}
              {priceChartMode === 'totalReturn' &&
                'Retorno Total combinado (Ganho de Capital + Proventos Recebidos) por ativo'}
              {priceChartMode === 'base100' &&
                'Reescalado com Preço Médio = 100 para comparar ativos de qualquer magnitude de valor'}
              {priceChartMode === 'absolute' && 'Valores nominais em reais (R$) por cota'}
            </p>
          </div>

          {/* CONTROLES DE MODO DE GRÁFICO */}
          <div className="grid grid-cols-2 sm:flex items-center gap-1 bg-muted/40 p-1 rounded-xl border border-border/40 text-xs w-full lg:w-auto min-w-0 shrink-0">
            <button
              onClick={() => setPriceChartMode('percent')}
              className={`min-w-0 px-2.5 py-1.5 sm:py-1 rounded-lg font-bold transition-all truncate text-center ${
                priceChartMode === 'percent'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Variação %
            </button>
            <button
              onClick={() => setPriceChartMode('totalReturn')}
              className={`min-w-0 px-2.5 py-1.5 sm:py-1 rounded-lg font-bold transition-all truncate text-center ${
                priceChartMode === 'totalReturn'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Retorno Total
            </button>
            <button
              onClick={() => setPriceChartMode('base100')}
              className={`min-w-0 px-2.5 py-1.5 sm:py-1 rounded-lg font-bold transition-all truncate text-center ${
                priceChartMode === 'base100'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Base 100
            </button>
            <button
              onClick={() => setPriceChartMode('absolute')}
              className={`min-w-0 px-2.5 py-1.5 sm:py-1 rounded-lg font-bold transition-all truncate text-center ${
                priceChartMode === 'absolute'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Valores (R$)
            </button>
          </div>
        </div>

        {/* SELETOR DE FILTRO POR TIPO DE ATIVO */}
        {availableAssetTypes.length > 2 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-border/30">
            <span className="text-[11px] font-semibold text-muted-foreground mr-1">
              Filtrar Categoria:
            </span>
            {availableAssetTypes.map((typeKey) => (
              <button
                key={typeKey}
                onClick={() => setPerfTypeFilter(typeKey)}
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium transition-all ${
                  perfTypeFilter === typeKey
                    ? 'bg-primary text-primary-foreground shadow-2xs font-bold'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {typeKey === 'all' ? 'Todos os Tipos' : typeKey}
              </button>
            ))}
          </div>
        )}

        {filteredPriceComparisonData.length > 0 ? (
          <div className="h-80 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              {priceChartMode === 'percent' ? (
                <BarChart
                  data={filteredPriceComparisonData}
                  margin={{ top: 15, right: 15, left: 0, bottom: 5 }}
                  barCategoryGap="18%"
                  barGap={4}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="ticker" tick={{ fontSize: 11, fontWeight: 'bold' }} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={(val) =>
                      hideValues ? '•••%' : `${val > 0 ? '+' : ''}${val}%`
                    }
                  />
                  <Tooltip
                    content={({ active, payload }: any) => {
                      if (!active || !payload || !payload.length) return null;
                      const data = payload[0].payload;
                      return (
                        <div className="bg-popover/95 backdrop-blur-md border border-border/80 p-3 rounded-2xl shadow-xl text-xs space-y-1.5 font-sans z-50">
                          <div className="font-black text-foreground text-sm border-b border-border/40 pb-1 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-1.5">
                              <span>{data.ticker}</span>
                              <span className="text-[10px] font-normal px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                                {data.type}
                              </span>
                            </div>
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                                data.variacaoPct >= 0
                                  ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                  : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                              }`}
                            >
                              {formatPercent(data.variacaoPct)}
                            </span>
                          </div>
                          <div className="space-y-1 font-mono pt-0.5">
                            <div className="flex justify-between gap-4 text-muted-foreground">
                              <span>Cotação Atual:</span>
                              <strong className="text-foreground">{formatCurrency(data.cotacao)}</strong>
                            </div>
                            <div className="flex justify-between gap-4 text-muted-foreground">
                              <span>Preço Médio:</span>
                              <strong className="text-foreground">{formatCurrency(data.precoMedio)}</strong>
                            </div>
                            <div className="flex justify-between gap-4 text-muted-foreground">
                              <span>Diferença / Cota:</span>
                              <strong className={data.diffR >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                                {data.diffR >= 0 ? '+' : ''}
                                {formatCurrency(data.diffR)}
                              </strong>
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" strokeDasharray="3 3" />
                  <Bar dataKey="variacaoPct" name="Variação (%)" maxBarSize={44} radius={[6, 6, 0, 0]}>
                    {filteredPriceComparisonData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.variacaoPct >= 0 ? '#10b981' : '#f43f5e'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              ) : priceChartMode === 'totalReturn' ? (
                <BarChart
                  data={filteredPriceComparisonData}
                  margin={{ top: 15, right: 15, left: 0, bottom: 5 }}
                  barCategoryGap="18%"
                  barGap={4}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="ticker" tick={{ fontSize: 11, fontWeight: 'bold' }} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={(val) =>
                      hideValues ? '•••%' : `${val > 0 ? '+' : ''}${val}%`
                    }
                  />
                  <Tooltip
                    content={({ active, payload }: any) => {
                      if (!active || !payload || !payload.length) return null;
                      const data = payload[0].payload;
                      return (
                        <div className="bg-popover/95 backdrop-blur-md border border-border/80 p-3 rounded-2xl shadow-xl text-xs space-y-1.5 font-sans z-50">
                          <div className="font-black text-foreground text-sm border-b border-border/40 pb-1 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-1.5">
                              <span>{data.ticker}</span>
                              <span className="text-[10px] font-normal px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                                {data.type}
                              </span>
                            </div>
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                                data.retornoTotalPct >= 0
                                  ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                  : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                              }`}
                            >
                              {formatPercent(data.retornoTotalPct)}
                            </span>
                          </div>
                          <div className="space-y-1 font-mono pt-0.5">
                            <div className="flex justify-between gap-4 text-muted-foreground">
                              <span>Retorno Total:</span>
                              <strong className={data.retornoTotalR$ >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                                {data.retornoTotalR$ >= 0 ? '+' : ''}
                                {formatCurrency(data.retornoTotalR$)}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-4 text-muted-foreground">
                              <span>Ganho de Capital:</span>
                              <strong className={data.capGainR$ >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                                {data.capGainR$ >= 0 ? '+' : ''}
                                {formatCurrency(data.capGainR$)} ({formatPercent(data.variacaoPct)})
                              </strong>
                            </div>
                            <div className="flex justify-between gap-4 text-muted-foreground">
                              <span>Proventos Recebidos:</span>
                              <strong className="text-amber-500">{formatCurrency(data.proventosR$)}</strong>
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" strokeDasharray="3 3" />
                  <Bar
                    dataKey="retornoTotalPct"
                    name="Retorno Total (%)"
                    maxBarSize={44}
                    radius={[6, 6, 0, 0]}
                  >
                    {filteredPriceComparisonData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.retornoTotalPct >= 0 ? '#10b981' : '#f43f5e'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              ) : priceChartMode === 'base100' ? (
                <BarChart
                  data={filteredPriceComparisonData}
                  margin={{ top: 15, right: 15, left: 0, bottom: 5 }}
                  barCategoryGap="18%"
                  barGap={4}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="ticker" tick={{ fontSize: 11, fontWeight: 'bold' }} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={(val) => (hideValues ? '••••' : `${val}`)}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <ReferenceLine y={100} stroke="#8b5cf6" strokeDasharray="3 3" />
                  <Bar
                    dataKey="pmBase100"
                    name="Preço Médio (Base 100)"
                    fill="#8b5cf6"
                    maxBarSize={32}
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="cotacaoBase100"
                    name="Cotação (Base 100)"
                    fill="#06b6d4"
                    maxBarSize={32}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              ) : (
                <BarChart
                  data={filteredPriceComparisonData}
                  margin={{ top: 15, right: 15, left: 0, bottom: 5 }}
                  barCategoryGap="18%"
                  barGap={4}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="ticker" tick={{ fontSize: 11, fontWeight: 'bold' }} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={(val) => (hideValues ? '••••' : `R$ ${val}`)}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar
                    dataKey="precoMedio"
                    name="Preço Médio (R$)"
                    fill="#8b5cf6"
                    maxBarSize={32}
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="cotacao"
                    name="Cotação Atual (R$)"
                    fill="#06b6d4"
                    maxBarSize={32}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border/50 rounded-2xl">
            Nenhum ativo encontrado para o tipo selecionado.
          </div>
        )}
      </div>

      {/* MATRIZ COMPLETA DE PERFORMANCE POR ATIVO */}
      <div className="p-3.5 sm:p-5 rounded-3xl border border-border/50 bg-card shadow-xs space-y-4 min-w-0 overflow-hidden">
        <div>
          <h3 className="text-sm font-bold tracking-tight">
            Matriz Completa de Performance por Ativo
          </h3>
          <p className="text-xs text-muted-foreground">
            Acompanhamento detalhado de ganho de capital, proventos e retorno total
          </p>
        </div>

        <div className="w-full max-w-full overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap tabular-nums">
            <thead className="bg-muted/40 text-muted-foreground border-b border-border/50">
              <tr>
                <th className="sticky left-0 z-20 bg-card border-r border-border/40 px-3 py-2.5 font-semibold shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                  Ativo
                </th>
                <th className="px-3 py-2.5 font-semibold text-right">Qtd</th>
                <th className="px-3 py-2.5 font-semibold text-right">Preço Médio</th>
                <th className="px-3 py-2.5 font-semibold text-right">Cotação</th>
                <th className="px-3 py-2.5 font-semibold text-right">Valor Atual</th>
                <th className="px-3 py-2.5 font-semibold text-right">Ganho Capital</th>
                <th className="px-3 py-2.5 font-semibold text-right">Proventos</th>
                <th className="px-3 py-2.5 font-semibold text-right">Retorno Total</th>
                <th className="px-3 py-2.5 font-semibold text-right">% Carteira</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40 font-medium">
              {activePositions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-muted-foreground">
                    Nenhum ativo na carteira.
                  </td>
                </tr>
              ) : (
                activePositions.map((p) => {
                  const capGain = (p.currentValue || p.totalInvested) - p.totalInvested;
                  const capGainPercent =
                    p.totalInvested > 0 ? (capGain / p.totalInvested) * 100 : 0;
                  const totalRet = capGain + p.dividendsReceived;
                  const totalReturnPercent =
                    p.totalInvested > 0 ? (totalRet / p.totalInvested) * 100 : 0;
                  const sharePct =
                    totalCurrentPortfolio > 0 ? (p.currentValue / totalCurrentPortfolio) * 100 : 0;

                  return (
                    <tr
                      key={p.ticker}
                      onClick={() => onSelectTickerForValuation(p.ticker)}
                      className="hover:bg-muted/40 transition-colors cursor-pointer group"
                      title={`Clique para ver Preço Teto & Valuation de ${p.ticker}`}
                    >
                      <td className="sticky left-0 z-10 bg-card group-hover:bg-muted/80 border-r border-border/40 px-3 py-3 transition-colors shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-foreground text-sm group-hover:text-primary transition-colors">
                            {p.ticker}
                          </span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground uppercase font-bold">
                            {p.type}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono">{p.quantity}</td>
                      <td className="px-3 py-3 text-right font-mono">{formatCurrency(p.avgPrice)}</td>
                      <td className="px-3 py-3 text-right font-mono font-semibold">
                        {p.currentPrice ? formatCurrency(p.currentPrice) : 'N/A'}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold">
                        {formatCurrency(p.currentValue)}
                      </td>
                      <td
                        className={`px-3 py-3 text-right font-mono font-bold ${
                          capGain >= 0 ? 'text-emerald-500' : 'text-rose-500'
                        }`}
                      >
                        <div>{formatCurrency(capGain)}</div>
                        <div className="text-[10px] font-semibold opacity-85">
                          {formatPercent(capGainPercent)}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-semibold text-amber-500">
                        {formatCurrency(p.dividendsReceived)}
                      </td>
                      <td
                        className={`px-3 py-3 text-right font-mono font-bold ${
                          totalRet >= 0 ? 'text-emerald-500' : 'text-rose-500'
                        }`}
                      >
                        <div>{formatCurrency(totalRet)}</div>
                        <div className="text-[10px] font-semibold opacity-85">
                          {formatPercent(totalReturnPercent)}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono">{sharePct.toFixed(1)}%</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
