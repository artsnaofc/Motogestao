import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Target,
  Percent,
  Gauge,
  Bike,
  TrendingUp,
  Fuel,
  Coins,
  Zap,
  SlidersHorizontal,
  Compass,
  CheckSquare,
  Check,
  BookOpen,
  Activity,
  X,
  CalendarRange,
  Eye,
  EyeOff,
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip as RechartsTooltip } from 'recharts';
import { format } from 'date-fns';
import { parseLocalDate } from './dashboardUtils';

interface DashboardModalsProps {
  showWeeklyGoalConfig: boolean;
  setShowWeeklyGoalConfig: (v: boolean) => void;
  tempWeeklyGoal: string;
  setTempWeeklyGoal: (v: string) => void;
  tempWeeklyNetGoal: string;
  setTempWeeklyNetGoal: (v: string) => void;
  onSaveWeeklyGoal: () => void;

  showMarginConfig: boolean;
  setShowMarginConfig: (v: boolean) => void;
  tempOutstanding: string;
  setTempOutstanding: (v: string) => void;
  tempExcellent: string;
  setTempExcellent: (v: string) => void;
  tempHealthy: string;
  setTempHealthy: (v: string) => void;
  tempModerate: string;
  setTempModerate: (v: string) => void;
  tempAttention: string;
  setTempAttention: (v: string) => void;
  tempIdealOp: string;
  setTempIdealOp: (v: string) => void;
  tempIdealPer: string;
  setTempIdealPer: (v: string) => void;
  onSaveThresholds: () => void;

  showKmConfig: boolean;
  setShowKmConfig: (v: boolean) => void;
  tempTargetOpKm: string;
  setTempTargetOpKm: (v: string) => void;
  tempTargetFatKm: string;
  setTempTargetFatKm: (v: string) => void;
  tempTargetLucroKm: string;
  setTempTargetLucroKm: (v: string) => void;
  onSaveKmTargets: () => void;

  showFundamentalHelpDialog: boolean;
  setShowFundamentalHelpDialog: (v: boolean) => void;

  selectedFundamentalIndices: string[];
  setSelectedFundamentalIndices: (v: string[]) => void;
  fundamentalHistoryTimeframe: 'daily' | 'monthly';
  setFundamentalHistoryTimeframe: (t: 'daily' | 'monthly') => void;
  fundamentalHistory: any[];
  indexMetadata: Record<string, any>;
  periodLabel: string;

  showIgnoredModal: boolean;
  setShowIgnoredModal: (v: boolean) => void;
  showIgnoredInCharts: boolean;
  setShowIgnoredInCharts: React.Dispatch<React.SetStateAction<boolean>>;
  ignoredSummary: any;
  globalPeriod: string;
  currentStartTime: number;
  currentEndTime: number;
  onRestoreIgnoredItem: (item: any) => void;
  formatCurrency: (val: any, ignoreHide?: boolean) => string;
}

const MARGENS_KEYS = ['margemLiquida', 'margemOperacional', 'fuelRatio', 'maintenanceRatio', 'personalRatio'];
const KM_KEYS = ['rpk', 'cpk', 'lpk', 'cpkCombustivel', 'cpkManutencao'];
const PROD_KEYS = ['fatPerActiveDay', 'lucroPerActiveDay'];
const MOE_KEYS = ['moe'];

