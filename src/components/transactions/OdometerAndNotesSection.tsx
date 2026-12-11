import { EyeOff, Fuel } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface OdometerAndNotesSectionProps {
  requiresKm: boolean;
  startKm: string;
  onChangeStartKm: (val: string) => void;
  endKm: string;
  onChangeEndKm: (val: string) => void;
  estimatedFuelCost: number;
  description: string;
  onChangeDescription: (val: string) => void;
  showIgnoreInCharts: boolean;
  ignoreInCharts: boolean;
  onChangeIgnoreInCharts: (val: boolean) => void;
}

export function OdometerAndNotesSection({
  requiresKm,
  startKm,
  onChangeStartKm,
  endKm,
  onChangeEndKm,
  estimatedFuelCost,
  description,
  onChangeDescription,
  showIgnoreInCharts,
  ignoreInCharts,
  onChangeIgnoreInCharts,
}: OdometerAndNotesSectionProps) {
  return (
    <>
      {requiresKm && (
        <div className="space-y-4 pt-2">
          <hr className="border-border/60" />
          <div className="grid grid-cols-2 gap-4 bg-muted/10 p-4 border border-border/80 rounded-xl relative overflow-hidden">
            <div className="space-y-2">
              <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90 h-8 flex items-end">
                KM Registrado Inicial
              </label>
              <Input
                type="number"
                placeholder="Ex: 15300"
                className="h-11 rounded-xl font-semibold border-border bg-card"
                value={startKm}
                onChange={(e) => onChangeStartKm(e.target.value)}
                required={requiresKm}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90 h-8 flex items-end">
                KM Registrado Final
              </label>
              <Input
                type="number"
                placeholder="Ex: 15450"
                className="h-11 rounded-xl font-semibold border-border bg-card"
                value={endKm}
                onChange={(e) => onChangeEndKm(e.target.value)}
                required={requiresKm}
              />
            </div>

            {Number(startKm) >= 0 && Number(endKm) > Number(startKm) && (
              <div className="col-span-2 flex items-center gap-2 text-xs text-amber-600 bg-amber-500/10 border border-amber-500/15 p-3 rounded-lg font-semibold mt-2 shadow-xs">
                <Fuel className="w-4 h-4 shrink-0 text-amber-500 animate-pulse" />
                <span className="leading-tight">
                  Gasto Estimado:{' '}
                  <strong className="font-extrabold text-amber-700">
                    R$ {estimatedFuelCost.toFixed(2)}
                  </strong>{' '}
                  ({Number(endKm) - Number(startKm)} km percorridos)
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
          Descrição / Observações
        </label>
        <Input
          type="text"
          placeholder="Ex: Frete pra região X, pneu furou..."
          className="h-11 rounded-xl border-border"
          value={description}
          onChange={(e) => onChangeDescription(e.target.value)}
        />
      </div>

      {showIgnoreInCharts && (
        <label className="flex items-start gap-3 p-3.5 rounded-xl border border-border/80 bg-muted/20 hover:bg-muted/35 transition-colors cursor-pointer select-none">
          <input
            type="checkbox"
            checked={ignoreInCharts}
            onChange={(e) => onChangeIgnoreInCharts(e.target.checked)}
            className="h-4 w-4 mt-0.5 rounded border-border text-primary focus:ring-primary cursor-pointer accent-primary"
          />
          <div className="flex-1 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs font-extrabold text-foreground">
                Ignorar nos gráficos e médias
              </span>
            </div>
            <p className="text-[10.5px] text-muted-foreground leading-snug">
              Útil para venda/compra de veículo ou ganhos e despesas atípicas: o valor entra normalmente no
              seu balanço e caixa, mas é desconsiderado dos gráficos e indicadores.
            </p>
          </div>
        </label>
      )}
    </>
  );
}
