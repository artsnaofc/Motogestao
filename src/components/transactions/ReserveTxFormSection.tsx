import { PiggyBank } from 'lucide-react';
import { CurrencyInput } from '../CurrencyInput';
import { VehicleSelect } from '../VehicleSelect';
import { globalIconMap, getCategoryIcon } from './transactionFormUtils';
import type { Reserve, Vehicle } from '../../types';

interface ReserveTxFormSectionProps {
  rtType: 'aporte' | 'utilizacao';
  onChangeRtType: (type: 'aporte' | 'utilizacao') => void;
  reserves: Reserve[];
  reserveId: string;
  onChangeReserveId: (id: string) => void;
  amount: string;
  onChangeAmount: (val: string) => void;
  vehicles: Vehicle[];
  isCurrentCategoryVehicleRelated: boolean;
  effectiveSelectedVehicleValue: string;
  onChangeVehicleId: (val: string) => void;
  expenseCategories: string[];
  rtCategory: string;
  onChangeRtCategory: (cat: string) => void;
  categoryIcons?: Record<string, string> | null;
  formatCurrency: (val: number) => string;
}

export function ReserveTxFormSection({
  rtType,
  onChangeRtType,
  reserves,
  reserveId,
  onChangeReserveId,
  amount,
  onChangeAmount,
  vehicles,
  isCurrentCategoryVehicleRelated,
  effectiveSelectedVehicleValue,
  onChangeVehicleId,
  expenseCategories,
  rtCategory,
  onChangeRtCategory,
  categoryIcons,
  formatCurrency,
}: ReserveTxFormSectionProps) {
  const selectedReserve = reserves.find(r => r.id === reserveId);

  return (
    <>
      <div className="space-y-3 p-4 bg-pink-500/[0.02] border border-pink-500/10 rounded-xl">
        <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
          Tipo de Movimentação
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onChangeRtType('aporte')}
            className={`py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              rtType === 'aporte'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500 shadow-xs'
                : 'bg-card border-border text-muted-foreground hover:bg-muted/20'
            }`}
          >
            Aporte (Adicionar)
          </button>
          <button
            type="button"
            onClick={() => onChangeRtType('utilizacao')}
            className={`py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              rtType === 'utilizacao'
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-500 shadow-xs'
                : 'bg-card border-border text-muted-foreground hover:bg-muted/20'
            }`}
          >
            Utilização (Resgatar)
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
          Reserva Alvo
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {reserves.map(r => {
            const isSelected = reserveId === r.id;
            const Icon = globalIconMap[r.icon] || PiggyBank;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => onChangeReserveId(r.id)}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all duration-200 cursor-pointer gap-2 ${
                  isSelected
                    ? 'bg-primary/10 border-primary text-primary shadow-sm scale-[1.02]'
                    : 'bg-card border-border text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                }`}
              >
                <div
                  className="p-2 rounded-lg flex items-center justify-center text-white"
                  style={{ backgroundColor: isSelected ? r.color : `${r.color}99` }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="text-center">
                  <span className="block text-[10px] font-bold line-clamp-1">{r.name}</span>
                  <span className="block text-[9px] font-semibold opacity-75 mt-0.5">
                    {formatCurrency(r.saldo_atual || 0)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
        {!reserveId && (
          <p className="text-[10px] text-rose-500 font-semibold px-1">
            Por favor, selecione uma reserva para continuar.
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
          Valor do Lançamento
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground/75 font-bold text-sm">
            R$
          </div>
          <CurrencyInput
            placeholder="0,00"
            className="pl-9 h-11 rounded-xl font-bold border-border"
            value={amount}
            onChange={onChangeAmount}
            required
          />
        </div>
      </div>

      {vehicles && vehicles.length > 0 && rtType === 'utilizacao' && isCurrentCategoryVehicleRelated && (
        <div className="space-y-1.5 pt-1 animate-fade-in">
          <VehicleSelect
            value={effectiveSelectedVehicleValue}
            onChange={(val) => onChangeVehicleId(val === '' ? '__none__' : val)}
            label="Veículo / Moto Vinculada"
            showAddOption={true}
          />
        </div>
      )}

      {rtType === 'utilizacao' && (!reserveId || selectedReserve?.require_category_on_use !== false) && (
        <div className="space-y-3 animate-fade-in">
          <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
            Categoria de Saída Secundária
          </label>
          <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 gap-2">
            {expenseCategories.map(cat => {
              const Icon = getCategoryIcon(cat, categoryIcons, false);
              const isSelected = rtCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onChangeRtCategory(cat)}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all duration-200 cursor-pointer gap-2 ${
                    isSelected
                      ? 'bg-primary/10 border-primary text-primary shadow-sm scale-[1.02]'
                      : 'bg-card border-border text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                  }`}
                >
                  <div className={`p-2 rounded-lg ${isSelected ? 'bg-primary/20' : 'bg-muted/50'}`}>
                    <Icon className="w-5 h-5 md:w-6 md:h-6" />
                  </div>
                  <span className="text-[10px] font-bold text-center line-clamp-1">{cat}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
