import React from 'react';
import {
  Calculator,
  Save,
  Coins,
  Building2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { NumericInput } from './NumericInput';
import { CvmDocumentButton } from '../../CvmDocumentButton';

interface AnalyticsPrecoTetoTabProps {
  selectedTicker: string;
  setSelectedTicker: (ticker: string) => void;
  assetType: string;
  setAssetType: (type: 'Ação' | 'FII' | string) => void;
  calcCurrentPrice: number;
  setCalcCurrentPrice: (price: number) => void;
  bazinDPA: number;
  setBazinDPA: (dpa: number) => void;
  bazinTargetYield: number;
  setBazinTargetYield: (yieldVal: number) => void;
  grahamLPA: number;
  setGrahamLPA: (lpa: number) => void;
  grahamVPA: number;
  setGrahamVPA: (vpa: number) => void;
  gordonD1: number;
  setGordonD1: (d1: number) => void;
  gordonRequiredReturn: number;
  setGordonRequiredReturn: (ret: number) => void;
  gordonGrowthRate: number;
  setGordonGrowthRate: (growth: number) => void;
  plTarget: number;
  setPlTarget: (pl: number) => void;
  pvpTarget: number;
  setPvpTarget: (pvp: number) => void;
  showEquityMethodsForFii: boolean;
  setShowEquityMethodsForFii: (show: boolean) => void;
  isTargetSaved: boolean;
  hasUnsavedChanges: boolean;
  isSavingValuation: boolean;
  handleSaveValuation: () => Promise<void>;
  valuationResults: any;
  savedValuations: Record<string, any>;
  deleteValuationTarget: (ticker: string) => Promise<void>;
  quotes: Record<string, number>;
  activePositions: any[];
  formatCurrency: (val: number) => string;
  formatPercent: (val: number) => string;
  onOpenEditMetadata?: (ticker: string) => void;
}

export function AnalyticsPrecoTetoTab({
  selectedTicker,
  setSelectedTicker,
  assetType,
  setAssetType,
  calcCurrentPrice,
  setCalcCurrentPrice,
  bazinDPA,
  setBazinDPA,
  bazinTargetYield,
  setBazinTargetYield,
  grahamLPA,
  setGrahamLPA,
  grahamVPA,
  setGrahamVPA,
  gordonD1,
  setGordonD1,
  gordonRequiredReturn,
  setGordonRequiredReturn,
  gordonGrowthRate,
  setGordonGrowthRate,
  plTarget,
  setPlTarget,
  pvpTarget,
  setPvpTarget,
  showEquityMethodsForFii,
  setShowEquityMethodsForFii,
  isTargetSaved,
  hasUnsavedChanges,
  isSavingValuation,
  handleSaveValuation,
  valuationResults,
  savedValuations,
  deleteValuationTarget,
  quotes,
  activePositions,
  formatCurrency,
  formatPercent,
}: AnalyticsPrecoTetoTabProps) {
  const renderValuationBadge = (ceiling: number) => {
    if (calcCurrentPrice <= 0 || ceiling <= 0) return null;
    const isUnder = calcCurrentPrice <= ceiling;
    return (
      <span
        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${
          isUnder
            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
            : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
        }`}
      >
        {isUnder ? '✓ Abaixo do Teto' : '✕ Acima do Teto'}
      </span>
    );
  };

  return (
    <div className="space-y-4 w-full min-w-0">
      {/* TOP COMPACT CONTROL TOOLBAR */}
      <div className="p-3.5 sm:p-4 rounded-2xl border border-primary/20 bg-card shadow-xs space-y-3 min-w-0 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2.5 border-b border-border/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
              <Calculator className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-black tracking-tight text-foreground">
                  Calculadora de Preço Teto & Valuation
                </h3>

                {isTargetSaved ? (
                  hasUnsavedChanges ? (
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center gap-1 animate-pulse"
                      title="Existe valuation salvo para este ativo, mas você fez alterações não salvas"
                    >
                      <Clock className="w-3 h-3 text-amber-500" />
                      Alterações Pendentes
                    </span>
                  ) : (
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1"
                      title="Os dados exibidos correspondem exatamente ao valuation salvo no banco/cache"
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      Valuation Salvo
                    </span>
                  )
                ) : (
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-muted text-muted-foreground border border-border/60 flex items-center gap-1"
                    title="Nenhum valuation salvo ainda para este ticker"
                  >
                    <AlertCircle className="w-3 h-3 text-muted-foreground" />
                    Não Salvo
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Calcule o preço justo de entrada. Salve parâmetros personalizados para cada ativo.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto shrink-0">
            <CvmDocumentButton ticker={selectedTicker} variant="badge" />
            <button
              onClick={handleSaveValuation}
              disabled={isSavingValuation}
              className={`px-3.5 py-2 sm:py-1.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-50 cursor-pointer flex-1 sm:flex-none whitespace-nowrap ${
                hasUnsavedChanges
                  ? 'bg-amber-500 text-white hover:bg-amber-600'
                  : 'bg-primary text-primary-foreground hover:bg-primary/90'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              {isSavingValuation
                ? 'Salvando...'
                : hasUnsavedChanges
                ? 'Salvar Alterações'
                : 'Salvar Valuation'}
            </button>
          </div>
        </div>

        {/* COMPACT INPUTS ROW */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs w-full min-w-0">
          <div className="flex items-center gap-2 flex-wrap w-full min-w-0">
            {/* Ticker Input */}
            <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-xl border border-border min-w-0">
              <span className="text-[10px] font-bold text-muted-foreground uppercase px-1">
                Ticker:
              </span>
              <input
                type="text"
                value={selectedTicker}
                onChange={(e) => setSelectedTicker(e.target.value.toUpperCase())}
                placeholder="PETR4"
                className="w-20 font-black text-xs px-2 py-0.5 rounded-lg border border-border bg-card text-foreground text-center uppercase focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            {/* Asset Type Selector */}
            <div className="flex p-0.5 bg-muted/40 rounded-xl border border-border text-xs">
              <button
                type="button"
                onClick={() => setAssetType('Ação')}
                className={`px-2 py-1 sm:py-0.5 rounded-lg font-bold transition-all flex items-center gap-1 text-[11px] cursor-pointer ${
                  assetType === 'Ação'
                    ? 'bg-card text-foreground shadow-2xs'
                    : 'text-muted-foreground'
                }`}
              >
                <Coins className="w-3 h-3 text-blue-500" /> Ação
              </button>
              <button
                type="button"
                onClick={() => setAssetType('FII')}
                className={`px-2 py-1 sm:py-0.5 rounded-lg font-bold transition-all flex items-center gap-1 text-[11px] cursor-pointer ${
                  assetType === 'FII'
                    ? 'bg-card text-foreground shadow-2xs'
                    : 'text-muted-foreground'
                }`}
              >
                <Building2 className="w-3 h-3 text-emerald-500" /> FII
              </button>
            </div>

            {/* Cotação Atual */}
            <div className="flex items-center flex-wrap gap-1 bg-muted/40 p-1 rounded-xl border border-border min-w-0">
              <span className="text-[10px] font-bold text-muted-foreground uppercase px-1">
                Cotação:
              </span>
              <div className="w-24">
                <NumericInput
                  value={calcCurrentPrice}
                  onChange={setCalcCurrentPrice}
                  prefix="R$"
                  className="w-full pr-1.5 py-0.5 text-xs font-black font-mono tabular-nums rounded-lg border border-border bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary text-right"
                />
              </div>
              {(() => {
                const tk = selectedTicker.toUpperCase().trim();
                const liveQ =
                  quotes[tk] || activePositions.find((p) => p.ticker === tk)?.currentPrice;
                if (liveQ && liveQ > 0) {
                  return (
                    <button
                      type="button"
                      onClick={() => setCalcCurrentPrice(liveQ)}
                      className="text-[10px] text-primary font-bold hover:underline px-1 cursor-pointer whitespace-nowrap"
                      title="Usar Cotação Atual ao Vivo"
                    >
                      Usar R$ {liveQ.toFixed(2)}
                    </button>
                  );
                }
                return null;
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* VALUATION METHODS CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
        {/* METHOD 1: BAZIN */}
        <div className="p-3.5 sm:p-4 rounded-2xl border border-border bg-card shadow-xs space-y-3 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-border/40">
            <div className="flex items-center gap-1.5">
              <h4 className="text-xs font-bold text-foreground">1. Método de Bazin</h4>
              <span className="px-1.5 py-0.2 rounded text-[8px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Dividendos
              </span>
            </div>
            {renderValuationBadge(valuationResults.bazinCeiling)}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground block mb-0.5">
                DPA (Proventos 12M R$):
              </label>
              <NumericInput
                value={bazinDPA}
                onChange={setBazinDPA}
                className="w-full px-2.5 py-1 rounded-lg border border-border bg-muted/30 font-bold text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground block mb-0.5">
                Yield Mínimo Desejado (%):
              </label>
              <NumericInput
                value={bazinTargetYield}
                onChange={setBazinTargetYield}
                suffix="%"
                className="w-full px-2.5 py-1 rounded-lg border border-border bg-muted/30 font-bold text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-muted/30 border border-border/50 flex items-center justify-between">
            <div>
              <span className="text-[9px] font-bold text-muted-foreground uppercase">
                Preço Teto Bazin:
              </span>
              <p className="text-base font-black text-emerald-600 dark:text-emerald-400">
                {formatCurrency(valuationResults.bazinCeiling)}
              </p>
            </div>
            <div className="text-right">
              <span className="text-[9px] font-bold text-muted-foreground uppercase">Margem:</span>
              <p
                className={`text-sm font-black ${
                  valuationResults.bazinMargin >= 0 ? 'text-emerald-500' : 'text-rose-500'
                }`}
              >
                {formatPercent(valuationResults.bazinMargin)}
              </p>
            </div>
          </div>
        </div>

        {/* METHOD 2: GRAHAM (AÇÃO) OR P/VP (FII) */}
        {assetType === 'FII' ? (
          <div className="p-3.5 sm:p-4 rounded-2xl border border-border bg-card shadow-xs space-y-3 min-w-0 overflow-hidden">
            <div className="flex items-center justify-between pb-2 border-b border-border/40">
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-bold text-foreground">2. Preço Teto por P/VP (FIIs)</h4>
                <span className="px-1.5 py-0.2 rounded text-[8px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  Patrimonial
                </span>
              </div>
              {renderValuationBadge(valuationResults.pvpCeiling)}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground block mb-0.5">
                  VP / Cota (Valor Patrimonial):
                </label>
                <NumericInput
                  value={grahamVPA}
                  onChange={setGrahamVPA}
                  className="w-full px-2.5 py-1 rounded-lg border border-border bg-muted/30 font-bold text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground block mb-0.5">
                  P/VP Alvo (Ex: 1,00):
                </label>
                <NumericInput
                  value={pvpTarget}
                  onChange={setPvpTarget}
                  className="w-full px-2.5 py-1 rounded-lg border border-border bg-muted/30 font-bold text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-muted/30 border border-border/50 flex items-center justify-between">
              <div>
                <span className="text-[9px] font-bold text-muted-foreground uppercase">
                  Preço Teto P/VP:
                </span>
                <p className="text-base font-black text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(valuationResults.pvpCeiling)}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[9px] font-bold text-muted-foreground uppercase">
                  Margem:
                </span>
                <p
                  className={`text-sm font-black ${
                    valuationResults.pvpMargin >= 0 ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {formatPercent(valuationResults.pvpMargin)}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3.5 sm:p-4 rounded-2xl border border-border bg-card shadow-xs space-y-3 min-w-0 overflow-hidden">
            <div className="flex items-center justify-between pb-2 border-b border-border/40">
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-bold text-foreground">2. Fórmula de Graham</h4>
                <span className="px-1.5 py-0.2 rounded text-[8px] font-bold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                  Valor
                </span>
              </div>
              {renderValuationBadge(valuationResults.grahamCeiling)}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground block mb-0.5">
                  LPA (Lucro/Ação R$):
                </label>
                <NumericInput
                  value={grahamLPA}
                  onChange={setGrahamLPA}
                  className="w-full px-2.5 py-1 rounded-lg border border-border bg-muted/30 font-bold text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-muted-foreground block mb-0.5">
                  VPA (Patrimônio/Ação):
                </label>
                <NumericInput
                  value={grahamVPA}
                  onChange={setGrahamVPA}
                  className="w-full px-2.5 py-1 rounded-lg border border-border bg-muted/30 font-bold text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-muted/30 border border-border/50 flex items-center justify-between">
              <div>
                <span className="text-[9px] font-bold text-muted-foreground uppercase">
                  Preço Justo Graham:
                </span>
                <p className="text-base font-black text-sky-600 dark:text-sky-400">
                  {formatCurrency(valuationResults.grahamCeiling)}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[9px] font-bold text-muted-foreground uppercase">
                  Margem:
                </span>
                <p
                  className={`text-sm font-black ${
                    valuationResults.grahamMargin >= 0 ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {formatPercent(valuationResults.grahamMargin)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* METHOD 3: GORDON */}
        <div className="p-3.5 sm:p-4 rounded-2xl border border-border bg-card shadow-xs space-y-3 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-border/40">
            <div className="flex items-center gap-1.5">
              <h4 className="text-xs font-bold text-foreground">3. Modelo de Gordon</h4>
              <span className="px-1.5 py-0.2 rounded text-[8px] font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                Crescimento
              </span>
            </div>
            {renderValuationBadge(valuationResults.gordonCeiling)}
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-xs">
            <div>
              <label className="text-[9px] font-semibold text-muted-foreground block mb-0.5">
                D1 (Div. R$):
              </label>
              <NumericInput
                value={gordonD1}
                onChange={setGordonD1}
                className="w-full px-2 py-1 rounded-lg border border-border bg-muted/30 font-bold text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div>
              <label className="text-[9px] font-semibold text-muted-foreground block mb-0.5">
                k (Retorno %):
              </label>
              <NumericInput
                value={gordonRequiredReturn}
                onChange={setGordonRequiredReturn}
                className="w-full px-2 py-1 rounded-lg border border-border bg-muted/30 font-bold text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div>
              <label className="text-[9px] font-semibold text-muted-foreground block mb-0.5">
                g (Cresc. %):
              </label>
              <NumericInput
                value={gordonGrowthRate}
                onChange={setGordonGrowthRate}
                className="w-full px-2 py-1 rounded-lg border border-border bg-muted/30 font-bold text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-muted/30 border border-border/50 flex items-center justify-between">
            <div>
              <span className="text-[9px] font-bold text-muted-foreground uppercase">
                Preço Teto Gordon:
              </span>
              <p className="text-base font-black text-purple-600 dark:text-purple-400">
                {formatCurrency(valuationResults.gordonCeiling)}
              </p>
            </div>
            <div className="text-right">
              <span className="text-[9px] font-bold text-muted-foreground uppercase">
                Margem:
              </span>
              <p
                className={`text-sm font-black ${
                  valuationResults.gordonMargin >= 0 ? 'text-emerald-500' : 'text-rose-500'
                }`}
              >
                {formatPercent(valuationResults.gordonMargin)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* SAVED VALUATIONS LIST TABLE */}
      {Object.keys(savedValuations).length > 0 && (
        <div className="p-3.5 sm:p-4 rounded-2xl border border-border/60 bg-card shadow-xs space-y-3 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              Valuations Salvos ({Object.keys(savedValuations).length})
            </span>
          </div>

          <div className="w-full max-w-full overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap tabular-nums">
              <thead className="bg-muted/40 text-muted-foreground font-bold border-b border-border/40 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-3 py-2">Ticker</th>
                  <th className="px-3 py-2">Tipo</th>
                  <th className="px-3 py-2 text-right">Teto Bazin</th>
                  <th className="px-3 py-2 text-right">Teto Graham/PVP</th>
                  <th className="px-3 py-2 text-right">Teto Gordon</th>
                  <th className="px-3 py-2 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {Object.entries(savedValuations).map(([tk, val]: [string, any]) => {
                  const isCurrent = tk === selectedTicker;
                  return (
                    <tr
                      key={tk}
                      className={`hover:bg-muted/20 transition-colors cursor-pointer ${
                        isCurrent ? 'bg-primary/5 font-bold' : ''
                      }`}
                      onClick={() => setSelectedTicker(tk)}
                    >
                      <td className="px-3 py-2.5 font-black text-foreground">{tk}</td>
                      <td className="px-3 py-2.5">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-bold">
                          {val.asset_type || 'Ação'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-emerald-600 dark:text-emerald-400">
                        {val.bazin_ceiling ? formatCurrency(val.bazin_ceiling) : '-'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-sky-600 dark:text-sky-400">
                        {val.graham_ceiling
                          ? formatCurrency(val.graham_ceiling)
                          : val.pvp_ceiling
                          ? formatCurrency(val.pvp_ceiling)
                          : '-'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-purple-600 dark:text-purple-400">
                        {val.gordon_ceiling ? formatCurrency(val.gordon_ceiling) : '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteValuationTarget(tk);
                          }}
                          className="p-1 rounded text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          title="Excluir Valuation Salvo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
  );
}
