import React, { useEffect, useState } from 'react';
import {
  Home,
  ReceiptText,
  CalendarRange,
  Truck,
  PiggyBank,
  TrendingUp,
  User,
  PlusCircle,
  ShieldCheck,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';

interface RouteLoadingFallbackProps {
  targetPath?: string;
}

interface RouteMeta {
  title: string;
  subtitle: string;
  Icon: React.ComponentType<{ className?: string }>;
}

function getRouteMeta(pathname: string): RouteMeta {
  if (pathname.startsWith('/history')) {
    return {
      title: 'Extrato & Histórico',
      subtitle: 'Carregando lançamentos e filtros...',
      Icon: ReceiptText,
    };
  }
  if (pathname.startsWith('/planning')) {
    return {
      title: 'Calendário & Cartões',
      subtitle: 'Carregando faturas, parcelas e fluxo...',
      Icon: CalendarRange,
    };
  }
  if (pathname.startsWith('/freight') || pathname.startsWith('/vehicles')) {
    return {
      title: 'Orçamentos & Veículos',
      subtitle: 'Carregando calculadora e frota...',
      Icon: Truck,
    };
  }
  if (pathname.startsWith('/reserves')) {
    return {
      title: 'Reservas Financeiras',
      subtitle: 'Carregando fundos e metas...',
      Icon: PiggyBank,
    };
  }
  if (pathname.startsWith('/investments')) {
    return {
      title: 'Carteira de Ativos',
      subtitle: 'Carregando posições e proventos...',
      Icon: TrendingUp,
    };
  }
  if (pathname.startsWith('/add')) {
    return {
      title: 'Novo Lançamento',
      subtitle: 'Preparando formulário rápido...',
      Icon: PlusCircle,
    };
  }
  if (pathname.startsWith('/profile')) {
    return {
      title: 'Perfil & Ajustes',
      subtitle: 'Carregando preferências e categorias...',
      Icon: User,
    };
  }
  if (pathname.startsWith('/admin')) {
    return {
      title: 'Painel Administrativo',
      subtitle: 'Carregando controles de gestão...',
      Icon: ShieldCheck,
    };
  }
  return {
    title: 'Painel Geral',
    subtitle: 'Carregando resumo e indicadores...',
    Icon: Home,
  };
}

export function RouteLoadingFallback({ targetPath }: RouteLoadingFallbackProps) {
  const location = useLocation();
  const activePath = targetPath || location.pathname;
  const { title, subtitle, Icon } = getRouteMeta(activePath);
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    setIsSlow(false);
    const timer = setTimeout(() => {
      setIsSlow(true);
    }, 5000);
    return () => clearTimeout(timer);
  }, [activePath]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Carregando ${title}`}
      className="relative flex-1 w-full max-w-7xl mx-auto p-3 sm:p-4 md:p-8 flex flex-col gap-5 min-h-[55vh] animate-in fade-in duration-150"
    >
      {/* Top Progress Bar */}
      <div className="fixed md:sticky top-0 left-0 right-0 z-30 h-1 w-full bg-muted/60 overflow-hidden rounded-full pointer-events-none">
        <div className="h-full w-2/3 bg-gradient-to-r from-primary via-indigo-500 to-emerald-500 rounded-full animate-pulse" />
      </div>

      {/* Main Page Loading Banner Card */}
      <div className="w-full max-w-md mx-auto mt-6 sm:mt-10 bg-card/90 border border-border/80 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-xl flex flex-col items-center text-center gap-4">
        <div className="relative">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <Icon className="w-6 h-6" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-background border border-border flex items-center justify-center shadow-xs">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-center gap-2">
            <span className="text-sm font-black tracking-tight text-foreground">
              Carregando {title}
            </span>
          </div>
          <p className="text-xs text-muted-foreground font-medium">
            {subtitle}
          </p>
        </div>

        <div className="w-full h-1.5 bg-muted/80 rounded-full overflow-hidden">
          <div className="h-full w-full bg-gradient-to-r from-primary/60 via-primary to-indigo-500 rounded-full animate-pulse" />
        </div>

        {isSlow && (
          <div className="w-full pt-3 border-t border-border/50 space-y-2 animate-in fade-in duration-200">
            <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
              A conexão está lenta para abrir esta página.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full h-9 px-3 rounded-xl bg-muted hover:bg-muted/80 text-foreground font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Recarregar página</span>
            </button>
          </div>
        )}
      </div>

      {/* Subtle Content Skeleton Preview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 opacity-50 pointer-events-none">
        <div className="h-24 rounded-2xl bg-card/60 border border-border/50 animate-pulse p-4 space-y-2.5">
          <div className="h-3 w-24 rounded-full bg-muted" />
          <div className="h-6 w-36 rounded-lg bg-muted" />
        </div>
        <div className="h-24 rounded-2xl bg-card/60 border border-border/50 animate-pulse p-4 space-y-2.5">
          <div className="h-3 w-28 rounded-full bg-muted" />
          <div className="h-6 w-32 rounded-lg bg-muted" />
        </div>
        <div className="hidden lg:block h-24 rounded-2xl bg-card/60 border border-border/50 animate-pulse p-4 space-y-2.5">
          <div className="h-3 w-20 rounded-full bg-muted" />
          <div className="h-6 w-40 rounded-lg bg-muted" />
        </div>
      </div>
    </div>
  );
}
