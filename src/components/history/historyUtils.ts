import { parseISO } from 'date-fns';
import {
  Bike,
  Car,
  Coins,
  Fuel,
  Package,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Utensils,
  Wifi,
  Wrench,
} from 'lucide-react';
import { cacheManager } from '../../lib/cacheManager';

export const HISTORY_FILTERS_KEY = 'motogestao_history_filters_v2';

export const loadSavedFilters = () => {
  return cacheManager.get<any>(HISTORY_FILTERS_KEY) || null;
};

export const normalizeSearchText = (str: string | number | undefined | null): string => {
  if (str === undefined || str === null) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
};

export const getCategoryMeta = (category: string, type: 'income' | 'expense') => {
  const normalized = category.toLowerCase();

  if (type === 'income') {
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
