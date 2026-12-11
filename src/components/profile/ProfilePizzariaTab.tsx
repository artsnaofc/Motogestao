import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Pizza } from 'lucide-react';
import { UserSettings } from '../../types';

interface ProfilePizzariaTabProps {
  settings: UserSettings;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  pizzariaSimulatedDeliveries: number;
  pizzariaExtraCount: number;
  pizzariaTotalSimulated: number;
}

export function ProfilePizzariaTab({
  settings,
  handleChange,
  pizzariaSimulatedDeliveries,
  pizzariaExtraCount,
  pizzariaTotalSimulated,
}: ProfilePizzariaTabProps) {
  return (
    <Card className="border border-border/80 shadow-sm rounded-2xl overflow-hidden transition-all hover:border-indigo-500/20 bg-card">
      <CardHeader className="border-b border-border-50 p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/10">
            <Pizza className="w-5 h-5" />
          </div>
          <div>
            <CardTitle className="text-base font-black tracking-tight text-foreground">
              Acerto de Diárias & Pizzarias
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Defina taxas básicas, quantidade mínima de entregas cobertas e valores adicionais por entrega extra.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
              Entregas na Diária Base (Mínimo)
            </label>
            <div className="relative flex items-center">
              <Input
                type="number"
                name="pizzaria_base_deliveries"
                value={settings.pizzaria_base_deliveries}
                onChange={handleChange}
                className="h-11 pr-24 rounded-xl font-mono font-bold border-border/80 bg-background focus-visible:ring-indigo-500"
              />
              <div className="absolute right-3.5 text-[10px] font-black uppercase text-muted-foreground">
                Entregas
              </div>
            </div>
            <span className="text-[10px] text-muted-foreground block">
              Quantidade mínima inclusa no valor da diária básica
            </span>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
              Valor da Diária Base
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 text-xs font-black text-muted-foreground">
                R$
              </div>
              <Input
                type="number"
                step="0.01"
                name="pizzaria_base_rate"
                value={settings.pizzaria_base_rate}
                onChange={handleChange}
                className="h-11 pl-10 rounded-xl font-mono font-bold border-border/80 bg-background focus-visible:ring-indigo-500"
              />
            </div>
            <span className="text-[10px] text-muted-foreground block">
              Valor fixo pago por fazer até o número mínimo de entregas
            </span>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
              Valor da Diária Acima da Base
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 text-xs font-black text-muted-foreground">
                R$
              </div>
              <Input
                type="number"
                step="0.01"
                name="pizzaria_daily_rate_above_base"
                value={settings.pizzaria_daily_rate_above_base}
                onChange={handleChange}
                className="h-11 pl-10 rounded-xl font-mono font-bold border-border/80 bg-background focus-visible:ring-indigo-500"
              />
            </div>
            <span className="text-[10px] text-muted-foreground block">
              Diária mínima garantida caso ultrapasse as entregas base
            </span>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
              Adicional por Entrega Extra
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 text-xs font-black text-muted-foreground">
                R$
              </div>
              <Input
                type="number"
                step="0.01"
                name="pizzaria_delivery_rate"
                value={settings.pizzaria_delivery_rate}
                onChange={handleChange}
                className="h-11 pl-10 pr-16 rounded-xl font-mono font-bold border-border/80 bg-background focus-visible:ring-indigo-500"
              />
              <div className="absolute right-3.5 text-[10px] font-black uppercase text-muted-foreground">
                / Extra
              </div>
            </div>
            <span className="text-[10px] text-muted-foreground block">
              Valor pago a cada entrega excedente realizada
            </span>
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
              Adicional por Entrega Fora do Bairro (Bairro Distante)
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 text-xs font-black text-muted-foreground">
                R$
              </div>
              <Input
                type="number"
                step="0.01"
                name="pizzaria_out_of_neighborhood_rate"
                value={settings.pizzaria_out_of_neighborhood_rate}
                onChange={handleChange}
                className="h-11 pl-10 rounded-xl font-mono font-bold border-border/80 bg-background focus-visible:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Pizzaria Simulation Banner */}
        <div className="bg-gradient-to-r from-rose-500/10 via-rose-500/5 to-transparent border border-rose-500/20 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-500/15 text-rose-600 dark:text-rose-400 rounded-lg shrink-0">
              <Pizza className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-black uppercase text-rose-700 dark:text-rose-300 block tracking-wider">
                Simulação do Acerto da Pizzaria
              </span>
              <span className="text-[11px] text-muted-foreground font-medium">
                Considerando {pizzariaSimulatedDeliveries} entregas ({pizzariaExtraCount} extras) • Taxa Base: R$ {Number(settings.pizzaria_daily_rate_above_base || 0).toFixed(2)}
              </span>
            </div>
          </div>

          <div className="text-right self-end sm:self-auto shrink-0">
            <span className="text-lg font-black font-mono text-rose-600 dark:text-rose-400 bg-rose-500/10 px-3.5 py-1.5 rounded-xl border border-rose-500/20">
              R$ {pizzariaTotalSimulated.toFixed(2)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
