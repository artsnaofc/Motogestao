import {
  Bike, Car, Package, Utensils, Fuel, Wrench, Wifi, ShoppingBag, Landmark,
  Briefcase, Zap, Heart, Camera, Gift, Coffee, Pizza, Beer, DollarSign,
  PiggyBank, Hammer, Shield, MapPin, Phone, MessageSquare, TrendingUp, TrendingDown,
  Wallet, CreditCard, ShoppingCart, Home, Settings, User, Scissors, Music, Video,
  Gamepad, Globe, Plane, Train, Bus, Truck, Hospital, School, GraduationCap,
  Users, Smile, Frown, Star, Bell, Clock, Calendar, Filter
} from 'lucide-react';
import { isCreditCardCategoryName } from '../../lib/planningStorage';
import type { UserSettings } from '../../types';

export const globalIconMap: Record<string, any> = {
  Bike, Car, Package, Utensils, Fuel, Wrench, Wifi, ShoppingBag, Landmark,
  Briefcase, Zap, Heart, Camera, Gift, Coffee, Pizza, Beer, DollarSign,
  PiggyBank, Hammer, Shield, MapPin, Phone, MessageSquare, TrendingUp, TrendingDown,
  Wallet, CreditCard, ShoppingCart, Home, Settings, User, Scissors, Music, Video,
  Gamepad, Globe, Plane, Train, Bus, Truck, Hospital, School, GraduationCap,
  Users, Smile, Frown, Star, Bell, Clock, Calendar, Filter
};

export function getCategoryIcon(
  catName: string,
  categoryIcons?: Record<string, string> | null,
  isExpense = false
) {
  if (categoryIcons && categoryIcons[catName]) {
    const iconName = categoryIcons[catName];
    return globalIconMap[iconName] || TrendingUp;
  }

  const normalized = catName.toLowerCase();
  if (isCreditCardCategoryName(catName)) return CreditCard;
  if (normalized.includes('pedágio') || normalized.includes('pedagio')) return MapPin;
  if (normalized.includes('combustível') || normalized.includes('gasolina')) return Fuel;
  if (normalized.includes('manutenção') || normalized.includes('oficina') || normalized.includes('peça')) return Wrench;
  if (normalized.includes('aliment') || normalized.includes('almoço')) return Utensils;
  if (normalized.includes('internet') || normalized.includes('celular')) return Wifi;
  if (normalized.includes('ifood') || normalized.includes('shopee')) return ShoppingBag;
  if (normalized.includes('uber') || normalized.includes('99')) return Car;
  if (normalized.includes('transporte') || normalized.includes('viagem')) return MapPin;
  if (normalized.includes('moto')) return Bike;
  if (normalized.includes('particular')) return Landmark;

  return isExpense ? TrendingDown : TrendingUp;
}

export function calculateFuelCost(
  startKm: string | number,
  endKm: string | number,
  settings?: UserSettings | null
): number {
  if (!settings || !settings.vehicle_km_per_liter || !settings.fuel_price) return 0;
  const sKm = Number(startKm) || 0;
  const eKm = Number(endKm) || 0;
  if (eKm <= sKm) return 0;
  const distance = eKm - sKm;
  return (distance / settings.vehicle_km_per_liter) * settings.fuel_price;
}

export function calcPizzariaEarningsTotal(
  deliveries: string | number,
  outOfNeighborhood: string | number,
  settings?: UserSettings | null
): number {
  if (!settings) return 0;
  const d = Number(deliveries) || 0;
  const o = Number(outOfNeighborhood) || 0;
  let total = o * settings.pizzaria_out_of_neighborhood_rate;
  if (d <= settings.pizzaria_base_deliveries) {
    total += settings.pizzaria_base_rate;
  } else {
    total += settings.pizzaria_daily_rate_above_base + d * settings.pizzaria_delivery_rate;
  }
  return total;
}
