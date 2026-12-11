import React from 'react';
import {
  Sliders,
  TrendingUp,
  Bike,
  Heart,
  Plus,
  ChevronUp,
  ChevronDown,
  Settings,
  X,
  Check,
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
  Wallet,
  CreditCard,
  ShoppingCart,
  Home,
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
  User,
  Smile,
  Frown,
  Star,
  Bell,
  Clock,
  Calendar,
  Filter,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export const AVAILABLE_ICONS = [
  { name: 'Bike', icon: Bike },
  { name: 'Car', icon: Car },
  { name: 'Package', icon: Package },
  { name: 'Utensils', icon: Utensils },
  { name: 'Fuel', icon: Fuel },
  { name: 'Wrench', icon: Wrench },
  { name: 'Wifi', icon: Wifi },
  { name: 'ShoppingBag', icon: ShoppingBag },
  { name: 'Landmark', icon: Landmark },
  { name: 'Briefcase', icon: Briefcase },
  { name: 'Zap', icon: Zap },
  { name: 'Heart', icon: Heart },
  { name: 'Camera', icon: Camera },
  { name: 'Gift', icon: Gift },
  { name: 'Coffee', icon: Coffee },
  { name: 'Pizza', icon: Pizza },
  { name: 'Beer', icon: Beer },
  { name: 'DollarSign', icon: DollarSign },
  { name: 'PiggyBank', icon: PiggyBank },
  { name: 'Hammer', icon: Hammer },
  { name: 'Shield', icon: Shield },
  { name: 'MapPin', icon: MapPin },
  { name: 'Phone', icon: Phone },
  { name: 'MessageSquare', icon: MessageSquare },
  { name: 'Wallet', icon: Wallet },
  { name: 'CreditCard', icon: CreditCard },
  { name: 'ShoppingCart', icon: ShoppingCart },
  { name: 'Home', icon: Home },
  { name: 'Settings', icon: Settings },
  { name: 'Scissors', icon: Scissors },
  { name: 'Music', icon: Music },
  { name: 'Video', icon: Video },
  { name: 'Gamepad', icon: Gamepad },
  { name: 'Globe', icon: Globe },
  { name: 'Plane', icon: Plane },
  { name: 'Train', icon: Train },
  { name: 'Bus', icon: Bus },
  { name: 'Truck', icon: Truck },
  { name: 'Hospital', icon: Hospital },
  { name: 'School', icon: School },
  { name: 'GraduationCap', icon: GraduationCap },
  { name: 'Users', icon: Users },
  { name: 'User', icon: User },
  { name: 'Smile', icon: Smile },
  { name: 'Frown', icon: Frown },
  { name: 'Star', icon: Star },
  { name: 'Bell', icon: Bell },
  { name: 'Clock', icon: Clock },
  { name: 'Calendar', icon: Calendar },
  { name: 'Filter', icon: Filter },
];

export const getIconByName = (name?: string) => {
  const found = AVAILABLE_ICONS.find(i => i.name === name);
  return found ? found.icon : Landmark;
};

export interface ProfileCategoriesTabProps {
  incomeCategories: string[];
  operationalCategories: string[];
  personalCategories: string[];
  categoriesWithKm: string[];
  categoryIcons: Record<string, string>;
  newIncomeCat: string;
  setNewIncomeCat: (cat: string) => void;
  newOperationalCat: string;
  setNewOperationalCat: (cat: string) => void;
  newPersonalCat: string;
  setNewPersonalCat: (cat: string) => void;
  addCategory: (type: 'income' | 'personal' | 'operational') => void;
  moveCategory: (type: 'income' | 'personal' | 'operational', index: number, direction: 'up' | 'down') => void;
  confirmEditCategory: (type: 'income' | 'personal' | 'operational', cat: string) => void;
  confirmRemoveCategory: (type: 'income' | 'personal' | 'operational', cat: string) => void;
  handleUpdateIcon: (cat: string, iconName: string) => void;
  toggleCategoryKm: (cat: string) => void;
}

export function ProfileCategoriesTab({
  incomeCategories,
  operationalCategories,
  personalCategories,
  categoriesWithKm,
  categoryIcons,
  newIncomeCat,
  setNewIncomeCat,
  newOperationalCat,
  setNewOperationalCat,
  newPersonalCat,
  setNewPersonalCat,
  addCategory,
  moveCategory,
  confirmEditCategory,
  confirmRemoveCategory,
  handleUpdateIcon,
  toggleCategoryKm,
}: ProfileCategoriesTabProps) {
  return (
    <Card className="border border-border/80 shadow-sm rounded-2xl overflow-hidden transition-all hover:border-indigo-500/20 bg-card">
      <CardHeader className="border-b border-border/50 p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/10">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <CardTitle className="text-base font-black tracking-tight text-foreground">
              Gerenciamento de Categorias & Odômetro
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Personalize os nomes, ícones, ordem de exibição e controle quais categorias exigem campos de quilometragem.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-6 space-y-8">
        {/* CATEGORIAS DE GANHOS */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
              <TrendingUp className="w-4 h-4" /> Ganhos / Entradas ({incomeCategories.length})
            </span>
            <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 px-2.5 py-1 rounded-full font-black uppercase tracking-wider">
              Faturamento
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {incomeCategories.map((cat, index) => {
              const Icon = getIconByName(categoryIcons[cat]);
              const isProtected = ['Pizzaria', 'Frete do Dia'].includes(cat);
              return (
                <div
                  key={cat}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-muted/30 border border-border/60 hover:bg-muted/50 hover:border-emerald-500/25 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Popover>
                      <PopoverTrigger
                        className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 hover:bg-emerald-500/20 transition-colors cursor-pointer border border-emerald-500/10"
                        title="Alterar ícone"
                      >
                        <Icon className="w-4.5 h-4.5" />
                      </PopoverTrigger>
                      <PopoverContent className="w-64 p-3 bg-popover border-border rounded-xl shadow-xl" align="start">
                        <span className="text-[10px] font-black uppercase text-muted-foreground block mb-2 tracking-wider">
                          Escolher Ícone
                        </span>
                        <div className="grid grid-cols-5 gap-1.5 max-h-48 overflow-y-auto pr-1">
                          {AVAILABLE_ICONS.map(i => {
                            const IComp = i.icon;
                            return (
                              <button
                                key={i.name}
                                type="button"
                                onClick={() => handleUpdateIcon(cat, i.name)}
                                className={`p-2.5 rounded-lg flex items-center justify-center hover:bg-muted font-bold cursor-pointer transition-colors ${
                                  categoryIcons[cat] === i.name ? 'bg-emerald-500 text-white' : 'text-muted-foreground'
                                }`}
                              >
                                <IComp className="w-4 h-4" />
                              </button>
                            );
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>

                    <div className="min-w-0">
                      <span className="text-xs font-black text-foreground block truncate">{cat}</span>
                      {isProtected && (
                        <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                          Sistema
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center border-r pr-2 border-border/80 gap-1">
                      <button
                        type="button"
                        onClick={() => moveCategory('income', index, 'up')}
                        disabled={index === 0}
                        className="text-muted-foreground hover:text-foreground disabled:opacity-20 p-2 hover:bg-background rounded-lg cursor-pointer transition-all min-w-[32px] min-h-[32px] flex items-center justify-center"
                        title="Mover para cima"
                      >
                        <ChevronUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCategory('income', index, 'down')}
                        disabled={index === incomeCategories.length - 1}
                        className="text-muted-foreground hover:text-foreground disabled:opacity-20 p-2 hover:bg-background rounded-lg cursor-pointer transition-all min-w-[32px] min-h-[32px] flex items-center justify-center"
                        title="Mover para baixo"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>
                    </div>

                    {!isProtected && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => confirmEditCategory('income', cat)}
                          className="p-2 text-muted-foreground hover:text-primary hover:bg-background rounded-lg transition-colors cursor-pointer min-w-[32px] min-h-[32px] flex items-center justify-center"
                          title="Renomear Categoria"
                        >
                          <Settings className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => confirmRemoveCategory('income', cat)}
                          className="p-2 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer min-w-[32px] min-h-[32px] flex items-center justify-center"
                          title="Excluir Categoria"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-2 pt-1.5 max-w-md">
            <Input
              type="text"
              className="h-10 rounded-xl text-xs font-semibold bg-background border-border/80 focus-visible:ring-emerald-500"
              value={newIncomeCat}
              onChange={e => setNewIncomeCat(e.target.value)}
              placeholder="Nova categoria de ganho..."
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addCategory('income'))}
            />
            <Button
              type="button"
              variant="secondary"
              className="h-10 rounded-xl px-4 cursor-pointer font-extrabold text-xs flex items-center gap-1.5 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border-0"
              onClick={() => addCategory('income')}
            >
              <Plus className="w-3.5 h-3.5" /> Adicionar
            </Button>
          </div>
        </div>

        {/* CATEGORIAS OPERACIONAIS */}
        <div className="space-y-4 pt-6 border-t border-border/50">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-2">
              <Bike className="w-4 h-4" /> Despesas Operacionais / Veículo ({operationalCategories.length})
            </span>
            <span className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-300 px-2.5 py-1 rounded-full font-black uppercase tracking-wider">
              Trabalho
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {operationalCategories.map((cat, index) => {
              const Icon = getIconByName(categoryIcons[cat]);
              const isProtected = ['Combustível', 'Manutenção', 'Pedágio'].includes(cat);
              return (
                <div
                  key={cat}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-muted/30 border border-border/60 hover:bg-muted/50 hover:border-amber-500/25 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Popover>
                      <PopoverTrigger
                        className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0 hover:bg-amber-500/20 transition-colors cursor-pointer border border-amber-500/10"
                        title="Alterar ícone"
                      >
                        <Icon className="w-4.5 h-4.5" />
                      </PopoverTrigger>
                      <PopoverContent className="w-64 p-3 bg-popover border-border rounded-xl shadow-xl" align="start">
                        <span className="text-[10px] font-black uppercase text-muted-foreground block mb-2 tracking-wider">
                          Escolher Ícone
                        </span>
                        <div className="grid grid-cols-5 gap-1.5 max-h-48 overflow-y-auto pr-1">
                          {AVAILABLE_ICONS.map(i => {
                            const IComp = i.icon;
                            return (
                              <button
                                key={i.name}
                                type="button"
                                onClick={() => handleUpdateIcon(cat, i.name)}
                                className={`p-2.5 rounded-lg flex items-center justify-center hover:bg-muted font-bold cursor-pointer transition-colors ${
                                  categoryIcons[cat] === i.name ? 'bg-amber-500 text-white' : 'text-muted-foreground'
                                }`}
                              >
                                <IComp className="w-4 h-4" />
                              </button>
                            );
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>

                    <div className="min-w-0">
                      <span className="text-xs font-black text-foreground block truncate">{cat}</span>
                      {isProtected && (
                        <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-widest">
                          Sistema
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center border-r pr-2 border-border/80 gap-1">
                      <button
                        type="button"
                        onClick={() => moveCategory('operational', index, 'up')}
                        disabled={index === 0}
                        className="text-muted-foreground hover:text-foreground disabled:opacity-20 p-2 hover:bg-background rounded-lg cursor-pointer transition-all min-w-[32px] min-h-[32px] flex items-center justify-center"
                        title="Mover para cima"
                      >
                        <ChevronUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCategory('operational', index, 'down')}
                        disabled={index === operationalCategories.length - 1}
                        className="text-muted-foreground hover:text-foreground disabled:opacity-20 p-2 hover:bg-background rounded-lg cursor-pointer transition-all min-w-[32px] min-h-[32px] flex items-center justify-center"
                        title="Mover para baixo"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>
                    </div>

                    {!isProtected && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => confirmEditCategory('operational', cat)}
                          className="p-2 text-muted-foreground hover:text-primary hover:bg-background rounded-lg transition-colors cursor-pointer min-w-[32px] min-h-[32px] flex items-center justify-center"
                          title="Renomear Categoria"
                        >
                          <Settings className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => confirmRemoveCategory('operational', cat)}
                          className="p-2 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer min-w-[32px] min-h-[32px] flex items-center justify-center"
                          title="Excluir Categoria"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-2 pt-1.5 max-w-md">
            <Input
              type="text"
              className="h-10 rounded-xl text-xs font-semibold bg-background border-border/80 focus-visible:ring-amber-500"
              value={newOperationalCat}
              onChange={e => setNewOperationalCat(e.target.value)}
              placeholder="Nova categoria operacional..."
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addCategory('operational'))}
            />
            <Button
              type="button"
              variant="secondary"
              className="h-10 rounded-xl px-4 cursor-pointer font-extrabold text-xs flex items-center gap-1.5 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 border-0"
              onClick={() => addCategory('operational')}
            >
              <Plus className="w-3.5 h-3.5" /> Adicionar
            </Button>
          </div>
        </div>

        {/* CATEGORIAS PESSOAIS */}
        <div className="space-y-4 pt-6 border-t border-border/50">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-500 flex items-center gap-2">
              <Heart className="w-4 h-4" /> Despesas Pessoais ({personalCategories.length})
            </span>
            <span className="text-[10px] bg-rose-500/10 text-rose-600 dark:text-rose-300 px-2.5 py-1 rounded-full font-black uppercase tracking-wider">
              Vida Pessoal
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {personalCategories.map((cat, index) => {
              const Icon = getIconByName(categoryIcons[cat]);
              return (
                <div
                  key={cat}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-muted/30 border border-border/60 hover:bg-muted/50 hover:border-rose-500/25 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Popover>
                      <PopoverTrigger
                        className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0 hover:bg-rose-500/20 transition-colors cursor-pointer border border-rose-500/10"
                        title="Alterar ícone"
                      >
                        <Icon className="w-4.5 h-4.5" />
                      </PopoverTrigger>
                      <PopoverContent className="w-64 p-3 bg-popover border-border rounded-xl shadow-xl" align="start">
                        <span className="text-[10px] font-black uppercase text-muted-foreground block mb-2 tracking-wider">
                          Escolher Ícone
                        </span>
                        <div className="grid grid-cols-5 gap-1.5 max-h-48 overflow-y-auto pr-1">
                          {AVAILABLE_ICONS.map(i => {
                            const IComp = i.icon;
                            return (
                              <button
                                key={i.name}
                                type="button"
                                onClick={() => handleUpdateIcon(cat, i.name)}
                                className={`p-2.5 rounded-lg flex items-center justify-center hover:bg-muted font-bold cursor-pointer transition-colors ${
                                  categoryIcons[cat] === i.name ? 'bg-rose-500 text-white' : 'text-muted-foreground'
                                }`}
                              >
                                <IComp className="w-4 h-4" />
                              </button>
                            );
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>

                    <div className="min-w-0">
                      <span className="text-xs font-black text-foreground block truncate">{cat}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center border-r pr-2 border-border/80 gap-1">
                      <button
                        type="button"
                        onClick={() => moveCategory('personal', index, 'up')}
                        disabled={index === 0}
                        className="text-muted-foreground hover:text-foreground disabled:opacity-20 p-2 hover:bg-background rounded-lg cursor-pointer transition-all min-w-[32px] min-h-[32px] flex items-center justify-center"
                        title="Mover para cima"
                      >
                        <ChevronUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCategory('personal', index, 'down')}
                        disabled={index === personalCategories.length - 1}
                        className="text-muted-foreground hover:text-foreground disabled:opacity-20 p-2 hover:bg-background rounded-lg cursor-pointer transition-all min-w-[32px] min-h-[32px] flex items-center justify-center"
                        title="Mover para baixo"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => confirmEditCategory('personal', cat)}
                        className="p-2 text-muted-foreground hover:text-primary hover:bg-background rounded-lg transition-colors cursor-pointer min-w-[32px] min-h-[32px] flex items-center justify-center"
                        title="Renomear Categoria"
                      >
                        <Settings className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmRemoveCategory('personal', cat)}
                        className="p-2 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer min-w-[32px] min-h-[32px] flex items-center justify-center"
                        title="Excluir Categoria"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-2 pt-1.5 max-w-md">
            <Input
              type="text"
              className="h-10 rounded-xl text-xs font-semibold bg-background border-border/80 focus-visible:ring-rose-500"
              value={newPersonalCat}
              onChange={e => setNewPersonalCat(e.target.value)}
              placeholder="Nova categoria pessoal..."
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addCategory('personal'))}
            />
            <Button
              type="button"
              variant="secondary"
              className="h-10 rounded-xl px-4 cursor-pointer font-extrabold text-xs flex items-center gap-1.5 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 border-0"
              onClick={() => addCategory('personal')}
            >
              <Plus className="w-3.5 h-3.5" /> Adicionar
            </Button>
          </div>
        </div>

        {/* SEÇÃO ODÔMETRO (KM INICIAL E FINAL) */}
        <div className="space-y-4 pt-6 border-t border-border/50 bg-muted/20 -mx-5 -mb-5 p-5 rounded-b-2xl">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-foreground block">
                Uso do Odômetro (KM Inicial / Final)
              </span>
              <span className="text-[11px] text-muted-foreground">
                Selecione quais categorias de ganho devem solicitar campos de odômetro para cálculo automático de km
                rodado e estimativa de combustível.
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {incomeCategories.map(cat => {
              const isActive = categoriesWithKm.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategoryKm(cat)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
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
      </CardContent>
    </Card>
  );
}
