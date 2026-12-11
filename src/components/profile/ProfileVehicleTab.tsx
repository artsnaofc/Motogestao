import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Bike,
  Fuel,
  ChevronRight,
  Gauge,
  CarFront,
  Car,
  Sliders,
  RotateCcw,
  Info,
  Check,
} from 'lucide-react';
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
  return (
    <Card className="border border-border/80 shadow-sm rounded-2xl overflow-hidden transition-all hover:border-indigo-500/20 bg-card">
      <CardHeader className="border-b border-border/50 p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/10">
            <Bike className="w-5 h-5" />
          </div>
          <div>
            <CardTitle className="text-base font-black tracking-tight text-foreground">
              Veículo & Parâmetros de Combustível
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              O consumo médio é configurado individualmente na Garagem para cada veículo. Aqui você define o preço de referência do combustível.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Consumo Médio - Configuração Individual na Garagem */}
          <div className="p-4 rounded-2xl bg-muted/40 border border-border/80 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Fuel className="w-4 h-4 text-amber-500" />
                  Consumo Médio do Veículo
                </span>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  Configurado na Garagem
                </span>
              </div>

              {activeVehicle ? (
                <div className="p-3 bg-card rounded-xl border border-border/60 space-y-1">
                  <div className="flex items-center justify-between">
                    <strong className="text-xs font-black text-foreground">
                      {activeVehicle.nickname || `${activeVehicle.brand} ${activeVehicle.model}`}
                    </strong>
                    <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold px-2 py-0.5 rounded-full">
                      Veículo Ativo
                    </span>
                  </div>
                  {activeVehicle.nickname && (
                    <span className="text-[11px] text-muted-foreground block">
                      {activeVehicle.brand} {activeVehicle.model} {activeVehicle.plate ? `• ${activeVehicle.plate}` : ''}
                    </span>
                  )}
                  <div className="text-xs text-muted-foreground pt-1 flex items-center justify-between">
                    <span>Consumo cadastrado:</span>
                    <strong className="text-sm font-black text-amber-600 dark:text-amber-400">
                      {activeVehicle.avg_km_per_liter || 30} km/L
                    </strong>
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-card rounded-xl border border-border/60 text-xs text-muted-foreground">
                  Nenhum veículo ativo definido. Acesse a Garagem para cadastrar e definir o consumo da sua moto.
                </div>
              )}

              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Cada veículo possui seu próprio consumo médio para garantir cálculos exatos de custo por KM, autonomia e abastecimentos.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(activeVehicle ? `/vehicles/${activeVehicle.id}` : '/vehicles')}
              className="w-full h-10 rounded-xl text-xs font-bold border-primary/30 text-primary hover:bg-primary/10 flex items-center justify-center gap-2 cursor-pointer mt-1"
            >
              <Bike className="w-4 h-4" />
              <span>{activeVehicle ? 'Ajustar Consumo na Garagem' : 'Acessar Garagem'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>

          {/* Preço do Litro */}
          <div className="space-y-3 flex flex-col justify-between p-4 rounded-2xl bg-card border border-border/80">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                Preço de Referência do Combustível
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3.5 text-xs font-black text-muted-foreground">
                  R$
                </div>
                <Input
                  type="number"
                  step="0.01"
                  name="fuel_price"
                  value={settings.fuel_price}
                  onChange={handleChange}
                  className="h-11 pl-10 pr-12 rounded-xl font-mono font-bold border-border/80 bg-background focus-visible:ring-indigo-500"
                />
                <div className="absolute right-3.5 text-xs font-bold text-muted-foreground">
                  / L
                </div>
              </div>
              <span className="text-[10px] text-muted-foreground block">
                Preço médio pago por litro para cálculo automático de autonomia e custos operacionais por KM.
              </span>
            </div>

            {/* Preset buttons for common prices */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Atalhos Rápidos de Preço:</span>
              <div className="flex gap-1.5 flex-wrap">
                {[5.49, 5.79, 5.99, 6.29].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSettings((prev) => ({ ...prev, fuel_price: val }))}
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                      settings.fuel_price === val
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-muted/40 border-border/80 text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    R$ {val.toFixed(2)}/L
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Vehicle Cost Preview Banner */}
        <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/15 text-amber-600 dark:text-amber-400 rounded-lg shrink-0">
              <Gauge className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-black uppercase text-amber-700 dark:text-amber-300 block tracking-wider">
                Custo Estimado por 100 KM ({activeVehicle?.nickname || activeVehicle?.model || 'Veículo Ativo'})
              </span>
              <span className="text-[11px] text-muted-foreground font-medium">
                Consumo da moto: {activeConsumption} km/L • Combustível: R$ {Number(settings.fuel_price || 0).toFixed(2)}/L
              </span>
            </div>
          </div>

          <div className="text-right self-end sm:self-auto shrink-0">
            <span className="text-lg font-black font-mono text-amber-600 dark:text-amber-400 bg-amber-500/10 px-3.5 py-1.5 rounded-xl border border-amber-500/20">
              R$ {costPer100Km.toFixed(2)}
            </span>
          </div>
        </div>

        {/* SEÇÃO 1: VEÍCULO PADRÃO DO SISTEMA */}
        <div className="space-y-4 pt-6 border-t border-border/50">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-foreground block flex items-center gap-2">
                <CarFront className="w-4 h-4 text-primary" /> Veículo Padrão (Padrão para Novos Lançamentos)
              </span>
              <span className="text-[11px] text-muted-foreground">
                O veículo selecionado será preenchido automaticamente ao criar novos ganhos ou despesas veiculares.
              </span>
            </div>
          </div>

          {vehicles && vehicles.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1">
              {/* Opção Nenhum Veículo Automático */}
              <button
                type="button"
                onClick={() => setSettings((prev) => ({ ...prev, active_vehicle_id: '' }))}
                className={`p-3.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                  !settings.active_vehicle_id
                    ? 'bg-primary/10 border-primary text-foreground shadow-xs ring-1 ring-primary'
                    : 'bg-card text-muted-foreground border-border hover:bg-muted/60'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-black text-foreground">Sem Veículo Padrão</span>
                  {!settings.active_vehicle_id && (
                    <span className="text-[9px] font-black uppercase bg-primary text-primary-foreground px-2 py-0.5 rounded-md">
                      Selecionado
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Exige selecionar o veículo manualmente a cada lançamento ou deixar em branco.
                </p>
              </button>

              {/* Lista de Veículos Cadastrados */}
              {vehicles.map((v) => {
                const isSelected = settings.active_vehicle_id === v.id || (!settings.active_vehicle_id && v.is_active);
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSettings((prev) => ({ ...prev, active_vehicle_id: v.id }))}
                    className={`p-3.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'bg-primary/10 border-primary text-foreground shadow-xs ring-1 ring-primary'
                        : 'bg-card text-muted-foreground border-border hover:bg-muted/60'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                          <Car className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-black text-foreground">{v.brand} {v.model}</span>
                      </div>
                      {isSelected && (
                        <span className="text-[9px] font-black uppercase bg-primary text-primary-foreground px-2 py-0.5 rounded-md">
                          Padrão
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-muted-foreground flex items-center justify-between font-mono">
                      <span className="font-bold text-foreground">{v.plate || 'Sem Placa'}</span>
                      <span>{v.year_model ? `${v.year_model} • ` : ''}{v.fuel_type || 'Flex'}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-dashed border-border bg-muted/20 text-center space-y-2">
              <p className="text-xs text-muted-foreground">
                Você ainda não cadastrou veículos no sistema.
              </p>
            </div>
          )}
        </div>

        {/* SEÇÃO 2: CATEGORIAS COM SELEÇÃO DE VEÍCULO */}
        <div className="space-y-4 pt-6 border-t border-border/50 bg-muted/20 -mx-5 -mb-5 p-5 rounded-b-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-foreground block flex items-center gap-2">
                <Sliders className="w-4 h-4 text-primary" /> Categorias que Utilizam Veículo
              </span>
              <span className="text-[11px] text-muted-foreground">
                Selecione em quais categorias o campo de seleção de veículo deve aparecer logo abaixo do valor.
              </span>
            </div>
            <button
              type="button"
              onClick={handleResetVehicleCategories}
              className="text-[10px] font-extrabold text-primary hover:underline self-start sm:self-auto flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Restaurar Padrões
            </button>
          </div>

          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl flex items-start gap-2.5 text-blue-900 dark:text-blue-200">
            <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              <strong>Regra Especial:</strong> Na categoria <strong>Trabalho</strong>, a seleção de veículo é opcional e vem desmarcada por padrão no formulário para não poluir os lançamentos comuns. Em resgates de reserva associados a despesas veiculares, o seletor também é exibido.
            </p>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Ganhos & Entradas
              </span>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...incomeCategories, 'Frete do Dia', 'Pizzaria', 'Uber', 'Trabalho'])).map((cat) => {
                  const isActive = vehicleCategories.includes(cat);
                  return (
                    <button
                      key={`veh-inc-${cat}`}
                      type="button"
                      onClick={() => toggleVehicleCategory(cat)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm font-extrabold'
                          : 'bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      {isActive && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Despesas Operacionais & Gerais
              </span>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...operationalCategories, ...personalCategories, 'Combustível', 'Manutenção', 'Pedágio'])).map((cat) => {
                  const isActive = vehicleCategories.includes(cat);
                  return (
                    <button
                      key={`veh-exp-${cat}`}
                      type="button"
                      onClick={() => toggleVehicleCategory(cat)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm font-extrabold'
                          : 'bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      {isActive && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
