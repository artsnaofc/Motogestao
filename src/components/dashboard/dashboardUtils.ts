import {
  Bike,
  Car,
  Package,
  Utensils,
  Fuel,
  Wrench,
  Wifi,
  ShoppingBag,
  Landmark,
  Briefcase,
  Zap,
  Heart,
  Camera,
  Gift,
  Coffee,
  Pizza,
  Beer,
  DollarSign,
  PiggyBank,
  Hammer,
  Shield,
  MapPin,
  Phone,
  MessageSquare,
  TrendingUp,
  TrendingDown,
  Wallet,
  CreditCard,
  ShoppingCart,
  Home,
  Settings,
  User,
  Scissors,
  Music,
  Video,
  Gamepad,
  Globe,
  Plane,
  Train,
  Bus,
  Truck,
  Hospital,
  School,
  GraduationCap,
  Users,
  Smile,
  Frown,
  Star,
  Bell,
  Clock,
  Calendar,
  Filter,
  Coins,
  Sparkles,
  ShieldAlert,
} from 'lucide-react';
import { format, parseISO, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const parseLocalDate = (dateStr: string | Date | undefined | null): Date => {
  if (!dateStr) return new Date();
  if (dateStr instanceof Date) return dateStr;

  if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day, 12, 0, 0, 0);
  }

  if (typeof dateStr === 'string' && /^\d{4}-\d{2}$/.test(dateStr)) {
    const [year, month] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, 1, 12, 0, 0, 0);
  }

  const parsed = parseISO(dateStr);
  if (isNaN(parsed.getTime())) {
    return new Date();
  }
  return parsed;
};

export const parseDecimal = (val: string | number): number => {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const normalized = String(val || '').replace(',', '.').trim();
  const num = parseFloat(normalized);
  return isNaN(num) ? 0 : num;
};

export const formatCurrencyValue = (val: any, hideValues: boolean, ignoreHide = false): string => {
  if (hideValues && !ignoreHide) return 'R$ •••••';
  const num = Number(val);
  if (isNaN(num)) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(num.toFixed(2)));
};

export const formatCompactCurrencyValue = (val: number, hideValues: boolean): string => {
  if (hideValues) return 'R$ •••';
  const num = Number(val);
  if (isNaN(num)) return 'R$ 0';
  const isNegative = num < 0;
  const absVal = Math.abs(num);
  let formattedVal = '';

  if (absVal >= 1000000) {
    const v = absVal / 1000000;
    const truncated = Math.floor(v * 100) / 100;
    formattedVal = truncated.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + 'M';
  } else if (absVal >= 1000) {
    const v = absVal / 1000;
    const truncated = Math.floor(v * 100) / 100;
    formattedVal = truncated.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + 'k';
  } else {
    const formatted = formatCurrencyValue(absVal, hideValues, true);
    formattedVal = formatted.endsWith(',00') ? formatted.slice(0, -3) : formatted;
    return isNegative ? `-${formattedVal}` : formattedVal;
  }

  return isNegative ? `-R$ ${formattedVal}` : `R$ ${formattedVal}`;
};

