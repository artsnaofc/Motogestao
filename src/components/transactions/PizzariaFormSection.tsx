import { Input } from '@/components/ui/input';
import { VehicleSelect } from '../VehicleSelect';
import type { Vehicle } from '../../types';

interface PizzariaFormSectionProps {
  deliveries: string;
  onChangeDeliveries: (val: string) => void;
  outOfNeighborhood: string;
  onChangeOutOfNeighborhood: (val: string) => void;
  estimatedTotal: number;
  vehicles: Vehicle[];
  effectiveSelectedVehicleValue: string;
  onChangeVehicleId: (val: string) => void;
}

export function PizzariaFormSection({
  deliveries,
  onChangeDeliveries,
  outOfNeighborhood,
  onChangeOutOfNeighborhood,
  estimatedTotal,
  vehicles,
  effectiveSelectedVehicleValue,
  onChangeVehicleId,
}: PizzariaFormSectionProps) {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-5 bg-indigo-500/[0.02] border border-indigo-500/15 rounded-xl">
        <div className="space-y-3">
          <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90 flex items-end">
            Qtd. Entregas (Bairro)
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeDeliveries(String(Math.max(0, (Number(deliveries) || 0) - 1)))}
              className="h-12 w-12 shrink-0 rounded-xl bg-background text-foreground flex items-center justify-center border border-border shadow-sm hover:bg-muted transition-colors font-black text-xl cursor-pointer"
            >
              -
            </button>
            <Input
              type="number"
              placeholder="0"
              className="h-12 rounded-xl font-black text-lg text-center border-border shadow-sm min-w-0 w-full"
              value={deliveries}
              onChange={(e) => onChangeDeliveries(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => onChangeDeliveries(String((Number(deliveries) || 0) + 1))}
              className="h-12 w-12 shrink-0 rounded-xl bg-indigo-500 text-white flex items-center justify-center shadow-md hover:bg-indigo-600 transition-colors font-black text-xl cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
        <div className="space-y-3">
          <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90 flex items-end">
            Qtd. Fora de Área
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeOutOfNeighborhood(String(Math.max(0, (Number(outOfNeighborhood) || 0) - 1)))}
              className="h-12 w-12 shrink-0 rounded-xl bg-background text-foreground flex items-center justify-center border border-border shadow-sm hover:bg-muted transition-colors font-black text-xl cursor-pointer"
            >
              -
            </button>
            <Input
              type="number"
              placeholder="0"
              className="h-12 rounded-xl font-black text-lg text-center border-border shadow-sm min-w-0 w-full"
              value={outOfNeighborhood}
              onChange={(e) => onChangeOutOfNeighborhood(e.target.value)}
            />
            <button
              type="button"
              onClick={() => onChangeOutOfNeighborhood(String((Number(outOfNeighborhood) || 0) + 1))}
              className="h-12 w-12 shrink-0 rounded-xl bg-indigo-500 text-white flex items-center justify-center shadow-md hover:bg-indigo-600 transition-colors font-black text-xl cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className="p-4 bg-indigo-500/10 border border-indigo-500/15 rounded-xl flex justify-between items-center mt-2 shadow-xs">
        <div className="flex items-center gap-2">
          <div className="p-1 px-2 bg-indigo-500/20 rounded text-[9px] uppercase font-black text-indigo-500 tracking-wider">
            Acordo
          </div>
          <span className="text-xs sm:text-sm font-bold text-foreground leading-tight">
            Total Estimado de Ganho:
          </span>
        </div>
        <span className="text-xl sm:text-2xl font-black text-indigo-500 font-mono shrink-0">
          R$ {estimatedTotal.toFixed(2)}
        </span>
      </div>

      {vehicles && vehicles.length > 0 && (
        <div className="space-y-1.5 mt-2 animate-fade-in">
          <VehicleSelect
            value={effectiveSelectedVehicleValue}
            onChange={(val) => onChangeVehicleId(val === '' ? '__none__' : val)}
            label="Veículo / Moto Utilizada"
            showAddOption={true}
          />
        </div>
      )}
    </>
  );
}
