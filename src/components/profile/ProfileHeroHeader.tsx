import React from 'react';
import { LogOut, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ProfileHeroHeaderProps {
  fullName?: string;
  email: string;
  userInitials: string;
  categoriesCount: number;
  reservesCount: number;
  activeConsumption: number;
  onEditAccount: () => void;
  onRequestSignOut: () => void;
}

export function ProfileHeroHeader({
  fullName,
  email,
  userInitials,
  categoriesCount,
  reservesCount,
  activeConsumption,
  onEditAccount,
  onRequestSignOut,
}: ProfileHeroHeaderProps) {
  const displayName = fullName?.trim() || (email ? email.split('@')[0] : 'Minha Conta');
  const consumptionLabel =
    activeConsumption > 0 ? `${activeConsumption.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km/L` : null;

  return (
    <header className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center text-base sm:text-lg font-bold tracking-tight shrink-0 select-none">
            {userInitials}
          </div>

          <div className="min-w-0 space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground truncate">
              {displayName}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="truncate max-w-[260px]">{email || 'Sem e-mail'}</span>
              <span aria-hidden="true" className="text-border">·</span>
              <span className="tabular-nums whitespace-nowrap">{categoriesCount} categorias</span>
              <span aria-hidden="true" className="text-border">·</span>
              <span className="tabular-nums whitespace-nowrap">{reservesCount} reservas</span>
              {consumptionLabel && (
                <>
                  <span aria-hidden="true" className="text-border">·</span>
                  <span className="tabular-nums whitespace-nowrap">{consumptionLabel}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onEditAccount}
            className="h-9 px-3.5 rounded-xl text-xs font-medium cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 mr-1.5" />
            Editar conta
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRequestSignOut}
            className="h-9 px-3 rounded-xl text-xs font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 mr-1.5" />
            Sair
          </Button>
        </div>
      </div>
    </header>
  );
}