export const getCategoryMeta = (category: string, type: 'income' | 'expense', settings?: any) => {
  if (settings?.category_icons && settings.category_icons[category]) {
    const iconName = settings.category_icons[category];
    const iconMap: Record<string, any> = {
      Bike, Car, Package, Utensils, Fuel, Wrench, Wifi, ShoppingBag, Landmark,
      Briefcase, Zap, Heart, Camera, Gift, Coffee, Pizza, Beer, DollarSign,
      PiggyBank, Hammer, Shield, MapPin, Phone, MessageSquare, TrendingUp, TrendingDown,
      Wallet, CreditCard, ShoppingCart, Home, Settings, User, Scissors, Music, Video,
      Gamepad, Globe, Plane, Train, Bus, Truck, Hospital, School, GraduationCap,
      Users, Smile, Frown, Star, Bell, Clock, Calendar, Filter,
    };
    const Icon = iconMap[iconName] || (type === 'income' ? TrendingUp : TrendingDown);
    const color =
      type === 'income'
        ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
        : 'text-rose-500 bg-rose-500/10 border-rose-500/20';
    return { icon: Icon, color };
  }

  const normalized = category.toLowerCase();

  if (type === 'income') {
    if (normalized.includes('venda de investimentos') || normalized.includes('venda de investimento')) {
      return { icon: TrendingUp, color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20 shadow-sm' };
    }
    if (normalized.includes('proventos') || normalized.includes('rendimento de investimento')) {
      return { icon: Coins, color: 'text-violet-500 bg-violet-500/10 border-violet-500/20 shadow-sm' };
    }
    if (normalized.includes('ifood')) {
      return { icon: ShoppingBag, color: 'text-rose-500 bg-rose-500/10 border-rose-500/20' };
    }
    if (normalized.includes('uber')) {
      return { icon: Car, color: 'text-blue-500 bg-blue-500/10 border-blue-500/20 shadow-sm' };
    }
    if (normalized.includes('99moto') || normalized.includes('99 moto') || normalized.includes('moto')) {
      return { icon: Bike, color: 'text-yellow-600 bg-yellow-500/10 border-yellow-500/10 shadow-sm' };
    }
    if (normalized.includes('particular')) {
      return { icon: Coins, color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' };
    }
    if (normalized.includes('gorjeta')) {
      return { icon: Sparkles, color: 'text-amber-500 bg-amber-500/10 border-amber-500/20' };
    }
    if (normalized.includes('pizzaria')) {
      return { icon: ShoppingBag, color: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20' };
    }
    if (normalized.includes('frete')) {
      return { icon: Package, color: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/20' };
    }
    return { icon: TrendingUp, color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' };
  } else {
    if (normalized.includes('compra de investimentos') || normalized.includes('compra de investimento')) {
      return { icon: TrendingDown, color: 'text-blue-500 bg-blue-500/10 border-blue-500/20 shadow-sm' };
    }
    if (
      normalized.includes('combustível') ||
      normalized.includes('gasolina') ||
      normalized.includes('álcool') ||
      normalized.includes('combustivel')
    ) {
      return { icon: Fuel, color: 'text-amber-500 bg-amber-500/10 border-amber-500/20' };
    }
    if (
      normalized.includes('manutenção') ||
      normalized.includes('manutencao') ||
      normalized.includes('oficina') ||
      normalized.includes('peça') ||
      normalized.includes('pneu')
    ) {
      return { icon: Wrench, color: 'text-blue-500 bg-blue-500/10 border-blue-500/20' };
    }
    if (
      normalized.includes('aliment') ||
      normalized.includes('almoço') ||
      normalized.includes('almoco') ||
      normalized.includes('jantar') ||
      normalized.includes('lanche')
    ) {
      return { icon: Utensils, color: 'text-orange-500 bg-orange-500/10 border-orange-500/20' };
    }
    if (
      normalized.includes('internet') ||
      normalized.includes('plano') ||
      normalized.includes('celular') ||
      normalized.includes('telefone')
    ) {
      return { icon: Wifi, color: 'text-violet-500 bg-violet-500/10 border-violet-500/20' };
    }
    if (
      normalized.includes('equipamento') ||
      normalized.includes('bag') ||
      normalized.includes('capacete') ||
      normalized.includes('suporte')
    ) {
      return { icon: ShieldAlert, color: 'text-zinc-500 bg-zinc-500/10 border-zinc-500/20' };
    }
    return { icon: TrendingDown, color: 'text-rose-500 bg-rose-500/10 border-rose-500/20' };
  }
};

export const getCategoryBarColor = (categoryName: string, index: number) => {
  const norm = categoryName.toLowerCase();
  if (norm.includes('aliment') || norm.includes('lanche') || norm.includes('refeição') || norm.includes('almoço') || norm.includes('jantar')) {
    return { color: 'bg-orange-500', textColor: 'text-orange-500', textBoldColor: 'text-orange-600 dark:text-orange-400', dotColor: 'bg-orange-500' };
  }
  if (norm.includes('internet') || norm.includes('celular') || norm.includes('plano') || norm.includes('telefone')) {
    return { color: 'bg-violet-500', textColor: 'text-violet-500', textBoldColor: 'text-violet-600 dark:text-violet-400', dotColor: 'bg-violet-500' };
  }
  if (norm.includes('equipamento') || norm.includes('bag') || norm.includes('ferramenta') || norm.includes('capacete')) {
    return { color: 'bg-slate-500', textColor: 'text-slate-500', textBoldColor: 'text-slate-600 dark:text-slate-400', dotColor: 'bg-slate-500' };
  }
  if (norm.includes('moradia') || norm.includes('casa') || norm.includes('aluguel') || norm.includes('condom')) {
    return { color: 'bg-sky-500', textColor: 'text-sky-500', textBoldColor: 'text-sky-600 dark:text-sky-400', dotColor: 'bg-sky-500' };
  }
  if (norm.includes('saúde') || norm.includes('saude') || norm.includes('farmácia') || norm.includes('farmacia') || norm.includes('médic') || norm.includes('medic')) {
    return { color: 'bg-emerald-500', textColor: 'text-emerald-500', textBoldColor: 'text-emerald-600 dark:text-emerald-400', dotColor: 'bg-emerald-500' };
  }
  if (norm.includes('lazer') || norm.includes('viagem') || norm.includes('cinema') || norm.includes('festa')) {
    return { color: 'bg-pink-500', textColor: 'text-pink-500', textBoldColor: 'text-pink-600 dark:text-pink-400', dotColor: 'bg-pink-500' };
  }
  if (norm.includes('educa') || norm.includes('curso') || norm.includes('livro') || norm.includes('escola')) {
    return { color: 'bg-blue-500', textColor: 'text-blue-500', textBoldColor: 'text-blue-600 dark:text-blue-400', dotColor: 'bg-blue-500' };
  }
  if (norm.includes('transporte') || norm.includes('uber') || norm.includes('ônibus') || norm.includes('onibus') || norm.includes('metrô') || norm.includes('metro')) {
    return { color: 'bg-amber-500', textColor: 'text-amber-500', textBoldColor: 'text-amber-600 dark:text-amber-400', dotColor: 'bg-amber-500' };
  }
  if (norm.includes('outr') || norm.includes('demais')) {
    return { color: 'bg-zinc-400 dark:bg-zinc-500', textColor: 'text-zinc-500', textBoldColor: 'text-zinc-600 dark:text-zinc-400', dotColor: 'bg-zinc-400 dark:bg-zinc-500' };
  }
  const fallbackPalette = [
    { color: 'bg-rose-500', textColor: 'text-rose-500', textBoldColor: 'text-rose-600 dark:text-rose-400', dotColor: 'bg-rose-500' },
    { color: 'bg-teal-500', textColor: 'text-teal-500', textBoldColor: 'text-teal-600 dark:text-teal-400', dotColor: 'bg-teal-500' },
    { color: 'bg-indigo-500', textColor: 'text-indigo-500', textBoldColor: 'text-indigo-600 dark:text-indigo-400', dotColor: 'bg-indigo-500' },
    { color: 'bg-purple-500', textColor: 'text-purple-500', textBoldColor: 'text-purple-600 dark:text-purple-400', dotColor: 'bg-purple-500' },
    { color: 'bg-cyan-500', textColor: 'text-cyan-500', textBoldColor: 'text-cyan-600 dark:text-cyan-400', dotColor: 'bg-cyan-500' },
    { color: 'bg-fuchsia-500', textColor: 'text-fuchsia-500', textBoldColor: 'text-fuchsia-600 dark:text-fuchsia-400', dotColor: 'bg-fuchsia-500' },
  ];
  return fallbackPalette[index % fallbackPalette.length];
};

export const isAssetPurchaseReserveTx = (rt: any): boolean => {
  if (!rt) return false;
  const cat = (rt.category || '').toLowerCase().trim();
  const desc = (rt.description || '').toLowerCase().trim();
  return Boolean(
    rt.linked_investment_id ||
      (rt as any).linkedInvestmentId ||
      cat === 'investimentos' ||
      cat === 'investimento' ||
      cat === 'investimento na carteira' ||
      desc.includes('investiment') ||
      desc.includes('compra de ativo') ||
      desc.includes('compra ativo')
  );
};

export const getPeriodLabelForPeriod = (
  globalPeriod: string,
  customDateRange?: { start?: string; end?: string } | null
): string => {
  switch (globalPeriod) {
    case 'today': return 'Hoje';
    case 'yesterday': return 'Ontem';
    case 'week': return 'Esta Semana';
    case 'last7Days': return 'Últimos 7 dias';
    case 'last30Days': return '30 dias';
    case 'last90Days': return '90 dias';
    case 'month': return 'Mês Atual';
    case 'lastMonth': return 'Mês Passado';
    case 'nextMonth': return 'Próximo Mês';
    case 'next30Days': return 'Próximos 30 dias';
    case 'future': return 'Futuro Agendado';
    case 'last3Months': return 'Últimos 3 meses';
    case 'thisYear': return 'Este Ano';
    case 'lastYear': return 'Ano Passado';
    case 'custom':
      if (customDateRange?.start && customDateRange?.end) {
        try {
          const sDate = parseLocalDate(customDateRange.start);
          const eDate = parseLocalDate(customDateRange.end);
          const isFullMonth =
            sDate.getDate() === 1 &&
            sDate.getMonth() === eDate.getMonth() &&
            sDate.getFullYear() === eDate.getFullYear() &&
            eDate.getDate() === endOfMonth(sDate).getDate();
          if (isFullMonth) {
            const mName = format(sDate, "MMMM 'de' yyyy", { locale: ptBR });
            return mName.charAt(0).toUpperCase() + mName.slice(1);
          }
          return `${format(sDate, 'dd/MM/yyyy')} até ${format(eDate, 'dd/MM/yyyy')}`;
        } catch {
          return 'Personalizado';
        }
      }
      return 'Personalizado';
    default:
      return 'Todo o Período';
  }
};
