import React, { useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { UserSettings } from '../../types';
import { calcPizzariaEarningsTotal } from '../transactions/transactionFormUtils';

interface ProfilePizzariaTabProps {
  settings: UserSettings;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const formatBRL = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function ProfilePizzariaTab({ settings, handleChange }: ProfilePizzariaTabProps) {
  const [simDeliveries, setSimDeliveries] = useState(12);
  const [simOutOfNeighborhood, setSimOutOfNeighborhood] = useState(2);

  const baseLimit = Number(settings.pizzaria_base_deliveries) || 0;
  const baseRate = Number(settings.pizzaria_base_rate) || 0;
  const dailyAboveBase = Number(settings.pizzaria_daily_rate_above_base) || 0;
  const perDeliveryRate = Number(settings.pizzaria_delivery_rate) || 0;
  const outRate = Number(settings.pizzaria_out_of_neighborhood_rate) || 0;

  const simTotal = useMemo(
    () => calcPizzariaEarningsTotal(simDeliveries, simOutOfNeighborhood, settings),
    [simDeliveries, simOutOfNeighborhood, settings]
  );

  const isAboveBase = simDeliveries > baseLimit;
  const deliveriesSubtotal = isAboveBase ? simDeliveries * perDeliveryRate : 0;
  const outSubtotal = simOutOfNeighborhood * outRate;

  return (
    <section className="rounded-2xl border border-border/80 bg-card overflow-hidden divide-y divide-border/60">
      <div className="px-5 py-4 sm:px-6">
        <h2 className="text-base font-semibold text-foreground">Acerto de pizzaria</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Configure as regras usadas para calcular automaticamente o ganho do dia nos lançamentos da Pizzaria.
        </p>
      </div>

      {/* Rate parameters */}
      <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="pz-base-del" className="text-xs font-medium text-foreground block">
            Limite de entregas da diária base
          </label>
          <div className="relative flex items-center">
            <Input
              id="pz-base-del"
              type="number"
              min="0"
              name="pizzaria_base_deliveries"
              value={settings.pizzaria_base_deliveries ?? ''}
              onChange={handleChange}
              className="h-10 pr-20 rounded-xl bg-background border-border/80 font-mono tabular-nums font-medium"
            />
            <span className="absolute right-3 text-xs text-muted-foreground">entregas</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Até esse número, aplica apenas o valor fixo da diária base.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="pz-base-rate" className="text-xs font-medium text-foreground block">
            Valor da diária base
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3 text-xs font-medium text-muted-foreground">R$</span>
            <Input
              id="pz-base-rate"
              type="number"
              step="0.01"
              min="0"
              name="pizzaria_base_rate"
              value={settings.pizzaria_base_rate ?? ''}
              onChange={handleChange}
              className="h-10 pl-9 rounded-xl bg-background border-border/80 font-mono tabular-nums font-medium"
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Valor fixo garantido até o limite de entregas da base.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="pz-daily-above" className="text-xs font-medium text-foreground block">
            Diária fixa acima da base
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3 text-xs font-medium text-muted-foreground">R$</span>
            <Input
              id="pz-daily-above"
              type="number"
              step="0.01"
              min="0"
              name="pizzaria_daily_rate_above_base"
              value={settings.pizzaria_daily_rate_above_base ?? ''}
              onChange={handleChange}
              className="h-10 pl-9 rounded-xl bg-background border-border/80 font-mono tabular-nums font-medium"
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Fixo somado ao valor de todas as entregas quando passa da base.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="pz-del-rate" className="text-xs font-medium text-foreground block">
            Valor por entrega (acima da base)
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3 text-xs font-medium text-muted-foreground">R$</span>
            <Input
              id="pz-del-rate"
              type="number"
              step="0.01"
              min="0"
              name="pizzaria_delivery_rate"
              value={settings.pizzaria_delivery_rate ?? ''}
              onChange={handleChange}
              className="h-10 pl-9 rounded-xl bg-background border-border/80 font-mono tabular-nums font-medium"
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Multiplicado pelo total de entregas feitas no turno.
          </p>
        </div>

        <div className="space-y-1.5 md:max-w-sm">
          <label htmlFor="pz-out-rate" className="text-xs font-medium text-foreground block">
            Adicional fora do bairro
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3 text-xs font-medium text-muted-foreground">R$</span>
            <Input
              id="pz-out-rate"
              type="number"
              step="0.01"
              min="0"
              name="pizzaria_out_of_neighborhood_rate"
              value={settings.pizzaria_out_of_neighborhood_rate ?? ''}
              onChange={handleChange}
              className="h-10 pl-9 rounded-xl bg-background border-border/80 font-mono tabular-nums font-medium"
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Somado a cada entrega realizada fora do bairro principal.
          </p>
        </div>
      </div>

      {/* Interactive simulator using the exact app formula */}
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex items-baseline justify-between gap-4 flex-wrap">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Simulador de acerto</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Usa exatamente a mesma fórmula aplicada ao salvar um lançamento.
            </p>
          </div>
          <div className="text-right">
            <span className="text-[11px] text-muted-foreground block">Total estimado</span>
            <span className="text-2xl font-bold text-foreground tabular-nums">
              {formatBRL(simTotal)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-deliveries" className="font-medium text-foreground">
                Total de entregas
              </label>
              <span className="font-semibold text-foreground tabular-nums">{simDeliveries}</span>
            </div>
            <input
              id="sim-deliveries"
              type="range"
              min={0}
              max={40}
              value={simDeliveries}
              onChange={(e) => {
                const next = Number(e.target.value);
                setSimDeliveries(next);
                if (simOutOfNeighborhood > next) setSimOutOfNeighborhood(next);
              }}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-out" className="font-medium text-foreground">
                Fora do bairro
              </label>
              <span className="font-semibold text-foreground tabular-nums">
                {simOutOfNeighborhood}
              </span>
            </div>
            <input
              id="sim-out"
              type="range"
              min={0}
              max={Math.max(simDeliveries, 0)}
              value={simOutOfNeighborhood}
              onChange={(e) => setSimOutOfNeighborhood(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-border/50 space-y-1.5 text-xs">
          {!isAboveBase ? (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                Diária base (até {baseLimit} entregas)
              </span>
              <span className="font-medium text-foreground tabular-nums">
                {formatBRL(baseRate)}
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Diária fixa acima da base</span>
                <span className="font-medium text-foreground tabular-nums">
                  {formatBRL(dailyAboveBase)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  {simDeliveries} entregas × {formatBRL(perDeliveryRate)}
                </span>
                <span className="font-medium text-foreground tabular-nums">
                  {formatBRL(deliveriesSubtotal)}
                </span>
              </div>
            </>
          )}
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">
              {simOutOfNeighborhood} fora do bairro × {formatBRL(outRate)}
            </span>
            <span className="font-medium text-foreground tabular-nums">
              {formatBRL(outSubtotal)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
