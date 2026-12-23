import React from 'react';
import {
  User,
  Fingerprint,
  Sliders,
  Bike,
  Pizza,
  Landmark,
  ChevronRight,
  ArrowUpRight,
} from 'lucide-react';
import { UserSettings } from '../../types';
import { ProfileTabId } from '../../hooks/useProfileSettings';

interface ProfileOverviewTabProps {
  settings: UserSettings;
  email: string;
  bioConfigured: boolean;
  bioLabel: { name: string; type: string };
  incomeCategoriesCount: number;
  operationalCategoriesCount: number;
  personalCategoriesCount: number;
  categoriesWithKmCount: number;
  activeVehicle: any;
  activeConsumption: number;
  costPer100Km: number;
  defaultReserveName?: string;
  isDirty: boolean;
  onSelectTab: (tab: ProfileTabId) => void;
  onNavigate: (path: string) => void;
}

const formatBRL = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function ProfileOverviewTab({
  settings,
  email,
  bioConfigured,
  bioLabel,
  incomeCategoriesCount,
  operationalCategoriesCount,
  personalCategoriesCount,
  categoriesWithKmCount,
  activeVehicle,
  activeConsumption,
  costPer100Km,
  defaultReserveName,
  isDirty,
  onSelectTab,
  onNavigate,
}: ProfileOverviewTabProps) {
  const totalCategories =
    incomeCategoriesCount + operationalCategoriesCount + personalCategoriesCount;

  const providerLabels: Record<string, string> = {
    auto: 'Multi-fonte automático',
    yahoo: 'Yahoo Finance B3',
    mfinance: 'mFinance',
    brapi: 'Brapi API',
    hgbrasil: 'HG Brasil',
  };

  const sections: Array<{
    id: ProfileTabId;
    title: string;
    icon: React.ElementType;
    primary: string;
    secondary: string;
  }> = [
    {
      id: 'account',
      title: 'Conta e acesso',
      icon: User,
      primary: settings.full_name?.trim() || 'Nome não informado',
      secondary: email || 'Sem e-mail vinculado',
    },
    {
      id: 'security',
      title: 'Segurança e biometria',
      icon: Fingerprint,
      primary: bioConfigured ? `${bioLabel.name} ativo` : `${bioLabel.name} desativado`,
      secondary: bioConfigured
        ? 'Proteção biométrica habilitada neste dispositivo'
        : 'Ative para desbloqueio rápido e seguro',
    },
    {
      id: 'categories',
      title: 'Categorias e odômetro',
      icon: Sliders,
      primary: `${totalCategories} categorias`,
      secondary: `${incomeCategoriesCount} ganhos · ${operationalCategoriesCount} operacionais · ${personalCategoriesCount} pessoais · ${categoriesWithKmCount} com KM`,
    },
    {
      id: 'vehicle',
      title: 'Veículo e combustível',
      icon: Bike,
      primary: activeVehicle
        ? activeVehicle.nickname || `${activeVehicle.brand} ${activeVehicle.model}`
        : 'Nenhum veículo padrão',
      secondary:
        activeConsumption > 0
          ? `${activeConsumption.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km/L · ${formatBRL(Number(settings.fuel_price) || 0)}/L · ${formatBRL(costPer100Km)} a cada 100 km`
          : `Combustível de referência: ${formatBRL(Number(settings.fuel_price) || 0)}/L`,
    },
    {
      id: 'pizzaria',
      title: 'Acerto pizzaria',
      icon: Pizza,
      primary: `${formatBRL(Number(settings.pizzaria_base_rate) || 0)} base`,
      secondary: `Até ${Number(settings.pizzaria_base_deliveries) || 0} entregas · ${formatBRL(Number(settings.pizzaria_delivery_rate) || 0)}/entrega acima da base`,
    },
    {
      id: 'financial',
      title: 'Banca e cotações',
      icon: Landmark,
      primary: formatBRL(Number(settings.initial_balance) || 0),
      secondary: `${defaultReserveName ? `Reserva: ${defaultReserveName}` : 'Banca principal'} · ${providerLabels[settings.quote_provider || 'auto'] || 'Multi-fonte automático'}`,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 px-0.5">
        <div>
          <h2 className="text-base font-semibold text-foreground">Resumo das configurações</h2>
          <p className="text-xs text-muted-foreground">
            {isDirty
              ? 'Você tem alterações pendentes. Salve na barra inferior para aplicar.'
              : 'Selecione qualquer seção abaixo para revisar ou ajustar suas preferências.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('/freight?tab=vehicles')}
          className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline cursor-pointer shrink-0"
        >
          Abrir garagem
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="rounded-2xl border border-border/80 bg-card overflow-hidden divide-y divide-border/60">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => onSelectTab(section.id)}
              className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-muted/40 transition-colors cursor-pointer group"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="mt-0.5 h-9 w-9 rounded-xl bg-muted/70 text-foreground/80 flex items-center justify-center shrink-0 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-medium text-muted-foreground">
                    {section.title}
                  </div>
                  <div className="text-sm font-semibold text-foreground tabular-nums truncate">
                    {section.primary}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {section.secondary}
                  </div>
                </div>
              </div>

              <ChevronRight className="w-4 h-4 text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