export function DashboardModals({
  showWeeklyGoalConfig,
  setShowWeeklyGoalConfig,
  tempWeeklyGoal,
  setTempWeeklyGoal,
  tempWeeklyNetGoal,
  setTempWeeklyNetGoal,
  onSaveWeeklyGoal,
  showMarginConfig,
  setShowMarginConfig,
  tempOutstanding,
  setTempOutstanding,
  tempExcellent,
  setTempExcellent,
  tempHealthy,
  setTempHealthy,
  tempModerate,
  setTempModerate,
  tempAttention,
  setTempAttention,
  tempIdealOp,
  setTempIdealOp,
  tempIdealPer,
  setTempIdealPer,
  onSaveThresholds,
  showKmConfig,
  setShowKmConfig,
  tempTargetOpKm,
  setTempTargetOpKm,
  tempTargetFatKm,
  setTempTargetFatKm,
  tempTargetLucroKm,
  setTempTargetLucroKm,
  onSaveKmTargets,
  showFundamentalHelpDialog,
  setShowFundamentalHelpDialog,
  selectedFundamentalIndices,
  setSelectedFundamentalIndices,
  fundamentalHistoryTimeframe,
  setFundamentalHistoryTimeframe,
  fundamentalHistory,
  indexMetadata,
  periodLabel,
  showIgnoredModal,
  setShowIgnoredModal,
  showIgnoredInCharts,
  setShowIgnoredInCharts,
  ignoredSummary,
  globalPeriod,
  currentStartTime,
  currentEndTime,
  onRestoreIgnoredItem,
  formatCurrency,
}: DashboardModalsProps) {
  const handleToggleIndex = (key: string) => {
    if (MOE_KEYS.includes(key)) {
      setSelectedFundamentalIndices(['moe']);
      return;
    }
    const isTargetMargens = MARGENS_KEYS.includes(key);
    const isTargetKm = KM_KEYS.includes(key);
    const isTargetProd = PROD_KEYS.includes(key);

    const currentFirst = selectedFundamentalIndices[0];
    const isCurrentMargens = currentFirst && MARGENS_KEYS.includes(currentFirst);
    const isCurrentKm = currentFirst && KM_KEYS.includes(currentFirst);
    const isCurrentProd = currentFirst && PROD_KEYS.includes(currentFirst);

    if ((isTargetMargens && isCurrentMargens) || (isTargetKm && isCurrentKm) || (isTargetProd && isCurrentProd)) {
      if (selectedFundamentalIndices.includes(key)) {
        if (selectedFundamentalIndices.length > 1) {
          setSelectedFundamentalIndices(selectedFundamentalIndices.filter((k) => k !== key));
        }
      } else {
        setSelectedFundamentalIndices([...selectedFundamentalIndices, key]);
      }
    } else {
      setSelectedFundamentalIndices([key]);
    }
  };

  const renderIndividualChip = (key: string) => {
    const meta = indexMetadata[key];
    if (!meta) return null;
    const isSelected = selectedFundamentalIndices.includes(key);
    return (
      <button
        key={key}
        type="button"
        onClick={() => handleToggleIndex(key)}
        className={`flex items-center justify-between w-full p-2.5 rounded-xl text-left border text-xs font-bold transition-all cursor-pointer ${
          isSelected ? 'bg-muted/40 border-2 shadow-xs text-foreground scale-[1.01]' : 'bg-transparent border-border/40 text-muted-foreground hover:bg-muted/20 hover:text-foreground opacity-80'
        }`}
        style={{ borderColor: isSelected ? meta.color : undefined }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center text-white font-black" style={{ backgroundColor: meta.color }}>
            {isSelected && <Check className="w-2.5 h-2.5 stroke-[3.5]" />}
          </div>
          <span className="truncate text-[11px] font-bold leading-none">{meta.title}</span>
        </div>
        <span className="text-[9.5px] font-mono text-muted-foreground font-extrabold shrink-0 ml-2 px-1.5 py-0.5 rounded-md bg-muted/80">{meta.unit}</span>
      </button>
    );
  };

  const primaryKey = selectedFundamentalIndices[0] || 'rpk';
  const primaryMeta = indexMetadata[primaryKey];
  const validPoints = fundamentalHistory
    .map((item) => ({
      val: Number(item[primaryKey] || 0),
      label: item.label,
      fullLabel: item.fullLabel,
      hasData: Boolean(item.hasTxs || item.hasActivity || item.fatTotal > 0 || item.kmTotal > 0),
    }))
    .filter((p) => p.hasData || p.val !== 0);

  const lastPoint = validPoints.length > 0 ? validPoints[validPoints.length - 1] : null;
  const valuesList = validPoints.map((p) => p.val);
  const avgValue = valuesList.length > 0 ? valuesList.reduce((a, b) => a + b, 0) / valuesList.length : 0;
  let maxPoint = validPoints.length > 0 ? validPoints[0] : null;
  let minPoint = validPoints.length > 0 ? validPoints[0] : null;
  validPoints.forEach((p) => {
    if (maxPoint && p.val > maxPoint.val) maxPoint = p;
    if (minPoint && p.val < minPoint.val) minPoint = p;
  });

  return (
    <>
      <Dialog open={showWeeklyGoalConfig} onOpenChange={setShowWeeklyGoalConfig}>
        <DialogContent className="max-w-md p-0 bg-card border-border/70 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
          <DialogHeader className="p-6 pb-4 border-b border-border/40 shrink-0">
            <DialogTitle className="text-xl font-black text-foreground flex items-center gap-2">
              <Target className="w-5 h-5 text-indigo-500" />
              Configurar Metas Semanais
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm font-semibold text-muted-foreground mt-1">
              Defina os valores que você deseja alcançar como metas para faturamento e lucro líquido de segunda a domingo.
            </DialogDescription>
          </DialogHeader>
          <div className="p-6 space-y-5 bg-muted/5">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground uppercase tracking-wider block">Meta de Faturamento Bruto (R$)</label>
              <input
                type="text"
                className="w-full bg-muted/30 border border-border/80 rounded-xl px-3.5 py-2.5 font-mono text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={formatCurrency(Number(String(tempWeeklyGoal || '').replace(/\D/g, '')) / 100, true)}
                onChange={(e) => setTempWeeklyGoal(e.target.value)}
                placeholder="R$ 0,00"
              />
              <span className="text-[10px] text-muted-foreground block font-bold">Meta com base nas receitas brutas geradas na semana.</span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground uppercase tracking-wider block">Meta de Lucro Líquido (R$)</label>
              <input
                type="text"
                className="w-full bg-muted/30 border border-border/80 rounded-xl px-3.5 py-2.5 font-mono text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={formatCurrency(Number(String(tempWeeklyNetGoal || '').replace(/\D/g, '')) / 100, true)}
                onChange={(e) => setTempWeeklyNetGoal(e.target.value)}
                placeholder="R$ 0,00"
              />
              <span className="text-[10px] text-muted-foreground block font-bold">Meta com base nas receitas menos despesas (incluindo reservas).</span>
            </div>

            <div className="pt-4 border-t border-border/40 flex items-center justify-end gap-2.5">
              <Button variant="outline" className="rounded-xl px-4 py-2 text-xs font-bold" onClick={() => setShowWeeklyGoalConfig(false)}>
                Cancelar
              </Button>
              <Button className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl px-4 py-2 text-xs font-bold" onClick={onSaveWeeklyGoal}>
                Salvar Metas
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showMarginConfig} onOpenChange={setShowMarginConfig}>
        <DialogContent className="max-w-md p-0 bg-card border-border/70 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
          <DialogHeader className="p-6 pb-4 border-b border-border/40 shrink-0">
            <DialogTitle className="text-xl font-black text-foreground flex items-center gap-2">
              <Percent className="w-5 h-5 text-indigo-500" />
              Configurar Metas de Margem
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm font-semibold text-muted-foreground mt-1">
              Ajuste as faixas de porcentagem mínima para cada nível de status nas suas margens sobre o faturamento.
            </DialogDescription>
          </DialogHeader>
          <div className="p-6 space-y-5 bg-muted/5">
            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1">
              {[
                { label: 'Mínimo para status "Alta Performance" (%)', val: tempOutstanding, set: setTempOutstanding, placeholder: 'Ex: 70', help: 'Margens maiores ou iguais a este valor serão classificadas como Alta Performance.' },
                { label: 'Mínimo para status "Sólido" (%)', val: tempExcellent, set: setTempExcellent, placeholder: 'Ex: 50', help: 'Margens entre este valor e o limiar de "Alta Performance" serão classificadas como Sólido.' },
                { label: 'Mínimo para status "Estável" (%)', val: tempHealthy, set: setTempHealthy, placeholder: 'Ex: 25', help: 'Margens entre este valor e o limiar de "Sólido" serão consideradas Estáveis.' },
                { label: 'Mínimo para status "Moderado" (%)', val: tempModerate, set: setTempModerate, placeholder: 'Ex: 10', help: 'Margens entre este valor e o limiar de "Estável" serão marcadas como Moderado.' },
                { label: 'Mínimo para status "Sob Alerta" (%)', val: tempAttention, set: setTempAttention, placeholder: 'Ex: 0', help: 'Margens entre este valor e o limiar de "Moderado" serão marcadas como Sob Alerta. Valores abaixo serão classificados como Déficit.' },
              ].map((field) => (
                <div key={field.label} className="space-y-1.5">
                  <label className="text-xs font-black text-foreground uppercase tracking-wider block">{field.label}</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full bg-muted/30 border border-border/80 rounded-xl px-3.5 py-2.5 font-mono text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    value={field.val}
                    onChange={(e) => field.set(e.target.value.replace(/[^0-9.,]/g, ''))}
                    placeholder={field.placeholder}
                  />
                  <span className="text-[10px] text-muted-foreground block font-bold">{field.help}</span>
                </div>
              ))}

              <div className="border-t border-border/40 pt-4 mt-2">
                <h4 className="text-xs font-black uppercase tracking-widest text-indigo-500 mb-3">Margens Ideais (Metas)</h4>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-foreground uppercase tracking-wider block">Margem Operacional Ideal (%)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full bg-muted/30 border border-border/80 rounded-xl px-3.5 py-2.5 font-mono text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={tempIdealOp}
                  onChange={(e) => setTempIdealOp(e.target.value.replace(/[^0-9.,]/g, ''))}
                  placeholder="Ex: 70"
                />
                <span className="text-[10px] text-muted-foreground block font-bold">Defina a meta de porcentagem de faturamento que deve sobrar após os custos operacionais.</span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-foreground uppercase tracking-wider block">Margem Pessoal Ideal (%)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full bg-muted/30 border border-border/80 rounded-xl px-3.5 py-2.5 font-mono text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  value={tempIdealPer}
                  onChange={(e) => setTempIdealPer(e.target.value.replace(/[^0-9.,]/g, ''))}
                  placeholder="Ex: 40"
                />
                <span className="text-[10px] text-muted-foreground block font-bold">Defina a meta de porcentagem de faturamento que deve sobrar após seus gastos pessoais.</span>
              </div>
            </div>

            <div className="pt-4 border-t border-border/40 flex items-center justify-end gap-2.5">
              <Button variant="outline" className="rounded-xl px-4 py-2 text-xs font-bold" onClick={() => setShowMarginConfig(false)}>
                Cancelar
              </Button>
              <Button className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl px-4 py-2 text-xs font-bold" onClick={onSaveThresholds}>
                Salvar Configurações
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showKmConfig} onOpenChange={setShowKmConfig}>
        <DialogContent className="max-w-md p-0 bg-card border-border/70 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
          <DialogHeader className="p-6 pb-4 border-b border-border/40 shrink-0">
            <DialogTitle className="text-xl font-black text-foreground flex items-center gap-2">
              <Gauge className="w-5 h-5 text-amber-500" />
              Configurar Metas por KM (R$/km)
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm font-semibold text-muted-foreground mt-1">
              Ajuste as metas de custo operacional, faturamento e lucro para avaliar sua eficiência por quilômetro rodado.
            </DialogDescription>
          </DialogHeader>
          <div className="p-6 space-y-5 bg-muted/5">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-black text-foreground uppercase tracking-wider block">Meta Máxima de Custo Operacional (R$/km)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full bg-muted/30 border border-border/80 rounded-xl px-3.5 py-2.5 font-mono text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-amber-500"
                  value={tempTargetOpKm}
                  onChange={(e) => setTempTargetOpKm(e.target.value.replace(/[^0-9.,]/g, ''))}
                  placeholder="Ex: 0,65"
                />
                <span className="text-[10px] text-muted-foreground block font-bold">Custo operacional médio máximo desejado por km (combustível, pedágios, manutenção).</span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-foreground uppercase tracking-wider block">Meta Mínima de Faturamento (R$/km)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full bg-muted/30 border border-border/80 rounded-xl px-3.5 py-2.5 font-mono text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  value={tempTargetFatKm}
                  onChange={(e) => setTempTargetFatKm(e.target.value.replace(/[^0-9.,]/g, ''))}
                  placeholder="Ex: 2,50"
                />
                <span className="text-[10px] text-muted-foreground block font-bold">Receita média mínima esperada para cada km rodado.</span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-foreground uppercase tracking-wider block">Meta Mínima de Lucro Operacional (R$/km)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  className="w-full bg-muted/30 border border-border/80 rounded-xl px-3.5 py-2.5 font-mono text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  value={tempTargetLucroKm}
                  onChange={(e) => setTempTargetLucroKm(e.target.value.replace(/[^0-9.,]/g, ''))}
                  placeholder="Ex: 1,85"
                />
                <span className="text-[10px] text-muted-foreground block font-bold">Lucro operacional líquido mínimo esperado por km (Faturamento - Custo Op).</span>
              </div>
            </div>

            <div className="pt-4 border-t border-border/40 flex items-center justify-end gap-2.5">
              <Button variant="outline" className="rounded-xl px-4 py-2 text-xs font-bold" onClick={() => setShowKmConfig(false)}>
                Cancelar
              </Button>
              <Button className="bg-amber-500 hover:bg-amber-600 text-zinc-950 font-black rounded-xl px-4 py-2 text-xs" onClick={onSaveKmTargets}>
                Salvar Metas
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showFundamentalHelpDialog} onOpenChange={setShowFundamentalHelpDialog}>
        <DialogContent className="max-w-md sm:max-w-lg p-0 bg-card border-border/70 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
          <DialogHeader className="p-5 border-b border-border/40 bg-indigo-500/5 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-indigo-500/10 text-indigo-500 rounded-xl border border-indigo-500/20">
                <Bike className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-black text-foreground uppercase tracking-wide">
                  Guia Metodológico dos Índices Fundamentalistas
                </DialogTitle>
                <DialogDescription className="text-xs font-semibold text-muted-foreground">
                  Análise técnica da viabilidade financeira e eficiência operacional do transporte e entregas.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="p-5 space-y-3.5 overflow-y-auto text-xs">
            <div className="space-y-2.5">
              <div className="bg-muted/20 border border-border/50 rounded-xl p-3 space-y-1">
                <h4 className="font-bold text-foreground text-xs flex items-center gap-1.5 text-indigo-500"><Percent className="w-3.5 h-3.5" /> 1. Margem Líquida Consolidada (%)</h4>
                <p className="text-muted-foreground text-[11px] leading-relaxed">Proporção final da receita líquida retida em relação ao faturamento bruto, calculada após a dedução de todas as despesas operacionais veiculares (combustível e manutenção) e despesas pessoais/retiradas.</p>
              </div>
              <div className="bg-muted/20 border border-border/50 rounded-xl p-3 space-y-1">
                <h4 className="font-bold text-foreground text-xs flex items-center gap-1.5 text-indigo-500"><TrendingUp className="w-3.5 h-3.5" /> 2. Margem Operacional / EBITDA Veicular (%)</h4>
                <p className="text-muted-foreground text-[11px] leading-relaxed">Mede a rentabilidade bruta da operação veicular pré-retiradas. Demonstra a capacidade do veículo em gerar caixa em relação às despesas diretas de rodagem.</p>
              </div>
              <div className="bg-muted/20 border border-border/50 rounded-xl p-3 space-y-1">
                <h4 className="font-bold text-foreground text-xs flex items-center gap-1.5 text-amber-500"><Fuel className="w-3.5 h-3.5" /> 3. Custo Operacional por KM (CPK) &amp; Decomposição</h4>
                <p className="text-muted-foreground text-[11px] leading-relaxed">Custo unitário direto por km rodado (<span className="font-mono">OpEx / KM</span>), decomposto de forma exata entre: <strong>Combustível &amp; Pedágio</strong> (rodagem direta) e <strong>Manutenção &amp; Peças</strong> (todos os demais custos operacionais do veículo). A soma dos dois equivale a 100% do custo veicular por km.</p>
              </div>
              <div className="bg-muted/20 border border-border/50 rounded-xl p-3 space-y-1">
                <h4 className="font-bold text-foreground text-xs flex items-center gap-1.5 text-cyan-500"><Coins className="w-3.5 h-3.5" /> 4. Receita Bruta por KM (RPK) &amp; Lucro por KM (LPK)</h4>
                <p className="text-muted-foreground text-[11px] leading-relaxed">Demonstra o faturamento gerado por quilômetro (<span className="font-mono">Faturamento / KM</span>) e a margem líquida por quilômetro (<span className="font-mono">Lucro Líquido / KM</span>), medindo o rendimento real da frota.</p>
              </div>
              <div className="bg-muted/20 border border-border/50 rounded-xl p-3 space-y-1">
                <h4 className="font-bold text-foreground text-xs flex items-center gap-1.5 text-indigo-500"><Zap className="w-3.5 h-3.5" /> 5. Multiplicador de Eficiência Operacional (MOE / ROIC)</h4>
                <p className="text-muted-foreground text-[11px] leading-relaxed">Razão entre o Faturamento Bruto e os Custos Operacionais Veiculares (<span className="font-mono">Faturamento / Custo Veículo</span>). Indica o volume de receita gerado para cada R$ 1,00 despendido no veículo.</p>
              </div>
              <div className="bg-muted/20 border border-border/50 rounded-xl p-3 space-y-1">
                <h4 className="font-bold text-foreground text-xs flex items-center gap-1.5 text-violet-500"><Target className="w-3.5 h-3.5" /> 6. Ponto de Equilíbrio Financeiro Inteligente (Breakeven)</h4>
                <p className="text-muted-foreground text-[11px] leading-relaxed">Faturamento mínimo necessário para cobrir os custos operacionais (combustível, pedágio e oficina) e suas despesas pessoais de vida. O cálculo é inteligente: ele analisa os meses anteriores encerrados para projetar com precisão o custo real necessário, mesmo no início do mês atual.</p>
              </div>
            </div>
            <div className="pt-2">
              <Button className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-xl py-2.5 text-xs" onClick={() => setShowFundamentalHelpDialog(false)}>
                Entendi, voltar ao Painel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Comparativo Histórico dos Índices Fundamentalistas */}
      <Dialog open={selectedFundamentalIndices.length > 0} onOpenChange={(open) => { if (!open) setSelectedFundamentalIndices([]); }}>
        <DialogContent className="max-w-[95vw] md:max-w-[90vw] lg:max-w-6xl xl:max-w-7xl h-[92vh] max-h-[880px] p-0 bg-card border border-border/70 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
          <DialogHeader className="p-4 sm:p-6 pb-4 border-b border-border/40 shrink-0 bg-muted/20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pr-6">
              <div>
                <DialogTitle className="text-base sm:text-xl font-black text-foreground flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-indigo-500" />
                  Evolução e Comparativo dos Índices Operacionais
                </DialogTitle>
                <DialogDescription className="text-xs sm:text-sm font-medium text-muted-foreground mt-0.5">
                  Análise temporal detalhada com datas precisas. Alterne entre visão consolidada por mês ou dias do período.
                </DialogDescription>
              </div>
              <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
                <div className="flex items-center p-1 bg-muted/70 rounded-xl border border-border/60">
                  <button
                    type="button"
                    onClick={() => setFundamentalHistoryTimeframe('monthly')}
                    className={`px-3 py-1.5 text-xs font-black rounded-lg transition-all cursor-pointer ${
                      fundamentalHistoryTimeframe === 'monthly' ? 'bg-indigo-500 text-white shadow-xs' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Histórico por Mês
                  </button>
                  <button
                    type="button"
                    onClick={() => setFundamentalHistoryTimeframe('daily')}
                    className={`px-3 py-1.5 text-xs font-black rounded-lg transition-all cursor-pointer ${
                      fundamentalHistoryTimeframe === 'daily' ? 'bg-indigo-500 text-white shadow-xs' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Dias do Período ({periodLabel})
                  </button>
                </div>
                <div className="text-xs font-bold text-muted-foreground bg-muted border border-border/60 px-2.5 py-1.5 rounded-xl shrink-0 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                  {selectedFundamentalIndices.length} {selectedFundamentalIndices.length === 1 ? 'índice ativo' : 'índices'}
                </div>
              </div>
            </div>
          </DialogHeader>

          <div className="overflow-y-auto p-4 sm:p-6 bg-muted/5 flex-1 custom-scrollbar">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 space-y-5">
                <div className="bg-card border border-border/70 rounded-2xl p-4 shadow-2xs space-y-3">
                  <div className="flex items-center gap-2 border-b border-border/40 pb-2.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <h4 className="text-xs font-black uppercase tracking-wider text-foreground">Conjuntos Rápidos</h4>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    <button type="button" onClick={() => setSelectedFundamentalIndices(['rpk', 'cpk', 'lpk', 'cpkCombustivel', 'cpkManutencao'])} className="flex items-center justify-between w-full px-3 py-2 rounded-xl text-left border text-xs font-bold transition-all hover:bg-muted/40 cursor-pointer bg-cyan-500/5 border-cyan-500/20 text-cyan-400 hover:border-cyan-500/40">
                      <div className="flex items-center gap-2"><Compass className="w-3.5 h-3.5" /><span>Custos e Lucro por KM</span></div>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-cyan-500/15 font-mono">5 ind.</span>
                    </button>
                    <button type="button" onClick={() => setSelectedFundamentalIndices(['margemLiquida', 'margemOperacional', 'fuelRatio', 'maintenanceRatio', 'personalRatio'])} className="flex items-center justify-between w-full px-3 py-2 rounded-xl text-left border text-xs font-bold transition-all hover:bg-muted/40 cursor-pointer bg-emerald-500/5 border-emerald-500/20 text-emerald-400 hover:border-emerald-500/40">
                      <div className="flex items-center gap-2"><Percent className="w-3.5 h-3.5" /><span>Margens Reais &amp; Taxas</span></div>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-emerald-500/15 font-mono">5 ind.</span>
                    </button>
                    <button type="button" onClick={() => setSelectedFundamentalIndices(['fatPerActiveDay', 'lucroPerActiveDay'])} className="flex items-center justify-between w-full px-3 py-2 rounded-xl text-left border text-xs font-bold transition-all hover:bg-muted/40 cursor-pointer bg-indigo-500/5 border-indigo-500/20 text-indigo-400 hover:border-indigo-500/40">
                      <div className="flex items-center gap-2"><Target className="w-3.5 h-3.5" /><span>Produtividade / Dia Ativo</span></div>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-indigo-500/15 font-mono">2 ind.</span>
                    </button>
                    <button type="button" onClick={() => setSelectedFundamentalIndices(['moe'])} className="flex items-center justify-between w-full px-3 py-2 rounded-xl text-left border text-xs font-bold transition-all hover:bg-muted/40 cursor-pointer bg-purple-500/5 border-purple-500/20 text-purple-400 hover:border-purple-500/40">
                      <div className="flex items-center gap-2"><Activity className="w-3.5 h-3.5" /><span>Multiplicador de Eficiência (MOE)</span></div>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-purple-500/15 font-mono">1 ind.</span>
                    </button>
                  </div>
                </div>

                <div className="bg-card border border-border/70 rounded-2xl p-4 shadow-2xs space-y-4">
                  <div className="flex items-center gap-2 border-b border-border/40 pb-2.5">
                    <CheckSquare className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <h4 className="text-xs font-black uppercase tracking-wider text-foreground">Seleção Individual de Índices</h4>
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-2"><span className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground block">Custos e Lucro por KM (R$/km)</span><div className="grid grid-cols-1 gap-1.5">{KM_KEYS.map(renderIndividualChip)}</div></div>
                    <div className="space-y-2"><span className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground block">Margens &amp; Taxas (% da Receita)</span><div className="grid grid-cols-1 gap-1.5">{MARGENS_KEYS.map(renderIndividualChip)}</div></div>
                    <div className="space-y-2"><span className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground block">Produtividade Diária (R$/dia)</span><div className="grid grid-cols-1 gap-1.5">{PROD_KEYS.map(renderIndividualChip)}</div></div>
                    <div className="space-y-2"><span className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground block">Eficiência e Alavancagem (x)</span><div className="grid grid-cols-1 gap-1.5">{MOE_KEYS.map(renderIndividualChip)}</div></div>
                  </div>
                </div>

                <div className="bg-card border border-border/70 rounded-2xl p-4 shadow-2xs space-y-3">
                  <div className="flex items-center gap-2 border-b border-border/40 pb-2.5 text-foreground">
                    <BookOpen className="w-4 h-4 text-indigo-500" />
                    <h4 className="text-xs font-black uppercase tracking-wider">Metodologia dos Índices</h4>
                  </div>
                  <div className="space-y-3 pt-1">
                    {selectedFundamentalIndices.map((key) => {
                      const meta = indexMetadata[key];
                      if (!meta) return null;
                      return (
                        <div key={key} className="space-y-1 bg-muted/25 rounded-xl p-2.5 border border-border/30">
                          <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: meta.color }} />
                            <span className="text-[11px] font-black text-foreground leading-none">{meta.title}</span>
                            <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-muted text-muted-foreground font-mono ml-auto">{meta.unit}</span>
                          </div>
                          <p className="text-[10px] text-muted-foreground leading-normal pl-3.5">{meta.description}</p>
                          {meta.benchmarkGood && <div className="text-[9.5px] font-bold text-emerald-500 pl-3.5 pt-0.5">Referência saudável: <span className="font-mono">{meta.benchmarkGood}</span></div>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8 space-y-5">
                {fundamentalHistory.length === 0 ? (
                  <div className="bg-card border border-border/70 rounded-2xl py-20 text-center text-xs text-muted-foreground font-medium">
                    Nenhum dado registrado para o período ou escala temporal selecionada.
                  </div>
                ) : (
                  <>
                    {primaryMeta && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div className="bg-card border border-border/70 rounded-2xl p-3.5 shadow-2xs space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider block truncate">Mais Recente ({lastPoint?.label || '—'})</span>
                          <div className="text-lg sm:text-xl font-black font-mono tracking-tight" style={{ color: primaryMeta.color }}>{lastPoint ? primaryMeta.formatter(lastPoint.val) : '—'}</div>
                        </div>
                        <div className="bg-card border border-border/70 rounded-2xl p-3.5 shadow-2xs space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider block truncate">Média do Período</span>
                          <div className="text-lg sm:text-xl font-black font-mono tracking-tight text-foreground">{valuesList.length > 0 ? primaryMeta.formatter(avgValue) : '—'}</div>
                        </div>
                        <div className="bg-card border border-border/70 rounded-2xl p-3.5 shadow-2xs space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-emerald-400 tracking-wider block truncate">Melhor Marca ({maxPoint?.label || '—'})</span>
                          <div className="text-lg sm:text-xl font-black font-mono tracking-tight text-emerald-400">{maxPoint ? primaryMeta.formatter(maxPoint.val) : '—'}</div>
                        </div>
                        <div className="bg-card border border-border/70 rounded-2xl p-3.5 shadow-2xs space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-amber-400 tracking-wider block truncate">Menor Marca ({minPoint?.label || '—'})</span>
                          <div className="text-lg sm:text-xl font-black font-mono tracking-tight text-amber-400">{minPoint ? primaryMeta.formatter(minPoint.val) : '—'}</div>
                        </div>
                      </div>
                    )}

                    <div className="bg-card border border-border/70 rounded-2xl p-5 shadow-2xs space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/40 pb-4">
                        <span className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                          <Activity className="w-4 h-4 text-indigo-500" /> Curva Histórica Comparativa ({fundamentalHistoryTimeframe === 'monthly' ? 'Por Mês' : 'Por Dia'})
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {selectedFundamentalIndices.map((key) => {
                            const meta = indexMetadata[key];
                            if (!meta) return null;
                            const lastVal = fundamentalHistory.length > 0 ? Number(fundamentalHistory[fundamentalHistory.length - 1][key] || 0) : 0;
                            return (
                              <div key={key} className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-muted/40 border text-[10.5px] font-bold transition-all" style={{ borderColor: `${meta.color}60` }}>
                                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: meta.color }} />
                                <span className="text-foreground truncate max-w-[110px] sm:max-w-none">{meta.shortTitle || meta.title}:</span>
                                <span className="font-mono font-black" style={{ color: meta.color }}>{meta.formatter(lastVal)}</span>
                                {selectedFundamentalIndices.length > 1 && (
                                  <button type="button" onClick={() => setSelectedFundamentalIndices(selectedFundamentalIndices.filter((k) => k !== key))} className="ml-1 text-muted-foreground hover:text-rose-500 transition-colors cursor-pointer">
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="h-[340px] sm:h-[380px] md:h-[400px] w-full pt-2">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={fundamentalHistory} margin={{ top: 15, right: 20, left: -10, bottom: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" opacity={0.4} />
                            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a', fontWeight: 'bold' }} />
                            <RechartsTooltip
                              contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '16px', boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }}
                              labelStyle={{ fontWeight: 'black', fontSize: 13, color: '#f4f4f5', marginBottom: '6px' }}
                              itemStyle={{ fontSize: 11, fontWeight: 'semibold', padding: '2px 0' }}
                              labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullLabel || _label}
                              formatter={(val: any, name: any, item: any) => {
                                const meta = indexMetadata[item.dataKey];
                                return [meta ? meta.formatter(Number(val)) : val, meta ? meta.shortTitle || meta.title : name];
                              }}
                            />
                            {selectedFundamentalIndices.map((key) => {
                              const meta = indexMetadata[key];
                              if (!meta) return null;
                              return (
                                <Line key={key} type="monotone" dataKey={key} name={meta.shortTitle || meta.title} stroke={meta.color} strokeWidth={3} dot={{ r: 4, stroke: meta.color, strokeWidth: 2, fill: '#18181b' }} activeDot={{ r: 7, stroke: '#ffffff', strokeWidth: 2 }} />
                              );
                            })}
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="bg-card border border-border/70 rounded-2xl p-5 shadow-2xs space-y-4">
                      <div className="flex items-center justify-between gap-4 border-b border-border/40 pb-3">
                        <div className="flex items-center gap-2">
                          <CalendarRange className="w-4 h-4 text-indigo-500" />
                          <h4 className="text-xs font-black uppercase text-foreground tracking-wider">
                            {fundamentalHistoryTimeframe === 'monthly' ? 'Demonstrativo Consolidado por Mês' : 'Demonstrativo por Dia do Período'}
                          </h4>
                        </div>
                        <span className="text-[10px] text-muted-foreground font-extrabold bg-muted px-2.5 py-0.5 rounded-md">
                          {fundamentalHistory.length} registros • {selectedFundamentalIndices.length} {selectedFundamentalIndices.length === 1 ? 'métrica' : 'métricas'}
                        </span>
                      </div>

                      <div className="overflow-x-auto max-h-[300px] overflow-y-auto custom-scrollbar">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-border/50 text-[10px] font-black uppercase text-muted-foreground">
                              <th className="pb-3 font-black text-foreground">{fundamentalHistoryTimeframe === 'monthly' ? 'Mês / Ano' : 'Dia / Data'}</th>
                              {selectedFundamentalIndices.map((key) => (
                                <th key={key} className="pb-3 font-black text-right px-3 whitespace-nowrap">
                                  <span style={{ color: indexMetadata[key]?.color }}>{indexMetadata[key]?.shortTitle || indexMetadata[key]?.title}</span>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/30">
                            {fundamentalHistory.slice().reverse().map((item, idx) => (
                              <tr key={idx} className="hover:bg-muted/30 transition-all group">
                                <td className="py-3 font-black text-foreground whitespace-nowrap group-hover:text-indigo-500 transition-colors">
                                  <div className="flex flex-col">
                                    <span className="font-bold">{item.label}</span>
                                    <span className="text-[10px] font-medium text-muted-foreground">{item.fullLabel}</span>
                                  </div>
                                </td>
                                {selectedFundamentalIndices.map((key) => {
                                  const val = Number(item[key] || 0);
                                  const meta = indexMetadata[key];
                                  return (
                                    <td key={key} className="py-3 font-mono font-black text-right px-3 whitespace-nowrap" style={{ color: meta?.color }}>
                                      {meta ? meta.formatter(val) : val}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Inspeção: Lançamentos e Despesas Ignorados nos Gráficos */}
      <Dialog open={showIgnoredModal} onOpenChange={setShowIgnoredModal}>
        <DialogContent className="max-w-2xl p-5 sm:p-6 bg-card border border-border/80 rounded-2xl shadow-2xl max-h-[85vh] flex flex-col">
          <DialogHeader className="space-y-1.5 pb-3 border-b border-border/50">
            <div className="flex items-center justify-between gap-3">
              <DialogTitle className="text-base sm:text-lg font-black text-foreground flex items-center gap-2">
                <div className="p-1.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  <EyeOff className="w-4 h-4" />
                </div>
                Lançamentos e Despesas Ignorados
              </DialogTitle>
              <button
                type="button"
                onClick={() => setShowIgnoredInCharts((prev) => !prev)}
                className={`px-2.5 py-1 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                  showIgnoredInCharts ? 'bg-amber-500 text-white border-amber-500' : 'bg-muted/40 border-border text-foreground hover:bg-muted'
                }`}
              >
                {showIgnoredInCharts ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showIgnoredInCharts ? 'Ocultar nos gráficos' : 'Mostrar nos gráficos'}</span>
              </button>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              Estes registros entram normalmente no seu saldo real, mas ficam ocultos das médias e gráficos até você ativar a exibição temporária ou restaurá-los.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-2.5 py-3">
            <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block">
                Ganhos Ignorados ({ignoredSummary.allIncomeItems.length})
              </span>
              <span className="text-sm sm:text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
                +{formatCurrency(ignoredSummary.allIncomeTotal)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-rose-500/5 border border-rose-500/20">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400 block">
                Despesas Ignoradas ({ignoredSummary.allExpenseItems.length})
              </span>
              <span className="text-sm sm:text-base font-black font-mono text-rose-600 dark:text-rose-400">
                -{formatCurrency(ignoredSummary.allExpenseTotal)}
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar space-y-2">
            {ignoredSummary.allItems.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                Nenhum lançamento ou despesa marcado como ignorado nos gráficos.
              </div>
            ) : (
              ignoredSummary.allItems.map((item: any) => {
                const isInPeriod = globalPeriod === 'all' || (item._ts >= currentStartTime && item._ts <= currentEndTime);
                const isInc = item.type === 'income';
                return (
                  <div
                    key={`${item.isReserveTx ? 'rt' : 'tx'}_${item.id}`}
                    className="p-3 rounded-xl border border-border/70 bg-muted/15 hover:bg-muted/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded border ${isInc ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25' : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25'}`}>
                          {item.category}
                        </span>
                        {item.isReserveTx && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-pink-500/10 text-pink-600 dark:text-pink-400 border border-pink-500/20">
                            Reserva: {item.reserveName}
                          </span>
                        )}
                        {isInPeriod && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                            No período
                          </span>
                        )}
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {format(parseLocalDate(item._dateStr || item.date), 'dd/MM/yyyy')}
                          {item._timeStr ? ` às ${item._timeStr}` : ''}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-foreground truncate">{item.description || 'Sem descrição'}</p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                      <span className={`text-sm font-black font-mono ${isInc ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {isInc ? '+' : '-'}{formatCurrency(item.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRestoreIgnoredItem(item)}
                        className="h-7 px-2.5 rounded-lg border border-border bg-card hover:bg-muted text-[11px] font-bold text-foreground inline-flex items-center gap-1 cursor-pointer"
                        title="Voltar a incluir permanentemente nos gráficos"
                      >
                        <Eye className="w-3 h-3 text-primary" />
                        <span>Restaurar</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
