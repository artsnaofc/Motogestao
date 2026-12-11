import React from 'react';
import {
  Fingerprint,
  User,
  Sliders,
  Bike,
  Pizza,
  Landmark,
  ChevronRight,
} from 'lucide-react';
import { UserSettings } from '../../types';

export interface ProfileOverviewTabProps {
  setActiveTab: (tab: any) => void;
  bioLabel: { name: string; type: string };
  bioConfigured: boolean;
  bioSupported: boolean;
  settings: UserSettings;
  email: string;
  incomeCategories: string[];
  operationalCategories: string[];
  personalCategories: string[];
  activeConsumption: number;
  costPer100Km: number;
}

export function ProfileOverviewTab({
  setActiveTab,
  bioLabel,
  bioConfigured,
  bioSupported,
  settings,
  email,
  incomeCategories,
  operationalCategories,
  personalCategories,
  activeConsumption,
  costPer100Km,
}: ProfileOverviewTabProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-in fade-in duration-300">
      {/* CARD 0: SEGURANÇA & BIOMETRIA */}
      <div
        onClick={() => setActiveTab('security')}
        className="group p-5 rounded-2xl border border-border/80 bg-card hover:border-indigo-500/40 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500/20 transition-colors">
              <Fingerprint className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-foreground">Segurança & Biometria</h3>
              <p className="text-[11px] text-muted-foreground">{bioLabel.name} e bloqueio de tela</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
        </div>
        <div className="pt-2 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
          <div>
            Status:{' '}
            <strong
              className={
                bioConfigured
                  ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                  : 'text-amber-600 dark:text-amber-400 font-bold'
              }
            >
              {bioConfigured ? 'Ativo neste Aparelho' : 'Desativado'}
            </strong>
          </div>
          <div className="text-right">
            Sensor: <strong className="text-foreground">{bioSupported ? 'Disponível' : 'Indisponível'}</strong>
          </div>
        </div>
      </div>

      {/* CARD 1: CONTA & LOGIN */}
      <div
        onClick={() => setActiveTab('account')}
        className="group p-5 rounded-2xl border border-border/80 bg-card hover:border-indigo-500/40 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 group-hover:bg-indigo-500/20 transition-colors">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-foreground">Conta & Credenciais</h3>
              <p className="text-[11px] text-muted-foreground">Nome, email e senha de acesso</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
        </div>
        <div className="pt-2 border-t border-border/50 text-xs text-muted-foreground space-y-1">
          <div>
            Nome: <strong className="text-foreground">{settings.full_name || 'Não informado'}</strong>
          </div>
          <div>
            Email: <strong className="text-foreground">{email}</strong>
          </div>
        </div>
      </div>

      {/* CARD 2: CATEGORIAS */}
      <div
        onClick={() => setActiveTab('categories')}
        className="group p-5 rounded-2xl border border-border/80 bg-card hover:border-indigo-500/40 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 group-hover:bg-violet-500/20 transition-colors">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-foreground">Categorias de Lançamentos</h3>
              <p className="text-[11px] text-muted-foreground">Personalização e regras de KM</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
        </div>
        <div className="pt-2 border-t border-border/50 grid grid-cols-3 gap-2 text-center text-[10px]">
          <div className="bg-emerald-500/5 p-1.5 rounded-lg border border-emerald-500/10">
            <span className="text-emerald-600 dark:text-emerald-400 font-extrabold block">Ganhos</span>
            <strong className="text-foreground text-sm">{incomeCategories.length}</strong>
          </div>
          <div className="bg-amber-500/5 p-1.5 rounded-lg border border-amber-500/10">
            <span className="text-amber-600 dark:text-amber-400 font-extrabold block">Operac.</span>
            <strong className="text-foreground text-sm">{operationalCategories.length}</strong>
          </div>
          <div className="bg-rose-500/5 p-1.5 rounded-lg border border-rose-500/10">
            <span className="text-rose-600 dark:text-rose-400 font-extrabold block">Pessoais</span>
            <strong className="text-foreground text-sm">{personalCategories.length}</strong>
          </div>
        </div>
      </div>

      {/* CARD 3: VEÍCULO & COMBUSTÍVEL */}
      <div
        onClick={() => setActiveTab('vehicle')}
        className="group p-5 rounded-2xl border border-border/80 bg-card hover:border-indigo-500/40 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 group-hover:bg-amber-500/20 transition-colors">
              <Bike className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-foreground">Veículo & Autonomia</h3>
              <p className="text-[11px] text-muted-foreground">Consumo de combustível e custos por KM</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
        </div>
        <div className="pt-2 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
          <div>
            Consumo: <strong className="text-foreground">{activeConsumption} km/L</strong>
          </div>
          <div className="text-right">
            R$ / 100 KM:{' '}
            <strong className="text-amber-600 dark:text-amber-400 font-bold">
              R$ {costPer100Km.toFixed(2)}
            </strong>
          </div>
        </div>
      </div>

      {/* CARD 4: PIZZARIA & DIÁRIAS */}
      <div
        onClick={() => setActiveTab('pizzaria')}
        className="group p-5 rounded-2xl border border-border/80 bg-card hover:border-indigo-500/40 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 group-hover:bg-rose-500/20 transition-colors">
              <Pizza className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-foreground">Diárias & Pizzarias</h3>
              <p className="text-[11px] text-muted-foreground">Acerto de taxas de entrega e diárias bases</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
        </div>
        <div className="pt-2 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
          <div>
            Entregas Base: <strong className="text-foreground">{settings.pizzaria_base_deliveries}</strong>
          </div>
          <div className="text-right">
            Diária Base:{' '}
            <strong className="text-foreground">R$ {Number(settings.pizzaria_base_rate).toFixed(2)}</strong>
          </div>
        </div>
      </div>

      {/* CARD 5: BANCA & MERCADO */}
      <div
        onClick={() => setActiveTab('financial')}
        className="group p-5 rounded-2xl border border-border/80 bg-card hover:border-indigo-500/40 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 group-hover:bg-blue-500/20 transition-colors">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-foreground">Banca & Provedor de Mercado</h3>
              <p className="text-[11px] text-muted-foreground">Saldo inicial, reservas e cotações B3</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
        </div>
        <div className="pt-2 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
          <div>
            Saldo Inicial:{' '}
            <strong className="text-foreground">R$ {Number(settings.initial_balance || 0).toFixed(2)}</strong>
          </div>
          <div className="text-right">
            Cotações:{' '}
            <strong className="text-cyan-600 dark:text-cyan-400 uppercase font-bold">
              {settings.quote_provider || 'auto'}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}
