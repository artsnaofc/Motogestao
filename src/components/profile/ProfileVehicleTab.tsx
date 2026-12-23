import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Bike, Car, ArrowUpRight, RotateCcw, Check } from 'lucide-react';
import { UserSettings } from '../../types';

interface ProfileVehicleTabProps {
  settings: UserSettings;
  setSettings: React.Dispatch<React.SetStateAction<UserSettings>>;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  activeVehicle: any;
  activeConsumption: number;
  costPer100Km: number;
  vehicles: any[];
  incomeCategories: string[];
  operationalCategories: string[];
  personalCategories: string[];
  vehicleCategories: string[];
  toggleVehicleCategory: (cat: string) => void;
  handleResetVehicleCategories: () => void;
  navigate: (path: string) => void;
}

const formatBRL = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const FUEL_PRESETS = [5.5, 5.99, 6.29, 6.59];

export function ProfileVehicleTab({
  settings,
  setSettings,
  handleChange,
  activeVehicle,
  activeConsumption,
  costPer100Km,
  vehicles,
  incomeCategories,
  operationalCategories,
  personalCategories,
  vehicleCategories,
  toggleVehicleCategory,
  handleResetVehicleCategories,
  navigate,
}: ProfileVehicleTabProps) {
  const allCategories = Array.from(
    new Set([...operationalCategories, ...incomeCategories, ...personalCategories])
  );
  const costPerKm = costPer100Km > 0 ? costPer100Km / 100 : 0;

  return (
    <section className="rounded-2xl border border-border/80 bg-card overflow-hidden divide-y divide-border/60">
      <div className="px-5 py-4 sm:px-6 flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-base font-semibold text-foreground">Veículo e combustível</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Defina o preço médio do combustível e qual veículo vem pré-selecionado nos lançamentos.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => navigate('/freight?tab=vehicles')}
          className="h-8 px-3 rounded-xl text-xs font-medium cursor-pointer shrink-0"
        >
          Gerenciar garagem
          <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
        </Button>
      </div>

      {/* Fuel reference & live cost calculation */}
      <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2.5">
          <label htmlFor="profile-fuel-price" className="text-xs font-medium text-foreground block">
            Preço de referência do combustível
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3 text-xs font-medium text-muted-foreground">R$</span>
            <Input
              id="profile-fuel-price"
              type="number"
              step="0.01"
              min="0"
              name="fuel_price"
              value={settings.fuel_price ?? ''}
              onChange={handleChange}
              className="h-10 pl-9 pr-14 rounded-xl bg-background border-border/80 font-mono tabular-nums font-medium"
            />
            <span className="absolute right-3 text-xs text-muted-foreground">/ litro</span>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {FUEL_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSettings((prev) => ({ ...prev, fuel_price: preset }))}
                className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                  Math.abs(Number(settings.fuel_price) - preset) < 0.005
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background text-muted-foreground border-border/70 hover:text-foreground hover:bg-muted/50'
                }`}
              >
                {formatBRL(preset)}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-medium text-muted-foreground block">
            Estimativa com o consumo atual
          </span>
          <div className="grid grid-cols-3 gap-3 pt-1">
            <div>
              <span className="text-[11px] text-muted-foreground block">Consumo</span>
              <span className="text-base font-bold text-foreground tabular-nums">
                {activeConsumption > 0
                  ? `${activeConsumption.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}`
                  : '—'}
              </span>
              <span className="text-[11px] text-muted-foreground ml-1">km/L</span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">Por km</span>
              <span className="text-base font-bold text-foreground tabular-nums">
                {costPerKm > 0 ? formatBRL(costPerKm) : '—'}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">A cada 100 km</span>
              <span className="text-base font-bold text-foreground tabular-nums">
                {costPer100Km > 0 ? formatBRL(costPer100Km) : '—'}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground pt-1">
            {activeVehicle
              ? `Usando consumo de ${activeVehicle.nickname || `${activeVehicle.brand} ${activeVehicle.model}`}.`
              : 'O consumo médio é editado individualmente na Garagem.'}
          </p>
        </div>
      </div>

      {/* Default vehicle selector */}
      <div className="p-5 sm:p-6 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Veículo padrão</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Selecionado automaticamente ao criar um novo lançamento vinculado a veículo.
          </p>
        </div>

        <div className="rounded-xl border border-border/70 divide-y divide-border/50 overflow-hidden bg-background/40">
          <button
            type="button"
            onClick={() => setSettings((prev) => ({ ...prev, active_vehicle_id: '' }))}
            className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
              !settings.active_vehicle_id ? 'bg-primary/5' : 'hover:bg-muted/30'
            }`}
          >
            <div className="min-w-0">
              <div className="text-sm font-medium text-foreground">Sem veículo padrão</div>
              <div className="text-xs text-muted-foreground">
                Escolher manualmente em cada lançamento
              </div>
            </div>
            <div
              className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 ${
                !settings.active_vehicle_id
                  ? 'bg-primary border-primary text-primary-foreground'
                  : 'border-border'
              }`}
            >
              {!settings.active_vehicle_id && <Check className="w-3 h-3" />}
            </div>
          </button>

          {vehicles.map((v) => {
            const isSelected = settings.active_vehicle_id === v.id;
            const label = v.nickname || `${v.brand} ${v.model}`;
            const rawText = `${v.nickname || ''} ${v.brand || ''} ${v.model || ''}`.toLowerCase();
            const isCar =
              rawText.includes('carro') ||
              rawText.includes('fiorino') ||
              rawText.includes('strada') ||
              rawText.includes('saveiro') ||
              rawText.includes('uno') ||
              rawText.includes('gol') ||
              rawText.includes('onix') ||
              rawText.includes('hb20') ||
              rawText.includes('van');
            const VIcon = isCar ? Car : Bike;
            const vConsumption = Number(v.avg_km_per_liter) || 0;

            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setSettings((prev) => ({ ...prev, active_vehicle_id: v.id }))}
                className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                  isSelected ? 'bg-primary/5' : 'hover:bg-muted/30'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-primary/10 text-primary' : 'bg-muted/70 text-muted-foreground'
                    }`}
                  >
                    <VIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">{label}</div>
                    <div className="text-xs text-muted-foreground tabular-nums truncate">
                      {[
                        v.plate || null,
                        vConsumption > 0
                          ? `${vConsumption.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km/L`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Sem detalhes adicionais'}
                    </div>
                  </div>
                </div>

                <div
                  className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-primary border-primary text-primary-foreground'
                      : 'border-border'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3" />}
                </div>
              </button>
            );
          })}

          {vehicles.length === 0 && (
            <div className="px-4 py-3 text-xs text-muted-foreground">
              Nenhum veículo cadastrado ainda. Adicione um na Garagem para acompanhar custos e manutenção.
            </div>
          )}
        </div>
      </div>

      {/* Categories linked to vehicles */}
      <div className="p-5 sm:p-6 space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Categorias vinculadas a veículo</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Define em quais categorias o seletor de veículo aparece ao registrar um lançamento.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleResetVehicleCategories}
            className="h-8 px-2.5 rounded-lg text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            Restaurar padrão
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {allCategories.map((cat) => {
            const active = vehicleCategories.includes(cat);
            return (
              <button
                key={`veh-cat-${cat}`}
                type="button"
                onClick={() => toggleVehicleCategory(cat)}
                className={`h-8 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background text-muted-foreground border-border/70 hover:text-foreground hover:bg-muted/50'
                }`}
              >
                {active && <Check className="w-3 h-3" />}
                {cat}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
