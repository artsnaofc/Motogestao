import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Bike,
  Info,
  Compass,
  Coins,
  TrendingUp,
  Fuel,
  Target,
  Wrench,
  Percent,
  User,
  Activity,
  Zap,
  ShieldCheck,
} from 'lucide-react';

interface DashboardFundamentalIndicesProps {
  fundamentalIndexes: any;
  hideValues: boolean;
  formatCurrency: (val: any, ignoreHide?: boolean) => string;
  onOpenHelp: () => void;
  onSelectIndex: (key: string) => void;
}

export function DashboardFundamentalIndices({
  fundamentalIndexes,
  hideValues,
  formatCurrency,
  onOpenHelp,
  onSelectIndex,
}: DashboardFundamentalIndicesProps) {
  return (
    <Card className="border border-border/70 shadow-2xs hover:shadow-xs transition-all duration-200 overflow-hidden relative group bg-card/95 rounded-2xl">
      <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl group-hover:bg-indigo-500/10 transition-all pointer-events-none" />
      <CardHeader className="p-3.5 sm:p-4 pb-2.5 border-b border-border/40">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 bg-indigo-500/10 border border-indigo-500/20 rounded-lg flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Bike className="w-4 h-4 text-indigo-500" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-xs sm:text-sm font-black text-foreground uppercase tracking-wider">
                  Índices Fundamentalistas &amp; Desempenho Operacional
                </CardTitle>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[9px] font-extrabold rounded-full bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 uppercase tracking-widest">
                  Métricas de Gestão
                </span>
              </div>
              <CardDescription className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 font-medium">
                Indicadores de lucratividade, custos unitários por quilômetro, retorno veicular e ponto de equilíbrio.
              </CardDescription>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={onOpenHelp}
            className="h-7 px-2.5 text-[11px] font-bold gap-1 rounded-lg border-border/60 hover:bg-indigo-500/10 text-indigo-500 border-indigo-500/20 active:scale-95 transition-all shadow-2xs self-start sm:self-auto shrink-0"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Guia Metodológico</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-3.5 sm:p-5 space-y-6">
        {/* Seção 1: Métricas de Pista */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between border-b border-border/50 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-500 font-bold">
                <Compass className="w-3.5 h-3.5" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-foreground">
                  Eficiência e Lucro por KM (Métricas de Pista)
                </h3>
                <p className="text-[10px] text-muted-foreground font-medium">
                  Preço de frete, despesas de rodagem e lucro limpo no bolso por quilômetro rodado.
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold text-muted-foreground bg-muted/40 px-2 py-0.5 rounded-md border border-border/40">
              {fundamentalIndexes.kmTotal > 0 ? `${fundamentalIndexes.kmTotal.toLocaleString('pt-BR')} km rodados` : 'Sem KM no período'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-2.5">
            {(() => {
              const rpk = fundamentalIndexes.rpk;
              const isHigh = rpk >= 2.0;
              const isOk = rpk >= 1.4 && rpk < 2.0;
              return (
                <div
                  onClick={() => onSelectIndex('rpk')}
                  className="bg-muted/20 border border-border/50 hover:border-cyan-500/60 rounded-xl p-3 space-y-1.5 transition-all cursor-pointer group/card shadow-2xs hover:scale-[1.02] active:scale-[0.98]"
                  title="Clique para ver o gráfico e histórico deste índice"
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Coins className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                      <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground truncate">RPK (Receita/KM)</span>
                    </div>
                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded-full border shrink-0 ${isHigh ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' : isOk ? 'bg-cyan-500/15 text-cyan-500 border-cyan-500/30' : 'bg-rose-500/15 text-rose-500 border-rose-500/30'}`}>
                      {isHigh ? 'Excelente' : isOk ? 'Adequado' : 'Abaixo'}
                    </span>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-black text-cyan-500 font-mono tracking-tight flex items-center justify-between">
                      {hideValues ? 'R$ •••••' : `${formatCurrency(rpk)}/km`}
                      <TrendingUp className="w-3 h-3 text-cyan-500 opacity-0 group-hover/card:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[9.5px] text-muted-foreground font-medium leading-tight mt-0.5">
                      Faturamento bruto por cada km percorrido.
                    </p>
                  </div>
                </div>
              );
            })()}

            {(() => {
              const cpk = fundamentalIndexes.cpk;
              const isLow = cpk <= 0.35;
              const isMedium = cpk > 0.35 && cpk <= 0.5;
              const badgeColor = isLow
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                : isMedium
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30';
              return (
                <div
                  onClick={() => onSelectIndex('cpk')}
                  className="bg-muted/20 border border-border/50 hover:border-amber-500/60 rounded-xl p-3 space-y-1.5 transition-all cursor-pointer group/card shadow-2xs hover:scale-[1.02] active:scale-[0.98]"
                  title="Clique para ver o gráfico e histórico deste índice"
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Fuel className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground truncate">CPK (Custo/KM)</span>
                    </div>
                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded-full border shrink-0 ${badgeColor}`}>
                      {isLow ? 'Econômico' : isMedium ? 'Médio' : 'Elevado'}
                    </span>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-black text-amber-500 font-mono tracking-tight flex items-center justify-between">
                      {hideValues ? 'R$ •••••' : `${formatCurrency(cpk)}/km`}
                      <TrendingUp className="w-3 h-3 text-amber-500 opacity-0 group-hover/card:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[9.5px] text-muted-foreground font-medium leading-tight mt-0.5">
                      Custo veicular direto total por km rodado.
                    </p>
                  </div>
                </div>
              );
            })()}

            {(() => {
              const lpk = fundamentalIndexes.lpk;
              const isSuper = lpk >= 1.4;
              const isPositive = lpk > 0;
              return (
                <div
                  onClick={() => onSelectIndex('lpk')}
                  className="bg-muted/20 border border-border/50 hover:border-emerald-500/60 rounded-xl p-3 space-y-1.5 transition-all cursor-pointer group/card shadow-2xs hover:scale-[1.02] active:scale-[0.98]"
                  title="Clique para ver o gráfico e histórico deste índice"
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Target className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground truncate">LPK (Lucro/KM)</span>
                    </div>
                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded-full border shrink-0 ${isSuper ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : isPositive ? 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30' : 'bg-rose-500/15 text-rose-400 border-rose-500/30'}`}>
                      {isSuper ? 'Alta Margem' : isPositive ? 'Superávit' : 'Déficit'}
                    </span>
                  </div>
                  <div>
                    <div className={`text-lg sm:text-xl font-black font-mono tracking-tight flex items-center justify-between ${isPositive ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {hideValues ? 'R$ •••••' : `${formatCurrency(lpk)}/km`}
                      <TrendingUp className="w-3 h-3 text-emerald-500 opacity-0 group-hover/card:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[9.5px] text-muted-foreground font-medium leading-tight mt-0.5">
                      Dinheiro líquido final no bolso por quilômetro.
                    </p>
                  </div>
                </div>
              );
            })()}

            {(() => {
              const combKm = fundamentalIndexes.cpkCombustivel;
              const isGood = combKm <= 0.28;
              return (
                <div
                  onClick={() => onSelectIndex('cpkCombustivel')}
                  className="bg-muted/20 border border-border/50 hover:border-orange-500/60 rounded-xl p-3 space-y-1.5 transition-all cursor-pointer group/card shadow-2xs hover:scale-[1.02] active:scale-[0.98]"
                  title="Clique para ver o gráfico e histórico deste índice"
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Fuel className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                      <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground truncate">Comb. &amp; Pedágio/KM</span>
                    </div>
                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded-full border shrink-0 ${isGood ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' : 'bg-orange-500/15 text-orange-400 border-orange-500/30'}`}>
                      {isGood ? 'Ótimo' : 'Regular'}
                    </span>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-black text-orange-500 font-mono tracking-tight flex items-center justify-between">
                      {hideValues ? 'R$ •••••' : `${formatCurrency(combKm)}/km`}
                      <TrendingUp className="w-3 h-3 text-orange-500 opacity-0 group-hover/card:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[9.5px] text-muted-foreground font-medium leading-tight mt-0.5">
                      Combustível e pedágios por quilômetro rodado.
                    </p>
                  </div>
                </div>
              );
            })()}

            {(() => {
              const manKm = fundamentalIndexes.cpkManutencao;
              const isOptimal = manKm <= 0.15;
              return (
                <div
                  onClick={() => onSelectIndex('cpkManutencao')}
                  className="bg-muted/20 border border-border/50 hover:border-yellow-500/60 rounded-xl p-3 space-y-1.5 transition-all cursor-pointer group/card shadow-2xs hover:scale-[1.02] active:scale-[0.98]"
                  title="Clique para ver o gráfico e histórico deste índice"
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Wrench className="w-3.5 h-3.5 text-yellow-500 shrink-0" />
                      <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground truncate">Manut. &amp; Peças/KM</span>
                    </div>
                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded-full border shrink-0 ${isOptimal ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' : 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30'}`}>
                      {isOptimal ? 'Sob Controle' : 'Atenção'}
                    </span>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-black text-yellow-500 font-mono tracking-tight flex items-center justify-between">
                      {hideValues ? 'R$ •••••' : `${formatCurrency(manKm)}/km`}
                      <TrendingUp className="w-3 h-3 text-yellow-500 opacity-0 group-hover/card:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[9.5px] text-muted-foreground font-medium leading-tight mt-0.5">
                      Oficina, peças e revisões (sem comb./pedágio).
                    </p>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Seção 2: Margens Reais */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between border-b border-border/50 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 font-bold">
                <Percent className="w-3.5 h-3.5" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-foreground">
                  Margens Reais &amp; Saúde Operacional (% Receita)
                </h3>
                <p className="text-[10px] text-muted-foreground font-medium">
                  Proporção do faturamento retido após cada tipo de despesa do seu negócio.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-2.5">
            {(() => {
              const ml = fundamentalIndexes.margemLiquida;
              const isExcellent = ml >= 40;
              const isHealthy = ml >= 25 && ml < 40;
              const isModerate = ml >= 10 && ml < 25;
              const badgeColor = isExcellent
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                : isHealthy
                  ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30'
                  : isModerate
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30';
              const badgeLabel = isExcellent ? 'Elevada' : isHealthy ? 'Saudável' : isModerate ? 'Atenção' : 'Apertada';
              return (
                <div
                  onClick={() => onSelectIndex('margemLiquida')}
                  className="bg-muted/20 border border-border/50 hover:border-emerald-500/60 rounded-xl p-3 space-y-1.5 transition-all cursor-pointer group/card shadow-2xs hover:scale-[1.02] active:scale-[0.98]"
                  title="Clique para ver o gráfico e histórico deste índice"
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Percent className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground truncate">Margem Líquida</span>
                    </div>
                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded-full border shrink-0 ${badgeColor}`}>{badgeLabel}</span>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-black text-emerald-500 font-mono tracking-tight flex items-center justify-between">
                      {hideValues ? '•••%' : `${ml.toFixed(1)}%`}
                      <TrendingUp className="w-3 h-3 text-emerald-500 opacity-0 group-hover/card:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[9.5px] text-muted-foreground font-medium leading-tight mt-0.5">
                      Lucro retido por receita bruta acumulada.
                    </p>
                  </div>
                </div>
              );
            })()}

            {(() => {
              const mo = fundamentalIndexes.margemOperacional;
              const isHigh = mo >= 60;
              const isOk = mo >= 40 && mo < 60;
              const badgeColor = isHigh
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                : isOk
                  ? 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
                  : 'bg-amber-500/15 text-amber-500 border-amber-500/30';
              return (
                <div
                  onClick={() => onSelectIndex('margemOperacional')}
                  className="bg-muted/20 border border-border/50 hover:border-indigo-500/60 rounded-xl p-3 space-y-1.5 transition-all cursor-pointer group/card shadow-2xs hover:scale-[1.02] active:scale-[0.98]"
                  title="Clique para ver o gráfico e histórico deste índice"
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <TrendingUp className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground truncate">M. Operacional</span>
                    </div>
                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded-full border shrink-0 ${badgeColor}`}>
                      {isHigh ? 'Eficiente' : isOk ? 'Adequada' : 'Baixa'}
                    </span>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-black text-indigo-500 font-mono tracking-tight flex items-center justify-between">
                      {hideValues ? '•••%' : `${mo.toFixed(1)}%`}
                      <TrendingUp className="w-3 h-3 text-indigo-500 opacity-0 group-hover/card:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[9.5px] text-muted-foreground font-medium leading-tight mt-0.5">
                      Resultado veicular pré-retiradas de casa.
                    </p>
                  </div>
                </div>
              );
            })()}

            {(() => {
              const fr = fundamentalIndexes.fuelRatio;
              const isOptimal = fr <= 22;
              const isModerate = fr > 22 && fr <= 30;
              return (
                <div
                  onClick={() => onSelectIndex('fuelRatio')}
                  className="bg-muted/20 border border-border/50 hover:border-orange-500/60 rounded-xl p-3 space-y-1.5 transition-all cursor-pointer group/card shadow-2xs hover:scale-[1.02] active:scale-[0.98]"
                  title="Clique para ver o gráfico e histórico deste índice"
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Fuel className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                      <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground truncate">Taxa Comb. &amp; Pedágio</span>
                    </div>
                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded-full border shrink-0 ${isOptimal ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' : isModerate ? 'bg-amber-500/15 text-amber-500 border-amber-500/30' : 'bg-rose-500/15 text-rose-500 border-rose-500/30'}`}>
                      {isOptimal ? 'Sob Controle' : isModerate ? 'Moderado' : 'Aumento'}
                    </span>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-black text-orange-500 font-mono tracking-tight flex items-center justify-between">
                      {hideValues ? '•••%' : `${fr.toFixed(1)}%`}
                      <TrendingUp className="w-3 h-3 text-orange-500 opacity-0 group-hover/card:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[9.5px] text-muted-foreground font-medium leading-tight mt-0.5">
                      % da receita gasta com abastecimento e pedágios.
                    </p>
                  </div>
                </div>
              );
            })()}

            {(() => {
              const mr = fundamentalIndexes.maintenanceRatio;
              const isLow = mr <= 12;
              const isMid = mr > 12 && mr <= 20;
              return (
                <div
                  onClick={() => onSelectIndex('maintenanceRatio')}
                  className="bg-muted/20 border border-border/50 hover:border-yellow-500/60 rounded-xl p-3 space-y-1.5 transition-all cursor-pointer group/card shadow-2xs hover:scale-[1.02] active:scale-[0.98]"
                  title="Clique para ver o gráfico e histórico deste índice"
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Wrench className="w-3.5 h-3.5 text-yellow-500 shrink-0" />
                      <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground truncate">Taxa Manut. &amp; Peças</span>
                    </div>
                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded-full border shrink-0 ${isLow ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' : isMid ? 'bg-yellow-500/15 text-yellow-500 border-yellow-500/30' : 'bg-rose-500/15 text-rose-500 border-rose-500/30'}`}>
                      {isLow ? 'Baixa' : isMid ? 'Normal' : 'Alta'}
                    </span>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-black text-yellow-500 font-mono tracking-tight flex items-center justify-between">
                      {hideValues ? '•••%' : `${mr.toFixed(1)}%`}
                      <TrendingUp className="w-3 h-3 text-yellow-500 opacity-0 group-hover/card:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[9.5px] text-muted-foreground font-medium leading-tight mt-0.5">
                      % da receita gasta com oficina e peças.
                    </p>
                  </div>
                </div>
              );
            })()}

            {(() => {
              const pr = fundamentalIndexes.personalRatio;
              const isGood = pr <= 35;
              const isMed = pr > 35 && pr <= 50;
              return (
                <div
                  onClick={() => onSelectIndex('personalRatio')}
                  className="bg-muted/20 border border-border/50 hover:border-blue-500/60 rounded-xl p-3 space-y-1.5 transition-all cursor-pointer group/card shadow-2xs hover:scale-[1.02] active:scale-[0.98]"
                  title="Clique para ver o gráfico e histórico deste índice"
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <User className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground truncate">Taxa Pessoal</span>
                    </div>
                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded-full border shrink-0 ${isGood ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' : isMed ? 'bg-blue-500/15 text-blue-500 border-blue-500/30' : 'bg-rose-500/15 text-rose-500 border-rose-500/30'}`}>
                      {isGood ? 'Controlado' : isMed ? 'Moderado' : 'Elevado'}
                    </span>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-black text-blue-500 font-mono tracking-tight flex items-center justify-between">
                      {hideValues ? '•••%' : `${pr.toFixed(1)}%`}
                      <TrendingUp className="w-3 h-3 text-blue-500 opacity-0 group-hover/card:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[9.5px] text-muted-foreground font-medium leading-tight mt-0.5">
                      Proporção para despesas pessoais e casa.
                    </p>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Seção 3: Produtividade e Ponto de Equilíbrio */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between border-b border-border/50 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-500 font-bold">
                <Target className="w-3.5 h-3.5" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-foreground">
                  Produtividade, Metas e Cobertura Operacional
                </h3>
                <p className="text-[10px] text-muted-foreground font-medium">
                  Média de rendimento nos dias trabalhados, segurança da reserva e ponto de equilíbrio.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
            {(() => {
              const fatDay = fundamentalIndexes.fatPerActiveDay;
              const activeDays = fundamentalIndexes.activeDaysCount;
              return (
                <div
                  onClick={() => onSelectIndex('fatPerActiveDay')}
                  className="bg-muted/20 border border-border/50 hover:border-cyan-500/60 rounded-xl p-3 space-y-1.5 transition-all cursor-pointer group/card shadow-2xs hover:scale-[1.02] active:scale-[0.98]"
                  title="Clique para ver o histórico deste indicador"
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Activity className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                      <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground truncate">Fat. / Dia Ativo</span>
                    </div>
                    <span className="text-[8.5px] font-black px-1.5 py-0.2 rounded-full border border-cyan-500/30 bg-cyan-500/15 text-cyan-400 shrink-0">
                      {activeDays} {activeDays === 1 ? 'dia ativo' : 'dias ativos'}
                    </span>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-black text-cyan-500 font-mono tracking-tight flex items-center justify-between">
                      {hideValues ? 'R$ •••••' : `${formatCurrency(fatDay)}/dia`}
                      <TrendingUp className="w-3 h-3 text-cyan-500 opacity-0 group-hover/card:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[9.5px] text-muted-foreground font-medium leading-tight mt-0.5">
                      Faturamento bruto médio nos dias trabalhados.
                    </p>
                  </div>
                </div>
              );
            })()}

            {(() => {
              const lucroDay = fundamentalIndexes.lucroPerActiveDay;
              const isGood = lucroDay >= 100;
              return (
                <div
                  onClick={() => onSelectIndex('lucroPerActiveDay')}
                  className="bg-muted/20 border border-border/50 hover:border-emerald-500/60 rounded-xl p-3 space-y-1.5 transition-all cursor-pointer group/card shadow-2xs hover:scale-[1.02] active:scale-[0.98]"
                  title="Clique para ver o histórico deste indicador"
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Zap className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground truncate">Lucro / Dia Ativo</span>
                    </div>
                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded-full border shrink-0 ${isGood ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' : 'bg-amber-500/15 text-amber-500 border-amber-500/30'}`}>
                      {isGood ? 'Meta Atingida' : 'Em Evolução'}
                    </span>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-black text-emerald-500 font-mono tracking-tight flex items-center justify-between">
                      {hideValues ? 'R$ •••••' : `${formatCurrency(lucroDay)}/dia`}
                      <TrendingUp className="w-3 h-3 text-emerald-500 opacity-0 group-hover/card:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-[9.5px] text-muted-foreground font-medium leading-tight mt-0.5">
                      Lucro líquido médio retido por dia na pista.
                    </p>
                  </div>
                </div>
              );
            })()}

            {(() => {
              const kmCobertos = fundamentalIndexes.kmCobertosManutencao;
              const saldoReserva = fundamentalIndexes.maintReserveBalance;
              const isSafe = kmCobertos >= 2000;
              const isModerate = kmCobertos >= 800 && kmCobertos < 2000;
              return (
                <div className="bg-muted/20 border border-border/50 hover:border-yellow-500/60 rounded-xl p-3 space-y-1.5 transition-all group/card shadow-2xs">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <ShieldCheck className="w-3.5 h-3.5 text-yellow-500 shrink-0" />
                      <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground truncate">Cobertura Manutenção</span>
                    </div>
                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded-full border shrink-0 ${isSafe ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' : isModerate ? 'bg-yellow-500/15 text-yellow-500 border-yellow-500/30' : 'bg-rose-500/15 text-rose-500 border-rose-500/30'}`}>
                      {isSafe ? 'Protegido' : isModerate ? 'Regular' : 'Aporte Urgente'}
                    </span>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-black text-yellow-500 font-mono tracking-tight flex items-center justify-between">
                      {hideValues ? '•••• km' : `${kmCobertos.toLocaleString('pt-BR')} km`}
                    </div>
                    <p className="text-[9.5px] text-muted-foreground font-medium leading-tight mt-0.5">
                      Garantidos pelo saldo de {formatCurrency(saldoReserva)} em reserva.
                    </p>
                  </div>
                </div>
              );
            })()}

            {(() => {
              const breakeven = fundamentalIndexes.fatBreakeven;
              const progress = fundamentalIndexes.breakevenProgress;
              const isCovered = progress >= 100;
              const achieved = fundamentalIndexes.fatTotal;
              const shortfall = fundamentalIndexes.breakevenShortfall;
              const hasPastRef = fundamentalIndexes.hasPastMonthsRef;
              const avgPastMonthly = fundamentalIndexes.avgMonthlyTotal;
              return (
                <div className="bg-muted/20 border border-border/50 hover:border-violet-500/60 rounded-xl p-3 space-y-1.5 transition-all group/card shadow-2xs">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Target className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                      <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground truncate">Ponto de Equilíbrio</span>
                    </div>
                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded-full border shrink-0 ${isCovered ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' : 'bg-violet-500/15 text-violet-400 border-violet-500/30'}`}>
                      {isCovered ? 'Superado 🎉' : `${progress.toFixed(0)}% Atingido`}
                    </span>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-black text-violet-500 font-mono tracking-tight flex items-center justify-between">
                      {hideValues ? 'R$ •••••' : formatCurrency(breakeven)}
                    </div>
                    <div className="mt-1.5 space-y-1">
                      <div className="h-1.5 w-full bg-muted/60 rounded-full overflow-hidden">
                        <div className={`h-full transition-all duration-500 rounded-full ${isCovered ? 'bg-emerald-500' : 'bg-violet-500'}`} style={{ width: `${Math.min(100, progress)}%` }} />
                      </div>
                      <p className="text-[9px] text-muted-foreground font-medium leading-tight">
                        {isCovered
                          ? `Atingido ${formatCurrency(achieved)} (Meta de ${formatCurrency(breakeven)} paga!)`
                          : `Faturado ${formatCurrency(achieved)} • Falta ${formatCurrency(shortfall)} para zerar os custos.`}
                      </p>
                      {hasPastRef && avgPastMonthly > 0 && (
                        <p className="text-[8.5px] text-muted-foreground/80 font-medium leading-tight mt-0.5">
                          Média anterior: {formatCurrency(fundamentalIndexes.avgMonthlyPersonal)} (pessoal) + {formatCurrency(fundamentalIndexes.avgMonthlyOpExp)} (op.) = {formatCurrency(avgPastMonthly)}/mês
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
