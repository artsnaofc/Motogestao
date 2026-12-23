import React, { useState } from 'react';
import {
  Plus,
  ChevronUp,
  ChevronDown,
  Pencil,
  Trash2,
  Lock,
  Check,
  Car,
  Bike,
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
  Wallet,
  CreditCard,
  ShoppingCart,
  Home,
  Settings,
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
  Gauge,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { isCategoryProtected } from '../../hooks/useProfileSettings';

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

function inferIconName(categoryName?: string): string {
  const n = (categoryName || '').toLowerCase();
  if (!n) return 'Landmark';
  if (n.includes('combust') || n.includes('gasol') || n.includes('etanol')) return 'Fuel';
  if (n.includes('pizza')) return 'Pizza';
  if (n.includes('manut') || n.includes('oficina') || n.includes('revis') || n.includes('óleo') || n.includes('oleo')) return 'Wrench';
  if (n.includes('pedág') || n.includes('pedag')) return 'MapPin';
  if (n.includes('ifood') || n.includes('uber') || n.includes('99') || n.includes('moto') || n.includes('entrega')) return 'Bike';
  if (n.includes('frete') || n.includes('carro')) return 'Truck';
  if (n.includes('gorjeta') || n.includes('bônus') || n.includes('bonus')) return 'DollarSign';
  if (n.includes('aliment') || n.includes('lanche') || n.includes('restaur') || n.includes('comida')) return 'Utensils';
  if (n.includes('internet') || n.includes('plano') || n.includes('wi-fi') || n.includes('wifi')) return 'Wifi';
  if (n.includes('celular') || n.includes('telefone')) return 'Phone';
  if (n.includes('equip') || n.includes('capacete') || n.includes('bag')) return 'Shield';
  if (n.includes('mercado') || n.includes('compra')) return 'ShoppingCart';
  if (n.includes('casa') || n.includes('aluguel') || n.includes('moradia')) return 'Home';
  if (n.includes('saúde') || n.includes('saude') || n.includes('farm') || n.includes('medic')) return 'Hospital';
  if (n.includes('particular')) return 'Briefcase';
  return 'Landmark';
}

export const getIconByName = (name?: string, categoryName?: string) => {
  if (name) {
    const found = AVAILABLE_ICONS.find((i) => i.name === name);
    if (found) return found.icon;
  }
  const inferred = inferIconName(categoryName);
  return AVAILABLE_ICONS.find((i) => i.name === inferred)?.icon || Landmark;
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
  moveCategory: (
    type: 'income' | 'personal' | 'operational',
    index: number,
    direction: 'up' | 'down'
  ) => void;
  confirmEditCategory: (type: 'income' | 'personal' | 'operational', cat: string) => void;
  confirmRemoveCategory: (type: 'income' | 'personal' | 'operational', cat: string) => void;
  handleUpdateIcon: (cat: string, iconName: string) => void;
  toggleCategoryKm: (cat: string) => void;
}

interface CategorySectionProps {
  type: 'income' | 'operational' | 'personal';
  title: string;
  description: string;
  categories: string[];
  newValue: string;
  setNewValue: (val: string) => void;
  placeholder: string;
  categoryIcons: Record<string, string>;
  categoriesWithKm: string[];
  addCategory: (type: 'income' | 'personal' | 'operational') => void;
  moveCategory: (
    type: 'income' | 'personal' | 'operational',
    index: number,
    direction: 'up' | 'down'
  ) => void;
  confirmEditCategory: (type: 'income' | 'personal' | 'operational', cat: string) => void;
  confirmRemoveCategory: (type: 'income' | 'personal' | 'operational', cat: string) => void;
  handleUpdateIcon: (cat: string, iconName: string) => void;
  toggleCategoryKm: (cat: string) => void;
}

function CategorySection({
  type,
  title,
  description,
  categories,
  newValue,
  setNewValue,
  placeholder,
  categoryIcons,
  categoriesWithKm,
  addCategory,
  moveCategory,
  confirmEditCategory,
  confirmRemoveCategory,
  handleUpdateIcon,
  toggleCategoryKm,
}: CategorySectionProps) {
  const [openIconFor, setOpenIconFor] = useState<string | null>(null);

  return (
    <div className="p-5 sm:p-6 space-y-4">
      <div className="flex items-baseline justify-between gap-2 flex-wrap">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {title}
            <span className="ml-2 text-xs font-normal text-muted-foreground tabular-nums">
              {categories.length}
            </span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        </div>
      </div>

      {/* Add new category */}
      <div className="flex items-center gap-2">
        <Input
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          placeholder={placeholder}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addCategory(type);
            }
          }}
          className="h-9 rounded-xl bg-background border-border/80 text-xs"
        />
        <Button
          type="button"
          size="sm"
          onClick={() => addCategory(type)}
          disabled={!newValue.trim()}
          className="h-9 px-3.5 rounded-xl text-xs font-medium shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 mr-1" />
          Adicionar
        </Button>
      </div>

      {/* Hairline list of categories */}
      {categories.length === 0 ? (
        <p className="text-xs text-muted-foreground py-3">Nenhuma categoria cadastrada.</p>
      ) : (
        <div className="rounded-xl border border-border/70 divide-y divide-border/50 overflow-hidden bg-background/40">
          {categories.map((cat, idx) => {
            const Icon = getIconByName(categoryIcons[cat], cat);
            const protectedCat = isCategoryProtected(type, cat);
            const usesKm = categoriesWithKm.includes(cat);

            return (
              <div
                key={`${type}-${cat}`}
                className="px-3 py-2.5 flex items-center justify-between gap-2 hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Popover
                    open={openIconFor === cat}
                    onOpenChange={(open) => setOpenIconFor(open ? cat : null)}
                  >
                    <PopoverTrigger
                      type="button"
                      title="Alterar ícone"
                      aria-label={`Alterar ícone de ${cat}`}
                      className="h-8 w-8 rounded-lg bg-muted/70 hover:bg-primary/10 hover:text-primary text-foreground/80 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    >
                      <Icon className="w-4 h-4" />
                    </PopoverTrigger>
                    <PopoverContent className="w-64 p-3 rounded-2xl" align="start">
                      <p className="text-xs font-medium text-muted-foreground mb-2">
                        Escolher ícone para {cat}
                      </p>
                      <div className="grid grid-cols-6 gap-1 max-h-48 overflow-y-auto">
                        {AVAILABLE_ICONS.map((item) => {
                          const ItemIcon = item.icon;
                          const isCurrent = categoryIcons[cat] === item.name;
                          return (
                            <button
                              key={item.name}
                              type="button"
                              title={item.name}
                              onClick={() => {
                                handleUpdateIcon(cat, item.name);
                                setOpenIconFor(null);
                              }}
                              className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'bg-primary text-primary-foreground'
                                  : 'hover:bg-muted text-foreground/80'
                              }`}
                            >
                              <ItemIcon className="w-4 h-4" />
                            </button>
                          );
                        })}
                      </div>
                    </PopoverContent>
                  </Popover>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm font-medium text-foreground truncate">{cat}</span>
                      {protectedCat && (
                        <Lock
                          className="w-3 h-3 text-muted-foreground/70 shrink-0"
                          aria-label="Categoria essencial do sistema"
                        />
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  {type === 'income' && (
                    <button
                      type="button"
                      onClick={() => toggleCategoryKm(cat)}
                      title={usesKm ? 'Remover campo de KM' : 'Exigir campo de KM'}
                      className={`h-7 px-2 rounded-lg text-[11px] font-medium mr-1 inline-flex items-center gap-1 transition-colors cursor-pointer ${
                        usesKm
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      <Gauge className="w-3 h-3" />
                      KM
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => moveCategory(type, idx, 'up')}
                    disabled={idx === 0}
                    aria-label={`Mover ${cat} para cima`}
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 cursor-pointer disabled:cursor-default"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveCategory(type, idx, 'down')}
                    disabled={idx === categories.length - 1}
                    aria-label={`Mover ${cat} para baixo`}
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 cursor-pointer disabled:cursor-default"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>

                  {!protectedCat && (
                    <>
                      <button
                        type="button"
                        onClick={() => confirmEditCategory(type, cat)}
                        aria-label={`Renomear ${cat}`}
                        className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmRemoveCategory(type, cat)}
                        aria-label={`Excluir ${cat}`}
                        className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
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
    <section className="rounded-2xl border border-border/80 bg-card overflow-hidden divide-y divide-border/60">
      <div className="px-5 py-4 sm:px-6">
        <h2 className="text-base font-semibold text-foreground">Categorias e odômetro</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Personalize nomes, ícones, ordem de exibição e marque quais ganhos pedem quilometragem inicial e final.
        </p>
      </div>

      <CategorySection
        type="income"
        title="Ganhos"
        description="Fontes de renda e plataformas exibidas nos lançamentos de entrada."
        categories={incomeCategories}
        newValue={newIncomeCat}
        setNewValue={setNewIncomeCat}
        placeholder="Nova categoria de ganho"
        categoryIcons={categoryIcons}
        categoriesWithKm={categoriesWithKm}
        addCategory={addCategory}
        moveCategory={moveCategory}
        confirmEditCategory={confirmEditCategory}
        confirmRemoveCategory={confirmRemoveCategory}
        handleUpdateIcon={handleUpdateIcon}
        toggleCategoryKm={toggleCategoryKm}
      />

      <CategorySection
        type="operational"
        title="Despesas operacionais"
        description="Custos diretamente ligados ao trabalho e ao veículo."
        categories={operationalCategories}
        newValue={newOperationalCat}
        setNewValue={setNewOperationalCat}
        placeholder="Nova despesa operacional"
        categoryIcons={categoryIcons}
        categoriesWithKm={categoriesWithKm}
        addCategory={addCategory}
        moveCategory={moveCategory}
        confirmEditCategory={confirmEditCategory}
        confirmRemoveCategory={confirmRemoveCategory}
        handleUpdateIcon={handleUpdateIcon}
        toggleCategoryKm={toggleCategoryKm}
      />

      <CategorySection
        type="personal"
        title="Despesas pessoais"
        description="Gastos do dia a dia fora da operação do veículo."
        categories={personalCategories}
        newValue={newPersonalCat}
        setNewValue={setNewPersonalCat}
        placeholder="Nova despesa pessoal"
        categoryIcons={categoryIcons}
        categoriesWithKm={categoriesWithKm}
        addCategory={addCategory}
        moveCategory={moveCategory}
        confirmEditCategory={confirmEditCategory}
        confirmRemoveCategory={confirmRemoveCategory}
        handleUpdateIcon={handleUpdateIcon}
        toggleCategoryKm={toggleCategoryKm}
      />

      {/* Quick summary of KM-enabled categories */}
      <div className="px-5 py-4 sm:px-6 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-foreground">Categorias com registro de KM</h3>
          <span className="text-xs text-muted-foreground tabular-nums">
            {categoriesWithKm.length} selecionada(s)
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {incomeCategories.map((cat) => {
            const active = categoriesWithKm.includes(cat);
            return (
              <button
                key={`km-chip-${cat}`}
                type="button"
                onClick={() => toggleCategoryKm(cat)}
                className={`h-8 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background text-muted-foreground border-border/70 hover:text-foreground hover:bg-muted/50'
                }`}
              >
                {active && <Check className="w-3 h-3" />}
                {cat}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
