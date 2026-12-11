import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { cacheManager } from '../lib/cacheManager';
import { getEffectiveUserId } from '../lib/authUtils';
import { motion } from 'motion/react';
import { supabase } from '../lib/supabase';
import { Transaction, ReserveTransaction } from '../types';
import { format, parseISO, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subMonths, addMonths, isWithinInterval, startOfYear, endOfYear, subYears, addYears, subDays, addDays, differenceInCalendarDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Loader2, 
  Trash, 
  Edit2, 
  Search, 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  Filter, 
  Calendar, 
  PiggyBank, 
  Wrench, 
  ShieldAlert, 
  Car, 
  Coins, 
  Sparkles, 
  Heart, 
  Briefcase,
  Bike,
  Package,
  ShoppingBag,
  Fuel,
  Coffee,
  Wifi,
  Utensils,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  FileText,
  Percent,
  CheckCircle2,
  Clock,
  Navigation,
  Shield,
  ShieldCheck,
  Gauge,
  Gift,
  Plane,
  GraduationCap,
  Laptop,
  Stethoscope,
  Hammer,
  Home,
  Award,
  Download,
  BarChart2,
  CheckSquare,
  Square,
  X,
  Layers,
  Zap,
  SlidersHorizontal,
  CalendarClock,
  AlertCircle,
  Check,
  RefreshCw,
  RotateCcw,
  Globe,
  Landmark,
  Eye,
  EyeOff,
  CreditCard
} from 'lucide-react';
import { ExecutiveReportModal } from '../components/ExecutiveReportModal';
import { TransactionDetailView } from '../components/history/TransactionDetailView';
import { isOperationalCategory, getActiveRuleForDate, iconOptions, findMatchingReserveForExpense, buildLinkedReserveTxIdSet, isReserveOrNonOperatingTx, doesExpenseCountForLiquido } from '../components/reserves/reserveUtils';
import {
  planningStorage,
  CreditCardConfig,
  ExpenseBudgetsMap,
  computeCardStatementDueDate,
  extractCardTagFromTransaction,
} from '../lib/planningStorage';
import {
  computeExpenseWindowTotals,
  getAllConfiguredBudgetStatuses,
  resolveBudgetWindowOptionsForPeriod,
} from '../lib/budgetUtils';
import { BudgetLimitsModal } from '../components/BudgetLimitsModal';
import { BudgetOverviewPanel, CategoryBudgetBadge } from '../components/BudgetProgressComponents';
import { 
  getPaymentStatusMeta, 
  formatRecurrenceFrequency, 
  calculateNextOccurrence, 
  generateUUID, 
  getFrequencyLabel, 
  isAutoRenewRecurring,
  hasExistingNextOccurrence,
  buildNextRecurringTransaction,
  buildNextRecurringReserveTransaction,
  stripRecurrenceSuffix,
  RecurrenceFrequency 
} from '../lib/recurrenceUtils';
import { syncQueueManager } from '../lib/syncQueue';
import { getTodayLocalDateStr, addBusinessDays, formatLocalDateBR } from '../lib/utils';
import {
  compareByDateTimeAsc,
  compareByDateTimeDesc,
  getCurrentLocalTimeStr,
  getEffectiveItemTime,
  setTxTimeEntry,
  setRtTimeEntry,
} from '../lib/timeUtils';
import {
  getInvestmentTransactionNetAmount,
  isInvestmentPurchaseReserveUse,
  isInvestmentSaleReserveAporte,
} from '../lib/investmentCalculations';
import { VehicleSelect } from '../components/VehicleSelect';
import { useVehicles } from '../contexts/VehiclesContext';
import { isVehicleRelatedCategory } from '../lib/vehicleUtils';

const HISTORY_FILTERS_KEY = 'motogestao_history_filters_v2';

const loadSavedFilters = () => {
  return cacheManager.get<any>(HISTORY_FILTERS_KEY) || null;
};

const normalizeSearchText = (str: string | number | undefined | null): string => {
  if (str === undefined || str === null) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
};

const getCategoryMeta = (category: string, type: 'income' | 'expense') => {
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
    if (normalized.includes('combustível') || normalized.includes('gasolina') || normalized.includes('álcool') || normalized.includes('combustivel')) {
      return { icon: Fuel, color: 'text-amber-500 bg-amber-500/10 border-amber-500/20' };
    }
    if (normalized.includes('manutenção') || normalized.includes('manutencao') || normalized.includes('oficina') || normalized.includes('peça') || normalized.includes('pneu')) {
      return { icon: Wrench, color: 'text-blue-500 bg-blue-500/10 border-blue-500/20' };
    }
    if (normalized.includes('aliment') || normalized.includes('almoço') || normalized.includes('almoco') || normalized.includes('jantar') || normalized.includes('lanche')) {
      return { icon: Utensils, color: 'text-orange-500 bg-orange-500/10 border-orange-500/20' };
    }
    if (normalized.includes('internet') || normalized.includes('plano') || normalized.includes('celular') || normalized.includes('telefone')) {
      return { icon: Wifi, color: 'text-violet-500 bg-violet-500/10 border-violet-500/20' };
    }
    if (normalized.includes('equipamento') || normalized.includes('bag') || normalized.includes('capacete') || normalized.includes('suporte')) {
      return { icon: ShieldAlert, color: 'text-zinc-500 bg-zinc-500/10 border-zinc-500/20' };
    }
    return { icon: TrendingDown, color: 'text-rose-500 bg-rose-500/10 border-rose-500/20' };
  }
};
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CurrencyInput } from '../components/CurrencyInput';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { toast } from '@/lib/toast';
import { useData } from '../contexts/DataContext';

const parseLocalDate = (dateStr: string | Date | undefined | null): Date => {
  if (!dateStr) return new Date();
  if (dateStr instanceof Date) return dateStr;
  
  // Format: YYYY-MM-DD
  if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [year, month, day] = dateStr.split('-').map(Number);
    // Use midday (12:00:00) to safely prevent timezone shift bugs
    return new Date(year, month - 1, day, 12, 0, 0, 0);
  }
  
  // Format: YYYY-MM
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

interface CollapsibleContributionsBlockProps {
  contributions: { reserve: any; amount: number }[];
  formatCurrency: (val: any) => string;
}

function CollapsibleContributionsBlock({ contributions, formatCurrency }: CollapsibleContributionsBlockProps) {
  const [isOpen, setIsOpen] = useState(false);
  const totalAmount = contributions.reduce((acc, c) => acc + Number(c.amount), 0);

  return (
    <div className="p-2 bg-indigo-500/[0.015] dark:bg-indigo-500/[0.005] rounded-xl border border-indigo-500/10 transition-all duration-200">
      {/* Header / Clickable Toggle */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-2 text-left focus:outline-none group/btn"
      >
        <div className="flex items-center gap-1.5 overflow-hidden">
          <PiggyBank className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <div className="flex flex-col min-w-0">
            <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-wider leading-none flex items-center gap-1">
              Aportes Sugeridos
              <span className="text-[9px] font-bold px-1 py-0.2 bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-full shrink-0 leading-none">
                {contributions.length}
              </span>
            </span>
            {!isOpen && (
              <span className="text-[9px] text-muted-foreground truncate leading-none mt-0.5">
                Simulação de regras ativas
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 font-mono">
            {formatCurrency(totalAmount)}
          </span>
          {isOpen ? (
            <ChevronUp className="w-3.5 h-3.5 text-indigo-500/80 group-hover/btn:text-indigo-600 transition-colors" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-indigo-500/80 group-hover/btn:text-indigo-600 transition-colors" />
          )}
        </div>
      </button>

      {/* Collapsible Details */}
      {isOpen && (
        <div className="mt-2 pt-2 border-t border-indigo-500/10 space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
          <p className="text-[8.5px] text-muted-foreground leading-relaxed">
            Valores simulados pelas regras — não retirados de seu saldo real.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
            {contributions.map(({ reserve, amount }) => {
              const IconComponent = iconOptions[reserve.icon as keyof typeof iconOptions] || PiggyBank;
              return (
                <div key={reserve.id} className="flex items-center justify-between p-1.5 bg-card/60 rounded-lg border border-border/40 hover:border-indigo-500/20 transition-all">
                  <div className="flex items-center gap-1.5 overflow-hidden mr-2">
                    <div 
                      className="w-4 h-4 rounded flex items-center justify-center text-white shrink-0 font-bold"
                      style={{ backgroundColor: reserve.color }}
                    >
                      <IconComponent className="w-2.5 h-2.5" />
                    </div>
                    <span className="font-bold text-foreground text-[9px] truncate leading-tight">{reserve.name}</span>
                  </div>
                  <span className="text-[9px] font-extrabold shrink-0 text-indigo-500 font-mono">
                    {formatCurrency(amount)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface CollapsibleCashFlowBlockProps {
  displayAmount: number;
  fuelCost: number;
  transactionNet: number;
  pocketRest: number;
  sumContributions: number;
  pizzariaBreakdown: any;
  formatCurrency: (val: any) => string;
}

function CollapsibleCashFlowBlock({
  displayAmount,
  fuelCost,
  transactionNet,
  pocketRest,
  sumContributions,
  pizzariaBreakdown,
  formatCurrency
}: CollapsibleCashFlowBlockProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative overflow-hidden p-2 bg-muted/35 dark:bg-muted/10 border border-border/40 rounded-xl transition-all duration-200">
      {/* Clickable Header */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-1.5 text-left focus:outline-none group/cf"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Coins className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <div className="flex flex-col min-w-0">
            <span className="text-[10px] font-black text-foreground uppercase tracking-wider leading-none">
              Fluxo Real vs. Planejado
            </span>
            {!isOpen && (
              <span className="text-[9px] text-muted-foreground truncate leading-none mt-1 flex items-center gap-1">
                <span>Bruto: <strong className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">+{formatCurrency(displayAmount)}</strong></span>
                <span className="opacity-40">•</span>
                <span>Líq: <strong className="text-blue-600 dark:text-blue-400 font-mono font-bold">{formatCurrency(transactionNet)}</strong></span>
                {sumContributions > 0 && (
                  <>
                    <span className="opacity-40">•</span>
                    <span>Livre: <strong className="text-amber-600 dark:text-amber-400 font-mono font-bold">{formatCurrency(pocketRest)}</strong></span>
                  </>
                )}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isOpen ? (
            <ChevronUp className="w-3.5 h-3.5 text-muted-foreground/80 group-hover/cf:text-foreground transition-colors" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground/80 group-hover/cf:text-foreground transition-colors" />
          )}
        </div>
      </button>

      {/* Expanded Content */}
      {isOpen && (
        <div className="mt-2 pt-2 border-t border-border/40 space-y-2 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="space-y-1.5 text-[10px]">
            {/* 1. Bruto */}
            <div className="flex justify-between items-center text-foreground font-medium">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-muted-foreground">1. Faturamento Bruto:</span>
              </div>
              <span className="font-extrabold text-emerald-500 font-mono">+{formatCurrency(displayAmount)}</span>
            </div>

            {pizzariaBreakdown && (
              <div className="ml-3 p-1.5 bg-card/60 dark:bg-card/30 rounded-lg border border-border/30 space-y-1 text-[9px] text-muted-foreground font-mono">
                <div className="flex justify-between">
                  <span>• Diária de Apoio:</span>
                  <span className="font-bold text-foreground">{formatCurrency(pizzariaBreakdown.diaria)}</span>
                </div>
                <div className="flex justify-between">
                  <span>• Bairro ({pizzariaBreakdown.dels}x):</span>
                  <span className="font-bold text-foreground">
                    {pizzariaBreakdown.dels <= pizzariaBreakdown.baseDels ? 'Incluso' : `+${formatCurrency(pizzariaBreakdown.valorEntregas)}`}
                  </span>
                </div>
                {pizzariaBreakdown.out > 0 && (
                  <div className="flex justify-between">
                    <span>• Fora Bairro ({pizzariaBreakdown.out}x):</span>
                    <span className="font-bold text-indigo-500">+{formatCurrency(pizzariaBreakdown.valorForaBairro)}</span>
                  </div>
                )}
              </div>
            )}

            {/* 2. Combustivel */}
            {fuelCost > 0 && (
              <div className="flex justify-between items-center font-medium">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                  <span className="text-muted-foreground">2. Combustível Estimado:</span>
                </div>
                <span className="font-extrabold text-rose-500 font-mono">-{formatCurrency(fuelCost)}</span>
              </div>
            )}

            {/* 3. Liquido Real */}
            <div className="flex justify-between items-center p-1.5 rounded-lg bg-blue-500/5 dark:bg-blue-500/10 border border-blue-500/15 font-bold">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                <span className="text-blue-600 dark:text-blue-400">3. Lucro Líquido Real:</span>
              </div>
              <span className="font-extrabold text-blue-600 dark:text-blue-400 font-mono">{formatCurrency(transactionNet)}</span>
            </div>

            {/* 4. Retencao */}
            {sumContributions > 0 && (
              <>
                <div className="flex justify-between items-center font-medium">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                    <span className="text-muted-foreground">4. Retenção de Reservas:</span>
                  </div>
                  <span className="font-extrabold text-indigo-500 font-mono">-{formatCurrency(sumContributions)}</span>
                </div>

                {/* 5. Sobra Livre */}
                <div className="flex justify-between items-center p-1.5 rounded-lg bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/15 font-bold">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                    <span className="text-amber-600 dark:text-amber-400">5. Sobra Livre Estimada:</span>
                  </div>
                  <span className="font-extrabold text-amber-600 dark:text-amber-400 font-mono">{formatCurrency(pocketRest)}</span>
                </div>
              </>
            )}
          </div>

          {sumContributions > 0 && (
            <p className="text-[8.5px] leading-relaxed text-muted-foreground bg-indigo-500/[0.015] p-1.5 rounded-lg border border-indigo-500/5">
              💡 As regras são para simulação. Efetive os depósitos manualmente na aba de <strong>Reservas</strong>.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function History() {
  const { transactions, setTransactions, updateTransaction, deleteTransaction, settings, loading, refreshData, globalPeriod, setGlobalPeriod, customDateRange, setCustomDateRange, hideValues, reserves, reserveTransactions, setReserveTransactions, investmentTransactions, addReserveTransaction, deleteReserveTransaction, updateReserveTransaction, quotes, dividends, deleteInvestmentTransaction, deleteDividend } = useData();

  const [searchParams, setSearchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight');
  const hasHighlightedRef = React.useRef<string | null>(null);

  const [historyUserId, setHistoryUserId] = useState<string>('');
  const [cards, setCards] = useState<CreditCardConfig[]>([]);
  const [txCardMap, setTxCardMap] = useState<Record<string, string>>({});
  const [expenseBudgets, setExpenseBudgets] = useState<ExpenseBudgetsMap>({});
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [budgetFocusCategory, setBudgetFocusCategory] = useState<string | null>(null);
  const [showBudgetsPanel, setShowBudgetsPanel] = useState(false);

  React.useEffect(() => {
    let activeUid = '';
    const hydratePlanning = (uid: string) => {
      setCards(planningStorage.getCards(uid));
      setTxCardMap(planningStorage.getTxCardMap(uid));
      setExpenseBudgets(planningStorage.getExpenseBudgets(uid));
    };
    getEffectiveUserId().then(uid => {
      const effectiveUid = uid || 'default';
      activeUid = effectiveUid;
      setHistoryUserId(effectiveUid);
      hydratePlanning(effectiveUid);
    });
    const handleSync = (e: Event) => {
      const detailUid = (e as CustomEvent)?.detail?.userId;
      const targetUid = detailUid || activeUid || 'default';
      hydratePlanning(targetUid);
    };
    window.addEventListener('planning_data_synced', handleSync);
    return () => window.removeEventListener('planning_data_synced', handleSync);
  }, []);

  const allBudgetCategories = useMemo(() => {
    const set = new Set<string>([
      ...(settings?.operational_expense_categories || ['Combustível', 'Pedágio', 'Manutenção']),
      ...(settings?.personal_expense_categories || ['Alimentação', 'Plano de Internet', 'Equipamento', 'Moradia', 'Lazer', 'Saúde', 'Transporte Pessoal', 'Outras Despesas']),
      ...(settings?.expense_categories || []),
      ...Object.keys(expenseBudgets).filter(k => k !== '__ALL__'),
    ]);
    set.delete('Aporte Reserva');
    set.delete('Compra de Investimentos');
    return Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [settings?.operational_expense_categories, settings?.personal_expense_categories, settings?.expense_categories, expenseBudgets]);

  const handleOpenBudgetModal = (focusCat: string | null = null) => {
    setBudgetFocusCategory(focusCat);
    setShowBudgetModal(true);
  };

  // Saved filters from localStorage
  const savedFilters = useMemo(() => loadSavedFilters(), []);

  // Filters
  const [searchTerm, setSearchTerm] = useState(savedFilters?.searchTerm || '');
  const [searchAllPeriods, setSearchAllPeriods] = useState<boolean>(savedFilters?.searchAllPeriods ?? true);
  const [filterType, setFilterType] = useState(savedFilters?.filterType || 'all');
  const [filterCategory, setFilterCategory] = useState(searchParams.get('category') || savedFilters?.filterCategory || 'all');
  const [filterStatus, setFilterStatus] = useState(savedFilters?.filterStatus || 'all');
  const [filterPaymentStatus, setFilterPaymentStatus] = useState(savedFilters?.filterPaymentStatus || 'all');
  const [minAmount, setMinAmount] = useState(savedFilters?.minAmount || '');
  const [maxAmount, setMaxAmount] = useState(savedFilters?.maxAmount || '');
  const [sortBy, setSortBy] = useState(savedFilters?.sortBy || 'date-desc');
  const [showAdvanced, setShowAdvanced] = useState(savedFilters?.showAdvanced || false);
  const [showFuture, setShowFuture] = useState<boolean>(() => Boolean(
    savedFilters?.showFuture ||
    savedFilters?.filterPaymentStatus === 'pending' ||
    savedFilters?.filterStatus === 'scheduled' ||
    savedFilters?.filterStatus === 'scheduled_30' ||
    savedFilters?.filterStatus === 'scheduled_90'
  ));
  const [hideIgnored, setHideIgnored] = useState<boolean>(() => Boolean(savedFilters?.hideIgnored ?? false));

  const expenseWindowTotals = useMemo(
    () =>
      computeExpenseWindowTotals(
        transactions,
        reserveTransactions,
        resolveBudgetWindowOptionsForPeriod(globalPeriod, customDateRange, {
          includeIgnored: !hideIgnored,
          reserves,
        })
      ),
    [transactions, reserveTransactions, globalPeriod, customDateRange, hideIgnored, reserves]
  );

  const budgetSummaryMeta = useMemo(
    () => getAllConfiguredBudgetStatuses(expenseBudgets, expenseWindowTotals),
    [expenseBudgets, expenseWindowTotals]
  );

  // Source filters
  const [includeCash, setIncludeCash] = useState(savedFilters?.includeCash ?? true);
  const [includeReserves, setIncludeReserves] = useState(savedFilters?.includeReserves ?? true);
  const [includeInvestments, setIncludeInvestments] = useState(savedFilters?.includeInvestments ?? true);
  const [filterReserveId, setFilterReserveId] = useState(savedFilters?.filterReserveId || 'all');
  const [filterTicker, setFilterTicker] = useState(savedFilters?.filterTicker || 'all');

  // Executive Report & Batch Selection States
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [activeQuickChip, setActiveQuickChip] = useState(savedFilters?.activeQuickChip || 'all');

  // Quick Settle & Agenda / Series Reconciliation States
  const [settleItem, setSettleItem] = useState<Transaction | null>(null);
  const [settlePaymentDate, setSettlePaymentDate] = useState<string>(getTodayLocalDateStr());
  const [settlePaymentTime, setSettlePaymentTime] = useState<string>(() => getCurrentLocalTimeStr());
  const [settleReserveId, setSettleReserveId] = useState<string>('__cash__');
  const [isSettling, setIsSettling] = useState(false);
  const [instantSettlingId, setInstantSettlingId] = useState<string | null>(null);
  const [showBillsAgenda, setShowBillsAgenda] = useState(false);
  const [agendaFilterBucket, setAgendaFilterBucket] = useState<'all' | 'overdue' | 'next7' | 'next30' | 'later'>('all');
  const [settleSeriesItem, setSettleSeriesItem] = useState<Transaction | null>(null);
  const [settleSeriesCount, setSettleSeriesCount] = useState<number>(2);
  const [settleSeriesDate, setSettleSeriesDate] = useState<string>(getTodayLocalDateStr());
  const [isSettlingSeries, setIsSettlingSeries] = useState(false);

  const handleOpenSettle = (t: Transaction) => {
    setSettleItem(t);
    setSettlePaymentDate(getTodayLocalDateStr());
    setSettlePaymentTime(getCurrentLocalTimeStr());
    if ((t as any).isReserveTx && (t as any).reserveId) {
      setSettleReserveId((t as any).reserveId);
    } else {
      setSettleReserveId('__cash__');
    }
  };

  const handleConfirmSettle = async () => {
    if (!settleItem || isSettling) return;
    setIsSettling(true);
    try {
      const effectiveUid = historyUserId || (await getEffectiveUserId()) || settleItem.user_id || 'local';
      const isReserveTx = Boolean((settleItem as any).isReserveTx);
      const finalPaymentDate = settlePaymentDate || getTodayLocalDateStr();
      const finalPaymentTime = settlePaymentTime || getEffectiveItemTime(settleItem) || getCurrentLocalTimeStr();
      const matchedCardId = extractCardTagFromTransaction(settleItem as any, txCardMap, cards);
      const matchedCardObj = matchedCardId ? cards.find(c => c.id === matchedCardId) || null : null;
      const rawDesc = ((settleItem as any).rawDescription || settleItem.description || settleItem.category || '').trim();
      const cleanDesc = rawDesc.replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim() || settleItem.category || 'Conta quitada';
      const cardTaggedDesc = matchedCardObj ? `[Cartão ${matchedCardObj.name}] ${cleanDesc}` : rawDesc || cleanDesc;

      if (isReserveTx) {
        if (settleReserveId !== '__cash__') {
          const targetResId = settleReserveId || (settleItem as any).reserveId;
          await updateReserveTransaction(settleItem.id, {
            reserve_id: targetResId,
            description: cardTaggedDesc,
            payment_status: 'paid',
            payment_date: finalPaymentDate,
            time: finalPaymentTime,
          });
          if (matchedCardId) {
            planningStorage.linkTxsToCard(effectiveUid, [settleItem.id], matchedCardId);
            setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
          }
        } else {
          // Convert ReserveTx -> Cash/Card Transaction upon settling with Caixa Livre
          const newTxId = generateUUID();
          const baseDate = ((settleItem.due_date || settleItem.date || finalPaymentDate) as string).split('T')[0];
          const newTxPayload: Transaction = {
            id: newTxId,
            user_id: effectiveUid,
            type: 'expense',
            amount: Number(settleItem.amount),
            date: baseDate,
            time: finalPaymentTime,
            due_date: settleItem.due_date || baseDate,
            category: (settleItem as any).originalCategory || settleItem.category || 'Outros',
            description: cardTaggedDesc,
            payment_status: 'paid',
            payment_date: finalPaymentDate,
            card_id: matchedCardObj ? matchedCardObj.id : null,
            card_name: matchedCardObj ? matchedCardObj.name : null,
            is_recurring: Boolean(settleItem.is_recurring),
            recurrence_frequency: settleItem.recurrence_frequency,
            recurrence_installments: settleItem.recurrence_installments ?? null,
            recurrence_group_id: settleItem.recurrence_group_id ?? null,
            installment_number: settleItem.installment_number ?? null,
            installment_total: settleItem.installment_total ?? null,
            installment_index: (settleItem as any).installment_index ?? null,
            total_installments: (settleItem as any).total_installments ?? null,
            vehicle_id: settleItem.vehicle_id || null,
            ignore_in_charts: Boolean(settleItem.ignore_in_charts),
            created_at: new Date().toISOString(),
          };
          setTxTimeEntry(effectiveUid, newTxId, finalPaymentTime);
          syncQueueManager.enqueue('transactions', 'insert', newTxId, newTxPayload);
          setTransactions(prev => {
            const next = [newTxPayload, ...prev];
            cacheManager.set(`transactions_${effectiveUid}`, next, undefined, 'transactions');
            cacheManager.set('last_known_transactions', next, undefined, 'transactions');
            return next;
          });
          if (matchedCardObj) {
            planningStorage.linkTxsToCard(effectiveUid, [newTxId], matchedCardObj.id);
          }
          planningStorage.unlinkTxFromCard(effectiveUid, settleItem.id);
          setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
          await deleteReserveTransaction(settleItem.id, { silent: true });
        }
      } else if (settleItem.type === 'expense' && settleReserveId !== '__cash__') {
        const chosenReserve = (reserves || []).find(r => r.id === settleReserveId);
        const groupId = settleItem.recurrence_group_id || (isAutoRenewRecurring(settleItem) ? generateUUID() : null);
        const newRtId = await addReserveTransaction(
          {
            reserve_id: settleReserveId,
            type: 'utilizacao',
            amount: Number(settleItem.amount),
            date: settleItem.date,
            time: finalPaymentTime,
            due_date: settleItem.due_date || settleItem.date,
            category: settleItem.category,
            description: cardTaggedDesc,
            payment_status: 'paid',
            payment_date: finalPaymentDate,
            is_recurring: Boolean(settleItem.is_recurring),
            recurrence_frequency: settleItem.recurrence_frequency,
            recurrence_installments: settleItem.recurrence_installments ?? null,
            recurrence_group_id: groupId,
            installment_number: settleItem.installment_number ?? null,
            installment_total: settleItem.installment_total ?? null,
            installment_index: (settleItem as any).installment_index ?? null,
            total_installments: (settleItem as any).total_installments ?? null,
            vehicle_id: settleItem.vehicle_id || undefined,
            ignore_in_charts: Boolean(settleItem.ignore_in_charts),
          },
          { silent: true }
        );

        if (matchedCardId && newRtId) {
          planningStorage.linkTxsToCard(effectiveUid, [newRtId], matchedCardId);
        }
        planningStorage.unlinkTxFromCard(effectiveUid, settleItem.id);
        setTxCardMap(planningStorage.getTxCardMap(effectiveUid));

        await deleteTransaction(settleItem.id, { silent: true });

        if (isAutoRenewRecurring(settleItem) && groupId) {
          const baseDate = ((settleItem.due_date || settleItem.date || finalPaymentDate) as string).split('T')[0];
          const freq = settleItem.recurrence_frequency || 'monthly';
          const nextDate = calculateNextOccurrence(baseDate, freq, 1);
          const nextNum = (Number(settleItem.installment_number || (settleItem as any).installment_index || 1) || 1) + 1;
          const nextRtId = await addReserveTransaction(
            {
              reserve_id: settleReserveId,
              type: 'utilizacao',
              amount: Number(settleItem.amount),
              date: nextDate,
              time: finalPaymentTime,
              due_date: nextDate,
              category: settleItem.category,
              description: stripRecurrenceSuffix(cardTaggedDesc) || settleItem.category,
              payment_status: 'pending',
              payment_date: null,
              is_recurring: true,
              recurrence_frequency: freq,
              recurrence_installments: null,
              recurrence_group_id: groupId,
              installment_number: nextNum,
              installment_total: null,
              installment_index: nextNum,
              total_installments: null,
              vehicle_id: settleItem.vehicle_id || undefined,
              ignore_in_charts: Boolean(settleItem.ignore_in_charts),
            },
            { silent: true }
          );
          if (matchedCardId && nextRtId) {
            planningStorage.linkTxsToCard(effectiveUid, [nextRtId], matchedCardId);
            setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
          }
          if (newRtId) {
            toast.info(`Próxima conta recorrente agendada na reserva para ${format(parseLocalDate(nextDate), 'dd/MM/yyyy')}!`);
          }
        }
        toast.success(`Conta quitada usando a reserva "${chosenReserve?.name || 'Reserva'}"!`);
        setSettleItem(null);
        await refreshData(true);
        return;
      } else {
        await updateTransaction(settleItem.id, {
          payment_status: 'paid',
          payment_date: finalPaymentDate,
          time: finalPaymentTime,
        });
      }
      toast.success(settleItem.type === 'income' ? 'Entrada confirmada com sucesso!' : 'Despesa quitada com sucesso!');
      setSettleItem(null);
      await refreshData(true);
    } catch (err) {
      toast.error('Erro ao registrar quitação.');
    } finally {
      setIsSettling(false);
    }
  };

  const handleInstantSettle = async (t: Transaction) => {
    if (instantSettlingId) return;
    setInstantSettlingId(t.id);
    try {
      const isReserveTx = (t as any).isReserveTx;
      const todayStr = getTodayLocalDateStr();
      const nowTimeStr = getCurrentLocalTimeStr();
      if (isReserveTx) {
        await updateReserveTransaction(t.id, {
          payment_status: 'paid',
          payment_date: todayStr,
          time: nowTimeStr,
        });
      } else {
        await updateTransaction(t.id, {
          payment_status: 'paid',
          payment_date: todayStr,
          time: nowTimeStr,
        });
      }
      toast.success('Conta quitada com 1 clique!');
      await refreshData(true);
    } catch {
      toast.error('Erro ao quitar conta.');
    } finally {
      setInstantSettlingId(null);
    }
  };

  // Sync category or pending filter parameter from URL search params
  React.useEffect(() => {
    const urlCategory = searchParams.get('category');
    const urlFilter = searchParams.get('filter');
    if (urlCategory || urlFilter) {
      const newParams = new URLSearchParams(searchParams.toString());
      if (urlCategory) {
        setFilterCategory(urlCategory);
        newParams.delete('category');
      }
      if (urlFilter === 'pending') {
        setShowFuture(true);
        setFilterType('expense');
        setFilterPaymentStatus('pending');
        setFilterStatus('all');
        setSortBy('date-asc');
        setIncludeCash(true);
        setIncludeReserves(true);
        setIncludeInvestments(false);
        setActiveQuickChip('pending_expenses');
        setShowBillsAgenda(true);
        newParams.delete('filter');
      }
      setSearchParams(newParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Persistent filters: Auto-save state to cache
  React.useEffect(() => {
    const filterState = {
      searchTerm,
      searchAllPeriods,
      filterType,
      filterCategory,
      filterStatus,
      filterPaymentStatus,
      minAmount,
      maxAmount,
      sortBy,
      showAdvanced,
      showFuture,
      hideIgnored,
      includeCash,
      includeReserves,
      includeInvestments,
      filterReserveId,
      filterTicker,
      activeQuickChip,
    };
    cacheManager.set(HISTORY_FILTERS_KEY, filterState, undefined, 'settings');
  }, [
    searchTerm, searchAllPeriods, filterType, filterCategory, filterStatus, filterPaymentStatus, minAmount, maxAmount,
    sortBy, showAdvanced, showFuture, hideIgnored, includeCash, includeReserves, includeInvestments,
    filterReserveId, filterTicker, activeQuickChip
  ]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filterType !== 'all') count++;
    if (filterCategory !== 'all') count++;
    if (filterStatus !== 'all') count++;
    if (filterPaymentStatus !== 'all') count++;
    if (minAmount !== '') count++;
    if (maxAmount !== '') count++;
    if (sortBy !== 'date-desc') count++;
    if (!includeCash) count++;
    if (!includeReserves) count++;
    if (!includeInvestments) count++;
    if (filterReserveId !== 'all') count++;
    if (filterTicker !== 'all') count++;
    if (showFuture) count++;
    if (hideIgnored) count++;
    return count;
  }, [filterType, filterCategory, filterStatus, filterPaymentStatus, minAmount, maxAmount, sortBy, includeCash, includeReserves, includeInvestments, filterReserveId, filterTicker, showFuture, hideIgnored]);

  // Edit Modal
  const [editItem, setEditItem] = useState<Transaction | null>(null);
  const [saving, setSaving] = useState(false);
  const [editAmount, setEditAmount] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editType, setEditType] = useState<'income' | 'expense'>('income');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editPaymentStatus, setEditPaymentStatus] = useState<'paid' | 'pending'>('paid');
  const [editPaymentDate, setEditPaymentDate] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editCustomSecondaryDate, setEditCustomSecondaryDate] = useState(false);
  const [editIgnoreInCharts, setEditIgnoreInCharts] = useState(false);

  // Recurrence Edit States
  const [editIsRecurring, setEditIsRecurring] = useState(false);
  const [editRecurrenceMode, setEditRecurrenceMode] = useState<'auto' | 'fixed'>('auto');
  const [editRecurrenceFrequency, setEditRecurrenceFrequency] = useState<RecurrenceFrequency>('monthly');
  const [editRecurrenceInstallments, setEditRecurrenceInstallments] = useState('12');
  const [editGenerateFuture, setEditGenerateFuture] = useState(true);
  const [editApplyScope, setEditApplyScope] = useState<'single' | 'future' | 'all'>('single');
  const [editRecurrenceAmountMode, setEditRecurrenceAmountMode] = useState<'installment' | 'total'>('installment');
  
  const [editStartKm, setEditStartKm] = useState('');
  const [editEndKm, setEditEndKm] = useState('');
  const [editDeliveries, setEditDeliveries] = useState('');
  const [editOutOfNeighborhood, setEditOutOfNeighborhood] = useState('');

  const { vehicles } = useVehicles();
  const [editVehicleId, setEditVehicleId] = useState<string>('');
  const [showEditVehicleSelect, setShowEditVehicleSelect] = useState(false);

  const isEditCategoryVehicleRelated = useMemo(() => {
    if (!editCategory) return false;
    return isVehicleRelatedCategory(
      editCategory,
      editCategory === 'Pizzaria' ? 'pizzaria' : (editCategory === 'Frete do Dia' ? 'frete' : null),
      editType,
      settings
    );
  }, [editCategory, editType, settings]);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleGroupsCount, setVisibleGroupsCount] = useState(10);
  const [groupByType, setGroupByType] = useState<boolean>(true);

  // State for collapsible sub-groups
  const [collapsedSubGroups, setCollapsedSubGroups] = useState<Record<string, boolean>>({});

  const isSubGroupCollapsed = (dateKey: string, sgKey: string, stateMap = collapsedSubGroups) => {
    const fullKey = `${dateKey}-${sgKey}`;
    if (fullKey in stateMap) {
      return stateMap[fullKey];
    }
    // Default expansion rule:
    // Receitas, despesas operacionais e despesas pessoais -> expandidas por padrão (isCollapsed = false)
    // Reservas e investimentos -> recolhidos por padrão (isCollapsed = true)
    return sgKey === 'reserves' || sgKey === 'investments';
  };

  const toggleSubGroup = (dateKey: string, sgKey: string) => {
    const fullKey = `${dateKey}-${sgKey}`;
    setCollapsedSubGroups(prev => {
      const isCurrentlyCollapsed = isSubGroupCollapsed(dateKey, sgKey, prev);
      return { ...prev, [fullKey]: !isCurrentlyCollapsed };
    });
  };

  // Reset visible groups count when filter parameters change
  React.useEffect(() => {
    setVisibleGroupsCount(10);
  }, [searchTerm, filterType, filterCategory, filterStatus, minAmount, maxAmount, sortBy, includeCash, includeReserves, includeInvestments, filterReserveId, filterTicker, globalPeriod, hideIgnored]);

  // States for Editing Reserve Transactions & Card Linkage
  const [editIsReserve, setEditIsReserve] = useState(false);
  const [editReserveId, setEditReserveId] = useState('');
  const [editReserveTxType, setEditReserveTxType] = useState<'aporte' | 'utilizacao' | 'rendimento'>('aporte');
  const [editReserveCategory, setEditReserveCategory] = useState('');
  const [editUseReserve, setEditUseReserve] = useState(false);
  const [editCardId, setEditCardId] = useState<string>('__none__');
  const [editOriginalDate, setEditOriginalDate] = useState<string>('');

  const selectedReserve = (reserves || []).find(r => r.id === editReserveId);
  const activeReservesList = useMemo(() => (reserves || []).filter(r => r.status !== 'inactive'), [reserves]);

  const editGroupSiblings = useMemo(() => {
    const gid = editItem?.recurrence_group_id;
    if (!gid) return [];
    const pool: any[] = editIsReserve ? (reserveTransactions || []) : (transactions || []);
    return pool
      .filter(item => item.recurrence_group_id === gid)
      .sort((a, b) => {
        const ia = Number(a.installment_number || a.installment_index || 0);
        const ib = Number(b.installment_number || b.installment_index || 0);
        if (ia !== ib && ia > 0 && ib > 0) return ia - ib;
        return String(a.due_date || a.date || '').localeCompare(String(b.due_date || b.date || ''));
      });
  }, [editItem, editIsReserve, reserveTransactions, transactions]);

  // Custom Deletion Confirmation State
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleteConfirmType, setDeleteConfirmType] = useState<'transaction' | 'reserve_transaction' | 'investment_transaction' | 'dividend' | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const expenseCategories = settings?.expense_categories || ['Combustível', 'Manutenção', 'Alimentação', 'Plano de Internet', 'Equipamento', 'Outras Despesas', 'Outros'];
  const incomeCategories = settings?.income_categories || ['iFood', 'Uber', '99Moto', 'Particular', 'Gorjeta', 'Frete do Dia', 'Pizzaria', 'Outros'];

  const openEdit = (t: Transaction) => {
    const isRt = (t as any).isReserveTx || (t as any).isReserveAporte;
    const isReserveUse = t.is_reserve_use || (t as any).isReserveUseOriginal || t.description?.startsWith('[Reserva]') || (t as any).rawDescription?.startsWith('[Reserva]');

    const tAmount = (t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount;
    const tDescription = (t as any).rawDescription !== undefined ? (t as any).rawDescription : t.description;
    const normDate = (d?: string | null) => (d ? String(d).split('T')[0] : '');

    const initStatus = t.payment_status || 'paid';
    const initDate = normDate(t.date);
    const initPay = normDate(t.payment_date);
    const initDue = normDate(t.due_date);
    setEditPaymentStatus(initStatus);
    setEditPaymentDate(initPay || initDate);
    setEditDueDate(initDue || initDate);
    setEditCustomSecondaryDate(
      t.type === 'expense' && (initStatus === 'pending' ? Boolean(initDue && initDue !== initDate) : Boolean(initPay && initPay !== initDate))
    );

    const isRecurring = Boolean(t.is_recurring);
    setEditIsRecurring(isRecurring);
    setEditRecurrenceMode(isRecurring ? (isAutoRenewRecurring(t) ? 'auto' : 'fixed') : 'auto');
    setEditRecurrenceFrequency((t.recurrence_frequency as RecurrenceFrequency) || 'monthly');
    setEditRecurrenceInstallments(String(t.recurrence_installments || (t as any).total_installments || (t as any).installment_total || 12));
    setEditGenerateFuture(!isRecurring);
    setEditApplyScope('single');
    setEditRecurrenceAmountMode('installment');

    const detectedCardId = extractCardTagFromTransaction(t as any, txCardMap, cards) || '__none__';
    setEditCardId(detectedCardId);
    setEditOriginalDate(initDue || initDate);
    const cleanedDescForEdit = String(tDescription || '').replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim();

    if (isRt) {
      setEditIsReserve(true);
      setEditUseReserve(true);
      setEditItem(t);
      setEditReserveId((t as any).reserveId || activeReservesList[0]?.id || '');
      setEditReserveTxType((t as any).reserveTxType || 'aporte');
      setEditAmount(tAmount.toString());
      setEditDate(t.date);
      setEditTime(getEffectiveItemTime(t) || '');
      setEditDesc(cleanedDescForEdit);
      setEditReserveCategory((t as any).reserveCategory || (t as any).originalCategory || '');
      setEditVehicleId((t as any).vehicle_id || '');
      setEditIgnoreInCharts(false);
      setShowEditVehicleSelect(false);

      const matchRt = (reserveTransactions || []).find(r => r.id === t.id);
      if (matchRt) {
        const rtStatus = matchRt.payment_status || t.payment_status || 'paid';
        const rtBaseDate = normDate(matchRt.date || t.date);
        const rtPay = normDate(matchRt.payment_date || t.payment_date);
        const rtDue = normDate(matchRt.due_date || t.due_date);
        setEditTime(getEffectiveItemTime(matchRt) || getEffectiveItemTime(t) || '');
        setEditPaymentStatus(rtStatus);
        setEditPaymentDate(rtPay || rtBaseDate);
        setEditDueDate(rtDue || rtBaseDate);
        setEditOriginalDate(rtDue || rtBaseDate);
        setEditCustomSecondaryDate(
          (matchRt.type === 'utilizacao' || (t as any).reserveTxType === 'utilizacao') &&
          (rtStatus === 'pending' ? Boolean(rtDue && rtDue !== rtBaseDate) : Boolean(rtPay && rtPay !== rtBaseDate))
        );
        if ((matchRt as any).vehicle_id) {
          setEditVehicleId((matchRt as any).vehicle_id);
        }
        const isRec = Boolean(matchRt.is_recurring ?? t.is_recurring);
        setEditIsRecurring(isRec);
        setEditRecurrenceMode(isRec ? (isAutoRenewRecurring(matchRt) ? 'auto' : 'fixed') : 'auto');
        setEditRecurrenceFrequency((matchRt.recurrence_frequency || t.recurrence_frequency || 'monthly') as RecurrenceFrequency);
        setEditRecurrenceInstallments(String(matchRt.recurrence_installments || t.recurrence_installments || (t as any).total_installments || (t as any).installment_total || 12));
        setEditGenerateFuture(!isRec);
        setEditApplyScope('single');
        setEditIgnoreInCharts(Boolean(matchRt.ignore_in_charts ?? t.ignore_in_charts));
      } else {
        setEditIgnoreInCharts(Boolean(t.ignore_in_charts));
      }
    } else if (isReserveUse) {
      const matchRt = (reserveTransactions || []).find(
        rt => rt.type === 'utilizacao' && 
              rt.date === t.date && 
              Math.abs(Number(rt.amount) - Number(tAmount)) < 0.01
      );
      if (matchRt) {
        setEditIsReserve(true);
        setEditUseReserve(true);
        // Create virtual item with the correct matched ReserveTransaction ID so updateReserveTransaction works perfectly
        setEditItem({
          ...t,
          id: matchRt.id,
          is_recurring: matchRt.is_recurring,
          recurrence_frequency: matchRt.recurrence_frequency,
          recurrence_installments: matchRt.recurrence_installments,
          recurrence_group_id: matchRt.recurrence_group_id,
          installment_number: matchRt.installment_number || (matchRt as any).installment_index,
          installment_total: matchRt.installment_total || (matchRt as any).total_installments,
          payment_status: matchRt.payment_status,
          payment_date: matchRt.payment_date,
          due_date: matchRt.due_date,
        });
        setEditReserveId(matchRt.reserve_id);
        setEditReserveTxType('utilizacao');
        setEditAmount(matchRt.amount.toString());
        setEditDate(matchRt.date);
        setEditTime(getEffectiveItemTime(matchRt) || getEffectiveItemTime(t) || '');
        setEditDesc(
          matchRt.description
            ? matchRt.description.replace(/^\[Reserva\]\s*/, '').replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim()
            : ''
        );
        setEditReserveCategory(matchRt.category || '');
        setEditVehicleId(t.vehicle_id || (matchRt as any).vehicle_id || '');
        setShowEditVehicleSelect(false);

        const rtStatus = matchRt.payment_status || t.payment_status || 'paid';
        const rtBaseDate = normDate(matchRt.date || t.date);
        const rtPay = normDate(matchRt.payment_date || t.payment_date);
        const rtDue = normDate(matchRt.due_date || t.due_date);
        setEditPaymentStatus(rtStatus);
        setEditPaymentDate(rtPay || rtBaseDate);
        setEditDueDate(rtDue || rtBaseDate);
        setEditOriginalDate(rtDue || rtBaseDate);
        setEditCustomSecondaryDate(
          rtStatus === 'pending' ? Boolean(rtDue && rtDue !== rtBaseDate) : Boolean(rtPay && rtPay !== rtBaseDate)
        );
        const isRec = Boolean(matchRt.is_recurring ?? t.is_recurring);
        setEditIsRecurring(isRec);
        setEditRecurrenceMode(isRec ? (isAutoRenewRecurring(matchRt) ? 'auto' : 'fixed') : 'auto');
        setEditRecurrenceFrequency((matchRt.recurrence_frequency || t.recurrence_frequency || 'monthly') as RecurrenceFrequency);
        setEditRecurrenceInstallments(String(matchRt.recurrence_installments || t.recurrence_installments || (t as any).total_installments || (t as any).installment_total || 12));
        setEditGenerateFuture(!isRec);
        setEditApplyScope('single');
        setEditIgnoreInCharts(Boolean(matchRt.ignore_in_charts ?? t.ignore_in_charts));
      } else {
        // Fallback to normal transaction edit if no matching reserve transaction was found
        setEditIsReserve(false);
        setEditUseReserve(false);
        const matchRes = t.type === 'expense' ? findMatchingReserveForExpense(t.category, activeReservesList) : null;
        setEditReserveId(matchRes?.id || activeReservesList[0]?.id || '');
        setEditItem(t);
        setEditType(t.type);
        setEditAmount(tAmount.toString());
        setEditCategory(t.category);
        setEditDesc(cleanedDescForEdit);
        setEditDate(t.date);
        setEditTime(getEffectiveItemTime(t) || '');
        setEditStartKm(t.start_km?.toString() || '');
        setEditEndKm(t.end_km?.toString() || '');
        setEditDeliveries(t.deliveries?.toString() || '');
        setEditOutOfNeighborhood(t.out_of_neighborhood?.toString() || '');
        setEditVehicleId(t.vehicle_id || '');
        setEditIgnoreInCharts(Boolean(t.ignore_in_charts));
        setShowEditVehicleSelect(false);
      }
    } else {
      setEditIsReserve(false);
      setEditUseReserve(false);
      const matchRes = t.type === 'expense' ? findMatchingReserveForExpense(t.category, activeReservesList) : null;
      setEditReserveId(matchRes?.id || activeReservesList[0]?.id || '');
      setEditItem(t);
      setEditType(t.type);
      setEditAmount(tAmount.toString());
      setEditCategory(t.category);
      setEditDesc(cleanedDescForEdit);
      setEditDate(t.date);
      setEditTime(getEffectiveItemTime(t) || '');
      setEditStartKm(t.start_km?.toString() || '');
      setEditEndKm(t.end_km?.toString() || '');
      setEditDeliveries(t.deliveries?.toString() || '');
      setEditOutOfNeighborhood(t.out_of_neighborhood?.toString() || '');
      setEditVehicleId(t.vehicle_id || '');
      setEditIgnoreInCharts(Boolean(t.ignore_in_charts));
      setShowEditVehicleSelect(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem || saving) return;
    setSaving(true);
    
    if (editIsReserve) {
      try {
        const finalAmt = Number(editAmount);
        if (isNaN(finalAmt) || finalAmt <= 0) {
          toast.error('Informe um valor válido maior que zero.');
          setSaving(false);
          return;
        }

        const matchedRes = reserves.find(r => r.id === editReserveId);
        const reserveName = matchedRes ? matchedRes.name : 'Reserva';
        const defaultDesc = editReserveTxType === 'aporte' 
          ? `Aporte para ${reserveName}` 
          : editReserveTxType === 'rendimento'
            ? ''
            : `Uso da reserva ${reserveName}`;

        let finalReserveCat = editReserveCategory;
        if (matchedRes && matchedRes.require_category_on_use === false) {
          finalReserveCat = matchedRes.default_use_category || matchedRes.name;
        } else {
          finalReserveCat = editReserveCategory !== 'none' && editReserveCategory ? editReserveCategory : '';
        }

        const oldRt = (reserveTransactions || []).find(r => r.id === editItem.id);
        const effectivePaymentStatus = editReserveTxType === 'utilizacao' ? editPaymentStatus : 'paid';
        const effectivePaymentDate = editReserveTxType === 'utilizacao' && editPaymentStatus === 'paid'
          ? ((editCustomSecondaryDate ? editPaymentDate : editDate) || editDate)
          : (editReserveTxType !== 'utilizacao' ? editDate : null);
        const effectiveDueDate = editReserveTxType === 'utilizacao' && editPaymentStatus === 'pending'
          ? ((editCustomSecondaryDate ? editDueDate : editDate) || editDate)
          : null;

        const finalVehicleId = editVehicleId === '__none__' || !editVehicleId.trim()
          ? undefined
          : editVehicleId.trim();

        const effectiveUid = historyUserId || (await getEffectiveUserId()) || oldRt?.user_id || 'local';
        const chosenCard =
          editReserveTxType === 'utilizacao' && editCardId !== '__none__'
            ? cards.find(c => c.id === editCardId) || null
            : null;
        const withCardDesc = (baseText: string) => {
          const clean = baseText.replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim() || finalReserveCat || 'Despesa';
          return chosenCard ? `[Cartão ${chosenCard.name}] ${clean}` : clean;
        };

        // Reserve -> Caixa Livre / Cartão conversion
        if (editReserveTxType === 'utilizacao' && !editUseReserve) {
          const newTxId = generateUUID();
          const shouldAuto = editIsRecurring && editRecurrenceMode === 'auto';
          const isConvertingToFixed = !oldRt?.is_recurring && editIsRecurring && editRecurrenceMode === 'fixed';
          const numInstallments = Math.max(2, Math.min(60, Number(editRecurrenceInstallments) || 12));
          const currentGroup = oldRt?.recurrence_group_id || (editIsRecurring ? generateUUID() : null);
          const currentInstNum = isConvertingToFixed ? 1 : (oldRt?.installment_number || (oldRt as any)?.installment_index || 1);
          const baseInstAmt =
            isConvertingToFixed && editRecurrenceAmountMode === 'total'
              ? Math.floor((finalAmt / numInstallments) * 100) / 100
              : finalAmt;
          const remCents =
            isConvertingToFixed && editRecurrenceAmountMode === 'total'
              ? Math.round((finalAmt - baseInstAmt * numInstallments) * 100) / 100
              : 0;
          const firstInstAmt = Math.round((baseInstAmt + remCents) * 100) / 100;

          const cleanLabelNoSuffix = stripRecurrenceSuffix(editDesc.trim()) || defaultDesc;
          const firstDescText = isConvertingToFixed
            ? `${cleanLabelNoSuffix} (1/${numInstallments})`
            : shouldAuto
              ? cleanLabelNoSuffix
              : (editDesc.trim() || defaultDesc);

          const newTxPayload: Transaction = {
            id: newTxId,
            user_id: effectiveUid,
            type: 'expense',
            amount: isConvertingToFixed ? firstInstAmt : finalAmt,
            date: editDate,
            time: editTime || null,
            due_date: effectiveDueDate || editDate,
            category: finalReserveCat || matchedRes?.default_use_category || 'Outras Despesas',
            description: withCardDesc(firstDescText),
            payment_status: effectivePaymentStatus,
            payment_date: effectivePaymentDate,
            card_id: chosenCard ? chosenCard.id : null,
            card_name: chosenCard ? chosenCard.name : null,
            card_installments: isConvertingToFixed && chosenCard ? numInstallments : undefined,
            card_installment_index: isConvertingToFixed && chosenCard ? 1 : undefined,
            vehicle_id: finalVehicleId || null,
            ignore_in_charts: editIgnoreInCharts,
            is_recurring: editIsRecurring,
            recurrence_frequency: editIsRecurring ? editRecurrenceFrequency : undefined,
            recurrence_installments: editIsRecurring && !shouldAuto ? numInstallments : null,
            recurrence_group_id: currentGroup,
            installment_number: editIsRecurring ? currentInstNum : null,
            installment_total: editIsRecurring && !shouldAuto ? numInstallments : null,
            installment_index: editIsRecurring ? currentInstNum : null,
            total_installments: editIsRecurring && !shouldAuto ? numInstallments : null,
            created_at: new Date().toISOString(),
          };
          setTxTimeEntry(effectiveUid, newTxId, editTime || null);

          const createdCashTxs: Transaction[] = [newTxPayload];
          const cardLinkIds: string[] = chosenCard ? [newTxId] : [];
          syncQueueManager.enqueue('transactions', 'insert', newTxId, newTxPayload);

          if (isConvertingToFixed && editGenerateFuture && numInstallments > 1 && currentGroup) {
            for (let i = 2; i <= numInstallments; i++) {
              const instId = generateUUID();
              const instDate = calculateNextOccurrence(editDate, editRecurrenceFrequency, i - 1);
              const instDueDate = effectivePaymentStatus === 'pending' && effectiveDueDate
                ? calculateNextOccurrence(effectiveDueDate, editRecurrenceFrequency, i - 1)
                : instDate;
              const instPayload: Transaction = {
                id: instId,
                user_id: effectiveUid,
                type: 'expense',
                amount: baseInstAmt,
                date: instDate,
                time: editTime || null,
                due_date: instDueDate,
                category: finalReserveCat || matchedRes?.default_use_category || 'Outras Despesas',
                description: withCardDesc(`${cleanLabelNoSuffix} (${i}/${numInstallments})`),
                payment_status: 'pending',
                payment_date: null,
                card_id: chosenCard ? chosenCard.id : null,
                card_name: chosenCard ? chosenCard.name : null,
                card_installments: chosenCard ? numInstallments : null,
                card_installment_index: chosenCard ? i : null,
                vehicle_id: finalVehicleId || null,
                ignore_in_charts: editIgnoreInCharts,
                is_recurring: true,
                recurrence_frequency: editRecurrenceFrequency,
                recurrence_installments: numInstallments,
                recurrence_group_id: currentGroup,
                installment_number: i,
                installment_total: numInstallments,
                installment_index: i,
                total_installments: numInstallments,
                created_at: new Date().toISOString(),
              };
              setTxTimeEntry(effectiveUid, instId, editTime || null);
              createdCashTxs.push(instPayload);
              if (chosenCard) cardLinkIds.push(instId);
              syncQueueManager.enqueue('transactions', 'insert', instId, instPayload);
            }
          }

          setTransactions(prev => {
            const next = [...createdCashTxs, ...prev];
            cacheManager.set(`transactions_${effectiveUid}`, next, undefined, 'transactions');
            cacheManager.set('last_known_transactions', next, undefined, 'transactions');
            return next;
          });

          planningStorage.unlinkTxFromCard(effectiveUid, editItem.id);
          if (chosenCard && cardLinkIds.length > 0) {
            planningStorage.linkTxsToCard(effectiveUid, cardLinkIds, chosenCard.id);
          }
          setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
          await deleteReserveTransaction(editItem.id, { silent: true });

          toast.success(
            isConvertingToFixed && editGenerateFuture
              ? `Movido para o Caixa Livre e convertido em ${numInstallments}x parcelas!`
              : chosenCard
                ? `Movido para a fatura do ${chosenCard.name} (Caixa Livre)!`
                : 'Lançamento movido da reserva para o Caixa Livre!'
          );
          setEditItem(null);
          await refreshData(true);
          setSaving(false);
          return;
        }

        if (editReserveTxType === 'utilizacao') {
          if (chosenCard) {
            planningStorage.linkTxsToCard(effectiveUid, [editItem.id], chosenCard.id);
          } else {
            planningStorage.unlinkTxFromCard(effectiveUid, editItem.id);
          }
          setTxCardMap(planningStorage.getTxCardMap(effectiveUid));

          const existingSiblings = editGroupSiblings.length > 0 ? editGroupSiblings : (oldRt ? [oldRt] : []);
          const currentInstNumForScope = oldRt?.installment_number || (oldRt as any)?.installment_index || 1;
          const currentOrderIdx = existingSiblings.findIndex(r => r.id === editItem.id);
          const siblingsToAlsoUpdate =
            oldRt?.recurrence_group_id && editApplyScope !== 'single'
              ? editApplyScope === 'all'
                ? existingSiblings.filter(r => r.id !== editItem.id)
                : existingSiblings.filter((r, idx) =>
                    currentOrderIdx >= 0
                      ? idx > currentOrderIdx
                      : (r.installment_number || (r as any).installment_index || 0) > currentInstNumForScope
                  )
              : [];

          if (editIsRecurring && editRecurrenceMode === 'auto') {
            const currentGroup = oldRt?.recurrence_group_id || generateUUID();
            const currentInstNum = oldRt?.installment_number || (oldRt as any)?.installment_index || 1;
            const cleanBaseDesc = withCardDesc(stripRecurrenceSuffix(editDesc.trim()) || defaultDesc);

            await updateReserveTransaction(editItem.id, {
              reserve_id: editReserveId,
              type: 'utilizacao',
              amount: finalAmt,
              date: editDate,
              time: editTime || null,
              category: finalReserveCat || undefined,
              description: cleanBaseDesc,
              payment_status: effectivePaymentStatus,
              payment_date: effectivePaymentDate,
              due_date: effectiveDueDate,
              vehicle_id: finalVehicleId,
              is_recurring: true,
              recurrence_frequency: editRecurrenceFrequency,
              recurrence_installments: undefined,
              recurrence_group_id: currentGroup,
              installment_number: currentInstNum,
              installment_total: undefined,
              installment_index: currentInstNum,
              total_installments: undefined,
              ignore_in_charts: editIgnoreInCharts,
            }, { silent: true });

            if (siblingsToAlsoUpdate.length > 0) {
              const sibIds = siblingsToAlsoUpdate.map(r => r.id);
              if (chosenCard) {
                planningStorage.linkTxsToCard(effectiveUid, sibIds, chosenCard.id);
              } else {
                sibIds.forEach(sid => planningStorage.unlinkTxFromCard(effectiveUid, sid));
              }
              setTxCardMap(planningStorage.getTxCardMap(effectiveUid));
              const sibIdSet = new Set(sibIds);
              setReserveTransactions(prev => {
                const updated = prev.map(rt =>
                  sibIdSet.has(rt.id)
                    ? {
                        ...rt,
                        reserve_id: editReserveId,
                        amount: finalAmt,
                        category: finalReserveCat || undefined,
                        description: cleanBaseDesc,
                        vehicle_id: finalVehicleId,
                        recurrence_frequency: editRecurrenceFrequency,
                        ignore_in_charts: editIgnoreInCharts,
                      }
                    : rt
                );
                cacheManager.set(`reserve_transactions_${effectiveUid}`, updated, undefined, 'reserves');
                return updated;
              });
              siblingsToAlsoUpdate.forEach(rt => {
                syncQueueManager.enqueue('reserve_transactions', 'update', rt.id, {
                  reserve_id: editReserveId,
                  amount: finalAmt,
                  category: finalReserveCat || undefined,
                  description: cleanBaseDesc,
                  vehicle_id: finalVehicleId,
                  recurrence_frequency: editRecurrenceFrequency,
                  ignore_in_charts: editIgnoreInCharts,
                });
              });
            }

            if (effectivePaymentStatus === 'paid' && oldRt?.payment_status !== 'pending') {
              const userId = effectiveUid;
              const baseDate = (effectiveDueDate || editDate || getTodayLocalDateStr()).split('T')[0];
              const nextDate = calculateNextOccurrence(baseDate, editRecurrenceFrequency, 1);
              const syntheticSource: ReserveTransaction = {
                id: editItem.id,
                user_id: userId,
                reserve_id: editReserveId,
                type: 'utilizacao',
                amount: finalAmt,
                date: editDate,
                time: editTime || null,
                due_date: effectiveDueDate,
                category: finalReserveCat || undefined,
                description: cleanBaseDesc,
                payment_status: 'paid',
                payment_date: effectivePaymentDate,
                vehicle_id: finalVehicleId,
                is_recurring: true,
                recurrence_frequency: editRecurrenceFrequency,
                recurrence_group_id: currentGroup,
                installment_number: currentInstNum,
                ignore_in_charts: editIgnoreInCharts,
              };
              if (!hasExistingNextOccurrence(reserveTransactions || [], syntheticSource, currentGroup, nextDate)) {
                const nextRt = buildNextRecurringReserveTransaction(syntheticSource, nextDate, currentGroup, userId);
                if (nextRt.time) setRtTimeEntry(userId, nextRt.id, nextRt.time);
                if (chosenCard) {
                  planningStorage.linkTxsToCard(userId, [nextRt.id], chosenCard.id);
                  setTxCardMap(planningStorage.getTxCardMap(userId));
                }
                setReserveTransactions(prev => {
                  const newState = [nextRt, ...prev];
                  cacheManager.set(`reserve_transactions_${userId}`, newState, undefined, 'reserves');
                  return newState;
                });
                syncQueueManager.enqueue('reserve_transactions', 'insert', nextRt.id, nextRt);
                toast.info(`Próxima conta recorrente agendada para ${format(parseLocalDate(nextDate), 'dd/MM/yyyy')}!`);
              }
            }
            toast.success(
              siblingsToAlsoUpdate.length > 0
                ? `Atualizado este e mais ${siblingsToAlsoUpdate.length} lançamento(s) do grupo!`
                : 'Conta recorrente (auto-renovável) atualizada!'
            );
          } else if (editIsRecurring) {
            const numInstallments = Math.max(2, Math.min(60, Number(editRecurrenceInstallments) || 12));

            if (!oldRt?.is_recurring) {
              // Convert single reserve use to recurring fixed installments
              const recurrenceGroupId = generateUUID();
              const cleanLabelNoSuffix = stripRecurrenceSuffix(editDesc.trim()) || defaultDesc;
              const baseInstAmt = editRecurrenceAmountMode === 'total'
                ? Math.floor((finalAmt / numInstallments) * 100) / 100
                : finalAmt;
              const remCents = editRecurrenceAmountMode === 'total'
                ? Math.round((finalAmt - baseInstAmt * numInstallments) * 100) / 100
                : 0;
              const firstInstAmt = Math.round((baseInstAmt + remCents) * 100) / 100;
              const inst1Desc = withCardDesc(`${cleanLabelNoSuffix} (1/${numInstallments})`);

              await updateReserveTransaction(editItem.id, {
                reserve_id: editReserveId,
                type: 'utilizacao',
                amount: firstInstAmt,
                date: editDate,
                time: editTime || null,
                category: finalReserveCat || undefined,
                description: inst1Desc,
                payment_status: effectivePaymentStatus,
                payment_date: effectivePaymentDate,
                due_date: effectiveDueDate,
                vehicle_id: finalVehicleId,
                is_recurring: true,
                recurrence_frequency: editRecurrenceFrequency,
                recurrence_installments: numInstallments,
                recurrence_group_id: recurrenceGroupId,
                installment_number: 1,
                installment_total: numInstallments,
                installment_index: 1,
                total_installments: numInstallments,
                ignore_in_charts: editIgnoreInCharts,
              });

              if (editGenerateFuture && numInstallments > 1) {
                const futureBatch: ReserveTransaction[] = [];
                const userId = effectiveUid;

                for (let i = 2; i <= numInstallments; i++) {
                  const instId = generateUUID();
                  const instDate = calculateNextOccurrence(editDate, editRecurrenceFrequency, i - 1);
                  const instDueDate = effectivePaymentStatus === 'pending' && effectiveDueDate
                    ? calculateNextOccurrence(effectiveDueDate, editRecurrenceFrequency, i - 1)
                    : instDate;
                  const instDesc = withCardDesc(`${cleanLabelNoSuffix} (${i}/${numInstallments})`);

                  const instPayload: ReserveTransaction = {
                    id: instId,
                    user_id: userId,
                    reserve_id: editReserveId,
                    type: 'utilizacao',
                    amount: baseInstAmt,
                    date: instDate,
                    time: editTime || null,
                    category: finalReserveCat || undefined,
                    description: instDesc,
                    payment_status: 'pending',
                    payment_date: null,
                    due_date: instDueDate,
                    vehicle_id: finalVehicleId,
                    is_recurring: true,
                    recurrence_frequency: editRecurrenceFrequency,
                    recurrence_installments: numInstallments,
                    recurrence_group_id: recurrenceGroupId,
                    installment_number: i,
                    installment_total: numInstallments,
                    installment_index: i,
                    total_installments: numInstallments,
                    ignore_in_charts: editIgnoreInCharts,
                    created_at: new Date().toISOString()
                  };
                  if (editTime) setRtTimeEntry(userId, instId, editTime);

                  futureBatch.push(instPayload);
                  syncQueueManager.enqueue('reserve_transactions', 'insert', instId, instPayload);
                  if (chosenCard) {
                    planningStorage.linkTxsToCard(userId, [instId], chosenCard.id);
                  }
                }

                if (chosenCard) {
                  setTxCardMap(planningStorage.getTxCardMap(userId));
                }

                if (futureBatch.length > 0) {
                  setReserveTransactions(prev => {
                    const newState = [...futureBatch, ...prev];
                    cacheManager.set(`reserve_transactions_${userId}`, newState, undefined, 'reserves');
                    return newState;
                  });
                }
                toast.success(`Resgate convertido em recorrente com ${numInstallments} parcelas geradas!`);
              } else {
                toast.success('Resgate configurado como recorrente.');
              }
            } else {
              // Existing recurring series
              const currentInstNumber = oldRt.installment_number || (oldRt as any).installment_index || 1;
              const effectiveTotal = oldRt.installment_total || oldRt.recurrence_installments || existingSiblings.length || numInstallments;
              const cleanBaseNoSuffix = stripRecurrenceSuffix(editDesc.trim()) || defaultDesc;
              const currentDesc = editDesc.includes(`(${currentInstNumber}/`)
                ? withCardDesc(editDesc)
                : withCardDesc(`${cleanBaseNoSuffix} (${currentInstNumber}/${effectiveTotal})`);

              await updateReserveTransaction(editItem.id, {
                reserve_id: editReserveId,
                type: 'utilizacao',
                amount: finalAmt,
                date: editDate,
                time: editTime || null,
                category: finalReserveCat || undefined,
                description: currentDesc,
                payment_status: effectivePaymentStatus,
                payment_date: effectivePaymentDate,
                due_date: effectiveDueDate,
                vehicle_id: finalVehicleId,
                is_recurring: true,
                recurrence_frequency: editRecurrenceFrequency,
                recurrence_installments: effectiveTotal,
                installment_number: currentInstNumber,
                installment_total: effectiveTotal,
                installment_index: currentInstNumber,
                total_installments: effectiveTotal,
                ignore_in_charts: editIgnoreInCharts,
              });

              if (siblingsToAlsoUpdate.length > 0) {
                const sibIds = siblingsToAlsoUpdate.map(r => r.id);
                if (chosenCard) {
                  planningStorage.linkTxsToCard(effectiveUid, sibIds, chosenCard.id);
                } else {
                  sibIds.forEach(sid => planningStorage.unlinkTxFromCard(effectiveUid, sid));
                }
                setTxCardMap(planningStorage.getTxCardMap(effectiveUid));

                const updatedIds = new Set(sibIds);
                setReserveTransactions(prev => {
                  const updated = prev.map(rt => {
                    if (!updatedIds.has(rt.id)) return rt;
                    const instNum = rt.installment_number || (rt as any).installment_index || 1;
                    const instDesc = withCardDesc(`${cleanBaseNoSuffix} (${instNum}/${effectiveTotal})`);
                    return {
                      ...rt,
                      reserve_id: editReserveId,
                      amount: finalAmt,
                      category: finalReserveCat || undefined,
                      description: instDesc,
                      vehicle_id: finalVehicleId,
                      recurrence_frequency: editRecurrenceFrequency,
                      recurrence_installments: effectiveTotal,
                      installment_total: effectiveTotal,
                      total_installments: effectiveTotal,
                      ignore_in_charts: editIgnoreInCharts,
                    };
                  });
                  cacheManager.set(`reserve_transactions_${effectiveUid}`, updated, undefined, 'reserves');
                  return updated;
                });

                siblingsToAlsoUpdate.forEach(rt => {
                  const instNum = rt.installment_number || (rt as any).installment_index || 1;
                  const instDesc = withCardDesc(`${cleanBaseNoSuffix} (${instNum}/${effectiveTotal})`);
                  syncQueueManager.enqueue('reserve_transactions', 'update', rt.id, {
                    reserve_id: editReserveId,
                    amount: finalAmt,
                    category: finalReserveCat || undefined,
                    description: instDesc,
                    vehicle_id: finalVehicleId,
                    recurrence_frequency: editRecurrenceFrequency,
                    recurrence_installments: effectiveTotal,
                    installment_total: effectiveTotal,
                    ignore_in_charts: editIgnoreInCharts,
                  });
                });
                toast.success(
                  editApplyScope === 'all'
                    ? `Alterações aplicadas a todas as ${siblingsToAlsoUpdate.length + 1} parcelas do grupo!`
                    : `Alterações aplicadas a esta e a mais ${siblingsToAlsoUpdate.length} parcela(s) futura(s)!`
                );
              } else {
                toast.success('Parcela atualizada com sucesso!');
              }
            }
          } else {
            // Turning off recurrence
            await updateReserveTransaction(editItem.id, {
              reserve_id: editReserveId,
              type: 'utilizacao',
              amount: finalAmt,
              date: editDate,
              time: editTime || null,
              category: finalReserveCat || undefined,
              description: withCardDesc(editDesc || defaultDesc),
              payment_status: effectivePaymentStatus,
              payment_date: effectivePaymentDate,
              due_date: effectiveDueDate,
              vehicle_id: finalVehicleId,
              is_recurring: false,
              recurrence_frequency: undefined,
              recurrence_installments: undefined,
              recurrence_group_id: undefined,
              installment_number: undefined,
              installment_total: undefined,
              installment_index: undefined,
              total_installments: undefined,
              ignore_in_charts: editIgnoreInCharts,
            });
            toast.success(
              chosenCard
                ? `Lançamento da reserva vinculado ao ${chosenCard.name}!`
                : 'Resgate atualizado.'
            );
          }
        } else {
          // Aporte or rendimento
          await updateReserveTransaction(editItem.id, {
            reserve_id: editReserveId,
            type: editReserveTxType,
            amount: finalAmt,
            date: editDate,
            time: editTime || null,
            category: undefined,
            description: editDesc || defaultDesc,
            payment_status: 'paid',
            payment_date: editDate,
            due_date: null,
          });
          toast.success('Movimentação da reserva atualizada com sucesso!');
        }

        setEditItem(null);
        await refreshData(true);
      } catch (err) {
        toast.error('Erro ao atualizar movimentação.');
      }
      setSaving(false);
      return;
    }

    // Auto-calculate for Pizzaria on save
    let finalAmount = Number(editAmount);
    if (editCategory === 'Pizzaria' && settings) {
      const dels = Number(editDeliveries) || 0;
      const out = Number(editOutOfNeighborhood) || 0;
      let total = 0;
      
      // Out of neighborhood goes on top anyway
      total += out * settings.pizzaria_out_of_neighborhood_rate;
      
      // Base rule
      if (dels <= settings.pizzaria_base_deliveries) {
        total += settings.pizzaria_base_rate;
      } else {
        total += settings.pizzaria_daily_rate_above_base + (dels * settings.pizzaria_delivery_rate);
      }
      finalAmount = total;
    }

    const oldTx = transactions.find(t => t.id === editItem.id);
    const effectiveUid = historyUserId || (await getEffectiveUserId()) || oldTx?.user_id || 'local';
    const chosenNormalCard =
      editType === 'expense' && editCardId !== '__none__'
        ? cards.find(c => c.id === editCardId) || null
        : null;
    const tagDescWithCard = (rawDesc: string) => {
      const clean = rawDesc.replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim() || editCategory || 'Despesa';
      return chosenNormalCard ? `[Cartão ${chosenNormalCard.name}] ${clean}` : clean;
    };

    const finalVehicleId = editVehicleId === '__none__' || !editVehicleId.trim()
      ? null
      : editVehicleId.trim();

    const effectivePaymentStatus = editType === 'expense' ? editPaymentStatus : 'paid';
    const effectivePaymentDate = editType === 'expense' && editPaymentStatus === 'paid'
      ? ((editCustomSecondaryDate ? editPaymentDate : editDate) || editDate)
      : (editType === 'income' ? editDate : null);
    const effectiveDueDate = editType === 'expense' && editPaymentStatus === 'pending'
      ? ((editCustomSecondaryDate ? editDueDate : editDate) || editDate)
      : editDate;

    // Recurrence logic handling (works for both expense and income!)
    let recurrenceFields: Partial<Transaction> = {};
    let extraFixedInstallmentsForReserve: Array<{
      amount: number;
      date: string;
      dueDate: string;
      description: string;
      instNum: number;
      numInstallments: number;
      groupId: string;
    }> = [];

    const existingNormalSiblings = editGroupSiblings.length > 0 ? editGroupSiblings : (oldTx ? [oldTx] : []);
    const currentNormalInstNum = oldTx?.installment_number || (oldTx as any)?.installment_index || 1;
    const currentNormalIdx = existingNormalSiblings.findIndex(t => t.id === editItem.id);
    const normalSiblingsToUpdate =
      oldTx?.recurrence_group_id && editApplyScope !== 'single'
        ? editApplyScope === 'all'
          ? existingNormalSiblings.filter(t => t.id !== editItem.id)
          : existingNormalSiblings.filter((t, idx) =>
              currentNormalIdx >= 0
                ? idx > currentNormalIdx
                : (t.installment_number || (t as any).installment_index || 0) > currentNormalInstNum
            )
        : [];

    if (editIsRecurring && editRecurrenceMode === 'auto') {
      const currentGroup = oldTx?.recurrence_group_id || generateUUID();
      const cleanBaseDesc = stripRecurrenceSuffix(editDesc.trim()) || editCategory || (editType === 'income' ? 'Receita' : 'Despesa');

      recurrenceFields = {
        is_recurring: true,
        recurrence_frequency: editRecurrenceFrequency,
        recurrence_installments: null as any,
        recurrence_group_id: currentGroup,
        installment_number: currentNormalInstNum,
        installment_total: null as any,
        installment_index: currentNormalInstNum,
        total_installments: null as any,
        description: cleanBaseDesc,
      };

      if (normalSiblingsToUpdate.length > 0) {
        const sibIds = normalSiblingsToUpdate.map(t => t.id);
        if (chosenNormalCard) {
          planningStorage.linkTxsToCard(effectiveUid, sibIds, chosenNormalCard.id);
        } else {
          sibIds.forEach(sid => planningStorage.unlinkTxFromCard(effectiveUid, sid));
        }
        const taggedSibDesc = editType === 'expense' ? tagDescWithCard(cleanBaseDesc) : cleanBaseDesc;
        const sibIdSet = new Set(sibIds);
        setTransactions(prev => {
          const newState = prev.map(item =>
            sibIdSet.has(item.id)
              ? {
                  ...item,
                  amount: finalAmount,
                  category: editCategory,
                  description: taggedSibDesc,
                  card_id: chosenNormalCard ? chosenNormalCard.id : null,
                  card_name: chosenNormalCard ? chosenNormalCard.name : null,
                  vehicle_id: finalVehicleId || undefined,
                  ignore_in_charts: editIgnoreInCharts,
                  recurrence_frequency: editRecurrenceFrequency,
                }
              : item
          );
          cacheManager.set(`transactions_${effectiveUid}`, newState, undefined, 'transactions');
          return newState;
        });
        normalSiblingsToUpdate.forEach(subTx => {
          syncQueueManager.enqueue('transactions', 'update', subTx.id, {
            amount: finalAmount,
            category: editCategory,
            description: taggedSibDesc,
            card_id: chosenNormalCard ? chosenNormalCard.id : null,
            card_name: chosenNormalCard ? chosenNormalCard.name : null,
            vehicle_id: finalVehicleId || undefined,
            ignore_in_charts: editIgnoreInCharts,
            recurrence_frequency: editRecurrenceFrequency,
          });
        });
      }
    } else if (editIsRecurring) {
      const numInstallments = Math.max(2, Math.min(60, Number(editRecurrenceInstallments) || 12));

      // Scenario A: Converting from single non-recurring to fixed installments (Nx)
      if (!oldTx?.is_recurring) {
        const recurrenceGroupId = generateUUID();
        const cleanLabelNoSuffix = stripRecurrenceSuffix(editDesc.trim()) || editCategory || (editType === 'income' ? 'Receita' : 'Despesa');
        const baseInstAmt = editRecurrenceAmountMode === 'total'
          ? Math.floor((finalAmount / numInstallments) * 100) / 100
          : finalAmount;
        const remCents = editRecurrenceAmountMode === 'total'
          ? Math.round((finalAmount - baseInstAmt * numInstallments) * 100) / 100
          : 0;
        const firstInstAmt = Math.round((baseInstAmt + remCents) * 100) / 100;
        finalAmount = firstInstAmt;

        recurrenceFields = {
          is_recurring: true,
          recurrence_frequency: editRecurrenceFrequency,
          recurrence_installments: numInstallments,
          recurrence_group_id: recurrenceGroupId,
          installment_number: 1,
          installment_total: numInstallments,
          installment_index: 1,
          total_installments: numInstallments,
          description: `${cleanLabelNoSuffix} (1/${numInstallments})`,
          ...(chosenNormalCard ? { card_installments: numInstallments, card_installment_index: 1 } : {}),
        };

        if (editGenerateFuture && numInstallments > 1) {
          if (editType === 'expense' && editUseReserve) {
            for (let i = 2; i <= numInstallments; i++) {
              const instDate = calculateNextOccurrence(editDate, editRecurrenceFrequency, i - 1);
              const instDueDate = editPaymentStatus === 'pending' && effectiveDueDate
                ? calculateNextOccurrence(effectiveDueDate, editRecurrenceFrequency, i - 1)
                : instDate;
              extraFixedInstallmentsForReserve.push({
                amount: baseInstAmt,
                date: instDate,
                dueDate: instDueDate,
                description: tagDescWithCard(`${cleanLabelNoSuffix} (${i}/${numInstallments})`),
                instNum: i,
                numInstallments,
                groupId: recurrenceGroupId,
              });
            }
          } else {
            const futureBatch: Transaction[] = [];
            const futureCardIds: string[] = [];
            for (let i = 2; i <= numInstallments; i++) {
              const instId = generateUUID();
              if (chosenNormalCard) futureCardIds.push(instId);
              const instDate = calculateNextOccurrence(editDate, editRecurrenceFrequency, i - 1);
              const instDueDate = editPaymentStatus === 'pending' && effectiveDueDate
                ? calculateNextOccurrence(effectiveDueDate, editRecurrenceFrequency, i - 1)
                : instDate;
              const rawParcelDesc = `${cleanLabelNoSuffix} (${i}/${numInstallments})`;
              const instDesc = editType === 'expense' ? tagDescWithCard(rawParcelDesc) : rawParcelDesc;

              const instPayload: Transaction = {
                id: instId,
                user_id: effectiveUid,
                type: editType,
                amount: baseInstAmt,
                date: instDate,
                time: editTime || null,
                category: editCategory,
                description: instDesc,
                payment_status: 'pending',
                payment_date: null,
                due_date: instDueDate,
                card_id: chosenNormalCard ? chosenNormalCard.id : null,
                card_name: chosenNormalCard ? chosenNormalCard.name : null,
                card_installments: chosenNormalCard ? numInstallments : null,
                card_installment_index: chosenNormalCard ? i : null,
                is_recurring: true,
                recurrence_frequency: editRecurrenceFrequency,
                recurrence_installments: numInstallments,
                recurrence_group_id: recurrenceGroupId,
                installment_number: i,
                installment_total: numInstallments,
                installment_index: i,
                total_installments: numInstallments,
                start_km: null,
                end_km: null,
                deliveries: null,
                out_of_neighborhood: null,
                vehicle_id: finalVehicleId || undefined,
                ignore_in_charts: editIgnoreInCharts,
                created_at: new Date().toISOString()
              };
              setTxTimeEntry(effectiveUid, instId, editTime || null);

              futureBatch.push(instPayload);
              syncQueueManager.enqueue('transactions', 'insert', instId, instPayload);
            }

            if (chosenNormalCard && futureCardIds.length > 0) {
              planningStorage.linkTxsToCard(effectiveUid, futureCardIds, chosenNormalCard.id);
            }

            if (futureBatch.length > 0) {
              setTransactions(prev => {
                const newState = [...futureBatch, ...prev];
                cacheManager.set(`transactions_${effectiveUid}`, newState, undefined, 'transactions');
                return newState;
              });
            }
            toast.success(`Lançamento convertido em ${numInstallments}x parcelas (${getFrequencyLabel(editRecurrenceFrequency)})!`);
          }
        } else {
          toast.success('Lançamento configurado como recorrente.');
        }
      } else {
        // Scenario B: Updating an existing recurring series
        const effectiveTotal = oldTx.installment_total || oldTx.recurrence_installments || existingNormalSiblings.length || numInstallments;
        const cleanBaseDesc = stripRecurrenceSuffix(editDesc.trim()) || editCategory || (editType === 'income' ? 'Receita' : 'Despesa');
        const currentParcelDesc = editDesc.includes(`(${currentNormalInstNum}/`)
          ? editDesc.replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim()
          : `${cleanBaseDesc} (${currentNormalInstNum}/${effectiveTotal})`;

        recurrenceFields = {
          is_recurring: true,
          recurrence_frequency: editRecurrenceFrequency,
          recurrence_installments: effectiveTotal,
          installment_number: currentNormalInstNum,
          installment_total: effectiveTotal,
          installment_index: currentNormalInstNum,
          total_installments: effectiveTotal,
          description: currentParcelDesc,
        };

        if (normalSiblingsToUpdate.length > 0) {
          const sibIds = normalSiblingsToUpdate.map(t => t.id);
          if (chosenNormalCard) {
            planningStorage.linkTxsToCard(effectiveUid, sibIds, chosenNormalCard.id);
          } else {
            sibIds.forEach(sid => planningStorage.unlinkTxFromCard(effectiveUid, sid));
          }

          const updatedSubsequent = normalSiblingsToUpdate.map(subTx => {
            const subInstNumber = subTx.installment_number || (subTx as any).installment_index || 1;
            const rawSubDesc = `${cleanBaseDesc} (${subInstNumber}/${effectiveTotal})`;
            const subDesc = editType === 'expense' ? tagDescWithCard(rawSubDesc) : rawSubDesc;

            const updatedSub: Transaction = {
              ...subTx,
              amount: finalAmount,
              category: editCategory,
              description: subDesc,
              card_id: chosenNormalCard ? chosenNormalCard.id : null,
              card_name: chosenNormalCard ? chosenNormalCard.name : null,
              vehicle_id: finalVehicleId || undefined,
              ignore_in_charts: editIgnoreInCharts,
              recurrence_frequency: editRecurrenceFrequency,
              recurrence_installments: effectiveTotal,
              installment_total: effectiveTotal,
              total_installments: effectiveTotal,
            };

            syncQueueManager.enqueue('transactions', 'update', subTx.id, {
              amount: finalAmount,
              category: editCategory,
              description: subDesc,
              card_id: chosenNormalCard ? chosenNormalCard.id : null,
              card_name: chosenNormalCard ? chosenNormalCard.name : null,
              vehicle_id: finalVehicleId || undefined,
              ignore_in_charts: editIgnoreInCharts,
              recurrence_frequency: editRecurrenceFrequency,
              recurrence_installments: effectiveTotal,
              installment_total: effectiveTotal,
              total_installments: effectiveTotal,
            });

            return updatedSub;
          });

          setTransactions(prev => {
            const mapUpdated = new Map(updatedSubsequent.map(u => [u.id, u]));
            const newState = prev.map(item => mapUpdated.get(item.id) || item);
            cacheManager.set(`transactions_${effectiveUid}`, newState, undefined, 'transactions');
            return newState;
          });

          toast.success(
            editApplyScope === 'all'
              ? `Todas as ${normalSiblingsToUpdate.length + 1} parcelas do grupo foram atualizadas!`
              : `Atualizada esta e mais ${normalSiblingsToUpdate.length} parcela(s) futura(s) do grupo!`
          );
        }
      }
    } else if (oldTx?.is_recurring) {
      // Scenario C: Turning recurrence off
      recurrenceFields = {
        is_recurring: false,
        recurrence_frequency: null as any,
        recurrence_installments: null as any,
        recurrence_group_id: null as any,
        installment_number: null as any,
        installment_total: null as any,
        installment_index: null as any,
        total_installments: null as any,
      };
      toast.success('Recorrência desativada para este lançamento.');
    }

    const rawDescForCard = (recurrenceFields.description || editDesc || '').replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '').trim() || editCategory || 'Despesa';
    const finalCardDesc = chosenNormalCard ? `[Cartão ${chosenNormalCard.name}] ${rawDescForCard}` : rawDescForCard;

    // Cash -> Reserve conversion (with or without Card and with or without Fixed Nx!)
    if (editType === 'expense' && editUseReserve) {
      const targetRes = activeReservesList.find(r => r.id === editReserveId) || activeReservesList[0];
      if (!targetRes) {
        toast.error('Selecione uma reserva válida.');
        setSaving(false);
        return;
      }

      const cardIdsToLink: string[] = [];
      const newRtId = await addReserveTransaction(
        {
          reserve_id: targetRes.id,
          type: 'utilizacao',
          amount: finalAmount,
          date: editDate,
          time: editTime || null,
          due_date: effectiveDueDate || editDate,
          category: editCategory,
          description: finalCardDesc,
          payment_status: effectivePaymentStatus,
          payment_date: effectivePaymentDate,
          vehicle_id: finalVehicleId || undefined,
          ignore_in_charts: editIgnoreInCharts,
          is_recurring: Boolean(recurrenceFields.is_recurring),
          recurrence_frequency: recurrenceFields.recurrence_frequency,
          recurrence_installments: recurrenceFields.recurrence_installments ?? null,
          recurrence_group_id: recurrenceFields.recurrence_group_id ?? null,
          installment_number: recurrenceFields.installment_number ?? null,
          installment_total: recurrenceFields.installment_total ?? null,
          installment_index: (recurrenceFields as any).installment_index ?? null,
          total_installments: (recurrenceFields as any).total_installments ?? null,
        },
        { silent: true }
      );
      if (chosenNormalCard && newRtId) cardIdsToLink.push(newRtId);

      for (const futureInst of extraFixedInstallmentsForReserve) {
        const futureRtId = await addReserveTransaction(
          {
            reserve_id: targetRes.id,
            type: 'utilizacao',
            amount: futureInst.amount,
            date: futureInst.date,
            time: editTime || null,
            due_date: futureInst.dueDate,
            category: editCategory,
            description: futureInst.description,
            payment_status: 'pending',
            payment_date: null,
            vehicle_id: finalVehicleId || undefined,
            ignore_in_charts: editIgnoreInCharts,
            is_recurring: true,
            recurrence_frequency: editRecurrenceFrequency,
            recurrence_installments: futureInst.numInstallments,
            recurrence_group_id: futureInst.groupId,
            installment_number: futureInst.instNum,
            installment_total: futureInst.numInstallments,
            installment_index: futureInst.instNum,
            total_installments: futureInst.numInstallments,
          },
          { silent: true }
        );
        if (chosenNormalCard && futureRtId) cardIdsToLink.push(futureRtId);
      }

      await deleteTransaction(editItem.id, { silent: true });
      planningStorage.unlinkTxFromCard(effectiveUid, editItem.id);
      if (chosenNormalCard && cardIdsToLink.length > 0) {
        planningStorage.linkTxsToCard(effectiveUid, cardIdsToLink, chosenNormalCard.id);
      }
      setTxCardMap(planningStorage.getTxCardMap(effectiveUid));

      toast.success(
        extraFixedInstallmentsForReserve.length > 0
          ? `Transferido para a reserva "${targetRes.name}" em ${extraFixedInstallmentsForReserve.length + 1}x parcelas!`
          : chosenNormalCard
            ? `Lançamento vinculado ao ${chosenNormalCard.name} e transferido para a reserva "${targetRes.name}"!`
            : `Conta transferida para a reserva "${targetRes.name}"!`
      );
      setEditItem(null);
      setEditVehicleId('');
      setEditIgnoreInCharts(false);
      setShowEditVehicleSelect(false);
      await refreshData(true);
      setSaving(false);
      return;
    }

    if (chosenNormalCard) {
      planningStorage.linkTxsToCard(effectiveUid, [editItem.id], chosenNormalCard.id);
    } else {
      planningStorage.unlinkTxFromCard(effectiveUid, editItem.id);
    }
    setTxCardMap(planningStorage.getTxCardMap(effectiveUid));

    const txUpdatePayload = {
      amount: finalAmount,
      category: editCategory,
      description: editType === 'expense' ? finalCardDesc : (recurrenceFields.description || editDesc),
      type: editType,
      date: editDate,
      time: editTime || null,
      start_km: editStartKm ? Number(editStartKm) : null,
      end_km: editEndKm ? Number(editEndKm) : null,
      deliveries: editCategory === 'Pizzaria' && editDeliveries !== '' ? Number(editDeliveries) : null,
      out_of_neighborhood: editCategory === 'Pizzaria' && editOutOfNeighborhood !== '' ? Number(editOutOfNeighborhood) : null,
      payment_status: effectivePaymentStatus,
      payment_date: effectivePaymentDate,
      due_date: effectiveDueDate,
      card_id: chosenNormalCard ? chosenNormalCard.id : null,
      card_name: chosenNormalCard ? chosenNormalCard.name : null,
      vehicle_id: finalVehicleId,
      ignore_in_charts: editIgnoreInCharts,
      ...recurrenceFields,
    };

    await updateTransaction(editItem.id, txUpdatePayload);

    // If edited while already 'paid' and newly configured as auto-renewing, spawn next pending occurrence
    if (
      editIsRecurring &&
      editRecurrenceMode === 'auto' &&
      effectivePaymentStatus === 'paid' &&
      oldTx?.payment_status !== 'pending' &&
      recurrenceFields.recurrence_group_id
    ) {
      const uid = effectiveUid;
      const baseDate = (effectiveDueDate || editDate || getTodayLocalDateStr()).split('T')[0];
      const nextDate = calculateNextOccurrence(baseDate, editRecurrenceFrequency, 1);
      const mergedSource: Transaction = {
        ...(oldTx || ({} as Transaction)),
        id: editItem.id,
        user_id: uid,
        type: editType,
        amount: finalAmount,
        date: editDate,
        time: editTime || null,
        due_date: effectiveDueDate,
        category: editCategory,
        description: txUpdatePayload.description || editCategory,
        payment_status: 'paid',
        payment_date: effectivePaymentDate,
        card_id: chosenNormalCard ? chosenNormalCard.id : null,
        card_name: chosenNormalCard ? chosenNormalCard.name : null,
        vehicle_id: finalVehicleId || undefined,
        ignore_in_charts: editIgnoreInCharts,
        is_recurring: true,
        recurrence_frequency: editRecurrenceFrequency,
        recurrence_group_id: recurrenceFields.recurrence_group_id,
        installment_number: recurrenceFields.installment_number,
      };
      if (!hasExistingNextOccurrence(transactions, mergedSource, recurrenceFields.recurrence_group_id, nextDate)) {
        const nextTx = buildNextRecurringTransaction(mergedSource, nextDate, recurrenceFields.recurrence_group_id, uid);
        if (nextTx.time) setTxTimeEntry(uid, nextTx.id, nextTx.time);
        setTransactions(prev => {
          const newState = [nextTx, ...prev];
          cacheManager.set(`transactions_${uid}`, newState, undefined, 'transactions');
          cacheManager.set('last_known_transactions', newState, undefined, 'transactions');
          return newState;
        });
        syncQueueManager.enqueue('transactions', 'insert', nextTx.id, nextTx);
        if (chosenNormalCard) {
          planningStorage.linkTxsToCard(uid, [nextTx.id], chosenNormalCard.id);
          setTxCardMap(planningStorage.getTxCardMap(uid));
        }
        toast.info(`Próxima conta recorrente agendada para ${format(parseLocalDate(nextDate), 'dd/MM/yyyy')}!`);
      }
    }

    // Keep matching reserve transaction in sync!
    if (oldTx && (oldTx.is_reserve_use || oldTx.description?.startsWith('[Reserva]'))) {
      const matchRt = (reserveTransactions || []).find(
        rt => rt.type === 'utilizacao' && 
              rt.date === oldTx.date && 
              Math.abs(Number(rt.amount) - Number(oldTx.amount)) < 0.01
      );
      if (matchRt) {
        await updateReserveTransaction(matchRt.id, {
          amount: finalAmount,
          date: editDate,
          time: editTime || null,
          category: editCategory,
          description: editDesc?.startsWith('[Reserva]') ? editDesc.replace(/^\[Reserva\]\s*/, '') : editDesc,
          payment_status: effectivePaymentStatus,
          payment_date: effectivePaymentDate,
          due_date: effectiveDueDate,
          vehicle_id: finalVehicleId || undefined,
          ignore_in_charts: editIgnoreInCharts,
        });
      }
    }

    if (!editIsRecurring || editRecurrenceMode === 'auto' || oldTx?.is_recurring) {
      toast.success('Lançamento atualizado com sucesso!');
    }
    setEditItem(null);
    setEditVehicleId('');
    setEditIgnoreInCharts(false);
    setShowEditVehicleSelect(false);
    setSaving(false);
  };

  const handleToggleIgnoreInCharts = async (t: Transaction) => {
    const nextVal = !t.ignore_in_charts;
    if ((t as any).isReserveTx) {
      await updateReserveTransaction(t.id, { ignore_in_charts: nextVal });
    } else {
      await updateTransaction(t.id, { ignore_in_charts: nextVal }, { silent: true });
      if (t.is_reserve_use || t.description?.startsWith('[Reserva]')) {
        const matchRt = (reserveTransactions || []).find(
          rt => rt.type === 'utilizacao' &&
                rt.date === (t as any).originalDate &&
                Math.abs(Number(rt.amount) - Number(t.amount)) < 0.01
        );
        if (matchRt) {
          await updateReserveTransaction(matchRt.id, { ignore_in_charts: nextVal });
        }
      }
    }
    toast.success(
      nextVal
        ? 'Lançamento ocultado dos gráficos e médias (balanço preservado).'
        : 'Lançamento restaurado nos gráficos e médias.'
    );
  };

  const askDelete = (id: string, type: 'transaction' | 'reserve_transaction' | 'investment_transaction' | 'dividend') => {
    setDeleteConfirmId(id);
    setDeleteConfirmType(type);
  };

  const handleExecuteDelete = async () => {
    if (!deleteConfirmId || !deleteConfirmType || isDeleting) return;
    setIsDeleting(true);
    try {
      if (deleteConfirmType === 'transaction') {
        await deleteTransaction(deleteConfirmId);
      } else if (deleteConfirmType === 'investment_transaction') {
        await deleteInvestmentTransaction(deleteConfirmId);
        toast.success('Movimentação de investimento excluída');
        await refreshData(true);
      } else if (deleteConfirmType === 'dividend') {
        await deleteDividend(deleteConfirmId);
        toast.success('Lançamento de dividendo excluído');
        await refreshData(true);
      } else {
        await deleteReserveTransaction(deleteConfirmId);
        toast.success('Movimentação de reserva excluída');
        await refreshData(true);
      }
    } catch (err) {
      toast.error('Erro ao excluir lançamento');
    } finally {
      setIsDeleting(false);
      setDeleteConfirmId(null);
      setDeleteConfirmType(null);
    }
  };

  const formatCurrency = (val: number) => {
    if (hideValues) return 'R$ •••••';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const formatCompactValue = (val: number) => {
    if (hideValues) return 'R$ •••';
    const formatted = formatCurrency(val);
    return formatted.endsWith(',00') ? formatted.slice(0, -3) : formatted;
  };

  const linkedReserveTxIds = useMemo(
    () => buildLinkedReserveTxIdSet(reserveTransactions),
    [reserveTransactions]
  );

  const getTransactionReserveContributions = (t: Transaction) => {
    if (!reserves || reserves.length === 0) return [];
    if (t.ignore_in_charts || isReserveOrNonOperatingTx(t, linkedReserveTxIds)) return [];

    return reserves
      .map(r => {
        const roundedBalance = Math.round((r.saldo_atual || 0) * 100) / 100;
        const roundedGoal = Math.round((r.meta_objetivo || 0) * 100) / 100;
        const isGoalReached = Boolean(roundedGoal > 0 && roundedBalance >= roundedGoal);
        const isPaused = r.status === 'inactive' || r.is_paused;

        if (isPaused || isGoalReached) {
          return { reserve: r, amount: 0 };
        }

        const isDefaultReserve = r.name === 'Reserva de Manutenção' || r.name === 'Reserva de Emergência';
        if (r.created_at && !isDefaultReserve) {
          const creationDay = r.created_at.split('T')[0];
          if (t.date < creationDay) {
            return { reserve: r, amount: 0 };
          }
        }

        // Temporal rule resolution
        const ruleInfo = getActiveRuleForDate(r, t.date);
        const activeRule = {
          regra_ativa: ruleInfo.regra_ativa,
          regra_tipo: ruleInfo.regra_tipo,
          regra_base: ruleInfo.regra_base,
          regra_valor: ruleInfo.regra_valor,
          regra_categorias: ruleInfo.regra_categorias || [],
        };

        if (!activeRule.regra_ativa || !activeRule.regra_tipo) return { reserve: r, amount: 0 };

        const ruleValue = Number(activeRule.regra_valor) || 0;
        const ruleCats = activeRule.regra_categorias || [];
        let rAmount = 0;

        if (activeRule.regra_tipo === 'km') {
          const isEligible = ruleCats.includes(t.category);
          if (isEligible && t.start_km != null && t.end_km != null) {
            const dist = Number(t.end_km) - Number(t.start_km);
            if (dist > 0) {
              rAmount = dist * ruleValue;
            }
          }
        } else if (activeRule.regra_tipo === 'bruto') {
          const isEligible = ruleCats.includes(t.category);
          if (isEligible && t.type === 'income') {
            rAmount = Number(t.amount || 0) * (ruleValue / 100);
          }
        } else if (activeRule.regra_tipo === 'fixo') {
          const isEligible = ruleCats.includes(t.category);
          if (isEligible && t.type === 'income') {
            const parsedDate = t.date;
            const eligibleOnDay = transactions.filter(
              other => other.date === parsedDate && 
                       other.type === 'income' && 
                       ruleCats.includes(other.category)
            );
            const firstEligible = eligibleOnDay[eligibleOnDay.length - 1];
            if (firstEligible && firstEligible.id === t.id) {
              rAmount = ruleValue;
            }
          }
        } else if (activeRule.regra_tipo === 'liquido') {
          const factor = ruleValue / 100;
          if (t.type === 'income') {
            const isEligibleIncome = ruleCats.length === 0 || ruleCats.includes(t.category);
            if (isEligibleIncome) {
              rAmount = Number(t.amount || 0) * factor;
            }
          } else if (t.type === 'expense') {
            const tempReserve = { ...r, regra_base: activeRule.regra_base ?? r.regra_base };
            if (
              doesExpenseCountForLiquido(tempReserve, t, {
                operationalCategories: settings?.operational_expense_categories,
                linkedReserveTxIds,
              })
            ) {
              rAmount = -Number(t.amount || 0) * factor;
            }
          }
        }

        return { reserve: r, amount: rAmount };
      })
      .filter(item => item.amount !== 0);
  };

  const calculateFuel = (start: string | number | null, end: string | number | null) => {
    if (!settings || !settings.vehicle_km_per_liter || !settings.fuel_price || start === null || start === undefined || end === null || end === undefined) return 0;
    const sKm = Number(start);
    const eKm = Number(end);
    if (eKm <= sKm) return 0;
    const distance = eKm - sKm;
    return (distance / settings.vehicle_km_per_liter) * settings.fuel_price;
  };

  const adjustTransactionsForReserves = (txs: Transaction[]) => {
    return txs;
  };

  const isTransferToCashTx = (t: any) => {
    if (!t) return false;
    if (t.isTransferToCash) return true;
    const cat = (t.category || t.originalCategory || '').toLowerCase().trim();
    const desc = (t.description || '').toLowerCase().trim();
    const isUtilizacao = (t.isReserveTx && t.reserveTxType === 'utilizacao') || t.is_reserve_use;
    const isPureResgateCategory = cat === 'resgate de reserva' || cat === 'resgate reserva' || cat === 'resgate' || cat === 'transferência p/ caixa' || cat === 'transferencia p/ caixa';
    const isTransferDesc = desc.includes('transferência para o caixa') || desc.includes('transferencia para o caixa') || desc.includes('p/ o caixa') || desc.includes('para o caixa');
    if (isUtilizacao && (isPureResgateCategory || isTransferDesc)) return true;
    if (isPureResgateCategory || (t.isReserveTx && isTransferDesc)) return true;
    return false;
  };

  const isIgnoredHistoryTx = (t: any) => {
    if (!t || !t.ignore_in_charts) return false;
    if (t.isInvestmentTx || t.isDividendTx || isTransferToCashTx(t)) return false;
    if (t.isReserveTx && t.reserveTxType !== 'utilizacao') return false;
    return true;
  };

  const allTransactions = useMemo(() => {
    const todayStr = getTodayLocalDateStr();

    // Create virtual transaction objects for reserve transactions
    const reserveTxsAsVirtual = (reserveTransactions || [])
      .filter(rt => {
        const rawCat = (rt.category || '').toLowerCase().trim();
        const rawDesc = (rt.description || '').toLowerCase().trim();
        const isSaleSettlement =
          rt.type === 'aporte' &&
          (Boolean(rt.linked_investment_id) ||
            rawCat === 'venda de ativos' ||
            rawDesc.includes('venda de ativo') ||
            rawDesc.includes('liq. d+2') ||
            (rawCat === 'investimentos' && rawDesc.includes('venda')));

        // Mantém liquidações D+2 de vendas visíveis no Extrato na data exata da entrada (oculta apenas compras vinculadas para não duplicar com investmentTxsAsVirtual)
        if (rt.linked_investment_id && !isSaleSettlement) {
          return false;
        }
        // Evita duplicar provento/dividendo gerenciado pela página de investimentos com o lançamento das reservas
        const isLinkedToDividend = (dividends || []).some(d => 
          d.transaction_id === rt.id || 
          rt.transaction_id === d.id ||
          (
            (rt.type === 'aporte' || rt.type === 'rendimento') &&
            d.ticker && rt.description?.toUpperCase().includes(d.ticker.toUpperCase()) &&
            Math.abs(Number(d.amount) - Number(rt.amount)) < 0.001 &&
            (d.data_ex === rt.date || d.date === rt.date)
          )
        );
        if (isLinkedToDividend) {
          return false;
        }
        return rt.type === 'aporte' || rt.type === 'rendimento' || rt.type === 'utilizacao';
      })
      .map(rt => {
        const matchedRes = reserves.find(r => r.id === rt.reserve_id);
        const reserveName = matchedRes ? matchedRes.name : 'Reserva';
        const isRendimento = rt.type === 'rendimento';
        const isUtilizacao = rt.type === 'utilizacao';
        const rawCat = (rt.category || '').toLowerCase().trim();
        const rawDesc = (rt.description || '').toLowerCase().trim();
        const isSaleSettlement =
          rt.type === 'aporte' &&
          (Boolean(rt.linked_investment_id) ||
            rawCat === 'venda de ativos' ||
            rawDesc.includes('venda de ativo') ||
            rawDesc.includes('liq. d+2') ||
            (rawCat === 'investimentos' && rawDesc.includes('venda')));

        const linkedInvTx = rt.linked_investment_id
          ? (investmentTransactions || []).find(it => it.id === rt.linked_investment_id)
          : undefined;
        const tickerMatch = (rt.description || '').match(/\b([A-Z]{4}\d{1,2}F?|BTC|ETH|SOL|TESOURO\S*)\b/i);
        const settlementTicker = linkedInvTx?.ticker?.toUpperCase() || (tickerMatch ? tickerMatch[1].toUpperCase() : undefined);
        const settlementDate = rt.due_date || rt.date;
        const isSettlementPending = isSaleSettlement
          ? (rt.payment_status === 'pending' || (!rt.payment_date && settlementDate > todayStr))
          : false;

        const isTransferToCash = isUtilizacao && (
          rawCat === 'resgate de reserva' ||
          rawCat === 'resgate reserva' ||
          rawCat === 'resgate' ||
          rawCat === 'transferência p/ caixa' ||
          rawCat === 'transferencia p/ caixa' ||
          rawDesc.includes('transferência para o caixa') ||
          rawDesc.includes('transferencia para o caixa') ||
          rawDesc.includes('p/ o caixa') ||
          rawDesc.includes('para o caixa')
        );
        const effectiveCategory = isSaleSettlement
          ? 'Liquidação D+2'
          : isRendimento
            ? 'Rendimentos'
            : (isTransferToCash
                ? 'Transferência p/ Caixa'
                : (isUtilizacao
                    ? (rt.category || matchedRes?.default_use_category || 'Manutenção')
                    : 'Aporte Reserva'));
        const linkedCardId = extractCardTagFromTransaction(rt as any, txCardMap, cards);
        const linkedCardObj = linkedCardId ? cards.find(c => c.id === linkedCardId) || null : null;
        return {
          id: rt.id,
          user_id: rt.user_id,
          type: (isRendimento || isSaleSettlement) ? 'income' : 'expense' as const,
          amount: Number(rt.amount),
          date: settlementDate,
          time: rt.time || null,
          category: effectiveCategory,
          description: isSaleSettlement
            ? (rt.description || `Crédito D+2 de venda (${settlementTicker || 'Ativo'}) na reserva ${reserveName}`)
            : (rt.description || (isTransferToCash ? `Transferência para o Caixa: ${reserveName}` : (isRendimento ? `Rendimento da ${reserveName}` : (isUtilizacao ? `Utilização da ${reserveName}` : `Aporte para ${reserveName}`)))),
          isReserveTx: true,
          reserveTxType: rt.type,
          isSaleSettlement,
          ticker: settlementTicker,
          tradeDate: linkedInvTx?.date,
          isTransferToCash,
          reserveId: rt.reserve_id,
          reserveName: reserveName,
          reserveColor: isSaleSettlement ? '#10b981' : (isTransferToCash ? '#10b981' : (matchedRes?.color || '#ec4899')),
          reserveIcon: isSaleSettlement ? 'CalendarClock' : (isTransferToCash ? 'Landmark' : (matchedRes?.icon || 'PiggyBank')),
          created_at: rt.created_at,
          originalCategory: rt.category,
          linkedInvestmentId: rt.linked_investment_id,
          card_id: linkedCardId,
          card_name: linkedCardObj?.name || null,
          payment_status: isSaleSettlement ? (isSettlementPending ? 'pending' : 'paid') : (rt.payment_status || 'paid'),
          payment_date: rt.payment_date,
          due_date: isSaleSettlement ? settlementDate : rt.due_date,
          is_recurring: rt.is_recurring,
          recurrence_frequency: rt.recurrence_frequency,
          recurrence_installments: rt.recurrence_installments,
          recurrence_group_id: rt.recurrence_group_id,
          installment_number: rt.installment_number,
          installment_total: rt.installment_total,
          installment_index: rt.installment_index,
          total_installments: rt.total_installments,
          ignore_in_charts: Boolean(rt.ignore_in_charts),
        } as unknown as Transaction;
      });

    // Create virtual transaction objects for investment transactions (and D+2 unlinked sell settlements)
    const investmentTxsAsVirtual: Transaction[] = [];
    (investmentTransactions || []).forEach(it => {
      const isBuy = it.operation === 'buy';
      const costs = Number(it.costs || 0);
      const totalAmount = getInvestmentTransactionNetAmount(it);
      const settlementDate = !isBuy ? addBusinessDays(it.date, 2) : it.date;
      const linkedRt = !isBuy
        ? (reserveTransactions || []).find(rt => rt.linked_investment_id === it.id && rt.type === 'aporte')
        : undefined;
      const effectiveSettlementDate = linkedRt?.due_date || linkedRt?.date || settlementDate;

      investmentTxsAsVirtual.push({
        id: it.id,
        user_id: it.user_id,
        type: isBuy ? 'expense' : 'income' as const,
        amount: totalAmount,
        date: it.date,
        category: 'Investimentos',
        description: it.description || (
          isBuy
            ? `Compra de ${it.quantity} un do ativo ${it.ticker.toUpperCase()}`
            : `Venda de ${it.quantity} un de ${it.ticker.toUpperCase()} • Liquidação D+2 em ${formatLocalDateBR(effectiveSettlementDate)}`
        ),
        isInvestmentTx: true,
        investmentType: it.asset_type,
        investmentTxType: it.operation,
        settlementDate: !isBuy ? effectiveSettlementDate : undefined,
        ticker: it.ticker.toUpperCase(),
        quantity: it.quantity,
        price: it.price,
        costs,
        created_at: it.created_at,
      } as unknown as Transaction);

      // Se foi venda sem reserva vinculada, também gera lançamento futuro/liquidado D+2 na data exata da entrada
      if (!isBuy && !linkedRt && totalAmount > 0) {
        const isPendingD2 = effectiveSettlementDate > todayStr;
        investmentTxsAsVirtual.push({
          id: `d2-settlement-${it.id}`,
          user_id: it.user_id,
          type: 'income' as const,
          amount: totalAmount,
          date: effectiveSettlementDate,
          due_date: effectiveSettlementDate,
          payment_date: isPendingD2 ? undefined : effectiveSettlementDate,
          payment_status: isPendingD2 ? 'pending' : 'paid',
          category: 'Liquidação D+2',
          description: `Entrada D+2 referente à venda de ${it.quantity} un de ${it.ticker.toUpperCase()} em ${formatLocalDateBR(it.date)}`,
          isInvestmentTx: true,
          isSaleSettlement: true,
          investmentType: it.asset_type,
          investmentTxType: 'sell_settlement',
          linkedInvestmentId: it.id,
          tradeDate: it.date,
          ticker: it.ticker.toUpperCase(),
          quantity: it.quantity,
          price: it.price,
          costs,
          created_at: it.created_at,
        } as unknown as Transaction);
      }
    });

    // Create virtual transaction objects for dividend payments
    const dividendTxsAsVirtual = (dividends || [])
      .map(d => {
        const isProvisioned = d.status === 'provisioned';
        const displayType = d.type === 'JCP' || (d.type as string) === 'JSCP' ? 'JSCP' : d.type;
        return {
          id: d.id,
          user_id: d.user_id,
          type: 'income' as const,
          amount: Number(d.amount),
          date: d.date,
          category: 'Dividendos',
          description: isProvisioned
            ? `[A Receber] ${d.description || `Provento (${displayType}) do ativo ${d.ticker.toUpperCase()}`}`
            : `[Recebido] ${d.description || `Recebimento de proventos (${displayType}) do ativo ${d.ticker.toUpperCase()}`}`,
          isDividendTx: true,
          dividendType: displayType,
          dividendStatus: d.status,
          ticker: d.ticker.toUpperCase(),
          created_at: d.created_at,
        } as unknown as Transaction;
      });

    return [...transactions, ...reserveTxsAsVirtual, ...investmentTxsAsVirtual, ...dividendTxsAsVirtual];
  }, [transactions, reserveTransactions, reserves, investmentTransactions, dividends, cards, txCardMap]);

  const allTransactionsAdjusted = useMemo(() => {
    const base = adjustTransactionsForReserves(allTransactions);
    return base.map(t => {
      // Data efetiva para o extrato, gráficos e agrupamentos diários:
      // Se pendente, vai para a data de vencimento (due_date) ou date
      // Se pago, vai para payment_date ou date
      const effectiveDate = t.payment_status === 'pending'
        ? (t.due_date || t.date)
        : (t.payment_date || t.date);

      return {
        ...t,
        date: effectiveDate,
        originalDate: t.date,
      };
    });
  }, [allTransactions, settings]);

  // Compute active period range and friendly label for Period Navigator
  const activePeriodRangeInfo = useMemo(() => {
    const now = new Date();
    let start: Date | null = null;
    let end: Date | null = null;
    let label = 'Últimos 30 dias';
    let stepUnit: 'month' | 'year' | 'days' | 'none' = 'days';

    if (filterStatus === 'scheduled') {
      start = startOfDay(addDays(now, 1));
      end = null;
      label = 'Todos os Lançamentos Futuros / Agendados';
      stepUnit = 'none';
    } else if (filterStatus === 'scheduled_30') {
      start = startOfDay(addDays(now, 1));
      end = endOfDay(addDays(now, 30));
      label = 'Futuros — Próximos 30 dias';
      stepUnit = 'days';
    } else if (filterStatus === 'scheduled_90') {
      start = startOfDay(addDays(now, 1));
      end = endOfDay(addDays(now, 90));
      label = 'Futuros — Próximos 90 dias';
      stepUnit = 'days';
    } else if (globalPeriod === 'all') {
      start = null;
      end = null;
      label = 'Todo o Histórico (Passado + Futuro)';
      stepUnit = 'none';
    } else if (globalPeriod === 'future') {
      start = startOfDay(addDays(now, 1));
      end = null;
      label = 'Todo o Futuro Agendado';
      stepUnit = 'none';
    } else if (globalPeriod === 'next30Days') {
      start = startOfDay(now);
      end = endOfDay(addDays(now, 30));
      label = 'Próximos 30 dias (Hoje + Futuro)';
      stepUnit = 'days';
    } else if (globalPeriod === 'nextMonth') {
      const nextM = addMonths(now, 1);
      start = startOfMonth(nextM);
      end = endOfMonth(nextM);
      const mName = format(nextM, "MMMM 'de' yyyy", { locale: ptBR });
      label = `${mName.charAt(0).toUpperCase() + mName.slice(1)} (Próximo Mês)`;
      stepUnit = 'month';
    } else if (globalPeriod === 'today') {
      start = startOfDay(now);
      end = endOfDay(now);
      label = `Hoje (${format(now, 'dd/MM/yyyy')})`;
      stepUnit = 'days';
    } else if (globalPeriod === 'yesterday') {
      const y = subDays(now, 1);
      start = startOfDay(y);
      end = endOfDay(y);
      label = `Ontem (${format(y, 'dd/MM/yyyy')})`;
      stepUnit = 'days';
    } else if (globalPeriod === 'last7Days') {
      start = startOfDay(subDays(now, 6));
      end = endOfDay(now);
      label = 'Últimos 7 dias';
      stepUnit = 'days';
    } else if (globalPeriod === 'last30Days') {
      start = startOfDay(subDays(now, 29));
      end = endOfDay(now);
      label = 'Últimos 30 dias';
      stepUnit = 'days';
    } else if (globalPeriod === 'last90Days') {
      start = startOfDay(subDays(now, 89));
      end = endOfDay(now);
      label = 'Últimos 90 dias';
      stepUnit = 'days';
    } else if (globalPeriod === 'week') {
      start = startOfWeek(now, { weekStartsOn: 1 });
      end = endOfWeek(now, { weekStartsOn: 1 });
      label = 'Esta Semana';
      stepUnit = 'days';
    } else if (globalPeriod === 'month') {
      start = startOfMonth(now);
      end = endOfMonth(now);
      const mName = format(now, "MMMM 'de' yyyy", { locale: ptBR });
      label = `${mName.charAt(0).toUpperCase() + mName.slice(1)} (Mês Atual)`;
      stepUnit = 'month';
    } else if (globalPeriod === 'lastMonth') {
      const lastM = subMonths(now, 1);
      start = startOfMonth(lastM);
      end = endOfMonth(lastM);
      const mName = format(lastM, "MMMM 'de' yyyy", { locale: ptBR });
      label = `${mName.charAt(0).toUpperCase() + mName.slice(1)} (Mês Passado)`;
      stepUnit = 'month';
    } else if (globalPeriod === 'last3Months') {
      start = startOfDay(subMonths(now, 3));
      end = endOfDay(now);
      label = 'Últimos 3 Meses';
      stepUnit = 'days';
    } else if (globalPeriod === 'thisYear') {
      start = startOfYear(now);
      end = endOfYear(now);
      label = `Ano de ${format(now, 'yyyy')} (Completo)`;
      stepUnit = 'year';
    } else if (globalPeriod === 'lastYear') {
      const lastY = subYears(now, 1);
      start = startOfYear(lastY);
      end = endOfYear(lastY);
      label = `Ano de ${format(lastY, 'yyyy')}`;
      stepUnit = 'year';
    } else if (globalPeriod === 'custom' && customDateRange && customDateRange.start && customDateRange.end) {
      const s = parseLocalDate(customDateRange.start);
      const e = parseLocalDate(customDateRange.end);
      start = startOfDay(s);
      end = endOfDay(e);

      // Detect if custom range is an exact full calendar month
      const isExactMonth =
        s.getFullYear() === e.getFullYear() &&
        s.getMonth() === e.getMonth() &&
        s.getDate() === 1 &&
        e.getDate() === endOfMonth(s).getDate();

      // Detect if custom range is an exact full calendar year
      const isExactYear =
        s.getFullYear() === e.getFullYear() &&
        s.getMonth() === 0 &&
        s.getDate() === 1 &&
        e.getMonth() === 11 &&
        e.getDate() === 31;

      if (isExactMonth) {
        const mName = format(s, "MMMM 'de' yyyy", { locale: ptBR });
        const isFutMonth = start > endOfMonth(now);
        label = `${mName.charAt(0).toUpperCase() + mName.slice(1)}${isFutMonth ? ' (Futuro)' : ''}`;
        stepUnit = 'month';
      } else if (isExactYear) {
        label = `Ano de ${format(s, 'yyyy')}`;
        stepUnit = 'year';
      } else {
        label = `${format(s, 'dd/MM/yyyy')} até ${format(e, 'dd/MM/yyyy')}`;
        stepUnit = 'days';
      }
    }

    const rangeSubLabel = start && end
      ? `${format(start, 'dd/MM/yyyy')} — ${format(end, 'dd/MM/yyyy')}`
      : start && !end
        ? `A partir de ${format(start, 'dd/MM/yyyy')} em diante`
        : 'Todas as datas registradas';

    return { start, end, label, rangeSubLabel, stepUnit };
  }, [globalPeriod, customDateRange, filterStatus]);

  // Step period backward (-1) or forward (+1)
  const handleStepPeriod = (direction: -1 | 1) => {
    const now = new Date();
    // If filterStatus was locking to future, clear it so manual period navigation takes control cleanly
    if (filterStatus !== 'all') {
      setFilterStatus('all');
    }

    const { start, end, stepUnit } = activePeriodRangeInfo;
    const baseStart = start || startOfMonth(now);
    const baseEnd = end || endOfMonth(now);

    if (stepUnit === 'month' || globalPeriod === 'all' || globalPeriod === 'future') {
      const targetMonth = addMonths(baseStart, direction);
      const newStart = startOfMonth(targetMonth);
      const newEnd = endOfMonth(targetMonth);

      // Check if it matches current, last, or next month presets
      if (newStart.getFullYear() === now.getFullYear() && newStart.getMonth() === now.getMonth()) {
        setGlobalPeriod('month');
      } else if (
        newStart.getFullYear() === subMonths(now, 1).getFullYear() &&
        newStart.getMonth() === subMonths(now, 1).getMonth()
      ) {
        setGlobalPeriod('lastMonth');
      } else if (
        newStart.getFullYear() === addMonths(now, 1).getFullYear() &&
        newStart.getMonth() === addMonths(now, 1).getMonth()
      ) {
        setGlobalPeriod('nextMonth');
      } else {
        setCustomDateRange({
          start: format(newStart, 'yyyy-MM-dd'),
          end: format(newEnd, 'yyyy-MM-dd'),
        });
        setGlobalPeriod('custom');
      }
    } else if (stepUnit === 'year') {
      const targetYear = addYears(baseStart, direction);
      const newStart = startOfYear(targetYear);
      const newEnd = endOfYear(targetYear);
      if (newStart.getFullYear() === now.getFullYear()) {
        setGlobalPeriod('thisYear');
      } else if (newStart.getFullYear() === subYears(now, 1).getFullYear()) {
        setGlobalPeriod('lastYear');
      } else {
        setCustomDateRange({
          start: format(newStart, 'yyyy-MM-dd'),
          end: format(newEnd, 'yyyy-MM-dd'),
        });
        setGlobalPeriod('custom');
      }
    } else {
      const spanDays = Math.max(1, differenceInCalendarDays(baseEnd, baseStart) + 1);
      const newStart = addDays(baseStart, direction * spanDays);
      const newEnd = addDays(baseEnd, direction * spanDays);
      setCustomDateRange({
        start: format(newStart, 'yyyy-MM-dd'),
        end: format(newEnd, 'yyyy-MM-dd'),
      });
      setGlobalPeriod('custom');
    }
  };

  // Available months with transaction counts (including future months!) for quick 1-click navigation
  const availableMonthsTimeline = useMemo(() => {
    const map = new Map<string, { key: string; year: number; month: number; count: number; isFuture: boolean; isCurrent: boolean }>();
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    const curKey = `${curYear}-${String(curMonth).padStart(2, '0')}`;

    // Always include last month, current month, and next month even if empty
    [-1, 0, 1].forEach(offset => {
      const d = addMonths(now, offset);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const k = `${y}-${String(m).padStart(2, '0')}`;
      map.set(k, {
        key: k,
        year: y,
        month: m,
        count: 0,
        isFuture: k > curKey,
        isCurrent: k === curKey
      });
    });

    allTransactionsAdjusted.forEach(t => {
      if (!t.date || t.date.length < 7) return;
      const k = t.date.slice(0, 7);
      const [yStr, mStr] = k.split('-');
      const y = Number(yStr);
      const m = Number(mStr);
      if (!y || !m) return;
      const existing = map.get(k);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(k, {
          key: k,
          year: y,
          month: m,
          count: 1,
          isFuture: k > curKey,
          isCurrent: k === curKey
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
  }, [allTransactionsAdjusted]);

  const handleSelectMonthFromTimeline = (year: number, month: number) => {
    const now = new Date();
    const isFutureMonth =
      year > now.getFullYear() || (year === now.getFullYear() && month - 1 > now.getMonth());
    if (isFutureMonth) {
      setShowFuture(true);
    }
    if (filterStatus !== 'all') {
      setFilterStatus('all');
    }
    const targetDate = new Date(year, month - 1, 1, 12, 0, 0);
    const startStr = format(startOfMonth(targetDate), 'yyyy-MM-dd');
    const endStr = format(endOfMonth(targetDate), 'yyyy-MM-dd');

    if (year === now.getFullYear() && month - 1 === now.getMonth()) {
      setGlobalPeriod('month');
    } else if (
      year === subMonths(now, 1).getFullYear() &&
      month - 1 === subMonths(now, 1).getMonth()
    ) {
      setGlobalPeriod('lastMonth');
    } else if (
      year === addMonths(now, 1).getFullYear() &&
      month - 1 === addMonths(now, 1).getMonth()
    ) {
      setGlobalPeriod('nextMonth');
    } else {
      setCustomDateRange({ start: startStr, end: endStr });
      setGlobalPeriod('custom');
    }
  };

  const periodFiltered = useMemo(() => {
    const now = new Date();
    const todayEnd = endOfDay(now);
    const tomorrowStart = startOfDay(addDays(now, 1));

    return allTransactionsAdjusted.filter(t => {
      const d = parseLocalDate(t.date);

      // When "Data (Ativo vs Futuro)" is set to a future mode, automatically pull future transactions without needing manual period changes!
      if (filterStatus === 'scheduled') {
        return d > todayEnd;
      }
      if (filterStatus === 'scheduled_30') {
        return isWithinInterval(d, { start: tomorrowStart, end: endOfDay(addDays(now, 30)) });
      }
      if (filterStatus === 'scheduled_90') {
        return isWithinInterval(d, { start: tomorrowStart, end: endOfDay(addDays(now, 90)) });
      }

      if (globalPeriod === 'all') return true;
      if (globalPeriod === 'future') {
        return d > todayEnd;
      }
      if (globalPeriod === 'next30Days') {
        return isWithinInterval(d, { start: startOfDay(now), end: endOfDay(addDays(now, 30)) });
      }
      if (globalPeriod === 'nextMonth') {
        const nextM = addMonths(now, 1);
        return isWithinInterval(d, { start: startOfMonth(nextM), end: endOfMonth(nextM) });
      }
      if (globalPeriod === 'today') {
        return isWithinInterval(d, { start: startOfDay(now), end: endOfDay(now) });
      } else if (globalPeriod === 'yesterday') {
        return isWithinInterval(d, { start: startOfDay(subDays(now, 1)), end: endOfDay(subDays(now, 1)) });
      } else if (globalPeriod === 'last7Days') {
        return isWithinInterval(d, { start: startOfDay(subDays(now, 6)), end: endOfDay(now) });
      } else if (globalPeriod === 'last30Days') {
        return isWithinInterval(d, { start: startOfDay(subDays(now, 29)), end: endOfDay(now) });
      } else if (globalPeriod === 'last90Days') {
        return isWithinInterval(d, { start: startOfDay(subDays(now, 89)), end: endOfDay(now) });
      } else if (globalPeriod === 'week') {
        return isWithinInterval(d, { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) });
      } else if (globalPeriod === 'month') {
        return isWithinInterval(d, { start: startOfMonth(now), end: endOfMonth(now) });
      } else if (globalPeriod === 'lastMonth') {
        const lastM = subMonths(now, 1);
        return isWithinInterval(d, { start: startOfMonth(lastM), end: endOfMonth(lastM) });
      } else if (globalPeriod === 'last3Months') {
        return isWithinInterval(d, { start: startOfDay(subMonths(now, 3)), end: endOfDay(now) });
      } else if (globalPeriod === 'thisYear') {
        return isWithinInterval(d, { start: startOfYear(now), end: endOfYear(now) });
      } else if (globalPeriod === 'lastYear') {
        const lastY = subYears(now, 1);
        return isWithinInterval(d, { start: startOfYear(lastY), end: endOfYear(lastY) });
      } else if (globalPeriod === 'custom' && customDateRange && customDateRange.start && customDateRange.end) {
        try {
          const startD = parseLocalDate(customDateRange.start);
          const endD = parseLocalDate(customDateRange.end);
          if (!isNaN(startD.getTime()) && !isNaN(endD.getTime())) {
            return isWithinInterval(d, { start: startOfDay(startD), end: endOfDay(endD) });
          }
        } catch {
          return true;
        }
      }
      return true;
    });
  }, [allTransactionsAdjusted, globalPeriod, customDateRange, filterStatus]);

  const summaries = useMemo(() => {
    let patrimonio = settings?.initial_balance || 0;
    let ganhosBrutos = 0;
    let gastosPeriodo = 0;
    let reserveAporte = 0;
    let reserveExpense = 0;
    let opExpensePuro = 0;
    let perExpense = 0;
    let rendimentosReserva = 0;
    
    let rawReserveAporte = 0;

    let totalCompraInvestimento = 0;
    let totalVendaInvestimento = 0;
    let totalDividendosRecebidos = 0;
    
    transactions.forEach(t => {
      if (t.payment_status === 'pending') return;
      const amount = Number(t.amount);
      // Skip internal transfers for patrimonio (Caixa + Reservas)
      if (t.category === 'Aporte Reserva' || t.category === 'Resgate Reserva' || t.category === 'Resgate de Reserva' || (t as any).isReserveTx || (t as any).isReserveAporte) {
        return;
      }
      if (t.type === 'income') patrimonio += amount;
      else patrimonio -= amount;
    });

    // Subtract investment buys and add sells from cash balance (outflows/inflows)
    (investmentTransactions || []).forEach(tx => {
      if ((tx as any).payment_status === 'pending') return;
      if (tx.reserve_id) return; // Handled by reserveTransactions
      const amount = getInvestmentTransactionNetAmount(tx);
      if (tx.operation === 'buy') {
        patrimonio -= amount;
      } else {
        patrimonio += amount;
      }
    });

    // Include 'rendimento' and spent 'utilizacao' from reserves into total liquid net
    (reserveTransactions || []).forEach(rt => {
      if (rt.payment_status === 'pending') return;
      if (rt.type === 'rendimento') {
        patrimonio += Number(rt.amount);
      } else if (rt.type === 'utilizacao') {
        const cat = (rt.category || '').toLowerCase().trim();
        const isPureResgateToCash = !rt.linked_investment_id && (!cat || cat === 'resgate' || cat === 'resgate reserva' || cat === 'resgate de reserva' || cat === 'outros');
        if (!isPureResgateToCash) {
          patrimonio -= Number(rt.amount);
        }
      } else if (rt.type === 'aporte') {
        if (isInvestmentSaleReserveAporte(rt)) {
          patrimonio += Number(rt.amount);
        }
      }
    });

    const totalInReserves = (reserves || []).reduce((sum, r) => sum + (r.saldo_atual || 0), 0);
    const bancaLivre = patrimonio - totalInReserves;

    const opCats = settings?.operational_expense_categories || ['Combustível', 'Pedágio', 'Manutenção'];

    periodFiltered.forEach(t => {
      if (t.payment_status === 'pending') {
        return;
      }
      if (hideIgnored && isIgnoredHistoryTx(t)) {
        return;
      }
      const amount = Number(t.amount);
      const isInvestment = (t as any).isInvestmentTx;
      const isDividend = (t as any).isDividendTx;

      const isReserveRendimento = ((t as any).isReserveTx && (t as any).reserveTxType === 'rendimento') || (t as any).isDividendTx;
      if (isReserveRendimento) {
        rendimentosReserva += amount;
      }

      if (isInvestment) {
        if (t.type === 'income') {
          totalVendaInvestimento += amount;
          return;
        } else {
          totalCompraInvestimento += amount;
          return;
        }
      }

      if (isDividend) {
        totalDividendosRecebidos += amount;
        return;
      }

      // Internal transfer between reserve and general cash: not an expense, not income
      if (isTransferToCashTx(t)) {
        return;
      }

      const isReserveUse = t.is_reserve_use || t.description?.startsWith('[Reserva]') || ((t as any).isReserveTx === true && (t as any).reserveTxType === 'utilizacao');
      const isAporte = t.category === 'Aporte Reserva' || (t as any).reserveTxType === 'aporte';
      
      const isInvestmentReserveUse = (t as any).isReserveTx === true && (t as any).reserveTxType === 'utilizacao' && isInvestmentPurchaseReserveUse({
        type: 'utilizacao',
        category: (t as any).originalCategory || t.category,
        description: t.description,
        linked_investment_id: (t as any).linkedInvestmentId,
      });

      if (t.type === 'income') {
        const isReserveTx = (t as any).isReserveTx === true;
        const isDividendTx = (t as any).isDividendTx === true;
        const isInvestmentTx = (t as any).isInvestmentTx === true;
        const isSaleSettlement = (t as any).isSaleSettlement === true;
        const isResgateReserva = t.category === 'Resgate Reserva';
        const isReserveInternalTransfer = isReserveTx && ((t as any).reserveTxType === 'utilizacao' || (t as any).reserveTxType === 'aporte');

        if (!isInvestmentTx && !isSaleSettlement && !isResgateReserva && !isReserveInternalTransfer) {
          ganhosBrutos += amount;
        }
      } else {
        if (isInvestmentReserveUse) {
          // Do not consider investment redemptions as expenses/costs that leave the patrimony
          return;
        }

        if (isAporte) {
          rawReserveAporte += amount;
        } else if (isReserveUse) {
          const rawAmt = (t as any).rawAmount !== undefined ? Number((t as any).rawAmount) : amount;
          reserveExpense += rawAmt;
          
          const effectiveCat = (t as any).originalCategory || t.category;
          if (isOperationalCategory(effectiveCat, opCats)) {
            opExpensePuro += amount;
          } else {
            perExpense += amount;
          }
        } else {
          // Regular expenses
          if (isOperationalCategory(t.category, opCats)) {
            opExpensePuro += amount;
          } else {
            perExpense += amount;
          }
        }
      }
    });

    reserveAporte = rawReserveAporte - reserveExpense;
    gastosPeriodo = opExpensePuro + perExpense;
    const standardExpense = opExpensePuro + perExpense + reserveAporte;

    // Caixa Líquido (Caixa Liq.): Faturamento - Gasto Pessoal - Operacional - Aportes
    const lucroLiquido = ganhosBrutos - standardExpense;
    
    // Líquido Real (Líq. Real): Consenso Patrimonial (lucro líquido + aportes em reserva)
    const lucroReal = lucroLiquido + reserveAporte;
    
    const transactionCount = periodFiltered.length;

    return { 
      patrimonio, 
      bancaLivre, 
      totalInReserves, 
      ganhosBrutos, 
      gastosPeriodo, 
      lucroLiquido, 
      lucroReal,
      opExpensePuro,
      perExpense,
      reserveAporte,
      reserveExpense,
      transactionCount,
      totalCompraInvestimento,
      totalVendaInvestimento,
      totalDividendosRecebidos
    };
  }, [transactions, periodFiltered, settings, reserves, investmentTransactions, dividends, hideIgnored]);

  const totalInvestmentEquity = useMemo(() => {
    const posMap: Record<string, number> = {};
    (investmentTransactions || []).forEach(tx => {
      if ((tx as any).payment_status === 'pending') return;
      const q = Number(tx.quantity);
      if (tx.operation === 'buy') {
        posMap[tx.ticker] = (posMap[tx.ticker] || 0) + q;
      } else {
        posMap[tx.ticker] = (posMap[tx.ticker] || 0) - q;
      }
    });

    return Object.entries(posMap).reduce((acc, [ticker, quantity]) => {
      if (quantity <= 0) return acc;
      const price = quotes?.[ticker] || 0;
      if (price > 0) {
        return acc + (price * quantity);
      }
      const lastTx = (investmentTransactions || [])
        .filter(t => t.ticker === ticker && (t as any).payment_status !== 'pending')
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
      const fallbackPrice = lastTx ? Number(lastTx.price) : 0;
      return acc + (fallbackPrice * quantity);
    }, 0);
  }, [investmentTransactions, quotes]);

  const patrimonioPorDia = useMemo(() => {
    if (!transactions) return { dailyAccumulated: [], initialBalance: 0 };

    const rtByInvId = new Map<string, ReserveTransaction>();
    const rtById = new Map<string, ReserveTransaction>();
    (reserveTransactions || []).forEach(rt => {
      if (isInvestmentSaleReserveAporte(rt)) {
        rtById.set(rt.id, rt);
        if (rt.linked_investment_id) {
          rtByInvId.set(rt.linked_investment_id, rt);
        }
      }
    });

    const events = [
      ...transactions.filter(t => t.payment_status !== 'pending').map(t => {
        const effectiveDate = (t.payment_date || t.date || '').split('T')[0];
        const isReserveInternal = Boolean(
          (t as any).isReserveTx || 
          (t as any).isReserveAporte || 
          t.category === 'Aporte Reserva' || 
          t.category === 'Aporte Extra' || 
          t.category === 'Resgate Reserva' || 
          t.category === 'Resgate de Reserva'
        );
        return {
          rtId: undefined as string | undefined,
          source: undefined as string | undefined,
          date: effectiveDate,
          amount: Number(t.amount),
          type: t.type,
          category: t.category,
          isReserveTx: isReserveInternal,
          reserveTxType: undefined,
          isInvestment: false as const,
          ticker: undefined,
          operation: undefined,
          quantity: undefined,
          price: undefined,
          costs: undefined,
          reserve_id: undefined,
          linked_investment_id: undefined,
          linkedRtId: undefined as string | undefined,
          description: t.description,
          created_at: t.created_at
        };
      }),
      ...(reserveTransactions || [])
        .filter(rt => rt.payment_status !== 'pending')
        .map(rt => {
          const effectiveDate = (rt.payment_date || rt.date || '').split('T')[0];
          return {
            rtId: rt.id as string | undefined,
            source: (rt as any).source as string | undefined,
            date: effectiveDate,
            amount: Number(rt.amount),
            type: rt.type === 'rendimento' ? ('income' as const) : (rt.type === 'aporte' ? ('income' as const) : ('expense' as const)),
            category: rt.category,
            isReserveTx: true as const,
            reserveTxType: rt.type,
            isInvestment: false as const,
            ticker: undefined,
            operation: undefined,
            quantity: undefined,
            price: undefined,
            costs: undefined,
            reserve_id: rt.reserve_id,
            linked_investment_id: rt.linked_investment_id,
            linkedRtId: undefined as string | undefined,
            description: rt.description,
            created_at: rt.created_at
          };
        }),
      ...(investmentTransactions || []).filter(tx => (tx as any).payment_status !== 'pending').map(tx => {
        const amount = getInvestmentTransactionNetAmount(tx);
        const effectiveDate = (tx.date || '').split('T')[0];
        return {
          rtId: undefined as string | undefined,
          source: undefined as string | undefined,
          date: effectiveDate,
          amount,
          type: tx.operation === 'buy' ? ('expense' as const) : ('income' as const),
          category: undefined,
          isReserveTx: false as const,
          reserveTxType: undefined,
          isInvestment: true as const,
          ticker: tx.ticker.toUpperCase(),
          operation: tx.operation,
          quantity: Number(tx.quantity),
          price: Number(tx.price),
          costs: Number(tx.costs || 0),
          reserve_id: tx.reserve_id,
          linked_investment_id: tx.id,
          linkedRtId: tx.transaction_id as string | undefined,
          description: undefined,
          created_at: tx.created_at
        };
      })
    ];

    const sorted = events.sort((a, b) => {
      const dComp = a.date.localeCompare(b.date);
      if (dComp !== 0) return dComp;
      const typeOrderA = a.isInvestment ? 0 : 1;
      const typeOrderB = b.isInvestment ? 0 : 1;
      if (typeOrderA !== typeOrderB) return typeOrderA - typeOrderB;
      return (a.created_at || '').localeCompare(b.created_at || '');
    });

    let currentCash = settings?.initial_balance || 0;
    const portfolio: Record<string, number> = {};
    const clearingByRtId: Record<string, number> = {};
    const dailyAccumulated: { dateStr: string; cash: number; patrimonio: number }[] = [];

    sorted.forEach(evt => {
      const dateStr = evt.date;

      if (evt.isInvestment) {
        // Update the portfolio quantities
        const qtyChange = evt.operation === 'buy' ? evt.quantity! : -evt.quantity!;
        portfolio[evt.ticker!] = (portfolio[evt.ticker!] || 0) + qtyChange;

        // If this investment transaction has NO reserve_id, it directly affected liquid cash
        if (!evt.reserve_id) {
          const cashChange = evt.operation === 'buy' ? -evt.amount : evt.amount;
          currentCash += cashChange;
        } else if (evt.operation === 'sell') {
          // Track D+2 receivable in clearing between trade date D0 and settlement date D2
          const linkedRt =
            (evt.linked_investment_id ? rtByInvId.get(evt.linked_investment_id) : undefined) ||
            (evt.linkedRtId ? rtById.get(evt.linkedRtId) : undefined);
          if (linkedRt) {
            const rtSettleDate = (linkedRt.payment_date || linkedRt.date || '').split('T')[0];
            if (linkedRt.payment_status === 'pending' || (rtSettleDate && rtSettleDate > evt.date)) {
              clearingByRtId[linkedRt.id] = Number(linkedRt.amount || evt.amount);
            }
          }
        }
      } else if (evt.isReserveTx) {
        if (evt.reserveTxType === 'rendimento') {
          currentCash += evt.amount;
        } else if (evt.reserveTxType === 'utilizacao') {
          const cat = (evt.category || '').toLowerCase().trim();
          const isPureResgateToCash = !evt.linked_investment_id && (!cat || cat === 'resgate' || cat === 'resgate reserva' || cat === 'resgate de reserva' || cat === 'outros');
          if (!isPureResgateToCash) {
            currentCash -= evt.amount;
          }
        } else if (evt.reserveTxType === 'aporte') {
          if (isInvestmentSaleReserveAporte({
            type: 'aporte',
            category: evt.category,
            description: evt.description,
            linked_investment_id: evt.linked_investment_id,
            source: evt.source,
          })) {
            currentCash += evt.amount;
            if (evt.rtId && clearingByRtId[evt.rtId] !== undefined) {
              delete clearingByRtId[evt.rtId];
            }
          }
        }
      } else {
        const isInternalTransfer = Boolean(
          evt.category === 'Aporte Reserva' || 
          evt.category === 'Aporte Extra' || 
          evt.category === 'Resgate Reserva' || 
          evt.category === 'Resgate de Reserva' || 
          evt.isReserveTx
        );
        if (!isInternalTransfer) {
          if (evt.type === 'income') {
            currentCash += evt.amount;
          } else {
            currentCash -= evt.amount;
          }
        }
      }

      // Calculate portfolio value for the state at this point
      const portfolioValue = Object.entries(portfolio).reduce((acc, [ticker, qty]) => {
        if (qty <= 0) return acc;
        const currentQuote = quotes?.[ticker] || 0;
        if (currentQuote > 0) {
          return acc + (currentQuote * qty);
        }
        // Latest transaction price of that ticker up to this date
        const lastTx = (investmentTransactions || [])
          .filter(tx => tx.ticker.toUpperCase() === ticker.toUpperCase() && (tx.date || '').split('T')[0] <= evt.date)
          .sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
        const fallbackPrice = lastTx ? Number(lastTx.price) : 0;
        return acc + (fallbackPrice * qty);
      }, 0);

      const clearingTotal = Object.values(clearingByRtId).reduce((sum, val) => sum + val, 0);
      const currentPatrimonio = currentCash + portfolioValue + clearingTotal;

      const lastIndex = dailyAccumulated.findIndex(item => item.dateStr === dateStr);
      if (lastIndex !== -1) {
        dailyAccumulated[lastIndex].cash = currentCash;
        dailyAccumulated[lastIndex].patrimonio = currentPatrimonio;
      } else {
        dailyAccumulated.push({
          dateStr,
          cash: currentCash,
          patrimonio: currentPatrimonio
        });
      }
    });

    // Ensure today's entry is represented in dailyAccumulated with current portfolio value
    const todayStr = getTodayLocalDateStr();
    const currentPortfolioVal = Object.entries(portfolio).reduce((acc, [ticker, qty]) => {
      if (qty <= 0) return acc;
      const currentQuote = quotes?.[ticker] || 0;
      if (currentQuote > 0) {
        return acc + (currentQuote * qty);
      }
      const lastTx = (investmentTransactions || [])
        .filter(tx => tx.ticker.toUpperCase() === ticker.toUpperCase() && (tx.date || '').split('T')[0] <= todayStr)
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
      const fallbackPrice = lastTx ? Number(lastTx.price) : 0;
      return acc + (fallbackPrice * qty);
    }, 0);

    const remainingClearingTotal = Object.values(clearingByRtId).reduce((sum, val) => sum + val, 0);
    const todayIdx = dailyAccumulated.findIndex(item => item.dateStr === todayStr);
    if (todayIdx !== -1) {
      dailyAccumulated[todayIdx].patrimonio = dailyAccumulated[todayIdx].cash + currentPortfolioVal + remainingClearingTotal;
    } else {
      dailyAccumulated.push({
        dateStr: todayStr,
        cash: currentCash,
        patrimonio: currentCash + currentPortfolioVal + remainingClearingTotal
      });
      dailyAccumulated.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
    }

    return {
      dailyAccumulated,
      initialBalance: settings?.initial_balance || 0
    };
  }, [transactions, reserveTransactions, investmentTransactions, settings, quotes]);

  const getPatrimonioAtDate = (date: Date) => {
    const targetStr = format(date, 'yyyy-MM-dd');
    const todayStr = getTodayLocalDateStr();
    const { dailyAccumulated, initialBalance } = patrimonioPorDia;

    const hasFutureTxs = transactions.some(t => {
      if (t.payment_status === 'pending') return false;
      const d = (t.payment_date || t.date || '').split('T')[0];
      return d > targetStr;
    });
    const hasFutureReserveTxs = (reserveTransactions || []).some(rt => {
      if (rt.payment_status === 'pending') return false;
      const d = (rt.payment_date || rt.date || '').split('T')[0];
      return d > targetStr;
    });
    const hasFutureInvTxs = (investmentTransactions || []).some(it => {
      if ((it as any).payment_status === 'pending') return false;
      const d = (it.date || '').split('T')[0];
      return d > targetStr;
    });

    if (targetStr >= todayStr && !hasFutureTxs && !hasFutureReserveTxs && !hasFutureInvTxs) {
      return summaries.patrimonio + totalInvestmentEquity;
    }
    
    let lastKnownValue = initialBalance;
    for (const item of dailyAccumulated) {
      if (item.dateStr <= targetStr) {
        lastKnownValue = item.patrimonio;
      }
    }
    return lastKnownValue;
  };

  const getCashAtDate = (date: Date) => {
    const targetStr = format(date, 'yyyy-MM-dd');
    const todayStr = getTodayLocalDateStr();
    const { dailyAccumulated, initialBalance } = patrimonioPorDia;

    const hasFutureTxs = transactions.some(t => {
      if (t.payment_status === 'pending') return false;
      const d = (t.payment_date || t.date || '').split('T')[0];
      return d > targetStr;
    });
    const hasFutureReserveTxs = (reserveTransactions || []).some(rt => {
      if (rt.payment_status === 'pending') return false;
      const d = (rt.payment_date || rt.date || '').split('T')[0];
      return d > targetStr;
    });

    if (targetStr >= todayStr && !hasFutureTxs && !hasFutureReserveTxs) {
      return summaries.patrimonio;
    }
    
    let lastKnownValue = initialBalance;
    for (const item of dailyAccumulated) {
      if (item.dateStr <= targetStr) {
        lastKnownValue = item.cash;
      }
    }
    return lastKnownValue;
  };

  const getReservesAtDate = (date: Date) => {
    const targetStr = format(date, 'yyyy-MM-dd');
    const todayStr = getTodayLocalDateStr();

    const hasFutureReserveTxs = (reserveTransactions || []).some(rt => {
      if (rt.payment_status === 'pending') return false;
      const d = (rt.payment_date || rt.date || '').split('T')[0];
      return d > targetStr;
    });

    if (targetStr >= todayStr && !hasFutureReserveTxs) {
      return summaries.totalInReserves;
    }
    
    let total = 0;
    
    (reserves || []).forEach(r => {
      const isDefaultReserve = r.name === 'Reserva de Manutenção' || r.name === 'Reserva de Emergência';
      let shouldIncludeInitial = true;
      if (r.created_at && !isDefaultReserve) {
        const creationDayStr = r.created_at.split('T')[0];
        if (creationDayStr > targetStr) {
          shouldIncludeInitial = false;
        }
      }
      if (shouldIncludeInitial) {
        total += Number(r.saldo_inicial || 0);
      }
    });

    (reserveTransactions || []).forEach(rt => {
      if (rt.payment_status === 'pending') return;
      const rtDateStr = (rt.payment_date || rt.date || '').split('T')[0];
      if (rtDateStr <= targetStr) {
        if (rt.type === 'aporte' || rt.type === 'rendimento') {
          total += Number(rt.amount);
        } else if (rt.type === 'utilizacao') {
          total -= Number(rt.amount);
        }
      }
    });
    return total;
  };

  const getBancaAtDate = (date: Date) => {
    const targetStr = format(date, 'yyyy-MM-dd');
    const todayStr = getTodayLocalDateStr();

    const hasFutureTxs = transactions.some(t => {
      if (t.payment_status === 'pending') return false;
      const d = (t.payment_date || t.date || '').split('T')[0];
      return d > targetStr;
    });
    const hasFutureReserveTxs = (reserveTransactions || []).some(rt => {
      if (rt.payment_status === 'pending') return false;
      const d = (rt.payment_date || rt.date || '').split('T')[0];
      return d > targetStr;
    });

    // Se hoje ou futuro sem movimentações além desta data:
    // o Caixa Acumulado é exatamente a Banca Livre do Dashboard!
    if (targetStr >= todayStr && !hasFutureTxs && !hasFutureReserveTxs) {
      return summaries.bancaLivre;
    }

    return getCashAtDate(date) - getReservesAtDate(date);
  };

  const uniqueCategories = useMemo(() => {
    const cats = new Set<string>();
    allTransactionsAdjusted.forEach(t => {
      if (t.category) {
        cats.add(t.category);
      }
    });
    return Array.from(cats).sort((a, b) => a.localeCompare(b));
  }, [allTransactionsAdjusted]);

  const uniqueTickers = useMemo(() => {
    const tickers = new Set<string>();
    (investmentTransactions || []).forEach(tx => {
      if (tx.ticker) tickers.add(tx.ticker.toUpperCase());
    });
    (dividends || []).forEach(d => {
      if (d.ticker) tickers.add(d.ticker.toUpperCase());
    });
    return Array.from(tickers).sort();
  }, [investmentTransactions, dividends]);

  // Multi-field, accent-insensitive & value-aware smart search matcher
  const matchesSmartTransactionSearch = React.useCallback((t: Transaction, rawQuery: string, opCats: string[], todayStr: string) => {
    const trimmed = rawQuery.trim();
    if (!trimmed) return true;

    const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount) || 0;
    const dateObj = parseLocalDate(t.date);
    const dateBR = format(dateObj, 'dd/MM/yyyy');
    const dateShortBR = format(dateObj, 'dd/MM');
    const monthName = format(dateObj, 'MMMM', { locale: ptBR });
    const weekdayName = format(dateObj, 'EEEE', { locale: ptBR });
    const isFuture = dateObj > endOfDay(new Date());
    const isPending = t.payment_status === 'pending' || (t as any).dividendStatus === 'provisioned';
    const dueDateStr = (t.due_date || t.date || '').split('T')[0];
    const isOverdue = t.payment_status === 'pending' && dueDateStr < todayStr;
    const effectiveCat = (t as any).originalCategory || t.category || '';
    const isOp = t.type === 'expense' && isOperationalCategory(effectiveCat, opCats);

    const statusKeywords = [
      isFuture ? 'futuro agendado programado' : 'passado efetivado ativo',
      isPending ? 'pendente a pagar a receber provisionado' : 'pago quitado recebido',
      isOverdue ? 'vencido atrasado em atraso' : '',
      t.is_recurring ? 'recorrente parcelado parcela mensal semanal' : '',
      t.type === 'income' ? 'receita entrada ganho faturamento' : 'despesa saida gasto custo',
      isOp ? 'operacional' : (t.type === 'expense' ? 'pessoal' : ''),
      (t as any).isReserveTx ? `reserva cofrinho ${(t as any).reserveName || ''} ${(t as any).reserveTxType || ''}` : '',
      (t as any).isInvestmentTx ? `investimento ativo ${(t as any).ticker || ''}` : '',
      (t as any).isSaleSettlement ? `liquidacao d+2 d2 venda resgate a receber ${(t as any).ticker || ''}` : '',
      (t as any).isDividendTx ? `provento dividendo jscp rendimento ${(t as any).ticker || ''}` : '',
    ].join(' ');

    const searchableBlob = normalizeSearchText([
      t.category,
      (t as any).originalCategory,
      t.description,
      (t as any).rawDescription,
      (t as any).ticker,
      (t as any).reserveName,
      t.id,
      dateBR,
      dateShortBR,
      t.date,
      monthName,
      weekdayName,
      amt.toFixed(2),
      amt.toFixed(2).replace('.', ','),
      String(Math.round(amt)),
      statusKeywords
    ].filter(Boolean).join(' '));

    const tokens = trimmed.split(/\s+/).filter(Boolean);

    return tokens.every(token => {
      const cleanToken = token.replace(/R\$\s?/gi, '').trim();

      // Range operator: e.g. 50..150 or 50-150
      const rangeMatch = cleanToken.match(/^(\d+(?:[.,]\d+)?)\s*(?:\.\.|-)\s*(\d+(?:[.,]\d+)?)$/);
      if (rangeMatch) {
        const minV = parseFloat(rangeMatch[1].replace(',', '.'));
        const maxV = parseFloat(rangeMatch[2].replace(',', '.'));
        if (!isNaN(minV) && !isNaN(maxV)) {
          return amt >= Math.min(minV, maxV) && amt <= Math.max(minV, maxV);
        }
      }

      // Greater/Less/Equal operators: >100, >=100, <50, <=50, =120
      const cmpMatch = cleanToken.match(/^(>=|<=|>|<|=)\s*(\d+(?:[.,]\d+)?)$/);
      if (cmpMatch) {
        const op = cmpMatch[1];
        const targetV = parseFloat(cmpMatch[2].replace(',', '.'));
        if (!isNaN(targetV)) {
          if (op === '>') return amt > targetV;
          if (op === '>=') return amt >= targetV;
          if (op === '<') return amt < targetV;
          if (op === '<=') return amt <= targetV;
          if (op === '=') return Math.abs(amt - targetV) < 0.01 || Math.floor(amt) === Math.floor(targetV);
        }
      }

      const normToken = normalizeSearchText(cleanToken);
      if (!normToken) return true;
      return searchableBlob.includes(normToken);
    });
  }, []);

  const filteredTransactions = useMemo(() => {
    const opCats = settings?.operational_expense_categories || ['Combustível', 'Pedágio', 'Manutenção'];
    
    const isFutureFilterActive =
      filterStatus === 'scheduled' ||
      filterStatus === 'scheduled_30' ||
      filterStatus === 'scheduled_90' ||
      globalPeriod === 'future' ||
      globalPeriod === 'nextMonth' ||
      globalPeriod === 'next30Days' ||
      (globalPeriod === 'custom' &&
        Boolean(customDateRange?.start && parseLocalDate(customDateRange.start) > endOfDay(new Date())));
    const isPendingFilterActive = filterPaymentStatus === 'pending' || filterPaymentStatus === 'overdue';
    const isGlobalSearchActive = searchTerm.trim().length > 0 && searchAllPeriods;

    // Bypass past-only period lock when searching all periods, viewing pending/overdue, or viewing scheduled/future!
    const baseList = (isPendingFilterActive || isFutureFilterActive || isGlobalSearchActive)
      ? allTransactionsAdjusted
      : periodFiltered;

    const now = new Date();
    const todayStr = format(now, 'yyyy-MM-dd');
    const todayEnd = endOfDay(now);
    const tomorrowStart = startOfDay(addDays(now, 1));
    const in30DaysEnd = endOfDay(addDays(now, 30));
    const in90DaysEnd = endOfDay(addDays(now, 90));

    let result = baseList.filter(t => {
      // Hide future-dated transactions by default unless showFuture is enabled or an explicit future view is selected
      if (!showFuture && !isFutureFilterActive) {
        const dTx = parseLocalDate(t.date);
        if (dTx > todayEnd) return false;
      }

      // Optionally hide transactions marked as "ignorar nos gráficos" (matching Dashboard toggle)
      if (hideIgnored && isIgnoredHistoryTx(t)) {
        return false;
      }

      // Data Source Filters
      const isInvestment = (t as any).isInvestmentTx || (t as any).isDividendTx;
      const isReserve = (t as any).isReserveTx;
      const isCash = !isInvestment && !isReserve;

      if (isCash && !includeCash) return false;
      if (isReserve && !includeReserves) return false;
      if (isInvestment && !includeInvestments) return false;

      // Specific Reserve filter
      if (filterReserveId !== 'all') {
        const rId = (t as any).reserveId || (t as any).reserve_id;
        if (rId !== filterReserveId) return false;
      }

      // Specific Ticker filter
      if (filterTicker !== 'all') {
        const tk = (t as any).ticker;
        if (!tk || tk.toUpperCase() !== filterTicker.toUpperCase()) return false;
      }

      // 1. Smart Multi-Field Search Filter
      if (searchTerm.trim() && !matchesSmartTransactionSearch(t, searchTerm, opCats, todayStr)) {
        return false;
      }

      // 2. Type/Subtype Filter
      const isReserveUse = t.is_reserve_use || t.description?.startsWith('[Reserva]') || ((t as any).isReserveTx === true && (t as any).reserveTxType === 'utilizacao');
      const isTransfer = isTransferToCashTx(t);
      
      let matchesType = true;
      if (filterType === 'all') {
        matchesType = true;
      } else if (filterType === 'transfers') {
        matchesType = isTransfer;
      } else if (filterType === 'income') {
        matchesType = t.type === 'income' && !isTransfer;
      } else if (filterType === 'expense') {
        matchesType = t.type === 'expense' && !isTransfer;
      } else if (filterType === 'opExpense') {
        const effectiveCat = (t as any).originalCategory || t.category;
        matchesType = t.type === 'expense' && !isTransfer && !isReserveUse && (isOperationalCategory(effectiveCat, opCats) || t.category === 'Aporte Reserva' || (t as any).reserveTxType === 'aporte');
      } else if (filterType === 'perExpense') {
        const effectiveCat = (t as any).originalCategory || t.category;
        matchesType = t.type === 'expense' && !isTransfer && !isReserveUse && !(isOperationalCategory(effectiveCat, opCats) || t.category === 'Aporte Reserva' || (t as any).reserveTxType === 'aporte');
      } else if (filterType === 'reserveExpense') {
        matchesType = t.type === 'expense' && !isTransfer && isReserveUse;
      }
      if (!matchesType) return false;

      // 3. Category Filter
      if (filterCategory !== 'all' && t.category !== filterCategory) {
        return false;
      }

      // 4. Value Range Filters
      const amt = Number(t.amount);
      if (minAmount !== '' && amt < Number(minAmount)) return false;
      if (maxAmount !== '' && amt > Number(maxAmount)) return false;

      // 5. Status Filter (Confirmed: today/past vs Scheduled: future)
      if (filterStatus !== 'all') {
        const d = parseLocalDate(t.date);
        const isFuture = d > todayEnd;
        if (filterStatus === 'confirmed' && isFuture) return false;
        if (filterStatus === 'scheduled' && !isFuture) return false;
        if (filterStatus === 'scheduled_30' && !isWithinInterval(d, { start: tomorrowStart, end: in30DaysEnd })) return false;
        if (filterStatus === 'scheduled_90' && !isWithinInterval(d, { start: tomorrowStart, end: in90DaysEnd })) return false;
      }

      // 6. Payment Status Filter (Pending / Overdue / Paid)
      if (filterPaymentStatus !== 'all') {
        const isPending = t.payment_status === 'pending' || (t as any).dividendStatus === 'provisioned';
        const isPaid = !isPending && (t.payment_status === 'paid' || !t.payment_status);
        const dueDateStr = (t.due_date || t.date || '').split('T')[0];
        const isOverdue = t.payment_status === 'pending' && (dueDateStr < todayStr);

        if (filterPaymentStatus === 'pending' && !isPending) return false;
        if (filterPaymentStatus === 'overdue' && !isOverdue) return false;
        if (filterPaymentStatus === 'paid' && !isPaid) return false;
      }

      return true;
    });

    // 7. Sorting
    if (sortBy === 'date-desc') {
      result.sort(compareByDateTimeDesc);
    } else if (sortBy === 'date-asc') {
      result.sort(compareByDateTimeAsc);
    } else if (sortBy === 'amount-desc') {
      result.sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0));
    } else if (sortBy === 'amount-asc') {
      result.sort((a, b) => Number(a.amount || 0) - Number(b.amount || 0));
    } else if (sortBy === 'category-asc') {
      result.sort((a, b) => (a.category || '').localeCompare(b.category || ''));
    } else if (sortBy === 'category-desc') {
      result.sort((a, b) => (b.category || '').localeCompare(a.category || ''));
    }

    return result;
  }, [periodFiltered, allTransactionsAdjusted, searchTerm, searchAllPeriods, matchesSmartTransactionSearch, filterType, filterCategory, filterStatus, filterPaymentStatus, minAmount, maxAmount, sortBy, settings, includeCash, includeReserves, includeInvestments, filterReserveId, filterTicker, showFuture, hideIgnored, globalPeriod, customDateRange]);

  const ignoredSummary = useMemo(() => {
    const allItems = allTransactionsAdjusted.filter(t => isIgnoredHistoryTx(t));
    const periodItems = periodFiltered.filter(t => isIgnoredHistoryTx(t));
    return {
      allCount: allItems.length,
      periodCount: periodItems.length,
    };
  }, [allTransactionsAdjusted, periodFiltered]);

  // Future / Scheduled summary across all transactions so user always knows what is coming up
  const futureSummary = useMemo(() => {
    const now = new Date();
    const todayEnd = endOfDay(now);
    let futureCount = 0;
    let futureIncome = 0;
    let futureExpense = 0;

    allTransactionsAdjusted.forEach(t => {
      const d = parseLocalDate(t.date);
      if (d > todayEnd) {
        const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount) || 0;
        futureCount++;
        if (t.type === 'income') futureIncome += amt;
        else futureExpense += amt;
      }
    });

    return {
      futureCount,
      futureIncome,
      futureExpense,
      futureNet: futureIncome - futureExpense
    };
  }, [allTransactionsAdjusted]);

  const pendingSummary = useMemo(() => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const in30DaysStr = format(addDays(new Date(), 30), 'yyyy-MM-dd');
    let pendingCount = 0;
    let totalPendingAmount = 0;
    let overdueCount = 0;
    let overdueAmount = 0;
    let receivableCount = 0;
    let totalReceivableAmount = 0;

    allTransactionsAdjusted.forEach(t => {
      if (t.payment_status === 'pending' && t.type === 'expense') {
        const dueDateStr = (t.due_date || t.date || '').split('T')[0];
        if (dueDateStr <= in30DaysStr) {
          const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount) || 0;
          pendingCount++;
          totalPendingAmount += amt;
          if (dueDateStr < todayStr) {
            overdueCount++;
            overdueAmount += amt;
          }
        }
      } else if (t.type === 'income' && (t.payment_status === 'pending' || (t as any).dividendStatus === 'provisioned')) {
        const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount) || 0;
        receivableCount++;
        totalReceivableAmount += amt;
      }
    });

    return {
      pendingCount,
      totalPendingAmount,
      overdueCount,
      overdueAmount,
      receivableCount,
      totalReceivableAmount,
    };
  }, [allTransactionsAdjusted]);

  // Agrupamento completo de Contas a Pagar por Vencimento + Séries Recorrentes pendentes
  const pendingSeriesMap = useMemo(() => {
    const map: Record<string, Transaction[]> = {};
    allTransactionsAdjusted.forEach(t => {
      if (t.payment_status !== 'pending' || !t.recurrence_group_id) return;
      if (!map[t.recurrence_group_id]) map[t.recurrence_group_id] = [];
      map[t.recurrence_group_id].push(t);
    });
    Object.keys(map).forEach(gid => {
      map[gid].sort((a, b) => {
        const dA = (a.due_date || a.date || '').split('T')[0];
        const dB = (b.due_date || b.date || '').split('T')[0];
        return dA.localeCompare(dB);
      });
    });
    return map;
  }, [allTransactionsAdjusted]);

  const billsAgendaData = useMemo(() => {
    const today = startOfDay(new Date());
    const todayStr = format(today, 'yyyy-MM-dd');
    const in7Str = format(addDays(today, 7), 'yyyy-MM-dd');
    const in30Str = format(addDays(today, 30), 'yyyy-MM-dd');

    const pendingBills = allTransactionsAdjusted
      .filter(t => t.payment_status === 'pending' && t.type === 'expense')
      .sort((a, b) => {
        const dA = (a.due_date || a.date || '').split('T')[0];
        const dB = (b.due_date || b.date || '').split('T')[0];
        return dA.localeCompare(dB);
      });

    const overdue: Transaction[] = [];
    const next7: Transaction[] = [];
    const next30: Transaction[] = [];
    const later: Transaction[] = [];

    let totalAmount = 0;
    let overdueAmount = 0;
    let next7Amount = 0;
    let next30Amount = 0;
    let laterAmount = 0;

    pendingBills.forEach(t => {
      const dueStr = (t.due_date || t.date || '').split('T')[0];
      const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount) || 0;
      totalAmount += amt;

      if (dueStr < todayStr) {
        overdue.push(t);
        overdueAmount += amt;
      } else if (dueStr <= in7Str) {
        next7.push(t);
        next7Amount += amt;
      } else if (dueStr <= in30Str) {
        next30.push(t);
        next30Amount += amt;
      } else {
        later.push(t);
        laterAmount += amt;
      }
    });

    const visibleItems =
      agendaFilterBucket === 'overdue'
        ? overdue
        : agendaFilterBucket === 'next7'
          ? next7
          : agendaFilterBucket === 'next30'
            ? next30
            : agendaFilterBucket === 'later'
              ? later
              : pendingBills;

    return {
      all: pendingBills,
      visibleItems,
      totalCount: pendingBills.length,
      totalAmount: Math.round(totalAmount * 100) / 100,
      overdue,
      overdueAmount: Math.round(overdueAmount * 100) / 100,
      next7,
      next7Amount: Math.round(next7Amount * 100) / 100,
      next30,
      next30Amount: Math.round(next30Amount * 100) / 100,
      later,
      laterAmount: Math.round(laterAmount * 100) / 100,
    };
  }, [allTransactionsAdjusted, agendaFilterBucket]);

  const handleOpenSettleSeries = (t: Transaction) => {
    if (!t.recurrence_group_id) return;
    const siblings = pendingSeriesMap[t.recurrence_group_id] || [];
    setSettleSeriesItem(t);
    setSettleSeriesCount(Math.min(3, Math.max(1, siblings.length)));
    setSettleSeriesDate(getTodayLocalDateStr());
  };

  const handleConfirmSettleSeries = async () => {
    if (!settleSeriesItem?.recurrence_group_id || isSettlingSeries) return;
    const siblings = pendingSeriesMap[settleSeriesItem.recurrence_group_id] || [];
    const targetItems = siblings.slice(0, Math.max(1, Math.min(settleSeriesCount, siblings.length)));
    if (targetItems.length === 0) return;

    setIsSettlingSeries(true);
    try {
      const payDate = settleSeriesDate || getTodayLocalDateStr();
      for (const item of targetItems) {
        const isRes = (item as any).isReserveTx;
        if (isRes) {
          await updateReserveTransaction(item.id, {
            payment_status: 'paid',
            payment_date: payDate,
          });
        } else {
          await updateTransaction(
            item.id,
            {
              payment_status: 'paid',
              payment_date: payDate,
            },
            { silent: true }
          );
        }
      }
      toast.success(`${targetItems.length} parcela(s) quitada(s) com sucesso!`);
      setSettleSeriesItem(null);
      await refreshData(true);
    } catch {
      toast.error('Erro ao quitar parcelas da série.');
    } finally {
      setIsSettlingSeries(false);
    }
  };

  const groupedTransactions = useMemo(() => {
    const groups: Record<string, { 
      date: Date; 
      income: number; 
      opExpense: number; 
      opExpensePuro: number;
      reserveAporte: number;
      perExpense: number; 
      reserveExpense: number; 
      transactions: Transaction[] 
    }> = {};

    const opCats = settings?.operational_expense_categories || ['Combustível', 'Pedágio', 'Manutenção'];

    filteredTransactions.forEach(t => {
      const dateObj = parseLocalDate(t.date);
      const dateKey = format(dateObj, 'yyyy-MM-dd');

      if (!groups[dateKey]) {
        groups[dateKey] = {
          date: dateObj,
          income: 0,
          opExpense: 0,
          opExpensePuro: 0,
          reserveAporte: 0,
          perExpense: 0,
          reserveExpense: 0,
          transactions: []
        };
      }
      
      const isReserveUse = t.is_reserve_use || (t as any).isReserveUseOriginal === true || t.description?.startsWith('[Reserva]') || ((t as any).isReserveTx === true && (t as any).reserveTxType === 'utilizacao');
      
      const isInvestmentReserveUse = (t as any).isReserveTx === true && (t as any).reserveTxType === 'utilizacao' && isInvestmentPurchaseReserveUse({
        type: 'utilizacao',
        category: (t as any).originalCategory || t.category,
        description: t.description,
        linked_investment_id: (t as any).linkedInvestmentId,
      });

      const isInvestmentTx = (t as any).isInvestmentTx;
      const isPending = t.payment_status === 'pending';

      if (!isPending) {
        if (isTransferToCashTx(t) || (t as any).isSaleSettlement) {
          // Internal balance transfer / asset sale D+2 settlement: do not inflate daily operating income
        } else if (t.type === 'income') {
          if (!isInvestmentTx && t.category !== 'Resgate Reserva' && (!(t as any).isReserveTx || (t as any).reserveTxType === 'rendimento')) {
            groups[dateKey].income += Number(t.amount);
          }
        } else {
          const isAporte = t.category === 'Aporte Reserva' || (t as any).reserveTxType === 'aporte';
          if (isInvestmentTx) {
            // Do not count asset purchases as personal expenses
          } else if (isInvestmentReserveUse) {
            // Do not count as expense in daily summary metrics since it doesn't leave the net worth
          } else if (isAporte) {
            groups[dateKey].opExpense += Number(t.amount);
            groups[dateKey].reserveAporte += Number(t.amount);
          } else if (isReserveUse) {
            const rawAmt = (t as any).rawAmount !== undefined ? Number((t as any).rawAmount) : Number(t.amount);
            groups[dateKey].reserveExpense += rawAmt;
            
            const effectiveCat = (t as any).originalCategory || t.category;
            if (isOperationalCategory(effectiveCat, opCats)) {
              groups[dateKey].opExpense += Number(t.amount);
              groups[dateKey].opExpensePuro += Number(t.amount);
            } else {
              groups[dateKey].perExpense += Number(t.amount);
            }
          } else {
            if (isOperationalCategory(t.category, opCats)) {
              groups[dateKey].opExpense += Number(t.amount);
              groups[dateKey].opExpensePuro += Number(t.amount);
            } else {
              groups[dateKey].perExpense += Number(t.amount);
            }
          }
        }
      }
      groups[dateKey].transactions.push(t);
    });

    const sortedGroups = Object.values(groups);

    // Sort transactions within each day according to sortBy
    sortedGroups.forEach(g => {
      g.transactions = [...g.transactions].sort((a, b) => {
        if (sortBy === 'amount-desc') return Number(b.amount || 0) - Number(a.amount || 0);
        if (sortBy === 'amount-asc') return Number(a.amount || 0) - Number(b.amount || 0);
        if (sortBy === 'date-asc') return compareByDateTimeAsc(a, b);
        return compareByDateTimeDesc(a, b);
      });
    });

    if (sortBy === 'date-asc') {
      return sortedGroups.sort((a, b) => a.date.getTime() - b.date.getTime());
    } else {
      return sortedGroups.sort((a, b) => b.date.getTime() - a.date.getTime());
    }
  }, [filteredTransactions, settings, sortBy]);

  React.useEffect(() => {
    if (highlightId && !loading && transactions.length > 0 && hasHighlightedRef.current !== highlightId) {
      const existsInTxs = transactions.some(t => t.id === highlightId);
      const existsInVirtual = (reserveTransactions || []).some(rt => rt.id === highlightId);
      
      if (existsInTxs || existsInVirtual) {
        hasHighlightedRef.current = highlightId;
        setExpandedId(highlightId);
        
        const isCurrentlyVisible = filteredTransactions.some(t => t.id === highlightId);
        if (!isCurrentlyVisible) {
          setGlobalPeriod('all');
          setFilterType('all');
          setFilterCategory('all');
          setMinAmount('');
          setMaxAmount('');
          setSearchTerm('');
        }

        setTimeout(() => {
          const el = document.getElementById(`transaction-${highlightId}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 400);
      }
    }
  }, [highlightId, loading, transactions, reserveTransactions, filteredTransactions, setGlobalPeriod]);

  // Redesigned Period summaries sub-selectors
  const { avgDailyEarnings, raceCount } = useMemo(() => {
    const incomeTxs = periodFiltered.filter(t => {
      if (t.type !== 'income') return false;
      if (t.payment_status === 'pending') return false;
      if (hideIgnored && isIgnoredHistoryTx(t)) return false;
      const isReserveTx = (t as any).isReserveTx === true;
      const isInvestmentTx = (t as any).isInvestmentTx === true;
      const isResgateReserva = t.category === 'Resgate Reserva';
      const isReserveInternalTransfer = isReserveTx && ((t as any).reserveTxType === 'utilizacao' || (t as any).reserveTxType === 'aporte');
      return !isInvestmentTx && !isResgateReserva && !isReserveInternalTransfer;
    });

    const activeDays = new Set(incomeTxs.map(t => t.date.slice(0, 10))).size;
    const count = incomeTxs.length;
    return {
      avgDailyEarnings: activeDays > 0 ? (summaries.ganhosBrutos || 0) / activeDays : 0,
      raceCount: count
    };
  }, [periodFiltered, summaries.ganhosBrutos, hideIgnored]);

  const { pctBanca, pctReserva, pctInvestimento } = useMemo(() => {
    const bPrice = Math.max(0, summaries.bancaLivre);
    const rPrice = Math.max(0, summaries.totalInReserves);
    const iPrice = Math.max(0, totalInvestmentEquity);
    const divisor = bPrice + rPrice + iPrice || 1;
    return {
      pctBanca: (bPrice / divisor) * 100,
      pctReserva: (rPrice / divisor) * 100,
      pctInvestimento: (iPrice / divisor) * 100
    };
  }, [summaries.bancaLivre, summaries.totalInReserves, totalInvestmentEquity]);

  const { pctOp, pctPer } = useMemo(() => {
    const op = Math.max(0, summaries.opExpensePuro);
    const pe = Math.max(0, summaries.perExpense);
    const divisor = op + pe || 1;
    return {
      pctOp: (op / divisor) * 100,
      pctPer: (pe / divisor) * 100
    };
  }, [summaries.opExpensePuro, summaries.perExpense]);

  const filteredTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    const includePendingInTotals =
      filterPaymentStatus === 'pending' ||
      filterPaymentStatus === 'overdue' ||
      filterStatus === 'scheduled' ||
      filterStatus === 'scheduled_30' ||
      filterStatus === 'scheduled_90' ||
      globalPeriod === 'future' ||
      globalPeriod === 'next30Days' ||
      globalPeriod === 'nextMonth';

    filteredTransactions.forEach(t => {
      if (t.payment_status === 'pending' && !includePendingInTotals) return;
      const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount);
      if (t.type === 'income') {
        income += amt;
      } else {
        expense += amt;
      }
    });
    const net = income - expense;
    return { income, expense, net, count: filteredTransactions.length };
  }, [filteredTransactions, filterPaymentStatus, filterStatus, globalPeriod]);

  const selectedTotals = useMemo(() => {
    let total = 0;
    filteredTransactions.forEach(t => {
      if (selectedIds.has(t.id)) {
        if (t.payment_status === 'pending') return;
        const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount);
        total += t.type === 'income' ? amt : -amt;
      }
    });
    return { total, count: selectedIds.size };
  }, [selectedIds, filteredTransactions]);

  const isInvestmentManagedTx = (t: Transaction) =>
    Boolean((t as any).isInvestmentTx || (t as any).isDividendTx || (t as any).isSaleSettlement);

  const toggleSelectId = (id: string) => {
    const target = filteredTransactions.find(t => t.id === id);
    if (target && isInvestmentManagedTx(target)) return;
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllFiltered = () => {
    const selectableIds = filteredTransactions
      .filter(t => !isInvestmentManagedTx(t))
      .map(t => t.id);
    if (selectedIds.size === selectableIds.length && selectableIds.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(selectableIds));
    }
  };

  const handleExportCSV = () => {
    if (!filteredTransactions || filteredTransactions.length === 0) {
      toast.error('Nenhum lançamento para exportar.');
      return;
    }

    const headers = ['Data', 'Hora', 'Tipo', 'Categoria', 'Descrição', 'Valor (R$)', 'Origem', 'Detalhes (KM/Entregas)'];
    const rows = filteredTransactions.map(t => {
      const isIncome = t.type === 'income';
      const amountVal = (t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount;
      const isReserve = (t as any).isReserveTx;
      const isInv = (t as any).isInvestmentTx;
      const isDiv = (t as any).isDividendTx;

      let origin = 'Conta / Caixa';
      if (isReserve) origin = `Reserva (${(t as any).reserveName || ''})`;
      else if (isInv) origin = `Investimento (${(t as any).ticker || ''})`;
      else if (isDiv) origin = `Dividendo (${(t as any).ticker || ''})`;

      let details = '';
      if (t.start_km != null && t.end_km != null) {
        details = `KM: ${t.start_km} -> ${t.end_km} (${Number(t.end_km) - Number(t.start_km)} km)`;
      } else if (t.category === 'Pizzaria' && t.deliveries != null) {
        details = `Entregas: ${t.deliveries}${t.out_of_neighborhood ? ` (Fora: ${t.out_of_neighborhood})` : ''}`;
      }

      const cleanDesc = (t.description || '').replace(/"/g, '""').replace(/\n/g, ' ');
      const rowTime = getEffectiveItemTime(t) || '';

      return [
        t.date,
        rowTime,
        isIncome ? 'Receita' : 'Despesa',
        `"${t.category}"`,
        `"${cleanDesc}"`,
        amountVal.toFixed(2).replace('.', ','),
        `"${origin}"`,
        `"${details}"`
      ].join(';');
    });

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `extrato_financeiro_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Extrato CSV baixado com sucesso!');
  };

  const handleBatchDelete = async () => {
    if (selectedIds.size === 0 || isDeleting) return;
    setIsDeleting(true);
    try {
      const ids = Array.from(selectedIds);
      const stdIds = ids.filter(id => transactions.some(t => t.id === id));
      const rtIds = ids.filter(id =>
        (reserveTransactions || []).some(rt =>
          rt.id === id &&
          !rt.linked_investment_id &&
          rt.source !== 'investment' &&
          rt.source !== 'dividends' &&
          !(rt.description || '').toLowerCase().includes('liq. d+2')
        )
      );

      // Optimistically delete standard transactions instantly and queue
      for (const id of stdIds) {
        await deleteTransaction(id);
      }

      // Optimistically delete reserve transactions instantly and queue
      for (const id of rtIds) {
        await deleteReserveTransaction(id);
      }

      toast.success(`${selectedIds.size} lançamento(s) excluído(s) com sucesso!`);
      setSelectedIds(new Set());
      setSelectMode(false);
    } catch (err) {
      toast.error('Erro ao excluir lançamentos selecionados.');
    } finally {
      setIsDeleting(false);
    }
  };

  const clearAllFilters = () => {
    setSearchTerm('');
    setFilterType('all');
    setFilterCategory('all');
    setFilterStatus('all');
    setFilterPaymentStatus('all');
    setMinAmount('');
    setMaxAmount('');
    setSortBy('date-desc');
    setIncludeCash(true);
    setIncludeReserves(true);
    setIncludeInvestments(true);
    setFilterReserveId('all');
    setFilterTicker('all');
    setActiveQuickChip('all');
    setShowFuture(false);
    setHideIgnored(false);
  };

  const handleToggleShowFuture = () => {
    setShowFuture(prev => {
      const next = !prev;
      if (!next && (filterStatus === 'scheduled' || filterStatus === 'scheduled_30' || filterStatus === 'scheduled_90')) {
        setFilterStatus('all');
        if (activeQuickChip === 'future_scheduled' || activeQuickChip === 'future_receivables') {
          setActiveQuickChip('all');
        }
        setSortBy('date-desc');
      }
      return next;
    });
  };

  const handlePaymentStatusChange = (val: string) => {
    setFilterPaymentStatus(val);
    if (val === 'pending') {
      // Dynamic behavior: filtering pending items automatically enables future entries & chronological due-date sort
      setShowFuture(true);
      setSortBy('date-asc');
      if (filterType === 'expense') {
        setActiveQuickChip('pending_expenses');
      }
    } else if (val === 'overdue') {
      setSortBy('date-asc');
      setActiveQuickChip('overdue');
    } else if (activeQuickChip === 'pending_expenses' || activeQuickChip === 'overdue') {
      setActiveQuickChip('all');
      if (sortBy === 'date-asc') setSortBy('date-desc');
    }
  };

  const handleQuickChipClick = (chipId: string) => {
    // Clicking an already active preset (except 'all') toggles back to 'all' smoothly
    if (chipId !== 'all' && activeQuickChip === chipId) {
      clearAllFilters();
      return;
    }

    setActiveQuickChip(chipId);
    if (chipId === 'all') {
      clearAllFilters();
    } else if (chipId === 'future_scheduled') {
      setShowFuture(true);
      setFilterType('all');
      setFilterCategory('all');
      setFilterPaymentStatus('all');
      setFilterStatus('scheduled');
      setSortBy('date-asc');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(true);
      setSearchTerm('');
    } else if (chipId === 'pending_expenses') {
      // Padrão dinâmico: ao clicar em Despesas Pendentes, ativa "Exibir futuras" e ordena do vencimento mais próximo
      setShowFuture(true);
      setFilterType('expense');
      setFilterCategory('all');
      setFilterPaymentStatus('pending');
      setFilterStatus('all');
      setSortBy('date-asc');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(false);
      setSearchTerm('');
    } else if (chipId === 'overdue') {
      setShowFuture(false);
      setFilterType('expense');
      setFilterCategory('all');
      setFilterPaymentStatus('overdue');
      setFilterStatus('all');
      setSortBy('date-asc');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(false);
      setSearchTerm('');
    } else if (chipId === 'future_receivables') {
      // Entradas futuras: D+2 de vendas + proventos a receber + receitas agendadas
      setShowFuture(true);
      setFilterType('income');
      setFilterCategory('all');
      setFilterPaymentStatus('all');
      setFilterStatus('scheduled');
      setSortBy('date-asc');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(true);
      setSearchTerm('');
    } else if (chipId === 'income') {
      setFilterType('income');
      setFilterCategory('all');
      setFilterPaymentStatus('all');
      setFilterStatus('all');
      setSortBy('date-desc');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(true);
    } else if (chipId === 'expense') {
      setFilterType('expense');
      setFilterCategory('all');
      setFilterPaymentStatus('all');
      setFilterStatus('all');
      setSortBy('date-desc');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(true);
    } else if (chipId === 'combustivel') {
      setFilterCategory('Combustível');
      setFilterType('all');
      setFilterPaymentStatus('all');
      setFilterStatus('all');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(true);
    } else if (chipId === 'uber_ifood') {
      setFilterType('all');
      setFilterCategory('all');
      setFilterPaymentStatus('all');
      setFilterStatus('all');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(true);
      setSearchTerm('uber');
    } else if (chipId === 'pizzaria') {
      setFilterCategory('Pizzaria');
      setFilterType('all');
      setFilterPaymentStatus('all');
      setFilterStatus('all');
      setIncludeCash(true);
      setIncludeReserves(true);
      setIncludeInvestments(true);
    } else if (chipId === 'reservas') {
      setShowFuture(true);
      setFilterType('all');
      setFilterCategory('all');
      setFilterPaymentStatus('all');
      setFilterStatus('all');
      setIncludeCash(false);
      setIncludeReserves(true);
      setIncludeInvestments(false);
    } else if (chipId === 'investimentos') {
      setShowFuture(true);
      setFilterType('all');
      setFilterCategory('all');
      setFilterPaymentStatus('all');
      setFilterStatus('all');
      setIncludeCash(false);
      setIncludeReserves(false);
      setIncludeInvestments(true);
    }
  };

  const renderTransactionItem = (t: Transaction) => {
    const isReserveTx = (t as any).isReserveTx;
    const isSaleSettlement = Boolean((t as any).isSaleSettlement);
    const isAporte = isReserveTx && !isSaleSettlement ? ((t as any).reserveTxType === 'aporte') : false;
    const isRendimento = isReserveTx ? ((t as any).reserveTxType === 'rendimento') : false;
    const isUtilizacao = isReserveTx ? ((t as any).reserveTxType === 'utilizacao') : false;
    const isReserveUseEx = !isReserveTx && (t.is_reserve_use || (t as any).isReserveUseOriginal || t.description?.startsWith('[Reserva]') || (t as any).rawDescription?.startsWith('[Reserva]'));
    const isIncome = t.type === 'income';

    const isAporteTx = isAporte || t.category === 'Aporte Reserva' || ((t as any).isInvestmentTx && !isSaleSettlement && ((t as any).investmentTxType === 'buy' || t.type === 'expense'));
    const isProventoTx = (t as any).isDividendTx || t.category === 'Proventos' || t.category === 'Dividendos';
    const isRendimentoTx = isRendimento || (isReserveTx && (t as any).reserveTxType === 'rendimento');
    const isNoDescTx = isAporteTx || isRendimentoTx;
    
    const isInvestmentReserveUse = isReserveTx && isUtilizacao && (
      (t as any).originalCategory === 'Investimentos' || 
      (t as any).linkedInvestmentId || 
      t.description?.includes('Investimento:')
    );

    const isVendaAtivo = isSaleSettlement || (isReserveTx && isRendimento && (
      (t as any).originalCategory === 'Venda de Ativos' ||
      t.description?.includes('Venda de Ativo')
    ));

    const matchedReserveInfo = isReserveUseEx ? (() => {
      const matchRt = (reserveTransactions || []).find(
        rt => rt.type === 'utilizacao' && 
              rt.date === t.date && 
              Math.abs(Number(rt.amount) - Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount)) < 0.01
      );
      if (matchRt) {
        const res = reserves.find(r => r.id === matchRt.reserve_id);
        return { reserve: res, rt: matchRt };
      }
      return null;
    })() : null;

    const isTransfer = isTransferToCashTx(t);

    let catMeta = isTransfer
      ? {
          icon: Landmark,
          color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
        }
      : isSaleSettlement
        ? {
            icon: t.payment_status === 'pending' ? CalendarClock : TrendingUp,
            color: t.payment_status === 'pending'
              ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20'
              : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
          }
      : isReserveTx
        ? { 
            icon: PiggyBank, 
            color: isAporte 
              ? 'text-pink-500 bg-pink-500/10 border-pink-500/20' 
              : 'text-blue-500 bg-blue-500/10 border-blue-500/20' 
          }
        : getCategoryMeta(t.category, t.type);

    if (isProventoTx) {
      const isProvisioned = (t as any).dividendStatus === 'provisioned';
      catMeta = {
        icon: isProvisioned ? Clock : Coins,
        color: isProvisioned
          ? 'text-amber-500 bg-amber-500/10 border-amber-500/20'
          : 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
      };
    }

    const SelectedIcon = isTransfer
      ? Landmark
      : isReserveTx
        ? (iconOptions[(t as any).reserveIcon as keyof typeof iconOptions] || PiggyBank)
        : isReserveUseEx
          ? (iconOptions[matchedReserveInfo?.reserve?.icon as keyof typeof iconOptions] || PiggyBank)
          : catMeta.icon;

    const isExpanded = expandedId === t.id;
    const fuelCost = isReserveTx ? 0 : calculateFuel(t.start_km, t.end_km);
    const contributions = isReserveTx ? [] : getTransactionReserveContributions(t);
    const sumContributions = contributions.reduce((sum, item) => sum + item.amount, 0);
    
    const displayAmount = (t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount;
    
    const isPizzaria = !isReserveTx && t.category === 'Pizzaria';
    const pizzariaBreakdown = isPizzaria ? (() => {
      const dels = t.deliveries ?? 0;
      const out = t.out_of_neighborhood ?? 0;
      const baseDels = settings?.pizzaria_base_deliveries ?? 8;
      const baseRate = settings?.pizzaria_base_rate ?? 90;
      const aboveBaseRate = settings?.pizzaria_daily_rate_above_base ?? 50;
      const delRate = settings?.pizzaria_delivery_rate ?? 5;
      const outRate = settings?.pizzaria_out_of_neighborhood_rate ?? 4;

      let diaria = 0;
      let valorEntregas = 0;
      let valorForaBairro = out * outRate;

      if (dels <= baseDels) {
        diaria = baseRate;
        valorEntregas = 0;
      } else {
        diaria = aboveBaseRate;
        valorEntregas = dels * delRate;
      }

      return {
        dels,
        out,
        baseDels,
        baseRate,
        aboveBaseRate,
        delRate,
        outRate,
        diaria,
        valorEntregas,
        valorForaBairro,
        totalCalculado: diaria + valorEntregas + valorForaBairro
      };
    })() : null;
    
    // Lucro Líquido Real do lançamento
    const transactionNet = Number((isIncome ? (displayAmount - fuelCost) : -displayAmount).toFixed(2));
    const pocketRest = Number((isIncome ? (displayAmount - fuelCost - sumContributions) : -displayAmount).toFixed(2));

    const isHighlighted = highlightId === t.id;

    return (
      <div 
        key={t.id} 
        id={`transaction-${t.id}`}
        className={`transition-all duration-300 ${
          isHighlighted 
            ? 'ring-2 ring-amber-500/60 dark:ring-amber-500 bg-amber-500/[0.04] dark:bg-amber-500/[0.08] shadow-md rounded-xl my-2 border border-amber-500/20' 
            : 'border-b border-border/10 last:border-b-0'
        }`}
        style={
          isTransfer
            ? { borderLeft: '4px solid #10b981' }
            : isSaleSettlement
              ? { borderLeft: t.payment_status === 'pending' ? '4px dashed #f59e0b' : '4px solid #10b981' }
            : isReserveTx 
              ? { borderLeft: `4px ${isRendimento || isUtilizacao ? 'dashed' : 'solid'} ${(t as any).reserveColor}` } 
              : isReserveUseEx 
                ? { borderLeft: `3px dashed ${matchedReserveInfo?.reserve?.color || '#ef4444'}` } 
                : isProventoTx
                  ? { borderLeft: (t as any).dividendStatus === 'provisioned' ? '3px dashed #f59e0b' : '3px solid #10b981' }
                  : isRendimentoTx
                    ? { borderLeft: '3px dashed #10b981' }
                    : {}
        }
      >
        {/* Transaction Bar Row */}
        <div 
          onClick={() => {
            if (selectMode) {
              toggleSelectId(t.id);
              return;
            }
            setExpandedId(isExpanded ? null : t.id);
            if (isHighlighted) {
              searchParams.delete('highlight');
              setSearchParams(searchParams, { replace: true });
            }
          }}
          className={`p-3 sm:px-4 flex items-center justify-between gap-3 bg-card hover:bg-muted/15 transition-colors cursor-pointer ${
            isExpanded ? 'bg-muted/10' : ''
          }`}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            {selectMode && !isInvestmentManagedTx(t) && (
              <div className="shrink-0 text-indigo-500">
                {selectedIds.has(t.id) ? (
                  <CheckSquare className="w-5 h-5 text-indigo-600 dark:text-indigo-400 fill-indigo-100 dark:fill-indigo-900/40" />
                ) : (
                  <Square className="w-5 h-5 text-muted-foreground/60" />
                )}
              </div>
            )}

            <div className={`p-2.5 rounded-xl shrink-0 flex items-center justify-center ${catMeta.color} shadow-2xs`}>
              <SelectedIcon className="w-4 h-4" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-extrabold text-xs sm:text-sm text-foreground truncate tracking-tight">
                  {isTransfer
                    ? `Transferência: ${(t as any).reserveName || 'Reserva'} ➔ Caixa`
                    : isSaleSettlement
                      ? ((t as any).reserveName
                          ? `${(t as any).reserveName} · Liquidação D+2`
                          : `Liquidação D+2 · ${(t as any).ticker || 'Ativo'}`)
                    : isReserveTx 
                      ? (t as any).reserveName 
                      : isReserveUseEx 
                        ? (matchedReserveInfo?.reserve?.name || 'Reserva') 
                        : isProventoTx 
                          ? `${(t as any).ticker || ''} (${(t as any).dividendType || 'Provento'})`
                          : t.category}
                </span>

                {/* Badges / Pill Tags */}
                {isTransfer ? (
                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 flex items-center gap-1">
                    <Landmark className="w-2.5 h-2.5" />
                    <span>Transferência Caixa</span>
                  </span>
                ) : isSaleSettlement ? (
                  <>
                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider border flex items-center gap-1 ${
                      t.payment_status === 'pending'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                    }`}>
                      <CalendarClock className="w-2.5 h-2.5" />
                      <span>{t.payment_status === 'pending' ? 'Entrada D+2 (Futura)' : 'Liquidado D+2'}</span>
                    </span>
                    {(t as any).ticker && (
                      <span className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded-md bg-secondary text-secondary-foreground border border-border/40">
                        {(t as any).ticker}
                      </span>
                    )}
                  </>
                ) : isReserveTx ? (
                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider ${
                    isAporte 
                      ? 'bg-pink-500/15 text-pink-700 dark:text-pink-300 border border-pink-500/20' 
                      : isRendimento 
                        ? (isVendaAtivo ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20' : 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/20')
                        : (isInvestmentReserveUse ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20' : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20')
                  }`}>
                    {isAporte 
                      ? 'Aporte Reserva' 
                      : isRendimento 
                        ? (isVendaAtivo ? 'Venda de Ativo' : 'Rendimento') 
                        : (isInvestmentReserveUse ? 'Compra de Ativo' : 'Gasto Reserva')}
                  </span>
                ) : null}

                {isReserveUseEx && (
                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                    Uso Cofrinho
                  </span>
                )}

                {(() => {
                  const rowCardId = extractCardTagFromTransaction(t as any, txCardMap, cards);
                  const rowCardObj = rowCardId ? cards.find(c => c.id === rowCardId) : null;
                  if (!rowCardObj) return null;
                  return (
                    <span
                      className="text-[9px] font-black px-1.5 py-0.5 rounded-md text-white inline-flex items-center gap-1"
                      style={{ backgroundColor: rowCardObj.color }}
                    >
                      <CreditCard className="w-2.5 h-2.5" />
                      <span>{rowCardObj.name}</span>
                    </span>
                  );
                })()}

                {(t as any).isInvestmentTx && !isSaleSettlement && (
                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider ${
                    t.type === 'income' 
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20' 
                      : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20'
                  }`}>
                    {t.type === 'income' ? 'Venda Ativo' : 'Compra Ativo'}
                  </span>
                )}

                {(t as any).isDividendTx && (
                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider border ${
                    (t as any).dividendStatus === 'provisioned'
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/20'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                  }`}>
                    {(t as any).dividendStatus === 'provisioned' ? 'Provento a Receber' : 'Provento Recebido'}
                  </span>
                )}

                {/* Status de Pagamento / Pendente */}
                {t.payment_status === 'pending' && (() => {
                  if (isSaleSettlement) {
                    return (
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider border flex items-center gap-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30">
                        <span>⏳</span>
                        <span>Previsto p/ {formatLocalDateBR(t.due_date || t.date)}</span>
                      </span>
                    );
                  }
                  const statusMeta = getPaymentStatusMeta(t.payment_status, t.due_date, t.date);
                  return (
                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider border flex items-center gap-1 ${statusMeta.bgColor} ${statusMeta.color} ${statusMeta.borderColor}`}>
                      <span>{statusMeta.icon}</span>
                      <span>{statusMeta.label}</span>
                      {t.due_date && (
                        <span className="font-mono text-[8.5px] opacity-90">
                          ({format(parseLocalDate(t.due_date), 'dd/MM')})
                        </span>
                      )}
                    </span>
                  );
                })()}

                {/* Recorrência Badge */}
                {t.is_recurring && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 flex items-center gap-1">
                    <span>🔄</span>
                    <span>{formatRecurrenceFrequency(t.recurrence_frequency)}</span>
                    {t.installment_index && t.total_installments ? (
                      <span className="font-mono">
                        ({t.installment_index}/{t.total_installments})
                      </span>
                    ) : isAutoRenewRecurring(t) ? (
                      <span className="font-bold opacity-85">Auto</span>
                    ) : null}
                  </span>
                )}

                {t.start_km != null && t.end_km != null && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-muted/60 text-muted-foreground border border-border/40">
                    {Number(t.end_km) - Number(t.start_km)} km
                  </span>
                )}

                {isPizzaria && pizzariaBreakdown && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                    {pizzariaBreakdown.dels} entregas {pizzariaBreakdown.out > 0 ? `(${pizzariaBreakdown.out} fora)` : ''}
                  </span>
                )}

                {Boolean(t.ignore_in_charts) && !(t as any).isInvestmentTx && !isProventoTx && !((t as any).isTransferToCash) && (!isReserveTx || (t as any).reserveTxType === 'utilizacao') && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-slate-500/10 text-slate-600 dark:text-slate-300 border border-slate-500/25 flex items-center gap-1">
                    <EyeOff className="w-2.5 h-2.5" />
                    <span>Ignorado nos gráficos</span>
                  </span>
                )}

                {!isIncome && !isTransfer && !isSaleSettlement && !(t as any).isInvestmentTx && !isProventoTx && (!isReserveTx || isUtilizacao) && (
                  <CategoryBudgetBadge
                    category={t.category}
                    budgets={expenseBudgets}
                    totals={expenseWindowTotals}
                    formatCurrency={formatCurrency}
                    hideValues={hideValues}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenBudgetModal(t.category);
                    }}
                  />
                )}
              </div>

              {!isNoDescTx && t.description && (
                <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5 font-medium">
                  {t.description}
                </p>
              )}
            </div>
          </div>

          {/* Right Amount & Quick Settle & Expand Toggle */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {t.payment_status === 'pending' && !selectMode && !isSaleSettlement && !(t as any).isDividendTx && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenSettle(t);
                }}
                className="px-2 py-1 text-[10px] font-black rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
                title="Quitar / Marcar como Pago"
              >
                <Check className="w-3 h-3 stroke-[3]" />
                <span className="hidden xs:inline">Quitar</span>
              </button>
            )}

            <div className="text-right">
              {isTransfer ? (
                <>
                  <span className="text-xs sm:text-sm font-mono font-black block tracking-tight text-emerald-600 dark:text-emerald-400 flex items-center justify-end gap-1">
                    <Landmark className="w-3.5 h-3.5" />
                    <span>+{formatCurrency(displayAmount)}</span>
                  </span>
                  <span className="text-[9px] font-mono text-emerald-600/80 dark:text-emerald-400/80 block">
                    Crédito em Caixa
                  </span>
                </>
              ) : isSaleSettlement ? (
                <>
                  <span className="text-xs sm:text-sm font-mono font-black block tracking-tight text-emerald-600 dark:text-emerald-400">
                    +{formatCurrency(displayAmount)}
                  </span>
                  <span className="text-[9px] font-mono text-emerald-600/80 dark:text-emerald-400/80 block">
                    {(t as any).reserveName ? `D+2 → ${(t as any).reserveName}` : 'Crédito D+2'}
                  </span>
                </>
              ) : (
                <span className={`text-xs sm:text-sm font-mono font-black block tracking-tight ${
                  isReserveTx 
                    ? (isAporte ? 'text-pink-600 dark:text-pink-400' : isRendimento ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400')
                    : (isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')
                }`}>
                  {isReserveTx 
                    ? (isRendimento ? `+${formatCurrency(displayAmount)}` : `-${formatCurrency(displayAmount)}`)
                    : (isIncome ? `+${formatCurrency(displayAmount)}` : `-${formatCurrency(displayAmount)}`)}
                </span>
              )}

              {isIncome && fuelCost > 0 && (
                <span className="text-[9.5px] font-mono text-muted-foreground/80 block">
                  Livre: {formatCurrency(pocketRest)}
                </span>
              )}
            </div>

            <div className="text-muted-foreground/60 p-1 hover:text-foreground">
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </div>
        </div>

        {/* Expanded Detail Panel */}
        {isExpanded && (
          <div className="p-3 sm:p-5 bg-muted/15 border-t border-border/40 animate-in fade-in slide-in-from-top-1 duration-200">
            <TransactionDetailView
              transaction={t}
              settings={settings}
              reserves={reserves}
              reserveTransactions={reserveTransactions || []}
              quotes={quotes}
              dividends={dividends}
              formatCurrency={formatCurrency}
              openEdit={openEdit}
              askDelete={askDelete}
              calculateFuel={calculateFuel}
              getTransactionReserveContributions={getTransactionReserveContributions}
              onSettlePending={handleOpenSettle}
              onSettleSeries={handleOpenSettleSeries}
              onToggleIgnoreInCharts={handleToggleIgnoreInCharts}
              expenseBudgets={expenseBudgets}
              expenseWindowTotals={expenseWindowTotals}
              hideValues={hideValues}
              onOpenBudgetConfig={(cat) => handleOpenBudgetModal(cat)}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 w-full max-w-5xl mx-auto p-3 sm:p-4 md:p-8 space-y-5 sm:space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 border-b border-border/60 pb-4 sm:pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              Extrato Financeiro
            </h1>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-primary/10 text-primary uppercase tracking-wider">
              {filteredTransactions.length} itens
            </span>
          </div>
          <p className="text-muted-foreground text-xs sm:text-sm font-medium mt-0.5">
            Gerencie, consulte, filtre e exporte seu histórico completo com precisão real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant={showBudgetsPanel ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              const hasConfigured =
                budgetSummaryMeta.globalStatuses.length > 0 ||
                budgetSummaryMeta.categoryEntries.length > 0;
              if (!hasConfigured) {
                handleOpenBudgetModal(null);
              } else {
                setShowBudgetsPanel(prev => !prev);
              }
            }}
            className={`h-9 px-3 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer ${
              showBudgetsPanel
                ? 'bg-primary text-primary-foreground shadow-xs'
                : budgetSummaryMeta.exceededCount > 0
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20'
                  : budgetSummaryMeta.alertCount > 0
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20'
                    : 'border-border bg-card text-foreground hover:bg-muted/40'
            }`}
            title="Ver e configurar tetos diário, semanal e mensal de despesas"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Tetos</span>
            {(budgetSummaryMeta.exceededCount > 0 || budgetSummaryMeta.alertCount > 0) && (
              <span
                className={`px-1.5 py-0.2 rounded-md text-[10px] font-black font-mono ${
                  showBudgetsPanel ? 'bg-white/20 text-white' : 'bg-current/15 text-current'
                }`}
              >
                {budgetSummaryMeta.exceededCount + budgetSummaryMeta.alertCount}
              </span>
            )}
          </Button>

          <Button
            variant={showBillsAgenda ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowBillsAgenda(prev => !prev)}
            className={`h-9 px-3 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer ${
              showBillsAgenda
                ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs'
                : billsAgendaData.overdue.length > 0
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20'
                  : 'border-amber-500/30 bg-amber-500/5 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>Agenda a Pagar</span>
            {billsAgendaData.totalCount > 0 && (
              <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-black font-mono ${
                showBillsAgenda ? 'bg-white/20 text-white' : 'bg-amber-500/20 text-current'
              }`}>
                {billsAgendaData.totalCount}
              </span>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowReportModal(true)}
            className="h-9 px-3 text-xs font-bold rounded-xl flex items-center gap-1.5 border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 shadow-xs cursor-pointer"
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>Relatório Executivo</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="h-9 px-3 text-xs font-bold rounded-xl flex items-center gap-1.5 border-emerald-500/30 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Baixar CSV</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setGroupByType(!groupByType)}
            className={`h-9 px-3 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              groupByType 
                ? "border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shadow-xs font-extrabold" 
                : "border-border bg-card text-muted-foreground"
            }`}
            title={groupByType ? "Modo Agrupado por Tipo de Lançamento" : "Modo Lista Simples"}
          >
            <Layers className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden sm:inline">{groupByType ? "Agrupado por Tipo" : "Lista Simples"}</span>
          </Button>



          <Button
            variant={selectMode ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setSelectMode(!selectMode);
              if (selectMode) setSelectedIds(new Set());
            }}
            className={`h-9 px-3 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              selectMode ? "bg-indigo-600 text-white shadow-xs" : "border-border bg-card"
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>{selectMode ? "Sair da Seleção" : "Selecionar"}</span>
          </Button>
        </div>
      </header>

      {(showBudgetsPanel || budgetSummaryMeta.exceededCount > 0) && (
        <BudgetOverviewPanel
          budgets={expenseBudgets}
          totals={expenseWindowTotals}
          formatCurrency={formatCurrency}
          hideValues={hideValues}
          onOpenConfig={(focusCat) => handleOpenBudgetModal(focusCat ?? null)}
          defaultExpanded={showBudgetsPanel}
          title="Tetos de Despesas nos Lançamentos"
        />
      )}

      {/* Premium Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {/* Card 1: Caixa */}
        <Card className="border border-border/80 shadow-sm bg-card hover:shadow-md transition-all flex flex-col justify-between">
          <CardHeader className="p-3 sm:p-4 pb-1.5 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              Caixa
            </CardTitle>
            <div className="p-1.5 bg-primary/10 rounded-lg shrink-0">
              <Wallet className="w-3.5 h-3.5 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 pt-1 flex-1 flex flex-col justify-between">
            <div>
              <div className="text-base sm:text-xl font-black text-foreground tracking-tight">
                {formatCompactValue(summaries.bancaLivre)}
              </div>
            </div>
            
            <div className="mt-2.5 pt-2 border-t border-border/30">
              {/* Progress bar split */}
              <div className="w-full h-1 bg-muted rounded-full overflow-hidden flex mb-1">
                <div className="bg-primary h-full transition-all duration-300" style={{ width: `${pctBanca}%` }} />
                <div className="bg-pink-500 h-full transition-all duration-300" style={{ width: `${pctReserva}%` }} />
                <div className="bg-blue-500 h-full transition-all duration-300" style={{ width: `${pctInvestimento}%` }} />
              </div>
              <div className="flex items-center justify-between text-[8px] sm:text-[9px] text-muted-foreground leading-tight">
                <span className="font-bold text-primary">Caixa: {pctBanca.toFixed(0)}%</span>
                <span className="font-bold text-pink-500">Resv: {pctReserva.toFixed(0)}%</span>
                <span className="font-bold text-blue-500">Inv: {pctInvestimento.toFixed(0)}%</span>
              </div>
              <p className="text-[9px] text-muted-foreground mt-1 font-bold flex items-center justify-between">
                <span>Patrimônio Total:</span>
                <span className="font-mono text-foreground font-black">{formatCompactValue(summaries.patrimonio + totalInvestmentEquity)}</span>
              </p>
            </div>
          </CardContent>
        </Card>
        
        {/* Card 2: faturamento bruto */}
        <Card className="border border-border/80 shadow-sm bg-card hover:shadow-md transition-all flex flex-col justify-between">
          <CardHeader className="p-3 sm:p-4 pb-1.5 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              Ganhos Brutos
            </CardTitle>
            <div className="p-1.5 bg-emerald-500/10 rounded-lg shrink-0">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 pt-1 flex-1 flex flex-col justify-between">
            <div>
              <div className="text-base sm:text-xl font-black text-emerald-500 tracking-tight">
                {formatCompactValue(summaries.ganhosBrutos || 0)}
              </div>
            </div>
            
            <div className="mt-2.5 pt-2 border-t border-border/30">
              <div className="flex items-center justify-between text-[8px] sm:text-[9px] text-muted-foreground leading-tight mb-1">
                <span className="font-medium">Média por dia:</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {formatCompactValue(avgDailyEarnings)}
                </span>
              </div>
              <p className="text-[9px] font-bold text-muted-foreground leading-none">
                {raceCount} lançamentos de ganho
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: gastos totais */}
        <Card className="border border-border/80 shadow-sm bg-card hover:shadow-md transition-all flex flex-col justify-between">
          <CardHeader className="p-3 sm:p-4 pb-1.5 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              Gastos Totais
            </CardTitle>
            <div className="p-1.5 bg-rose-500/10 rounded-lg shrink-0">
              <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
            </div>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 pt-1 flex-1 flex flex-col justify-between">
            <div>
              <div className="text-base sm:text-xl font-black text-rose-500 tracking-tight">
                {formatCompactValue(summaries.gastosPeriodo || 0)}
              </div>
            </div>
            
            <div className="mt-2.5 pt-2 border-t border-border/30">
              {/* Graphic Split bar */}
              <div className="w-full h-1 bg-muted rounded-full overflow-hidden flex mb-1.5">
                <div className="bg-amber-500 h-full transition-all duration-300" style={{ width: `${pctOp}%` }} />
                <div className="bg-rose-500 h-full transition-all duration-300" style={{ width: `${pctPer}%` }} />
              </div>

              {/* Color indicators */}
              <div className="grid grid-cols-2 gap-0.5 text-center leading-tight">
                <div>
                  <span className="text-[7px] uppercase font-black text-amber-500 block">Op ({Math.round(pctOp)}%)</span>
                  <span className="text-[8.5px] font-mono font-bold text-amber-600 dark:text-amber-400 block truncate">
                    {formatCompactValue(summaries.opExpensePuro)}
                  </span>
                </div>
                <div className="border-l border-border/40">
                  <span className="text-[7px] uppercase font-black text-rose-500 block">Pes ({Math.round(pctPer)}%)</span>
                  <span className="text-[8.5px] font-mono font-bold text-rose-600 dark:text-rose-400 block truncate">
                    {formatCompactValue(summaries.perExpense)}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 4: Lucro líquido e real período */}
        <Card className={`border shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${summaries.lucroLiquido >= 0 ? 'border-emerald-500/20 bg-emerald-500/[0.01]' : 'border-rose-500/20 bg-rose-500/[0.01]'}`}>
          <CardHeader className="p-3 sm:p-4 pb-1.5 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              Resultados Período
            </CardTitle>
            <div className={`p-1.5 rounded-lg shrink-0 ${summaries.lucroLiquido >= 0 ? 'bg-emerald-500/10' : 'bg-rose-500/10'}`}>
              <Percent className={`w-3.5 h-3.5 ${summaries.lucroLiquido >= 0 ? 'text-emerald-500' : 'text-rose-500'}`} />
            </div>
          </CardHeader>
          <CardContent className="p-3 sm:p-4 pt-1 flex-1 flex flex-col justify-between">
            <div className="space-y-2">
              {/* Lucro Líquido (Caixa) */}
              <div className="flex items-center justify-between gap-1 leading-none">
                <div>
                  <span className="text-[8px] sm:text-[8.5px] font-extrabold text-muted-foreground/80 block uppercase">Caixa Liq.</span>
                  <div className={`text-sm sm:text-base font-black tracking-tight ${summaries.lucroLiquido >= 0 ? 'text-teal-600 dark:text-teal-400' : 'text-rose-500'}`}>
                    {formatCompactValue(summaries.lucroLiquido)}
                  </div>
                </div>
                {summaries.ganhosBrutos > 0 && (
                  <span className={`text-[8.5px] sm:text-[9.5px] font-black px-1 py-0.5 rounded ${summaries.lucroLiquido >= 0 ? 'bg-teal-500/10 text-teal-600 dark:text-teal-400' : 'bg-rose-500/10 text-rose-500'}`}>
                    {((summaries.lucroLiquido / summaries.ganhosBrutos) * 100).toFixed(0)}%
                  </span>
                )}
              </div>

              {/* Lucro Real (Patrimônio) */}
              <div className="pt-1.5 border-t border-border/30 flex items-center justify-between gap-1 leading-none">
                <div>
                  <span className="text-[8px] sm:text-[8.5px] font-extrabold text-muted-foreground/80 block uppercase">Líq. Real</span>
                  <div className={`text-sm sm:text-base font-black tracking-tight ${summaries.lucroReal >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-500'}`}>
                    {formatCompactValue(summaries.lucroReal)}
                  </div>
                </div>
                {summaries.ganhosBrutos > 0 && (
                  <span className={`text-[8.5px] sm:text-[9.5px] font-black px-1 py-0.5 rounded ${summaries.lucroReal >= 0 ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'bg-rose-500/10 text-rose-500'}`}>
                    {((summaries.lucroReal / summaries.ganhosBrutos) * 100).toFixed(0)}%
                  </span>
                )}
              </div>
            </div>

            {summaries.ganhosBrutos <= 0 && (
              <p className="text-[8px] text-muted-foreground pt-1 text-center italic">
                Nenhum faturamento registrado
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Smart Period Navigator & Timeline */}
      <div className="p-3.5 sm:p-4 rounded-2xl border border-border/80 bg-card shadow-xs space-y-3">
        {/* Top Row: Stepper (< Anterior | Período Ativo | Próximo >) + Reset */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-border/40">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-black text-foreground tracking-tight">
                  {activePeriodRangeInfo.label}
                </span>
                {(filterStatus === 'scheduled' || filterStatus === 'scheduled_30' || filterStatus === 'scheduled_90' || globalPeriod === 'future') && (
                  <span className="text-[9.5px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                    Visão Futura Automática
                  </span>
                )}
              </div>
              <p className="text-[10.5px] text-muted-foreground font-semibold">
                {activePeriodRangeInfo.rangeSubLabel}
              </p>
            </div>
          </div>

          {/* Stepper Controls */}
          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => handleStepPeriod(-1)}
              className="h-8 px-2.5 rounded-xl border border-border/70 bg-muted/20 hover:bg-muted text-xs font-bold text-foreground flex items-center gap-1 transition-all cursor-pointer"
              title="Período / Mês Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden xs:inline">Anterior</span>
            </button>

            {(globalPeriod !== 'month' || filterStatus !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setFilterStatus('all');
                  setGlobalPeriod('month');
                }}
                className="h-8 px-2.5 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary/20 text-[11px] font-extrabold text-primary flex items-center gap-1 transition-all cursor-pointer"
                title="Voltar para o Mês Atual"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Mês Atual</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleStepPeriod(1)}
              className="h-8 px-2.5 rounded-xl border border-border/70 bg-muted/20 hover:bg-muted text-xs font-bold text-foreground flex items-center gap-1 transition-all cursor-pointer"
              title="Próximo Período / Mês Seguinte (Futuro)"
            >
              <span className="hidden xs:inline">Próximo</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Row 2: Preset Period Buttons (Past, Present & Future) */}
        <div className="flex overflow-x-auto scrollbar-none gap-1.5 p-1 bg-muted/20 border border-border/30 rounded-2xl w-full max-w-full">
          {[
            { id: 'all', label: 'Tudo' },
            { id: 'today', label: 'Hoje' },
            { id: 'last7Days', label: '7 dias' },
            { id: 'last30Days', label: '30 dias' },
            { id: 'lastMonth', label: 'Mês Passado' },
            { id: 'month', label: 'Mês Atual' },
            { id: 'nextMonth', label: 'Próx. Mês' },
            { id: 'next30Days', label: 'Próx. 30d' },
            { id: 'future', label: `Futuro 📅${futureSummary.futureCount > 0 ? ` (${futureSummary.futureCount})` : ''}`, isFuturePreset: true },
            { id: 'thisYear', label: 'Este Ano' },
            { id: 'custom', label: 'Personalizado' },
          ].map((period) => {
            const isFutureActive =
              period.id === 'future' &&
              (globalPeriod === 'future' || filterStatus === 'scheduled');
            const isSelected =
              isFutureActive ||
              (filterStatus === 'all' && globalPeriod === period.id);

            return (
              <button
                key={period.id}
                type="button"
                onClick={() => {
                  if (period.id === 'future') {
                    setShowFuture(true);
                    setGlobalPeriod('future');
                    setFilterStatus('scheduled');
                    setSortBy('date-asc');
                  } else {
                    if (period.id === 'nextMonth' || period.id === 'next30Days') {
                      setShowFuture(true);
                    }
                    if (filterStatus === 'scheduled' || filterStatus === 'scheduled_30' || filterStatus === 'scheduled_90') {
                      setFilterStatus('all');
                    }
                    setGlobalPeriod(period.id);
                  }
                }}
                className="relative px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap focus:outline-none shrink-0 text-center cursor-pointer"
                style={{ WebkitTapHighlightColor: 'transparent' }}
              >
                {isSelected && (
                  <motion.span
                    layoutId="history-active-period"
                    className={`absolute inset-0 border shadow-xs rounded-xl ${
                      (period as any).isFuturePreset
                        ? 'bg-amber-500/15 border-amber-500/40'
                        : 'bg-background border-border/45'
                    }`}
                    transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                  />
                )}
                <span className={`relative z-10 transition-colors duration-200 ${
                  isSelected
                    ? (period as any).isFuturePreset
                      ? 'text-amber-600 dark:text-amber-400 font-black'
                      : 'text-foreground font-extrabold'
                    : (period as any).isFuturePreset && futureSummary.futureCount > 0
                      ? 'text-amber-600 dark:text-amber-400 font-bold hover:text-amber-500'
                      : 'text-muted-foreground hover:text-foreground'
                }`}>
                  {period.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Row 3: Quick Month Scrubber (Past, Current & Future Months with Transaction Counts) */}
        {availableMonthsTimeline.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pt-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground shrink-0 mr-1">
              Meses:
            </span>
            {availableMonthsTimeline.map(item => {
              const monthShortNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
              const mLabel = `${monthShortNames[item.month - 1]}/${String(item.year).slice(2)}`;
              const isSelectedMonth =
                filterStatus === 'all' &&
                activePeriodRangeInfo.stepUnit === 'month' &&
                activePeriodRangeInfo.start?.getFullYear() === item.year &&
                (activePeriodRangeInfo.start?.getMonth() ?? -1) + 1 === item.month;

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSelectMonthFromTimeline(item.year, item.month)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 flex items-center gap-1.5 border transition-all cursor-pointer ${
                    isSelectedMonth
                      ? 'bg-primary text-primary-foreground border-primary shadow-2xs font-black'
                      : item.isFuture
                        ? 'bg-amber-500/5 hover:bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25'
                        : item.isCurrent
                          ? 'bg-primary/5 hover:bg-primary/15 text-primary border-primary/25'
                          : 'bg-muted/30 hover:bg-muted text-muted-foreground hover:text-foreground border-border/50'
                  }`}
                >
                  <span>{mLabel}</span>
                  {item.count > 0 && (
                    <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-extrabold ${
                      isSelectedMonth
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : item.isFuture
                          ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                          : 'bg-muted text-muted-foreground'
                    }`}>
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Custom Date Inputs */}
        {globalPeriod === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 animate-in fade-in slide-in-from-top-2 pt-2 border-t border-border/40">
            <span className="text-muted-foreground text-xs font-bold">Intervalo de Datas:</span>
            <input
              type="date"
              className="bg-background border border-border/60 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary outline-none"
              value={customDateRange?.start || ''}
              onChange={(e) => setCustomDateRange({ start: e.target.value, end: customDateRange?.end || getTodayLocalDateStr() })}
            />
            <span className="text-muted-foreground text-xs font-bold">até</span>
            <input
              type="date"
              className="bg-background border border-border/60 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary outline-none"
              value={customDateRange?.end || ''}
              onChange={(e) => setCustomDateRange({ start: customDateRange?.start || getTodayLocalDateStr(), end: e.target.value })}
            />
          </div>
        )}
      </div>

      {/* Filters & Smart Search Card */}
      <Card className="border border-border/80 shadow-xs bg-card overflow-hidden rounded-2xl">
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
            <div className="relative flex-1 w-full flex items-center">
              <Search className="absolute left-3.5 h-4 w-4 text-muted-foreground/75 pointer-events-none" />
              <Input
                placeholder="Pesquisar por descrição, categoria, valor (ex: >100, 50..200), data (15/10), dia ou ativo..."
                className="pl-10 pr-36 h-11 border-border bg-muted/10 font-semibold focus-visible:ring-primary text-xs sm:text-sm rounded-xl"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <div className="absolute right-1.5 flex items-center gap-1">
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
                    title="Limpar pesquisa"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSearchAllPeriods(!searchAllPeriods)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border transition-all flex items-center gap-1 cursor-pointer ${
                    searchAllPeriods
                      ? 'bg-primary/10 text-primary border-primary/30'
                      : 'bg-muted/50 text-muted-foreground border-border/60 hover:text-foreground'
                  }`}
                  title={
                    searchAllPeriods
                      ? 'Buscando em todo o histórico (passado, presente e futuro). Clique para restringir ao período selecionado.'
                      : 'Buscando apenas no período selecionado. Clique para buscar em todo o histórico.'
                  }
                >
                  <Globe className="w-3 h-3" />
                  <span>{searchAllPeriods ? 'Em Tudo' : 'No Período'}</span>
                </button>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-2 w-full md:w-auto shrink-0 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={handleToggleShowFuture}
                className={`h-11 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 px-3.5 select-none transition-colors border cursor-pointer ${
                  showFuture
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                }`}
                title={showFuture ? 'Ocultar lançamentos e contas futuras (padrão)' : 'Exibir lançamentos, liquidações D+2, parcelas e contas futuras no extrato'}
              >
                <CalendarClock className="w-4 h-4 shrink-0" />
                <span>{showFuture ? 'Exibindo futuras' : 'Exibir futuras'}</span>
                {futureSummary.futureCount > 0 && (
                  <span className={`font-black text-[10px] px-1.5 py-0.5 rounded-full ${
                    showFuture ? 'bg-amber-500 text-zinc-950' : 'bg-muted text-muted-foreground'
                  }`}>
                    {futureSummary.futureCount}
                  </span>
                )}
              </Button>

              {(ignoredSummary.allCount > 0 || hideIgnored) && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setHideIgnored(prev => !prev)}
                  className={`h-11 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 px-3.5 select-none transition-colors border cursor-pointer ${
                    hideIgnored
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  }`}
                  title={hideIgnored ? 'Mostrar lançamentos marcados como ignorados nos gráficos' : 'Ocultar lançamentos marcados como ignorados nos gráficos (como no Dashboard)'}
                >
                  {hideIgnored ? <EyeOff className="w-4 h-4 shrink-0" /> : <Eye className="w-4 h-4 shrink-0" />}
                  <span>{hideIgnored ? 'Ignorados ocultos' : 'Ocultar ignorados'}</span>
                  {ignoredSummary.allCount > 0 && (
                    <span className={`font-black text-[10px] px-1.5 py-0.5 rounded-full ${
                      hideIgnored ? 'bg-amber-500 text-zinc-950' : 'bg-muted text-muted-foreground'
                    }`}>
                      {ignoredSummary.allCount}
                    </span>
                  )}
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className={`h-11 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 px-4 select-none transition-colors border cursor-pointer ${
                  showAdvanced || activeFiltersCount > 0
                    ? 'border-primary/30 bg-primary/5 text-primary'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                }`}
              >
                <Filter className="w-4 h-4 shrink-0" />
                <span>Filtros Avançados</span>
                {activeFiltersCount > 0 && (
                  <span className="bg-primary text-primary-foreground font-black text-[10px] w-5 h-5 rounded-full flex items-center justify-center shadow-xs">
                    {activeFiltersCount}
                  </span>
                )}
                <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform duration-250 ${showAdvanced ? 'rotate-180' : ''}`} />
              </Button>

              {(activeFiltersCount > 0 || searchTerm.trim() !== '') && (
                <Button
                  type="button"
                  onClick={clearAllFilters}
                  variant="outline"
                  className="h-11 text-xs font-bold border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/10 text-rose-500 hover:text-rose-600 rounded-xl px-3 transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Limpar todos os filtros ativos"
                >
                  <Trash className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Limpar</span>
                </Button>
              )}
            </div>
          </div>

          {/* Dynamic Filter Presets (Primary One-Click Modes) */}
          <div className="space-y-2 pt-2 border-t border-border/30">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground shrink-0 mr-1">
                Padrões:
              </span>
              {[
                { id: 'all', label: 'Tudo' },
                { 
                  id: 'pending_expenses', 
                  label: `Despesas Pendentes ⏳${pendingSummary.pendingCount > 0 ? ` (${pendingSummary.pendingCount})` : ''}`,
                  highlight: pendingSummary.pendingCount > 0
                },
                ...(pendingSummary.overdueCount > 0 ? [{
                  id: 'overdue',
                  label: `Vencidos ⚠️ (${pendingSummary.overdueCount})`,
                  danger: true
                }] : []),
                {
                  id: 'future_scheduled',
                  label: `Futuros & Agendados 📅${futureSummary.futureCount > 0 ? ` (${futureSummary.futureCount})` : ''}`,
                  highlight: futureSummary.futureCount > 0
                },
                {
                  id: 'future_receivables',
                  label: `D+2 / A Receber 💸${pendingSummary.receivableCount > 0 ? ` (${pendingSummary.receivableCount})` : ''}`,
                  highlight: pendingSummary.receivableCount > 0
                },
                { id: 'income', label: 'Receitas 🟢' },
                { id: 'expense', label: 'Despesas 🔴' },
                { id: 'reservas', label: 'Reservas 🐷' },
                { id: 'investimentos', label: 'Investimentos 📈' },
                { id: 'combustivel', label: 'Combustível ⛽' },
                { id: 'uber_ifood', label: 'Uber / iFood 🚗' },
                { id: 'pizzaria', label: 'Pizzaria 🍕' },
              ].map((chip: any) => {
                const isActive =
                  activeQuickChip === chip.id ||
                  (chip.id === 'future_scheduled' && filterType === 'all' && (filterStatus === 'scheduled' || filterStatus === 'scheduled_30' || filterStatus === 'scheduled_90')) ||
                  (chip.id === 'pending_expenses' && filterPaymentStatus === 'pending' && filterType !== 'income') ||
                  (chip.id === 'overdue' && filterPaymentStatus === 'overdue');
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => handleQuickChipClick(chip.id)}
                    className={`px-3 py-1.5 text-xs font-extrabold rounded-xl shrink-0 transition-all cursor-pointer border flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                        : chip.danger
                          ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
                          : chip.highlight
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                            : 'bg-muted/30 text-muted-foreground border-border/60 hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Smart Search Shortcuts */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none text-[11px]">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground shrink-0">
                Busca Rápida:
              </span>
              {[
                { label: 'Acima de R$ 100', query: '>100', future: false },
                { label: 'Até R$ 50', query: '<=50', future: false },
                { label: 'Recorrentes 🔄', query: 'recorrente', future: true },
                { label: 'Liquidação D+2 💸', query: 'd+2', future: true },
                { label: 'Operacional ⛽', query: 'operacional', future: false },
                { label: 'Pessoal ❤️', query: 'pessoal', future: false },
                { label: 'Proventos 💰', query: 'provento', future: true },
              ].map(suggestion => {
                const isSelectedQuery = searchTerm.trim().toLowerCase() === suggestion.query.toLowerCase();
                return (
                  <button
                    key={suggestion.query}
                    type="button"
                    onClick={() => {
                      const next = isSelectedQuery ? '' : suggestion.query;
                      setSearchTerm(next);
                      if (next && suggestion.future) {
                        setShowFuture(true);
                      }
                    }}
                    className={`px-2.5 py-1 rounded-lg font-bold shrink-0 border transition-all cursor-pointer ${
                      isSelectedQuery
                        ? 'bg-primary/15 text-primary border-primary/40 font-extrabold'
                        : 'bg-muted/20 hover:bg-muted/60 text-muted-foreground hover:text-foreground border-border/40'
                    }`}
                  >
                    {suggestion.label}
                  </button>
                );
              })}
            </div>

            {/* Active Removable Filter Pills */}
            {(activeFiltersCount > 0 || searchTerm.trim() !== '') && (
              <div className="flex items-center flex-wrap gap-1.5 pt-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground mr-0.5">
                  Ativos:
                </span>
                {showFuture && (
                  <button
                    type="button"
                    onClick={handleToggleShowFuture}
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1 cursor-pointer hover:bg-amber-500/25"
                  >
                    <span>Exibindo futuras</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {hideIgnored && (
                  <button
                    type="button"
                    onClick={() => setHideIgnored(false)}
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1 cursor-pointer hover:bg-amber-500/25"
                  >
                    <span>Ignorados ocultos{ignoredSummary.allCount > 0 ? ` (${ignoredSummary.allCount})` : ''}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {filterPaymentStatus !== 'all' && (
                  <button
                    type="button"
                    onClick={() => handlePaymentStatusChange('all')}
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-primary/10 text-primary border border-primary/30 flex items-center gap-1 cursor-pointer hover:bg-primary/20"
                  >
                    <span>Status: {filterPaymentStatus === 'pending' ? 'Pendentes' : filterPaymentStatus === 'overdue' ? 'Vencidos' : 'Pagos'}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {filterType !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setFilterType('all')}
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-primary/10 text-primary border border-primary/30 flex items-center gap-1 cursor-pointer hover:bg-primary/20"
                  >
                    <span>Tipo: {filterType === 'income' ? 'Receitas' : filterType === 'expense' ? 'Despesas' : filterType}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {filterCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setFilterCategory('all')}
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-primary/10 text-primary border border-primary/30 flex items-center gap-1 cursor-pointer hover:bg-primary/20"
                  >
                    <span>Cat: {filterCategory}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {filterStatus !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setFilterStatus('all')}
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-primary/10 text-primary border border-primary/30 flex items-center gap-1 cursor-pointer hover:bg-primary/20"
                  >
                    <span>Data: {filterStatus === 'confirmed' ? 'Ativos' : 'Futuros'}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {(!includeCash || !includeReserves || !includeInvestments) && (
                  <button
                    type="button"
                    onClick={() => { setIncludeCash(true); setIncludeReserves(true); setIncludeInvestments(true); }}
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 flex items-center gap-1 cursor-pointer hover:bg-indigo-500/20"
                  >
                    <span>Fontes filtradas</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {searchTerm.trim() !== '' && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="px-2 py-0.5 text-[11px] font-bold rounded-lg bg-muted text-foreground border border-border flex items-center gap-1 cursor-pointer hover:bg-muted/80"
                  >
                    <span>Busca: "{searchTerm.trim()}"</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Advanced collapsible section */}
          {showAdvanced && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className="pt-4 border-t border-border/40 mt-1 space-y-4">
                {/* Source Selection Buttons */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground block">
                    Origem dos Lançamentos (Fontes de Dados)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {/* Caixa / Conta Button */}
                    <button
                      type="button"
                      onClick={() => setIncludeCash(!includeCash)}
                      className={`flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-xl border select-none transition-all ${
                        includeCash
                          ? 'border-primary/40 bg-primary/10 text-primary shadow-xs font-extrabold'
                          : 'border-border/60 bg-muted/5 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Wallet className="w-3.5 h-3.5 shrink-0" />
                      <span>Conta / Caixa</span>
                    </button>

                    {/* Reservas Button */}
                    <button
                      type="button"
                      onClick={() => setIncludeReserves(!includeReserves)}
                      className={`flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-xl border select-none transition-all ${
                        includeReserves
                          ? 'border-pink-500/40 bg-pink-500/10 text-pink-500 shadow-xs font-extrabold'
                          : 'border-border/60 bg-muted/5 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <PiggyBank className="w-3.5 h-3.5 shrink-0" />
                      <span>Reservas / Cofrinhos</span>
                    </button>

                    {/* Investimentos Button */}
                    <button
                      type="button"
                      onClick={() => setIncludeInvestments(!includeInvestments)}
                      className={`flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-xl border select-none transition-all ${
                        includeInvestments
                          ? 'border-blue-500/40 bg-blue-500/10 text-blue-500 shadow-xs font-extrabold'
                          : 'border-border/60 bg-muted/5 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                      <span>Investimentos / Ativos</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  {/* Tipo Geral */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                      Tipo Geral
                    </label>
                    <Select value={filterType} onValueChange={setFilterType}>
                      <SelectTrigger className="w-full h-10 text-xs font-semibold border-border bg-card rounded-xl">
                        <div className="flex items-center gap-2 truncate text-foreground">
                          <Filter className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span>
                            {filterType === 'all' && 'Todos os Lançamentos'}
                            {filterType === 'income' && 'Receitas (Ganhos)'}
                            {filterType === 'expense' && 'Todas as Despesas'}
                            {filterType === 'opExpense' && 'Despesas Operacionais'}
                            {filterType === 'perExpense' && 'Despesas Pessoais'}
                            {filterType === 'reserveExpense' && 'Despesas de Reserva'}
                            {filterType === 'transfers' && 'Transferências (Caixa ⇄ Reservas)'}
                          </span>
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos os Lançamentos</SelectItem>
                        <SelectItem value="income">Receitas (Ganhos)</SelectItem>
                        <SelectItem value="expense">Todas as Despesas</SelectItem>
                        <SelectItem value="opExpense">Despesas Operacionais</SelectItem>
                        <SelectItem value="perExpense">Despesas Pessoais</SelectItem>
                        <SelectItem value="reserveExpense">Despesas de Reserva</SelectItem>
                        <SelectItem value="transfers">Transferências (Caixa ⇄ Reservas)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Categoria Específica */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                      Categoria Específica
                    </label>
                    <Select value={filterCategory} onValueChange={setFilterCategory}>
                      <SelectTrigger className="w-full h-10 text-xs font-semibold border-border bg-card rounded-xl">
                        <div className="flex items-center gap-2 truncate text-foreground">
                          <CheckCircle2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span>{filterCategory === 'all' ? 'Todas as Categorias' : filterCategory}</span>
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas as Categorias</SelectItem>
                        {uniqueCategories.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat || 'Sem Categoria'}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Status de Pagamento / Quitação */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                      Pagamento / Quitação
                    </label>
                    <Select value={filterPaymentStatus} onValueChange={handlePaymentStatusChange}>
                      <SelectTrigger className="w-full h-10 text-xs font-semibold border-border bg-card rounded-xl">
                        <div className="flex items-center gap-2 truncate text-foreground">
                          <CalendarClock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span>
                            {filterPaymentStatus === 'all' && 'Todos (Pagos e Pendentes)'}
                            {filterPaymentStatus === 'pending' && '⏳ Somente Pendentes'}
                            {filterPaymentStatus === 'overdue' && '⚠️ Vencidos / Em Atraso'}
                            {filterPaymentStatus === 'paid' && '✅ Somente Pagos'}
                          </span>
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos (Pagos e Pendentes)</SelectItem>
                        <SelectItem value="pending">⏳ Somente Pendentes</SelectItem>
                        <SelectItem value="overdue">⚠️ Vencidos / Em Atraso</SelectItem>
                        <SelectItem value="paid">✅ Somente Pagos</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Status da Transação (Data Futura) */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                      Data (Ativo vs Futuro)
                    </label>
                    <Select
                      value={filterStatus}
                      onValueChange={(val) => {
                        setFilterStatus(val);
                        if (val === 'scheduled' || val === 'scheduled_30' || val === 'scheduled_90') {
                          setShowFuture(true);
                          setSortBy('date-asc');
                          setActiveQuickChip('future_scheduled');
                        } else if (activeQuickChip === 'future_scheduled') {
                          setActiveQuickChip('all');
                          setSortBy('date-desc');
                        }
                      }}
                    >
                      <SelectTrigger className="w-full h-10 text-xs font-semibold border-border bg-card rounded-xl">
                        <div className="flex items-center gap-2 truncate text-foreground">
                          <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span>
                            {filterStatus === 'all' && 'Todas as Datas'}
                            {filterStatus === 'confirmed' && 'Hoje e Passados'}
                            {filterStatus === 'scheduled' && '📅 Todos os Agendados (Futuros)'}
                            {filterStatus === 'scheduled_30' && '📅 Futuros (Próx. 30 dias)'}
                            {filterStatus === 'scheduled_90' && '📅 Futuros (Próx. 90 dias)'}
                          </span>
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas as Datas</SelectItem>
                        <SelectItem value="confirmed">Hoje e Passados</SelectItem>
                        <SelectItem value="scheduled">📅 Todos os Agendados (Futuros)</SelectItem>
                        <SelectItem value="scheduled_30">📅 Futuros (Próximos 30 dias)</SelectItem>
                        <SelectItem value="scheduled_90">📅 Futuros (Próximos 90 dias)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Faixa de Valores */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                      Faixa de Valores (R$)
                    </label>
                    <div className="flex gap-2 items-center">
                      <Input
                        type="number"
                        placeholder="Mínimo"
                        className="h-10 border-border bg-card text-xs font-semibold rounded-xl"
                        value={minAmount}
                        onChange={(e) => setMinAmount(e.target.value)}
                      />
                      <span className="text-muted-foreground text-xs font-extrabold">à</span>
                      <Input
                        type="number"
                        placeholder="Máximo"
                        className="h-10 border-border bg-card text-xs font-semibold rounded-xl"
                        value={maxAmount}
                        onChange={(e) => setMaxAmount(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Ordenação */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                      Ordenação do Histórico
                    </label>
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className="w-full h-10 text-xs font-semibold border-border bg-card rounded-xl">
                        <div className="flex items-center gap-2 truncate text-foreground">
                          <Navigation className="w-3.5 h-3.5 text-muted-foreground shrink-0 rotate-90" />
                          <span>
                            {sortBy === 'date-desc' && 'Mais Recentes'}
                            {sortBy === 'date-asc' && 'Mais Antigos'}
                            {sortBy === 'amount-desc' && 'Maior Valor'}
                            {sortBy === 'amount-asc' && 'Menor Valor'}
                            {sortBy === 'category-asc' && 'Categoria A-Z'}
                            {sortBy === 'category-desc' && 'Categoria Z-A'}
                          </span>
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="date-desc">Mais Recentes</SelectItem>
                        <SelectItem value="date-asc">Mais Antigos</SelectItem>
                        <SelectItem value="amount-desc">Maior Valor (R$)</SelectItem>
                        <SelectItem value="amount-asc">Menor Valor (R$)</SelectItem>
                        <SelectItem value="category-asc">Categoria A-Z</SelectItem>
                        <SelectItem value="category-desc">Categoria Z-A</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </Card>

      {/* Filter KPI Summary Banner */}
      {activeFiltersCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 bg-card border border-primary/20 rounded-2xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary/10 text-primary rounded-xl shrink-0">
              <Filter className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-foreground">
                  Resumo Financeiro dos Filtros
                </span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                  {activeFiltersCount} ativo(s)
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground font-medium">
                {filteredTotals.count} lançamento(s) correspondem ao seu filtro atual
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-3 text-xs font-mono">
              <div className="flex flex-col">
                <span className="text-[9px] uppercase font-extrabold text-muted-foreground">Entradas</span>
                <span className="font-extrabold text-emerald-500">{formatCompactValue(filteredTotals.income)}</span>
              </div>
              <div className="h-6 w-px bg-border/60" />
              <div className="flex flex-col">
                <span className="text-[9px] uppercase font-extrabold text-muted-foreground">Saídas</span>
                <span className="font-extrabold text-rose-500">-{formatCompactValue(filteredTotals.expense)}</span>
              </div>
              <div className="h-6 w-px bg-border/60" />
              <div className="flex flex-col">
                <span className="text-[9px] uppercase font-extrabold text-muted-foreground">Líquido Filtro</span>
                <span className={`font-extrabold ${filteredTotals.net >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {filteredTotals.net >= 0 ? '+' : ''}{formatCompactValue(filteredTotals.net)}
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearAllFilters}
              className="h-8 text-xs font-bold text-rose-500 hover:bg-rose-500/10 rounded-xl px-2.5 cursor-pointer"
            >
              Limpar Filtros
            </Button>
          </div>
        </motion.div>
      )}

      {/* Pending Expenses Summary Banner */}
      {pendingSummary.pendingCount > 0 && filterPaymentStatus !== 'pending' && filterPaymentStatus !== 'overdue' && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs ${
            pendingSummary.overdueCount > 0
              ? 'bg-rose-500/10 border-rose-500/30 dark:bg-rose-950/20'
              : 'bg-amber-500/10 border-amber-500/30 dark:bg-amber-950/20'
          }`}
        >
          <div className="flex items-start sm:items-center gap-3">
            <div className={`p-2.5 rounded-xl shrink-0 ${
              pendingSummary.overdueCount > 0
                ? 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
            }`}>
              {pendingSummary.overdueCount > 0 ? (
                <AlertCircle className="w-5 h-5" />
              ) : (
                <CalendarClock className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                  {pendingSummary.pendingCount} Despesa(s) Pendente(s) (Próximos 30 dias)
                </span>
                {pendingSummary.overdueCount > 0 && (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-500 text-white">
                    {pendingSummary.overdueCount} vencida(s)!
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground font-medium mt-0.5">
                Total a pagar: <strong className="font-mono text-foreground">{formatCurrency(pendingSummary.totalPendingAmount)}</strong>
                {pendingSummary.overdueCount > 0 && (
                  <span className="text-rose-600 dark:text-rose-400 font-semibold ml-1.5">
                    (sendo {formatCurrency(pendingSummary.overdueAmount)} em atraso)
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowBillsAgenda(prev => !prev)}
              className="h-8 px-3 text-xs font-bold rounded-xl border-border/80 bg-background/80 hover:bg-background cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5 mr-1" />
              {showBillsAgenda ? 'Fechar Agenda' : 'Abrir Agenda'}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => handleQuickChipClick('pending_expenses')}
              className={`h-8 px-3 text-xs font-extrabold rounded-xl shadow-xs cursor-pointer ${
                pendingSummary.overdueCount > 0
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-amber-600 hover:bg-amber-700 text-white'
              }`}
            >
              <Filter className="w-3.5 h-3.5 mr-1" />
              Ver Pendentes
            </Button>
          </div>
        </motion.div>
      )}

      {/* Agenda de Contas a Pagar por Vencimento */}
      {showBillsAgenda && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/50">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
                <CalendarClock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-foreground tracking-tight">
                  Agenda de Contas a Pagar por Vencimento
                </h3>
                <p className="text-xs text-muted-foreground">
                  Ordenado do vencimento mais próximo ao mais distante · Total em aberto:{' '}
                  <strong className="font-mono text-foreground">{formatCurrency(billsAgendaData.totalAmount)}</strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowBillsAgenda(false)}
              className="self-end sm:self-auto px-2.5 py-1 rounded-lg text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            >
              Fechar
            </button>
          </div>

          {/* Urgency Bucket Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
            {[
              { id: 'all' as const, label: `Todas (${billsAgendaData.totalCount})`, amt: billsAgendaData.totalAmount },
              { id: 'overdue' as const, label: `Vencidas (${billsAgendaData.overdue.length})`, amt: billsAgendaData.overdueAmount, danger: billsAgendaData.overdue.length > 0 },
              { id: 'next7' as const, label: `Próx. 7 dias (${billsAgendaData.next7.length})`, amt: billsAgendaData.next7Amount },
              { id: 'next30' as const, label: `8 a 30 dias (${billsAgendaData.next30.length})`, amt: billsAgendaData.next30Amount },
              { id: 'later' as const, label: `+30 dias (${billsAgendaData.later.length})`, amt: billsAgendaData.laterAmount },
            ].map(tab => {
              const active = agendaFilterBucket === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAgendaFilterBucket(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all shrink-0 whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-foreground text-background border-foreground shadow-2xs'
                      : tab.danger
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
                        : 'bg-muted/30 text-muted-foreground border-border/60 hover:text-foreground'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-[10.5px] opacity-80">{formatCurrency(tab.amt)}</span>
                </button>
              );
            })}
          </div>

          {billsAgendaData.visibleItems.length === 0 ? (
            <div className="p-6 text-center rounded-xl bg-muted/20 border border-dashed border-border text-xs text-muted-foreground">
              Nenhuma conta pendente nesta faixa de vencimento.
            </div>
          ) : (
            <div className="divide-y divide-border/50 border border-border/70 rounded-xl overflow-hidden max-h-[380px] overflow-y-auto">
              {billsAgendaData.visibleItems.map(bill => {
                const dueStr = (bill.due_date || bill.date || '').split('T')[0];
                const dueDateObj = parseLocalDate(dueStr);
                const diffDays = differenceInCalendarDays(dueDateObj, startOfDay(new Date()));
                const amt = Number((bill as any).rawAmount !== undefined ? (bill as any).rawAmount : bill.amount) || 0;
                const seriesCount = bill.recurrence_group_id ? (pendingSeriesMap[bill.recurrence_group_id]?.length || 0) : 0;
                const isInstantBusy = instantSettlingId === bill.id;

                const urgencyTone = diffDays < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : diffDays === 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : diffDays <= 7
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-muted-foreground';

                const urgencyText = diffDays < 0
                  ? `${Math.abs(diffDays)}d em atraso`
                  : diffDays === 0
                    ? 'Vence hoje'
                    : `Em ${diffDays}d`;

                return (
                  <div key={bill.id} className="p-3 bg-card hover:bg-muted/25 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-xs font-mono font-black tabular-nums ${urgencyTone}`}>
                          {format(dueDateObj, 'dd/MM/yyyy')}
                        </span>
                        <span className="text-[11px] text-muted-foreground font-medium">
                          · {urgencyText}
                        </span>
                        <span className="text-xs font-extrabold text-foreground truncate">
                          {bill.category}
                        </span>
                        {bill.installment_index && bill.total_installments && (
                          <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                            · Parcela {bill.installment_index}/{bill.total_installments}
                          </span>
                        )}
                      </div>
                      {bill.description && (
                        <p className="text-xs text-muted-foreground truncate">
                          {bill.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                      <span className="text-sm font-black font-mono tabular-nums text-rose-600 dark:text-rose-400 mr-1">
                        {formatCurrency(amt)}
                      </span>

                      {seriesCount > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenSettleSeries(bill)}
                          className="h-7 px-2.5 text-[11px] font-bold rounded-lg border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 cursor-pointer"
                          title={`Quitar múltiplas parcelas (${seriesCount} pendentes nesta série)`}
                        >
                          <Layers className="w-3 h-3 mr-1" />
                          Série ({seriesCount})
                        </Button>
                      )}

                      <Button
                        type="button"
                        size="sm"
                        disabled={!!instantSettlingId}
                        onClick={() => handleInstantSettle(bill)}
                        className="h-7 px-2.5 text-[11px] font-extrabold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                        title="Quitar hoje com 1 clique"
                      >
                        {isInstantBusy ? (
                          <Loader2 className="w-3 h-3 animate-spin mr-1" />
                        ) : (
                          <Check className="w-3 h-3 mr-1 stroke-[3]" />
                        )}
                        Quitar
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}

      {/* History Grid/List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3 bg-muted/10 border border-dashed border-border/80 rounded-xl">
          <Loader2 className="w-9 h-9 animate-spin text-primary" />
          <p className="text-xs text-muted-foreground font-semibold">Carregando seus lançamentos...</p>
        </div>
      ) : groupedTransactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-border/80 rounded-2xl bg-muted/10">
          <div className="w-12 h-12 rounded-full bg-primary/5 flex items-center justify-center mb-3">
            <FileText className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-semibold text-foreground">Nenhum lançamento encontrado</p>
          <p className="text-xs text-muted-foreground mt-1 max-w-xs">
            Tente atualizar os termos de busca ou mude os filtros de período e tipo de transação.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedTransactions.slice(0, visibleGroupsCount).map(group => {
            const totalCompraInvestimento = group.transactions
              .filter(t => (t as any).isInvestmentTx && t.type === 'expense')
              .reduce((acc, t) => acc + Number(t.amount), 0);

            const totalVendaInvestimento = group.transactions
              .filter(t => (t as any).isInvestmentTx && t.type === 'income')
              .reduce((acc, t) => acc + Number(t.amount), 0);

            const incStandard = group.transactions
              .filter(t => t.type === 'income' && !isTransferToCashTx(t) && !(t as any).isSaleSettlement && t.category !== 'Resgate Reserva' && (!(t as any).isReserveTx || (t as any).reserveTxType === 'rendimento') && !(t as any).isInvestmentTx)
              .reduce((acc, t) => acc + Number(t.amount), 0);

            const dailyReserveRendimento = group.transactions
              .filter(t => ((t as any).isReserveTx && (t as any).reserveTxType === 'rendimento') || (t as any).isDividendTx)
              .reduce((acc, t) => acc + Number(t.amount), 0);

            const inc = incStandard; // For existing visual reference compatibility

            let opExpPuro = 0;
            let perExpPuro = 0;
            let reserveSpending = 0;
            let rawReserveAporte = 0;
            const opCats = settings?.operational_expense_categories || ['Combustível', 'Pedágio', 'Manutenção'];

            group.transactions.filter(t => t.type === 'expense').forEach(t => {
              if (isTransferToCashTx(t)) {
                // Internal balance transfer from reserve to cash: not an expense
                return;
              }
              if ((t as any).isInvestmentTx) {
                // Asset purchases convert cash into investment assets, so they do not reduce net worth or net profit
                return;
              }
              const isInvestmentReserveUse = (t as any).isReserveTx === true && (t as any).reserveTxType === 'utilizacao' && isInvestmentPurchaseReserveUse({
                type: 'utilizacao',
                category: (t as any).originalCategory || t.category,
                description: t.description,
                linked_investment_id: (t as any).linkedInvestmentId,
              });
              if (isInvestmentReserveUse) {
                return;
              }

              const isReserveAporteVal = (t as any).isReserveAporte === true || t.category === 'Aporte Reserva' || (t as any).reserveTxType === 'aporte';
              const isReserveUse = t.is_reserve_use === true || (t as any).isReserveUseOriginal === true || t.description?.includes('[Reserva]') || (t as any).isReserveTx === true || (t as any).reserveTxType === 'utilizacao';
              const amt = Number(t.amount);

              if (isReserveAporteVal) {
                const rawAmt = (t as any).rawAmount !== undefined ? Number((t as any).rawAmount) : amt;
                rawReserveAporte += rawAmt;
              } else if (isReserveUse) {
                const rawAmt = (t as any).rawAmount !== undefined ? Number((t as any).rawAmount) : amt;
                reserveSpending += rawAmt;
                
                const effectiveCat = (t as any).originalCategory || t.category;
                if (isOperationalCategory(effectiveCat, opCats)) {
                  opExpPuro += amt;
                } else {
                  perExpPuro += amt;
                }
              } else {
                if (isOperationalCategory(t.category, opCats)) {
                  opExpPuro += amt;
                } else {
                  perExpPuro += amt;
                }
              }
            });

            const reserveAporte = rawReserveAporte - reserveSpending;
            const standardExpense = opExpPuro + perExpPuro + reserveAporte;

            // Caixa Liq (Caixa Líquido): cash in - standard cash out. Asset purchases and sales are excluded.
            const dailyNet = (incStandard - dailyReserveRendimento) - standardExpense;
            
            // Líquido Real: Standard operating profit (does not count investment purchases as wealth loss)
            const dailyNetReal = incStandard - opExpPuro - perExpPuro;
            const isDailyNetPositive = dailyNet >= 0;
            const isDailyNetRealPositive = dailyNetReal >= 0;
            return (
              <Card key={group.date.toISOString()} className="overflow-hidden border border-border/70 shadow-sm bg-card hover:border-border/100 transition-all">
                {/* Daily Group Header */}
                <div className="bg-muted/30 px-3 py-2 md:px-4 md:py-3 border-b border-border/50 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-2">
                  <div className="flex items-center gap-2 shrink-0">
                    <Calendar className="w-4 h-4 text-primary shrink-0" />
                    <h3 className="font-extrabold text-xs sm:text-sm capitalize text-foreground tracking-tight">
                      {format(group.date, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                    </h3>
                  </div>
                  
                  {/* Container de Badges Redesenhados - Ultra Otimizados */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
                    
                    {/* Grid de 4 Principais Indicadores do Dia (Líquidos e Acumulados) */}
                    <div className="grid grid-cols-4 gap-1 w-full lg:w-auto max-w-full shrink-0">
                      {/* Líq. Real */}
                      <div className={`flex flex-col items-center justify-center py-1 px-1 sm:px-2 rounded-md border text-center ${
                        isDailyNetRealPositive 
                          ? 'bg-indigo-500/5 dark:bg-indigo-500/10 border-indigo-500/25 text-indigo-600 dark:text-indigo-400' 
                          : 'bg-rose-500/5 dark:bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400'
                      }`}>
                        <span className="text-[7.5px] sm:text-[8px] font-extrabold uppercase tracking-wider block opacity-75">Líq. Real</span>
                        <span className="text-[9.5px] sm:text-[11px] font-mono font-black truncate max-w-full">
                          {dailyNetReal >= 0 ? '+' : ''}{formatCompactValue(dailyNetReal)}
                        </span>
                      </div>

                      {/* Patr */}
                      <div className="flex flex-col items-center justify-center py-1 px-1 sm:px-2 rounded-md border border-violet-500/25 bg-violet-500/5 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400 text-center">
                        <span className="text-[7.5px] sm:text-[8px] font-extrabold uppercase tracking-wider block opacity-75">Patr. Ac.</span>
                        <span className="text-[9.5px] sm:text-[11px] font-mono font-black truncate max-w-full">
                          {formatCompactValue(getPatrimonioAtDate(group.date))}
                        </span>
                      </div>

                      {/* Caixa Liq. */}
                      <div className={`flex flex-col items-center justify-center py-1 px-1 sm:px-2 rounded-md border text-center ${
                        isDailyNetPositive 
                          ? 'bg-emerald-500/5 dark:bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400' 
                          : 'bg-rose-500/5 dark:bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400'
                      }`}>
                        <span className="text-[7.5px] sm:text-[8px] font-extrabold uppercase tracking-wider block opacity-75">Caixa Liq.</span>
                        <span className="text-[9.5px] sm:text-[11px] font-mono font-black truncate max-w-full">
                          {dailyNet >= 0 ? '+' : ''}{formatCompactValue(dailyNet)}
                        </span>
                      </div>

                      {/* Caixa */}
                      <div className="flex flex-col items-center justify-center py-1 px-1 sm:px-2 rounded-md border border-sky-500/25 bg-sky-500/5 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 text-center">
                        <span className="text-[7.5px] sm:text-[8px] font-extrabold uppercase tracking-wider block opacity-75">Caixa Ac.</span>
                        <span className="text-[9.5px] sm:text-[11px] font-mono font-black truncate max-w-full">
                          {formatCompactValue(getBancaAtDate(group.date))}
                        </span>
                      </div>
                    </div>

                    {/* Detalhamento dos Componentes do Dia (Fluxo) */}
                    <div className="flex flex-wrap items-center gap-1 overflow-x-auto py-0.5 justify-start sm:justify-end">
                      {/* Faturamento */}
                      {group.income > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/10 shrink-0">
                          <TrendingUp className="w-2.5 h-2.5 shrink-0" />
                          <span className="opacity-85 font-normal">Fat:</span>
                          <span className="font-mono">{formatCompactValue(group.income)}</span>
                        </span>
                      )}

                      {/* Gasto Operacional Puro */}
                      {group.opExpensePuro > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/10 shrink-0">
                          <Fuel className="w-2.5 h-2.5 shrink-0" />
                          <span className="opacity-85 font-normal">Op:</span>
                          <span className="font-mono">-{formatCompactValue(group.opExpensePuro)}</span>
                        </span>
                      )}

                      {/* Aporte Reserva */}
                      {group.reserveAporte > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-pink-500/10 text-pink-600 dark:text-pink-400 font-bold border border-pink-500/10 shrink-0">
                          <PiggyBank className="w-2.5 h-2.5 shrink-0" />
                          <span className="opacity-85 font-normal">Aporte:</span>
                          <span className="font-mono">-{formatCompactValue(group.reserveAporte)}</span>
                        </span>
                      )}

                      {/* Gasto Pessoal */}
                      {group.perExpense > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold border border-rose-500/10 shrink-0">
                          <Heart className="w-2.5 h-2.5 shrink-0" />
                          <span className="opacity-85 font-normal">Pes:</span>
                          <span className="font-mono">-{formatCompactValue(group.perExpense)}</span>
                        </span>
                      )}

                      {/* Despesa Reserva */}
                      {group.reserveExpense > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold border border-purple-500/10 shrink-0">
                          <Wrench className="w-2.5 h-2.5 shrink-0" />
                          <span className="opacity-85 font-normal">Total Resg:</span>
                          <span className="font-mono">-{formatCompactValue(group.reserveExpense)}</span>
                        </span>
                      )}

                      {/* Compra de Investimento */}
                      {totalCompraInvestimento > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold border border-blue-500/10 shrink-0">
                          <Briefcase className="w-2.5 h-2.5 shrink-0" />
                          <span className="opacity-85 font-normal">Compra Inv:</span>
                          <span className="font-mono">-{formatCompactValue(totalCompraInvestimento)}</span>
                        </span>
                      )}

                      {/* Venda de Investimento */}
                      {totalVendaInvestimento > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold border border-indigo-500/10 shrink-0">
                          <Briefcase className="w-2.5 h-2.5 shrink-0" />
                          <span className="opacity-85 font-normal">Venda Inv:</span>
                          <span className="font-mono">+{formatCompactValue(totalVendaInvestimento)}</span>
                        </span>
                      )}

                      {/* Total Gasto */}
                      {(opExpPuro + perExpPuro) > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9.5px] bg-red-500/10 text-red-600 dark:text-red-400 font-bold border border-red-500/10 shrink-0">
                          <TrendingDown className="w-2.5 h-2.5 shrink-0" />
                          <span className="opacity-85 font-normal">Total Gasto:</span>
                          <span className="font-mono">-{formatCompactValue(opExpPuro + perExpPuro)}</span>
                        </span>
                      )}
                    </div>

                  </div>
                </div>

                {/* Daily Transaction List */}
                {groupByType ? (() => {
                  const SUB_GROUPS_CONFIG: Record<string, {
                    key: string;
                    title: string;
                    badgeBg: string;
                    badgeText: string;
                    borderColor: string;
                    iconBg: string;
                    subtotalColor: string;
                    Icon: React.ElementType;
                  }> = {
                    income: {
                      key: 'income',
                      title: 'Entradas',
                      badgeBg: 'bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
                      badgeText: 'text-emerald-600 dark:text-emerald-400',
                      borderColor: 'border-emerald-500/30',
                      iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
                      subtotalColor: 'text-emerald-600 dark:text-emerald-400',
                      Icon: TrendingUp,
                    },
                    op_expense: {
                      key: 'op_expense',
                      title: 'Despesas Operacionais',
                      badgeBg: 'bg-amber-500/10 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/20',
                      badgeText: 'text-amber-600 dark:text-amber-400',
                      borderColor: 'border-amber-500/30',
                      iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                      subtotalColor: 'text-amber-600 dark:text-amber-400',
                      Icon: Fuel,
                    },
                    personal_expense: {
                      key: 'personal_expense',
                      title: 'Despesas Pessoais',
                      badgeBg: 'bg-rose-500/10 dark:bg-rose-500/20 text-rose-700 dark:text-rose-400 border-rose-500/20',
                      badgeText: 'text-rose-600 dark:text-rose-400',
                      borderColor: 'border-rose-500/30',
                      iconBg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
                      subtotalColor: 'text-rose-600 dark:text-rose-400',
                      Icon: Heart,
                    },
                    reserves: {
                      key: 'reserves',
                      title: 'Reservas',
                      badgeBg: 'bg-pink-500/10 dark:bg-pink-500/20 text-pink-700 dark:text-pink-400 border-pink-500/20',
                      badgeText: 'text-pink-600 dark:text-pink-400',
                      borderColor: 'border-pink-500/30',
                      iconBg: 'bg-pink-500/15 text-pink-600 dark:text-pink-400',
                      subtotalColor: 'text-pink-600 dark:text-pink-400',
                      Icon: PiggyBank,
                    },
                    investments: {
                      key: 'investments',
                      title: 'Investimentos',
                      badgeBg: 'bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 border-indigo-500/20',
                      badgeText: 'text-indigo-600 dark:text-indigo-400',
                      borderColor: 'border-indigo-500/30',
                      iconBg: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
                      subtotalColor: 'text-indigo-600 dark:text-indigo-400',
                      Icon: Briefcase,
                    },
                  };

                  const subGroupBuckets: Record<string, {
                    config: typeof SUB_GROUPS_CONFIG[string];
                    transactions: Transaction[];
                    sum: number;
                  }> = {
                    income: { config: SUB_GROUPS_CONFIG.income, transactions: [], sum: 0 },
                    op_expense: { config: SUB_GROUPS_CONFIG.op_expense, transactions: [], sum: 0 },
                    personal_expense: { config: SUB_GROUPS_CONFIG.personal_expense, transactions: [], sum: 0 },
                    reserves: { config: SUB_GROUPS_CONFIG.reserves, transactions: [], sum: 0 },
                    investments: { config: SUB_GROUPS_CONFIG.investments, transactions: [], sum: 0 },
                  };

                  group.transactions.forEach(t => {
                    const isReserveTx = (t as any).isReserveTx;
                    const isSaleSettlement = Boolean((t as any).isSaleSettlement);
                    const isInvestmentTx = (t as any).isInvestmentTx;
                    const isDividendTx = (t as any).isDividendTx;
                    const isReserveRendimento = isReserveTx && (t as any).reserveTxType === 'rendimento';
                    const isReserveUseEx = !isReserveTx && (
                      t.is_reserve_use || 
                      (t as any).isReserveUseOriginal || 
                      t.description?.startsWith('[Reserva]') || 
                      (t as any).rawDescription?.startsWith('[Reserva]')
                    );
                    const isReserveUtilizacao = isReserveTx && (t as any).reserveTxType === 'utilizacao';

                    let groupKey = 'income';

                    if (isTransferToCashTx(t)) {
                      groupKey = 'reserves';
                    } else if (isSaleSettlement) {
                      groupKey = isReserveTx ? 'reserves' : 'investments';
                    } else if (isDividendTx || isReserveRendimento) {
                      groupKey = 'income';
                    } else if (isInvestmentTx) {
                      groupKey = 'investments';
                    } else if (isReserveUseEx || isReserveUtilizacao) {
                      // Uso de reserva agrupa conforme a categoria (despesa operacional ou pessoal)
                      const effectiveCat = (t as any).originalCategory || t.category;
                      if (isOperationalCategory(effectiveCat, opCats)) {
                        groupKey = 'op_expense';
                      } else {
                        groupKey = 'personal_expense';
                      }
                    } else if (isReserveTx || t.category === 'Aporte Reserva' || t.category === 'Resgate Reserva') {
                      groupKey = 'reserves';
                    } else if (t.type === 'income') {
                      groupKey = 'income';
                    } else if (isOperationalCategory(t.category, opCats)) {
                      groupKey = 'op_expense';
                    } else {
                      groupKey = 'personal_expense';
                    }

                    const amt = Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount);
                    subGroupBuckets[groupKey].transactions.push(t);

                    if (groupKey === 'income') {
                      subGroupBuckets[groupKey].sum += amt;
                    } else if (groupKey === 'op_expense' || groupKey === 'personal_expense') {
                      subGroupBuckets[groupKey].sum += amt;
                    } else if (groupKey === 'reserves') {
                      if (isTransferToCashTx(t) || isSaleSettlement) {
                        subGroupBuckets[groupKey].sum += amt;
                      } else if (t.type === 'income' || (t as any).reserveTxType === 'rendimento') {
                        subGroupBuckets[groupKey].sum += amt;
                      } else {
                        subGroupBuckets[groupKey].sum -= amt;
                      }
                    } else if (groupKey === 'investments') {
                      if ((t as any).investmentTxType === 'sell' || (t as any).investmentTxType === 'sell_settlement' || (t as any).isDividendTx) {
                        subGroupBuckets[groupKey].sum += amt;
                      } else {
                        subGroupBuckets[groupKey].sum -= amt;
                      }
                    }
                  });

                  const activeSubGroups = ['income', 'op_expense', 'personal_expense', 'reserves', 'investments']
                    .map(k => subGroupBuckets[k])
                    .filter(sg => sg.transactions.length > 0);

                  const dateKey = group.date.toISOString();

                  return (
                    <div className="space-y-0">
                      {activeSubGroups.map(sg => {
                        const IconComponent = sg.config.Icon;
                        const isCollapsed = isSubGroupCollapsed(dateKey, sg.config.key);

                        return (
                          <div key={sg.config.key} className="border-t first:border-t-0 border-border/40">
                            {/* Sub-Group Header - Collapsible */}
                            <button
                              type="button"
                              onClick={() => toggleSubGroup(dateKey, sg.config.key)}
                              className={`w-full px-3 py-2 sm:px-4 sm:py-2 flex items-center justify-between border-b border-border/30 bg-muted/10 transition-colors hover:bg-muted/20 cursor-pointer text-left ${sg.config.badgeBg}`}
                            >
                              <div className="flex items-center gap-2">
                                <div className={`p-1 rounded-lg ${sg.config.iconBg} shrink-0`}>
                                  <IconComponent className="w-3.5 h-3.5" />
                                </div>
                                <span className="font-extrabold text-xs tracking-tight text-foreground">
                                  {sg.config.title}
                                </span>
                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-background/80 border border-border/50 text-muted-foreground">
                                  {sg.transactions.length} {sg.transactions.length === 1 ? 'item' : 'itens'}
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className={`font-mono font-extrabold text-xs ${sg.config.subtotalColor}`}>
                                  {sg.config.key === 'income' ? `+${formatCurrency(sg.sum)}` :
                                   sg.config.key === 'op_expense' || sg.config.key === 'personal_expense' ? `-${formatCurrency(sg.sum)}` :
                                   `${sg.sum >= 0 ? '+' : ''}${formatCurrency(sg.sum)}`}
                                </span>
                                <div className="p-0.5 rounded text-muted-foreground hover:text-foreground">
                                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isCollapsed ? '-rotate-90' : 'rotate-0'}`} />
                                </div>
                              </div>
                            </button>

                            {/* Sub-Group Transactions */}
                            {!isCollapsed && (
                              <div className="divide-y divide-border/40">
                                {sg.transactions.map(t => renderTransactionItem(t))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })() : (
                  <div className="divide-y divide-border/60">
                    {group.transactions.map(t => renderTransactionItem(t))}
                  </div>
                )}
                {false && <div className="hidden">
                  {group.transactions.map(t => {
                    const isReserveTx = (t as any).isReserveTx;
                    const isAporte = isReserveTx ? ((t as any).reserveTxType === 'aporte') : false;
                    const isRendimento = isReserveTx ? ((t as any).reserveTxType === 'rendimento') : false;
                    const isUtilizacao = isReserveTx ? ((t as any).reserveTxType === 'utilizacao') : false;
                    const isReserveUseEx = !isReserveTx && (t.is_reserve_use || (t as any).isReserveUseOriginal || t.description?.startsWith('[Reserva]') || (t as any).rawDescription?.startsWith('[Reserva]'));
                    const isIncome = t.type === 'income';
                    
                    const isInvestmentReserveUse = isReserveTx && isUtilizacao && (
                      (t as any).originalCategory === 'Investimentos' || 
                      (t as any).linkedInvestmentId || 
                      t.description?.includes('Investimento:')
                    );

                    const isVendaAtivo = isReserveTx && isRendimento && (
                      (t as any).originalCategory === 'Venda de Ativos' ||
                      t.description?.includes('Venda de Ativo')
                    );

                    const matchedReserveInfo = isReserveUseEx ? (() => {
                      const matchRt = (reserveTransactions || []).find(
                        rt => rt.type === 'utilizacao' && 
                              rt.date === t.date && 
                              Math.abs(Number(rt.amount) - Number((t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount)) < 0.01
                      );
                      if (matchRt) {
                        const res = reserves.find(r => r.id === matchRt.reserve_id);
                        return { reserve: res, rt: matchRt };
                      }
                      return null;
                    })() : null;

                    const catMeta = isReserveTx
                      ? { 
                          icon: PiggyBank, 
                          color: isAporte 
                            ? 'text-pink-500 bg-pink-500/10 border-pink-500/20' 
                            : 'text-blue-500 bg-blue-500/10 border-blue-500/20' 
                        }
                      : getCategoryMeta(t.category, t.type);

                    const SelectedIcon = isReserveTx
                      ? (iconOptions[(t as any).reserveIcon as keyof typeof iconOptions] || PiggyBank)
                      : isReserveUseEx
                        ? (iconOptions[matchedReserveInfo?.reserve?.icon as keyof typeof iconOptions] || PiggyBank)
                        : catMeta.icon;

                    const isExpanded = expandedId === t.id;
                    const fuelCost = isReserveTx ? 0 : calculateFuel(t.start_km, t.end_km);
                    const contributions = isReserveTx ? [] : getTransactionReserveContributions(t);
                    const sumContributions = contributions.reduce((sum, item) => sum + item.amount, 0);
                    
                    const displayAmount = (t as any).rawAmount !== undefined ? (t as any).rawAmount : t.amount;
                    
                    const isPizzaria = !isReserveTx && t.category === 'Pizzaria';
                    const pizzariaBreakdown = isPizzaria ? (() => {
                      const dels = t.deliveries ?? 0;
                      const out = t.out_of_neighborhood ?? 0;
                      const baseDels = settings?.pizzaria_base_deliveries ?? 8;
                      const baseRate = settings?.pizzaria_base_rate ?? 90;
                      const aboveBaseRate = settings?.pizzaria_daily_rate_above_base ?? 50;
                      const delRate = settings?.pizzaria_delivery_rate ?? 5;
                      const outRate = settings?.pizzaria_out_of_neighborhood_rate ?? 4;

                      let diaria = 0;
                      let valorEntregas = 0;
                      let valorForaBairro = out * outRate;

                      if (dels <= baseDels) {
                        diaria = baseRate;
                        valorEntregas = 0;
                      } else {
                        diaria = aboveBaseRate;
                        valorEntregas = dels * delRate;
                      }

                      return {
                        dels,
                        out,
                        baseDels,
                        baseRate,
                        aboveBaseRate,
                        delRate,
                        outRate,
                        diaria,
                        valorEntregas,
                        valorForaBairro,
                        totalCalculado: diaria + valorEntregas + valorForaBairro
                      };
                    })() : null;
                    
                    // Lucro Líquido Real do lançamento
                    const transactionNet = Number((isIncome ? (displayAmount - fuelCost) : -displayAmount).toFixed(2));
                    const pocketRest = Number((isIncome ? (displayAmount - fuelCost - sumContributions) : -displayAmount).toFixed(2));

                    const isHighlighted = highlightId === t.id;

                    return (
                      <div 
                        key={t.id} 
                        id={`transaction-${t.id}`}
                        className={`transition-all duration-300 ${
                          isHighlighted 
                            ? 'ring-2 ring-amber-500/60 dark:ring-amber-500 bg-amber-500/[0.04] dark:bg-amber-500/[0.08] shadow-md rounded-xl my-2 border border-amber-500/20' 
                            : 'border-b border-border/10'
                        }`}
                        style={
                          isReserveTx 
                            ? { borderLeft: `4px solid ${(t as any).reserveColor}` } 
                            : isReserveUseEx 
                              ? { borderLeft: `3px dashed ${matchedReserveInfo?.reserve?.color || '#ef4444'}` } 
                              : {}
                        }
                      >
                        {/* Transaction Bar Row */}
                        <div 
                          onClick={() => {
                            if (selectMode) {
                              toggleSelectId(t.id);
                              return;
                            }
                            setExpandedId(isExpanded ? null : t.id);
                            if (isHighlighted) {
                              searchParams.delete('highlight');
                              setSearchParams(searchParams, { replace: true });
                            }
                          }}
                          className={`p-3 sm:px-4 flex items-center justify-between gap-3 bg-card hover:bg-muted/15 transition-colors cursor-pointer ${
                            isExpanded ? 'bg-muted/10' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3 overflow-hidden">
                            {/* Checkbox for Select Mode */}
                            {selectMode && !isInvestmentManagedTx(t) && (
                              <div className="shrink-0 text-indigo-500">
                                {selectedIds.has(t.id) ? (
                                  <CheckSquare className="w-4.5 h-4.5 text-indigo-500" />
                                ) : (
                                  <Square className="w-4.5 h-4.5 text-muted-foreground/60" />
                                )}
                              </div>
                            )}
                            {/* Colorful responsive category circle */}
                            {isReserveTx ? (
                              <div 
                                className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center text-white"
                                style={{ backgroundColor: (t as any).reserveColor || '#3b82f6' }}
                              >
                                <SelectedIcon className="w-4.5 h-4.5 shrink-0 text-white" />
                              </div>
                            ) : isReserveUseEx ? (
                              <div 
                                className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center text-white"
                                style={{ backgroundColor: matchedReserveInfo?.reserve?.color || '#eab308' }}
                              >
                                <SelectedIcon className="w-4.5 h-4.5 shrink-0 text-white" />
                              </div>
                            ) : (t as any).isInvestmentTx ? (
                              <div className="p-2.5 rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-500 shrink-0">
                                <TrendingUp className="w-4 h-4 shrink-0" />
                              </div>
                            ) : (t as any).isDividendTx ? (
                              <div className={`p-2.5 rounded-xl border shrink-0 ${
                                (t as any).dividendStatus === 'provisioned'
                                  ? 'border-amber-500/20 bg-amber-500/10 text-amber-500'
                                  : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-500'
                              }`}>
                                <Coins className="w-4 h-4 shrink-0" />
                              </div>
                            ) : (
                              <div className={`p-2.5 rounded-xl border ${catMeta.color} shrink-0`}>
                                <SelectedIcon className="w-4 h-4 shrink-0" />
                              </div>
                            )}
                            <div className="overflow-hidden">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-xs sm:text-sm text-foreground truncate">
                                  {isReserveTx 
                                    ? `${(t as any).reserveName}` 
                                    : isReserveUseEx
                                      ? `${matchedReserveInfo?.reserve?.name || 'Reserva Excluída'}`
                                      : (t as any).isInvestmentTx
                                        ? `Investimento: ${(t as any).ticker}`
                                        : (t as any).isDividendTx
                                          ? `${(t as any).dividendStatus === 'provisioned' ? 'A Receber: ' : 'Recebido: '}${(t as any).ticker}`
                                          : t.category
                                  }
                                </span>
                                {isReserveTx && (
                                  <span 
                                    className="text-[9px] font-extrabold border rounded px-1.5 py-0.5 tracking-wider uppercase scale-95 shrink-0"
                                    style={{
                                      borderColor: (t as any).reserveColor + '40',
                                      backgroundColor: (t as any).reserveColor + '15',
                                      color: (t as any).reserveColor,
                                    }}
                                  >
                                    {isAporte ? 'Aporte' : (isVendaAtivo ? 'Venda Ativo' : (isRendimento ? 'Rendimento' : (isInvestmentReserveUse ? 'Compra Ativo' : 'Resgate')))}
                                  </span>
                                )}
                                {(t as any).isInvestmentTx && (
                                  <span className="text-[9px] font-extrabold border border-blue-500/30 bg-blue-500/10 text-blue-500 rounded px-1.5 py-0.5 tracking-wider uppercase scale-95 shrink-0 animate-in fade-in">
                                    {(t as any).investmentTxType === 'buy' ? 'Compra' : 'Venda'}
                                  </span>
                                )}
                                {(t as any).isDividendTx && (
                                  <span className={`text-[9px] font-extrabold border rounded px-1.5 py-0.5 tracking-wider uppercase scale-95 shrink-0 animate-in fade-in ${
                                    (t as any).dividendStatus === 'provisioned'
                                      ? 'border-amber-500/30 bg-amber-500/10 text-amber-500'
                                      : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                                  }`}>
                                    {((t as any).dividendStatus === 'provisioned' ? 'A Receber • ' : 'Recebido • ') + ((t as any).dividendType || 'Provento')}
                                  </span>
                                )}
                                {isReserveUseEx && (
                                  <span 
                                    className="text-[9px] font-extrabold border rounded px-1.5 py-0.5 tracking-wider uppercase scale-95 shrink-0"
                                    style={{
                                      borderColor: (matchedReserveInfo?.reserve?.color || '#eab308') + '40',
                                      backgroundColor: (matchedReserveInfo?.reserve?.color || '#eab308') + '15',
                                      color: matchedReserveInfo?.reserve?.color || '#eab308',
                                    }}
                                  >
                                    Resgate / Uso
                                  </span>
                                )}
                                {t.start_km != null && t.end_km != null && (
                                  <span className="text-[9px] font-bold bg-primary/10 text-primary border border-primary/20 rounded px-1 flex items-center gap-0.5">
                                    <Navigation className="w-2.5 h-2.5" /> {(Number(t.end_km) - Number(t.start_km))} km
                                  </span>
                                )}
                                {t.category === 'Pizzaria' && t.deliveries != null && (
                                  <span className="text-[9px] font-bold bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 rounded px-1">
                                    {t.deliveries} entregas
                                  </span>
                                )}
                                {Boolean(t.ignore_in_charts) && !(t as any).isInvestmentTx && !(t as any).isDividendTx && !(t as any).isTransferToCash && (!isReserveTx || (t as any).reserveTxType === 'utilizacao') && (
                                  <span className="text-[9px] font-bold bg-slate-500/10 text-slate-600 dark:text-slate-300 border border-slate-500/25 rounded px-1 flex items-center gap-0.5">
                                    <EyeOff className="w-2.5 h-2.5" /> Ignorado nos gráficos
                                  </span>
                                )}
                                {(() => {
                                  const rowTime = getEffectiveItemTime(t);
                                  if (!rowTime) return null;
                                  return (
                                    <span className="text-[9px] font-mono font-bold bg-muted/60 text-muted-foreground border border-border/60 rounded px-1.5 py-0.2 flex items-center gap-0.5 shrink-0">
                                      <Clock className="w-2.5 h-2.5" /> {rowTime}
                                    </span>
                                  );
                                })()}
                              </div>
                              <p className="text-[10px] sm:text-xs text-muted-foreground truncate font-medium mt-0.5">
                                {t.description ? t.description.replace(/^\[Reserva\]\s*/, '') : 'Sem descrição cadastrada'}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3 shrink-0">
                            <div className="text-right">
                              <p 
                                className="font-extrabold text-xs sm:text-sm font-mono"
                                style={{
                                  color: isIncome 
                                    ? '#10b981' 
                                    : isReserveUseEx 
                                      ? '#ef4444' : isAporte ? '#f59e0b'
                                      : '#ef4444'
                                }}
                              >
                                {isIncome ? '+' : '-'}{formatCurrency(displayAmount)}
                              </p>
                              {!isReserveTx && isIncome && fuelCost > 0 && (
                                <p className="text-[9px] text-muted-foreground font-semibold">
                                  Livre: {formatCurrency(transactionNet)}
                                </p>
                              )}
                            </div>
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-muted-foreground/60" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-muted-foreground/60" />
                            )}
                          </div>
                        </div>

                        {/* Collapsible Detail Sheet */}
                        {isExpanded && (
                          <div className="px-4 py-4 bg-muted/20 border-t border-border/40 space-y-4">
                            <div className={`grid grid-cols-1 ${isReserveTx || isIncome ? 'md:grid-cols-2' : ''} gap-4`}>
                              {/* Left Columns details */}
                              <div className="bg-card border border-border/60 rounded-xl p-3.5 space-y-3">
                                <div className="flex items-center justify-between border-b border-border/40 pb-2">
                                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                    <FileText className="w-3.5 h-3.5" /> Detalhes Gerais
                                  </span>
                                  {isReserveTx ? (
                                    <span 
                                      className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                                      style={{
                                        backgroundColor: (t as any).reserveColor + '15',
                                        color: (t as any).reserveColor,
                                      }}
                                    >
                                      {isRendimento ? (isVendaAtivo ? 'Venda de Ativo' : 'Rendimento de Reserva') : (isAporte ? 'Aporte Reservado' : (isInvestmentReserveUse ? 'Compra de Ativo' : 'Uso de Reserva'))}
                                    </span>
                                  ) : (
                                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isIncome ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/20 text-rose-500'}`}>
                                      {isIncome ? 'Entrada / Ganho' : 'Saída / Gasto'}
                                    </span>
                                  )}
                                </div>
                                <div className="grid grid-cols-2 gap-3 text-xs">
                                  <div>
                                    <p className="text-[10px] text-muted-foreground font-semibold lowercase tracking-wide">Categoria</p>
                                    <p className="font-bold text-foreground mt-0.5">
                                      {isReserveTx 
                                        ? (isRendimento ? (isVendaAtivo ? `Venda Ativo: ${(t as any).reserveName}` : `Rendimento: ${(t as any).reserveName}`) : isAporte ? `Aporte: ${(t as any).reserveName}` : (isInvestmentReserveUse ? `Compra Ativo: ${(t as any).reserveName}` : `Resgate: ${(t as any).reserveName}`)) 
                                        : t.category
                                      }
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] text-muted-foreground font-semibold lowercase tracking-wide">Data / Hora do lançamento</p>
                                    <p className="font-semibold text-foreground mt-0.5">
                                      {format(parseLocalDate(t.date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                                      {getEffectiveItemTime(t) ? ` às ${getEffectiveItemTime(t)}` : ''}
                                    </p>
                                  </div>
                                  {t.description && (
                                    <div className="col-span-2">
                                      <p className="text-[10px] text-muted-foreground font-semibold lowercase tracking-wide">Descrição / Notas</p>
                                      <p className="font-medium text-foreground mt-0.5 whitespace-pre-wrap leading-relaxed truncate-2-lines">
                                        {t.description || 'Nenhuma nota adicional adicionada.'}
                                      </p>
                                    </div>
                                  )}
                 

                                </div>

                                {/* Pizzaria specification with financial details */}
                                {pizzariaBreakdown && (
                                  <div className="mt-2.5 p-2 bg-indigo-500/[0.015] dark:bg-indigo-500/[0.005] border border-indigo-500/10 rounded-xl space-y-1.5">
                                    <div className="flex items-center justify-between border-b border-indigo-500/5 pb-1">
                                      <div className="flex items-center gap-1">
                                        <Bike className="w-3 h-3 text-indigo-500 shrink-0" />
                                        <span className="text-[9px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Detalhamento Pizzaria</span>
                                      </div>
                                      <span className="text-[8.5px] px-1.5 py-0.2 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-black rounded-full leading-none">
                                        {pizzariaBreakdown.dels + pizzariaBreakdown.out} entregas
                                      </span>
                                    </div>

                                    <div className="space-y-1 text-[9.5px]">
                                      {/* Diária */}
                                      <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground flex items-center gap-1">
                                          <span className="w-1 h-1 rounded-full bg-indigo-400/40 shrink-0" />
                                          Diária Apoio {pizzariaBreakdown.dels <= pizzariaBreakdown.baseDels ? '(Base)' : '(Mínima)'}:
                                        </span>
                                        <span className="font-bold text-foreground font-mono">{formatCurrency(pizzariaBreakdown.diaria)}</span>
                                      </div>

                                      {/* Entregas no Bairro */}
                                      <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground flex items-center gap-1">
                                          <span className="w-1 h-1 rounded-full bg-indigo-400/40 shrink-0" />
                                          Entregas Bairro ({pizzariaBreakdown.dels}x):
                                        </span>
                                        <span className="font-bold text-foreground font-mono">
                                          {pizzariaBreakdown.dels <= pizzariaBreakdown.baseDels 
                                            ? 'Inclusas' 
                                            : `+${formatCurrency(pizzariaBreakdown.valorEntregas)}`
                                          }
                                        </span>
                                      </div>

                                      {/* Entregas Fora do Bairro */}
                                      {pizzariaBreakdown.out > 0 && (
                                        <div className="flex items-center justify-between">
                                          <span className="text-muted-foreground flex items-center gap-1">
                                            <span className="w-1 h-1 rounded-full bg-indigo-500 shrink-0" />
                                            Fora Bairro ({pizzariaBreakdown.out}x):
                                          </span>
                                          <span className="font-bold text-indigo-500 font-mono">
                                            +{formatCurrency(pizzariaBreakdown.valorForaBairro)}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Right column details / KM metrics or Reserve Origin info */}
                              {(isReserveTx || isIncome) && (
                                <div className="bg-card border border-border/60 rounded-xl p-3.5 space-y-3">
                                  <div className="flex items-center justify-between border-b border-border/40 pb-2">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                      {isReserveTx ? <PiggyBank className="w-3.5 h-3.5" /> : <Navigation className="w-3.5 h-3.5" />}
                                      {isReserveTx ? 'Informações da Reserva' : 'Métricas e Performance'}
                                    </h4>
                                    {isReserveTx ? (
                                      <span className="text-[10px] font-bold px-1.5 bg-indigo-500/10 text-indigo-500 rounded">
                                        Cofrinho Integrado
                                      </span>
                                    ) : (
                                      t.start_km != null && t.end_km != null && (
                                        <span className="text-[10px] font-bold px-1.5 bg-blue-500/10 text-blue-500 rounded">
                                          KM Rastreado
                                        </span>
                                      )
                                    )}
                                  </div>

                                  {isReserveTx ? (
                                    <div className="flex items-center gap-3 pt-1">
                                      <div 
                                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm font-bold"
                                        style={{ backgroundColor: (t as any).reserveColor }}
                                      >
                                        <SelectedIcon className="w-5 h-5" />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <p className="font-bold text-foreground text-sm truncate">{(t as any).reserveName}</p>
                                        <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                                          {isAporte 
                                            ? 'Aporte / Adição de Saldo' 
                                            : isRendimento 
                                              ? (isVendaAtivo ? 'Venda de Ativo' : 'Rendimento / Juros')
                                              : (isInvestmentReserveUse ? 'Compra de Ativo' : `Gasto: ${(t as any).reserveCategory || 'Resgate'}`)}
                                        </p>
                                      </div>
                                    </div>
                                  ) : (
                                    t.start_km != null && t.end_km != null ? (
                                      (() => {
                                        const distance = Number(t.end_km) - Number(t.start_km);
                                        const fuelUsed = settings?.vehicle_km_per_liter ? (distance / settings.vehicle_km_per_liter) : 0;
                                        const earnPerKm = distance > 0 ? (t.amount / distance) : 0;

                                        return (
                                          <div className="space-y-2 text-xs">
                                            <div className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                                              <span className="text-muted-foreground font-medium">Odômetro</span>
                                              <span className="font-bold">{t.start_km} → {t.end_km} <span className="text-muted-foreground text-[10px]">({distance} km)</span></span>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                              <div className="flex items-center justify-between p-2 rounded-lg border border-border/50 bg-card">
                                                <span className="text-[11px] text-muted-foreground flex items-center gap-1.5"><Fuel className="w-3.5 h-3.5 text-rose-500" /> Custo Combust.</span>
                                                <span className="font-bold text-rose-500">{formatCurrency(fuelCost)} <span className="text-muted-foreground text-[10px] font-medium">({fuelUsed.toFixed(1)}L)</span></span>
                                              </div>
                                              <div className="flex items-center justify-between p-2 rounded-lg border border-border/50 bg-card">
                                                <span className="text-[11px] text-muted-foreground flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-emerald-500" /> Ganho por KM</span>
                                                <span className="font-bold text-emerald-500">{formatCurrency(earnPerKm)}</span>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })()
                                    ) : (
                                      <div className="flex items-center justify-center py-6 text-center">
                                        <p className="text-xs text-muted-foreground leading-relaxed max-w-[200px]">
                                          Não foram registrados KM inicial/final neste lançamento. Ative na edição para obter dados de métricas e gastos.
                                        </p>
                                      </div>
                                    )
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Guarded values & Reserves Detailed Contribution Block */}
                            {!isReserveTx && contributions.length > 0 && (
                              <CollapsibleContributionsBlock 
                                contributions={contributions} 
                                formatCurrency={formatCurrency} 
                              />
                            )}

                            {/* Final launch balance pipeline breakdown */}
                            {!isReserveTx && isIncome && (
                              <CollapsibleCashFlowBlock
                                displayAmount={displayAmount}
                                fuelCost={fuelCost}
                                transactionNet={transactionNet}
                                pocketRest={pocketRest}
                                sumContributions={sumContributions}
                                pizzariaBreakdown={pizzariaBreakdown}
                                formatCurrency={formatCurrency}
                              />
                            )}

                            {/* Action Operations menu */}
                            <div className="flex items-center justify-between border-t border-border/40 pt-3">
                              <span className="text-[10px] text-muted-foreground font-medium">
                                ID do Lançamento: <span className="font-mono">{t.id.slice(0, 8)}...</span>
                              </span>
                              <div className="flex items-center gap-2">
                                {!((t as any).isInvestmentTx || (t as any).isDividendTx || (t as any).isSaleSettlement) ? (
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={() => openEdit(t)} 
                                    className="h-8 border-border bg-card text-foreground font-semibold px-3 text-xs flex items-center gap-1.5 hover:bg-muted/10"
                                  >
                                    <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
                                    Editar
                                  </Button>
                                ) : (
                                  <span className="text-[9.5px] text-muted-foreground/80 font-medium italic select-none">
                                    Gerenciável em Investimentos
                                  </span>
                                )}
                                {!((t as any).isInvestmentTx || (t as any).isDividendTx || (t as any).isSaleSettlement) && (
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    onClick={() => {
                                      const deleteType = isReserveTx 
                                        ? 'reserve_transaction' 
                                        : 'transaction';
                                      askDelete(t.id, deleteType);
                                    }} 
                                    className="h-8 text-rose-500 font-bold px-3 text-xs flex items-center gap-1.5 hover:bg-rose-500/10 hover:text-rose-600 border border-transparent hover:border-rose-200"
                                  >
                                    <Trash className="w-3.5 h-3.5" />
                                    Excluir
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>}
              </Card>
            );
          })}

          {groupedTransactions.length > visibleGroupsCount && (
            <div className="flex flex-col items-center justify-center pt-2 pb-6 space-y-2">
              <Button
                variant="outline"
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider gap-2 hover:bg-indigo-500/5 hover:text-indigo-500 border border-border/80 shadow-xs transition-all duration-200"
                onClick={() => setVisibleGroupsCount(prev => prev + 10)}
              >
                <ChevronDown className="w-4 h-4 text-indigo-500 animate-bounce duration-1000" />
                Carregar Mais Dias ({groupedTransactions.length - visibleGroupsCount} restantes)
              </Button>
              <p className="text-[9.5px] text-muted-foreground font-semibold">
                Exibindo {visibleGroupsCount} de {groupedTransactions.length} dias ativos
              </p>
            </div>
          )}
        </div>
      )}

      {/* Edit Sheet */}
      <Sheet open={!!editItem} onOpenChange={(open) => !open && setEditItem(null)}>
        <SheetContent side="bottom" className="w-full max-w-full overflow-x-hidden max-h-[85dvh] rounded-t-3xl px-4 sm:max-w-md sm:mx-auto overflow-y-auto pb-8">
          <SheetHeader className="mb-4 mt-2">
            <SheetTitle>{editIsReserve ? 'Editar Movimentação de Reserva' : 'Editar Lançamento'}</SheetTitle>
            <SheetDescription className="text-xs">
              {editIsReserve ? 'Altere as informações desta movimentação específica.' : 'Altere os dados do seu lançamento abaixo.'}
            </SheetDescription>
          </SheetHeader>

          {editIsReserve ? (
            <form onSubmit={handleEditSubmit} className="space-y-3">
              {/* Type toggle */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase">Tipo de Registro</label>
                <div className="grid grid-cols-3 gap-2 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => { setEditReserveTxType('aporte'); setEditReserveCategory(''); }}
                    className={`py-2 text-xs font-semibold rounded-md transition-all ${
                      editReserveTxType === 'aporte' 
                        ? 'bg-white dark:bg-zinc-950 shadow text-emerald-600 font-extrabold' 
                        : 'text-muted-foreground'
                    }`}
                  >
                    Aporte (Entrada)
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditReserveTxType('utilizacao')}
                    className={`py-2 text-xs font-semibold rounded-md transition-all ${
                      editReserveTxType === 'utilizacao' 
                        ? 'bg-white dark:bg-zinc-950 shadow text-rose-500 font-extrabold' 
                        : 'text-muted-foreground'
                    }`}
                  >
                    Resgate (Saída)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setEditReserveTxType('rendimento'); setEditReserveCategory(''); }}
                    className={`py-2 text-xs font-semibold rounded-md transition-all ${
                      editReserveTxType === 'rendimento' 
                        ? 'bg-white dark:bg-zinc-950 shadow text-indigo-500 font-extrabold' 
                        : 'text-muted-foreground'
                    }`}
                  >
                    Rendimento
                  </button>
                </div>
              </div>

              {/* Reserve Selector (for Aporte / Rendimento only; Retirada uses Forma de Pagamento below like normal expenses) */}
              {editReserveTxType !== 'utilizacao' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Reserva Destino/Origem
                  </label>
                  <Select
                    value={editReserveId}
                    onValueChange={(val) => {
                      setEditReserveId(val);
                      const chosenRes = (reserves || []).find(r => r.id === val);
                      if (chosenRes && chosenRes.require_category_on_use === false) {
                        setEditReserveCategory(chosenRes.default_use_category || chosenRes.name);
                      }
                    }}
                  >
                    <SelectTrigger className="h-9 rounded-lg bg-card border-border text-xs font-bold">
                      <SelectValue placeholder="Selecione a reserva...">
                        {val => {
                          const found = (reserves || []).find(r => r.id === val);
                          return found ? `${found.name} (Saldo: ${formatCurrency(found.saldo_atual || 0)})` : 'Selecione a reserva...';
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {(reserves || []).filter(r => r.status !== 'inactive' || r.id === editReserveId).map(r => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name} • Saldo: {formatCurrency(r.saldo_atual || 0)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {!editReserveId && <p className="text-[10px] text-rose-500 font-semibold px-1">Por favor, selecione uma reserva para continuar.</p>}
                </div>
              )}

              {editReserveTxType === 'utilizacao' && editGroupSiblings.length > 1 && (
                <div className="p-3 rounded-xl border border-indigo-500/30 bg-indigo-500/[0.06] space-y-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 block">
                    Escopo da Edição ({editGroupSiblings.length} lançamentos no grupo)
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-muted/60 border border-border/50">
                    <button
                      type="button"
                      onClick={() => setEditApplyScope('single')}
                      className={`py-1.5 px-1.5 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                        editApplyScope === 'single'
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Só este
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditApplyScope('future')}
                      className={`py-1.5 px-1.5 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                        editApplyScope === 'future'
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Este e próximos
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditApplyScope('all')}
                      className={`py-1.5 px-1.5 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                        editApplyScope === 'all'
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Todos ({editGroupSiblings.length})
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                {/* Amount */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Valor (R$)</label>
                  <CurrencyInput
                    placeholder="0,00"
                    value={editAmount}
                    onChange={setEditAmount}
                    className="rounded-lg border-border"
                    required
                  />
                </div>

                {/* Date & Time */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {editReserveTxType === 'utilizacao' && !editCustomSecondaryDate
                      ? (editPaymentStatus === 'pending' ? 'Data / Vencimento' : 'Data / Pagamento')
                      : 'Data'}
                  </label>
                  <Input
                    type="date"
                    value={editDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditDate(val);
                      if (!editCustomSecondaryDate) {
                        setEditPaymentDate(val);
                        setEditDueDate(val);
                      }
                    }}
                    className="rounded-lg border-border"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3 text-primary" /> Hora (HH:mm)
                  </label>
                  <button
                    type="button"
                    onClick={() => setEditTime(getCurrentLocalTimeStr())}
                    className="text-[10px] font-extrabold text-primary hover:underline cursor-pointer"
                  >
                    Agora
                  </button>
                </div>
                <Input
                  type="time"
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  className="rounded-lg border-border font-mono"
                />
              </div>

              {/* Vehicle Selection for Reserve Utilization - Right below Valor */}
              {editReserveTxType === 'utilizacao' && vehicles && vehicles.length > 0 && (() => {
                const effCategory = editReserveCategory || selectedReserve?.default_use_category || selectedReserve?.name || '';
                const isVehRelated = isVehicleRelatedCategory(effCategory, 'reserva', 'expense', settings) ||
                  (selectedReserve?.name ? isVehicleRelatedCategory(selectedReserve.name, 'reserva', 'expense', settings) : false) ||
                  (selectedReserve?.default_use_category ? isVehicleRelatedCategory(selectedReserve.default_use_category, 'reserva', 'expense', settings) : false);
                return isVehRelated;
              })() && (
                <div className="space-y-1.5 pt-0.5 animate-fade-in">
                  <VehicleSelect
                    value={editVehicleId === '__none__' ? '' : editVehicleId}
                    onChange={(val) => {
                      setEditVehicleId(val === '' ? '__none__' : val);
                    }}
                    label="Veículo / Moto Vinculada"
                    showAddOption={true}
                  />
                </div>
              )}

              {/* Category (only for utilization) */}
              {editReserveTxType === 'utilizacao' && (!selectedReserve || selectedReserve.require_category_on_use !== false) && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Categoria do Gasto (Opcional)</label>
                  <Select value={editReserveCategory || 'none'} onValueChange={(val) => setEditReserveCategory(val === 'none' ? '' : val)}>
                    <SelectTrigger className="border-border rounded-lg">
                      <SelectValue placeholder="Sem categoria específica" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhuma</SelectItem>
                      {expenseCategories.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {editReserveTxType === 'utilizacao' && selectedReserve && selectedReserve.require_category_on_use === false && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Categoria (Padrão Obrigatória)</label>
                  <Input value={selectedReserve.default_use_category || selectedReserve.name} disabled className="rounded-lg bg-muted text-muted-foreground font-semibold" />
                </div>
              )}

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Descrição (Opcional)</label>
                <Input
                  type="text"
                  placeholder="Ex: Reforma da caixa de marcha, Aporte extra..."
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="rounded-lg border-border"
                />
              </div>

              {/* Payment Status & Due Date Section for Reserve Utilização */}
              {editReserveTxType === 'utilizacao' && (
                <div className="space-y-3 pt-2 border-t border-border/60">
                  <div className="p-3 bg-muted/20 border border-border/80 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90 flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-primary" /> Status do Pagamento
                      </label>
                      <span className="text-[10px] text-muted-foreground">
                        {editUseReserve
                          ? (editPaymentStatus === 'paid' ? 'Abatido da reserva' : 'Pendente na reserva')
                          : (editPaymentStatus === 'paid' ? 'Liquidado no caixa' : 'Pendente de quitação')}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setEditPaymentStatus('paid')}
                        className={`py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          editPaymentStatus === 'paid'
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 shadow-xs'
                            : 'bg-card border-border text-muted-foreground hover:bg-muted/40'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Efetivado / Pago
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditPaymentStatus('pending')}
                        className={`py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          editPaymentStatus === 'pending'
                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400 shadow-xs'
                            : 'bg-card border-border text-muted-foreground hover:bg-muted/40'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" /> Pendente ⏳
                      </button>
                    </div>

                    {!editCustomSecondaryDate ? (
                      <div className="space-y-1.5 animate-in fade-in duration-150">
                        <div className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${
                          editPaymentStatus === 'pending'
                            ? 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300'
                            : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                        }`}>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            <span className="font-semibold">
                              {editPaymentStatus === 'pending' ? 'Vencimento em:' : 'Pago na data:'}{' '}
                              <strong className="font-black">
                                {editDate ? format(parseLocalDate(editDate), 'dd/MM/yyyy') : 'Hoje'}
                              </strong>
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (editPaymentStatus === 'pending') setEditDueDate(editDate || getTodayLocalDateStr());
                              else setEditPaymentDate(editDate || getTodayLocalDateStr());
                              setEditCustomSecondaryDate(true);
                            }}
                            className="text-[11px] font-extrabold underline underline-offset-2 hover:opacity-80 cursor-pointer shrink-0"
                          >
                            {editPaymentStatus === 'pending' ? 'Vencimento diferente?' : 'Outra data?'}
                          </button>
                        </div>
                        {editPaymentStatus === 'pending' && (
                          <p className="text-[9.5px] text-amber-600/90 dark:text-amber-400/90 leading-tight px-0.5">
                            Resgates pendentes aparecem na seção <strong>"A Pagar / Pendentes"</strong> até a quitação.
                          </p>
                        )}
                      </div>
                    ) : editPaymentStatus === 'pending' ? (
                      <div className="space-y-1.5 animate-in fade-in duration-150">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                            Data de Vencimento
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setEditCustomSecondaryDate(false);
                              setEditDueDate(editDate);
                              setEditPaymentDate(editDate);
                            }}
                            className="text-[10px] font-extrabold text-primary hover:underline cursor-pointer"
                          >
                            Unificar com Data ({editDate ? format(parseLocalDate(editDate), 'dd/MM/yyyy') : 'hoje'})
                          </button>
                        </div>
                        <Input
                          type="date"
                          value={editDueDate || editDate}
                          onChange={(e) => setEditDueDate(e.target.value)}
                          className="h-9 rounded-lg border-amber-500/30 bg-card text-xs font-semibold focus:ring-amber-500"
                          required
                        />
                        <p className="text-[9.5px] text-amber-600/90 dark:text-amber-400/90 leading-tight">
                          Resgates pendentes aparecem na seção <strong>"A Pagar / Pendentes"</strong> até a quitação.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1.5 animate-in fade-in duration-150">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            Data Efetiva de Pagamento
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setEditCustomSecondaryDate(false);
                              setEditPaymentDate(editDate);
                              setEditDueDate(editDate);
                            }}
                            className="text-[10px] font-extrabold text-primary hover:underline cursor-pointer"
                          >
                            Unificar com Data ({editDate ? format(parseLocalDate(editDate), 'dd/MM/yyyy') : 'hoje'})
                          </button>
                        </div>
                        <Input
                          type="date"
                          value={editPaymentDate || editDate}
                          onChange={(e) => setEditPaymentDate(e.target.value)}
                          className="h-9 rounded-lg border-emerald-500/30 bg-card text-xs font-semibold focus:ring-emerald-500"
                          required
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Card & Payment Source Switcher inside Reserve Utilização Edit Modal */}
              {editReserveTxType === 'utilizacao' && (cards.length > 0 || activeReservesList.length > 0) && (
                <div className="space-y-2.5 pt-2 border-t border-border/60">
                  {cards.length > 0 && (() => {
                    const selectedEditCardObj = editCardId !== '__none__' ? cards.find(c => c.id === editCardId) || null : null;
                    const baseRefDate = (editCustomSecondaryDate && editDueDate ? editDueDate : editDate) || editOriginalDate || getTodayLocalDateStr();
                    const cycleDue = selectedEditCardObj
                      ? computeCardStatementDueDate(editOriginalDate || baseRefDate, selectedEditCardObj.closingDay, selectedEditCardObj.dueDay, 1).statementDueDate
                      : null;
                    const nextCycleDue = cycleDue ? calculateNextOccurrence(cycleDue, 'monthly', 1) : null;
                    return (
                      <div className="p-3 rounded-xl border border-indigo-500/25 bg-indigo-500/[0.05] space-y-2">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5" />
                          Vincular à Fatura do Cartão
                        </label>
                        <Select
                          value={editCardId}
                          onValueChange={newCardId => {
                            const prevCardId = editCardId;
                            setEditCardId(newCardId);
                            if (newCardId !== '__none__' && prevCardId === '__none__') {
                              const cObj = cards.find(c => c.id === newCardId);
                              if (cObj) {
                                const { statementDueDate } = computeCardStatementDueDate(
                                  editOriginalDate || editDate || getTodayLocalDateStr(),
                                  cObj.closingDay,
                                  cObj.dueDay,
                                  1
                                );
                                setEditDate(statementDueDate);
                                setEditDueDate(statementDueDate);
                                setEditPaymentDate(statementDueDate);
                              }
                            } else if (newCardId === '__none__' && editOriginalDate) {
                              setEditDate(editOriginalDate);
                              setEditDueDate(editOriginalDate);
                            }
                          }}
                        >
                          <SelectTrigger className="h-9 rounded-lg bg-card border-border text-xs font-bold">
                            <SelectValue placeholder="Nenhum (Conta avulsa)">
                              {val => {
                                if (!val || val === '__none__') return 'Nenhum (Fora de cartão)';
                                const c = cards.find(item => item.id === val);
                                return c ? `${c.name} (Vence dia ${c.dueDay})` : 'Nenhum';
                              }}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">Nenhum (Fora de cartão)</SelectItem>
                            {cards.map(c => (
                              <SelectItem key={c.id} value={c.id}>
                                {c.name} (Fecha {c.closingDay} • Vence {c.dueDay})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {selectedEditCardObj && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {cycleDue && (
                              <button
                                type="button"
                                onClick={() => { setEditDate(cycleDue); setEditDueDate(cycleDue); setEditPaymentDate(cycleDue); }}
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${editDate === cycleDue ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300' : 'border-border/60 bg-card text-muted-foreground'}`}
                              >
                                Fatura do ciclo ({format(parseLocalDate(cycleDue), 'dd/MM')})
                              </button>
                            )}
                            {nextCycleDue && (
                              <button
                                type="button"
                                onClick={() => { setEditDate(nextCycleDue); setEditDueDate(nextCycleDue); setEditPaymentDate(nextCycleDue); }}
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${editDate === nextCycleDue ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300' : 'border-border/60 bg-card text-muted-foreground'}`}
                              >
                                Próx. fatura ({format(parseLocalDate(nextCycleDue), 'dd/MM')})
                              </button>
                            )}
                            {editOriginalDate && editOriginalDate !== cycleDue && (
                              <button
                                type="button"
                                onClick={() => { setEditDate(editOriginalDate); setEditDueDate(editOriginalDate); setEditPaymentDate(editOriginalDate); }}
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${editDate === editOriginalDate ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300' : 'border-border/60 bg-card text-muted-foreground'}`}
                              >
                                Original ({format(parseLocalDate(editOriginalDate), 'dd/MM')})
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {((reserves || []).filter(r => r.status !== 'inactive' || r.id === editReserveId)).length > 0 && (
                    <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                          <PiggyBank className="w-3.5 h-3.5 text-amber-500" />
                          Forma de Pagamento
                        </span>
                        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-muted/60 border border-border/50">
                          <button
                            type="button"
                            onClick={() => setEditUseReserve(false)}
                            className={`px-2.5 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                              !editUseReserve ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            Caixa Livre
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditUseReserve(true)}
                            className={`px-2.5 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                              editUseReserve ? 'bg-amber-500 text-zinc-950 shadow-xs' : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            Usar Reserva
                          </button>
                        </div>
                      </div>
                      {editUseReserve && (
                        <Select
                          value={editReserveId}
                          onValueChange={(val) => {
                            setEditReserveId(val);
                            const chosenRes = (reserves || []).find(r => r.id === val);
                            if (chosenRes && chosenRes.require_category_on_use === false) {
                              setEditReserveCategory(chosenRes.default_use_category || chosenRes.name);
                            }
                          }}
                        >
                          <SelectTrigger className="h-9 rounded-lg bg-card border-border text-xs font-bold">
                            <SelectValue placeholder="Selecione a reserva...">
                              {val => {
                                const found = (reserves || []).find(r => r.id === val);
                                return found ? `${found.name} (Saldo: ${formatCurrency(found.saldo_atual || 0)})` : 'Selecione a reserva...';
                              }}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {(reserves || []).filter(r => r.status !== 'inactive' || r.id === editReserveId).map(r => (
                              <SelectItem key={r.id} value={r.id}>
                                {r.name} • Saldo: {formatCurrency(r.saldo_atual || 0)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Recurrence & Installments Section for Reserve Utilização */}
              {editReserveTxType === 'utilizacao' && (
                <div className="p-3.5 bg-primary/[0.03] border border-primary/20 rounded-xl space-y-3.5">
                  <div 
                    className="flex items-center justify-between cursor-pointer select-none"
                    onClick={() => setEditIsRecurring(!editIsRecurring)}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg transition-colors ${editIsRecurring ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                        <RefreshCw className={`w-3.5 h-3.5 ${editIsRecurring ? 'animate-spin-slow' : ''}`} />
                      </div>
                      <div>
                        <h4 className="text-xs font-extrabold text-foreground leading-tight">
                          {editItem?.is_recurring ? 'Configurações de Recorrência' : 'Tornar Resgate Recorrente / Parcelado'}
                        </h4>
                        <p className="text-[9.5px] text-muted-foreground leading-tight">
                          {editItem?.is_recurring
                            ? isAutoRenewRecurring(editItem)
                              ? 'Conta recorrente automática (renova ao quitar)'
                              : `Parcela atual: ${editItem.installment_number || 1} de ${editItem.installment_total || editItem.recurrence_installments || '?'}`
                            : 'Gera nova conta automática ao pagar ou parcelas fixas'}
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={editIsRecurring}
                      onChange={(e) => setEditIsRecurring(e.target.checked)}
                      className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                    />
                  </div>

                  {editIsRecurring && (
                    <div className="space-y-3.5 pt-2 border-t border-primary/10 animate-in fade-in duration-200">
                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted/50 border border-border/50">
                        <button
                          type="button"
                          onClick={() => setEditRecurrenceMode('auto')}
                          className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                            editRecurrenceMode === 'auto'
                              ? 'bg-primary text-primary-foreground shadow-xs'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          🔄 Auto-renovável
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditRecurrenceMode('fixed')}
                          className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                            editRecurrenceMode === 'fixed'
                              ? 'bg-primary text-primary-foreground shadow-xs'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          📑 Parcelas fixas (Nx)
                        </button>
                      </div>

                      <div className={`grid grid-cols-1 ${editRecurrenceMode === 'fixed' ? 'sm:grid-cols-2' : ''} gap-3`}>
                        <div className="space-y-1">
                          <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                            Frequência
                          </label>
                          <Select
                            value={editRecurrenceFrequency}
                            onValueChange={(val: RecurrenceFrequency) => setEditRecurrenceFrequency(val)}
                          >
                            <SelectTrigger className="h-9 rounded-xl border-border bg-card text-xs font-semibold">
                              <SelectValue placeholder="Selecione a frequência" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="daily">Diário</SelectItem>
                              <SelectItem value="weekly">Semanal</SelectItem>
                              <SelectItem value="biweekly">Quinzenal (14 dias)</SelectItem>
                              <SelectItem value="monthly">Mensal</SelectItem>
                              <SelectItem value="bimonthly">Bimestral (2 meses)</SelectItem>
                              <SelectItem value="quarterly">Trimestral (3 meses)</SelectItem>
                              <SelectItem value="semiannual">Semestral (6 meses)</SelectItem>
                              <SelectItem value="yearly">Anual</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {editRecurrenceMode === 'fixed' && (
                          <div className="space-y-1">
                            <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                              Qtd. Parcelas / Repetições
                            </label>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditRecurrenceInstallments(String(Math.max(2, (Number(editRecurrenceInstallments) || 12) - 1)))}
                                className="h-9 w-9 shrink-0 rounded-lg bg-card border border-border flex items-center justify-center font-black text-sm hover:bg-muted cursor-pointer"
                              >
                                -
                              </button>
                              <Input
                                type="number"
                                min="2"
                                max="60"
                                value={editRecurrenceInstallments}
                                onChange={(e) => setEditRecurrenceInstallments(e.target.value)}
                                className="h-9 rounded-lg font-black text-center border-border bg-card text-xs"
                                placeholder="12"
                              />
                              <button
                                type="button"
                                onClick={() => setEditRecurrenceInstallments(String(Math.min(60, (Number(editRecurrenceInstallments) || 12) + 1)))}
                                className="h-9 w-9 shrink-0 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-black text-sm hover:bg-primary/90 cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {editRecurrenceMode === 'auto' ? (
                        <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold leading-snug bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-2.5">
                          Ao marcar como paga, a próxima conta será gerada automaticamente para{' '}
                          <strong>
                            {format(
                              parseLocalDate(
                                calculateNextOccurrence(((editCustomSecondaryDate && editDueDate ? editDueDate : editDate) || getTodayLocalDateStr()), editRecurrenceFrequency, 1)
                              ),
                              'dd/MM/yyyy'
                            )}
                          </strong>
                          .
                        </p>
                      ) : (
                        <>
                          {/* Quick Presets */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[9px] font-bold text-muted-foreground mr-1">Atalhos:</span>
                            {['2', '3', '6', '12', '24', '36'].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setEditRecurrenceInstallments(preset)}
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer border ${
                                  editRecurrenceInstallments === preset
                                    ? 'bg-primary text-primary-foreground border-primary'
                                    : 'bg-card text-muted-foreground border-border hover:bg-muted'
                                }`}
                              >
                                {preset}x
                              </button>
                            ))}
                          </div>

                          {editGroupSiblings.length <= 1 && (
                            <div className="space-y-2">
                              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted/50 border border-border/50">
                                <button
                                  type="button"
                                  onClick={() => setEditRecurrenceAmountMode('installment')}
                                  className={`py-1 px-2 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                                    editRecurrenceAmountMode === 'installment'
                                      ? 'bg-card text-foreground shadow-xs'
                                      : 'text-muted-foreground hover:text-foreground'
                                  }`}
                                >
                                  Valor é da Parcela
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditRecurrenceAmountMode('total')}
                                  className={`py-1 px-2 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                                    editRecurrenceAmountMode === 'total'
                                      ? 'bg-card text-foreground shadow-xs'
                                      : 'text-muted-foreground hover:text-foreground'
                                  }`}
                                >
                                  Dividir Total em {Math.max(2, Number(editRecurrenceInstallments) || 12)}x
                                </button>
                              </div>

                              {Number(editAmount) > 0 && (() => {
                                const nInst = Math.max(2, Math.min(60, Number(editRecurrenceInstallments) || 12));
                                const rawVal = Number(editAmount) || 0;
                                const perInst = editRecurrenceAmountMode === 'total'
                                  ? Math.floor((rawVal / nInst) * 100) / 100
                                  : rawVal;
                                const totalAmt = editRecurrenceAmountMode === 'total'
                                  ? rawVal
                                  : Math.round(rawVal * nInst * 100) / 100;
                                return (
                                  <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold bg-indigo-500/10 border border-indigo-500/20 rounded-lg px-2.5 py-1.5">
                                    Gera <strong>{nInst}x</strong> de <strong className="font-mono">{formatCurrency(perInst)}</strong> (Total: <strong className="font-mono">{formatCurrency(totalAmt)}</strong>)
                                  </p>
                                );
                              })()}

                              <label className="flex items-start gap-2 p-2.5 bg-primary/5 rounded-lg border border-primary/15 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={editGenerateFuture}
                                  onChange={(e) => setEditGenerateFuture(e.target.checked)}
                                  className="h-4 w-4 mt-0.5 rounded border-border text-primary focus:ring-primary cursor-pointer"
                                />
                                <div className="space-y-0.5">
                                  <span className="text-xs font-bold text-foreground">
                                    Gerar as próximas parcelas automaticamente no extrato
                                  </span>
                                  <p className="text-[9.5px] text-muted-foreground leading-snug">
                                    Cria as {(Number(editRecurrenceInstallments) || 12) - 1} parcelas futuras com status "Pendente" e vencimentos programados por {getFrequencyLabel(editRecurrenceFrequency)}.
                                  </p>
                                </div>
                              </label>
                            </div>
                          )}

                          {editGroupSiblings.length > 1 && (
                            <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-2">
                              Escopo selecionado no topo: <strong>{editApplyScope === 'all' ? `Todas as ${editGroupSiblings.length} parcelas` : editApplyScope === 'future' ? 'Esta e as próximas' : 'Somente esta parcela'}</strong>.
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {editReserveTxType === 'utilizacao' && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-border/70 bg-muted/20 hover:bg-muted/35 transition-colors cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={editIgnoreInCharts}
                    onChange={(e) => setEditIgnoreInCharts(e.target.checked)}
                    className="h-4 w-4 mt-0.5 rounded border-border text-primary focus:ring-primary cursor-pointer accent-primary"
                  />
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />
                      Ignorar nos gráficos e médias
                    </span>
                    <p className="text-[10px] text-muted-foreground leading-snug">
                      Mantém o lançamento no seu balanço e extrato, mas desconsidera dos gráficos, recordes e indicadores.
                    </p>
                  </div>
                </label>
              )}

              <Button type="submit" className="w-full h-12 mt-4 font-bold rounded-xl" disabled={saving}>
                {saving ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                {saving ? 'Guardando alterações...' : 'Salvar Alterações'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleEditSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2 p-1 bg-muted/40 border border-border/50 rounded-xl">
                <button
                  type="button"
                  onClick={() => { setEditType('income'); setEditCategory(''); }}
                  className={`py-2 text-xs uppercase tracking-wider font-extrabold rounded-lg transition-all ${
                    editType === 'income' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shadow-sm' : 'text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  Ganho
                </button>
                <button
                  type="button"
                  onClick={() => { setEditType('expense'); setEditCategory(''); }}
                  className={`py-2 text-xs uppercase tracking-wider font-extrabold rounded-lg transition-all ${
                    editType === 'expense' ? 'bg-rose-500/10 border border-rose-500/20 text-rose-500 shadow-sm' : 'text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  Despesa
                </button>
              </div>

              {editGroupSiblings.length > 1 && (
                <div className="p-3 rounded-xl border border-indigo-500/30 bg-indigo-500/[0.06] space-y-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 block">
                    Escopo da Edição ({editGroupSiblings.length} lançamentos no grupo)
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-muted/60 border border-border/50">
                    <button
                      type="button"
                      onClick={() => setEditApplyScope('single')}
                      className={`py-1.5 px-1.5 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                        editApplyScope === 'single'
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Só este
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditApplyScope('future')}
                      className={`py-1.5 px-1.5 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                        editApplyScope === 'future'
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Este e próximos
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditApplyScope('all')}
                      className={`py-1.5 px-1.5 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                        editApplyScope === 'all'
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Todos ({editGroupSiblings.length})
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1 relative">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">Valor (R$)</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground/75 font-bold text-sm">
                      R$
                    </div>
                    <CurrencyInput
                      placeholder="0,00"
                      value={editAmount}
                      onChange={setEditAmount}
                      className="pl-9 h-10 rounded-xl font-bold border-border"
                      disabled={editCategory === 'Pizzaria'}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                    {editType === 'expense' && !editCustomSecondaryDate
                      ? (editPaymentStatus === 'pending' ? 'Data / Vencimento' : 'Data / Pagamento')
                      : 'Data'}
                  </label>
                  <Input
                    type="date"
                    value={editDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditDate(val);
                      if (!editCustomSecondaryDate) {
                        setEditPaymentDate(val);
                        setEditDueDate(val);
                      }
                    }}
                    className="h-10 rounded-xl border-border font-semibold focus:ring-1 focus:ring-primary focus-visible:ring-primary"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-primary" /> Hora (HH:mm)
                  </label>
                  <button
                    type="button"
                    onClick={() => setEditTime(getCurrentLocalTimeStr())}
                    className="text-[10px] font-extrabold text-primary hover:underline cursor-pointer"
                  >
                    Agora
                  </button>
                </div>
                <Input
                  type="time"
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  className="h-10 rounded-xl border-border font-mono font-semibold focus:ring-1 focus:ring-primary focus-visible:ring-primary"
                />
              </div>

              {/* Vehicle Selection in Edit Form - Placed right below Valor */}
              {vehicles && vehicles.length > 0 && (isEditCategoryVehicleRelated || (editVehicleId && editVehicleId !== '__none__')) && (
                <div className="space-y-1 pt-1 animate-fade-in">
                  <VehicleSelect
                    value={editVehicleId === '__none__' ? '' : editVehicleId}
                    onChange={(val) => {
                      setEditVehicleId(val === '' ? '__none__' : val);
                    }}
                    label="Veículo / Moto Vinculada"
                    showAddOption={true}
                    className="mt-0"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">Categoria</label>
                <Select value={editCategory} onValueChange={setEditCategory} required>
                  <SelectTrigger className="h-10 rounded-xl border-border font-semibold">
                    <SelectValue placeholder="Selecione uma categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {(editType === 'income' ? incomeCategories : expenseCategories).map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {editCategory === 'Pizzaria' && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">Qtd. Entregas</label>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => setEditDeliveries(String(Math.max(0, (Number(editDeliveries) || 0) - 1)))} className="h-10 w-10 shrink-0 rounded-lg bg-background text-foreground flex items-center justify-center border border-border shadow-sm hover:bg-muted transition-colors font-black text-xl cursor-pointer">
                        -
                      </button>
                      <Input
                        type="number"
                        placeholder="0"
                        className="h-10 rounded-lg font-black text-base text-center border-border shadow-sm px-1 min-w-0 w-full"
                        value={editDeliveries}
                        onChange={(e) => setEditDeliveries(e.target.value)}
                        required
                      />
                      <button type="button" onClick={() => setEditDeliveries(String((Number(editDeliveries) || 0) + 1))} className="h-10 w-10 shrink-0 rounded-lg bg-indigo-500 text-white flex items-center justify-center shadow-md hover:bg-indigo-600 transition-colors font-black text-xl cursor-pointer">
                        +
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">Entregas (Fora)</label>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => setEditOutOfNeighborhood(String(Math.max(0, (Number(editOutOfNeighborhood) || 0) - 1)))} className="h-10 w-10 shrink-0 rounded-lg bg-background text-foreground flex items-center justify-center border border-border shadow-sm hover:bg-muted transition-colors font-black text-xl cursor-pointer">
                        -
                      </button>
                      <Input
                        type="number"
                        placeholder="0"
                        className="h-10 rounded-lg font-black text-base text-center border-border shadow-sm px-1 min-w-0 w-full"
                        value={editOutOfNeighborhood}
                        onChange={(e) => setEditOutOfNeighborhood(e.target.value)}
                      />
                      <button type="button" onClick={() => setEditOutOfNeighborhood(String((Number(editOutOfNeighborhood) || 0) + 1))} className="h-10 w-10 shrink-0 rounded-lg bg-indigo-500 text-white flex items-center justify-center shadow-md hover:bg-indigo-600 transition-colors font-black text-xl cursor-pointer">
                        +
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {settings?.categories_with_km?.includes(editCategory) && (
                <div className="space-y-2 pt-1 border-t border-border/60">
                  <div className="grid grid-cols-2 gap-3 bg-muted/10 p-2.5 border border-border/80 rounded-xl relative overflow-hidden">
                    <div className="space-y-1">
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">KM Inicial</label>
                      <Input
                        type="number"
                        className="h-9 rounded-lg font-semibold border-border bg-card min-w-0 w-full"
                        value={editStartKm}
                        onChange={(e) => setEditStartKm(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">KM Final</label>
                      <Input
                        type="number"
                        className="h-9 rounded-lg font-semibold border-border bg-card min-w-0 w-full"
                        value={editEndKm}
                        onChange={(e) => setEditEndKm(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Payment Status Fields for Expense */}
              {editType === 'expense' && (
                <div className="p-3.5 bg-muted/20 border border-border/70 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-primary" />
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                        Status de Pagamento
                      </label>
                    </div>
                    <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg border border-border/60">
                      <button
                        type="button"
                        onClick={() => setEditPaymentStatus('paid')}
                        className={`px-2.5 py-1 text-[10px] font-extrabold rounded-md transition-all cursor-pointer ${
                          editPaymentStatus === 'paid'
                            ? 'bg-emerald-500 text-white shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Pago ✅
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditPaymentStatus('pending')}
                        className={`px-2.5 py-1 text-[10px] font-extrabold rounded-md transition-all cursor-pointer ${
                          editPaymentStatus === 'pending'
                            ? 'bg-amber-500 text-white shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Pendente ⏳
                      </button>
                    </div>
                  </div>

                  {!editCustomSecondaryDate ? (
                    <div className="space-y-1.5 animate-in fade-in duration-150">
                      <div className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${
                        editPaymentStatus === 'pending'
                          ? 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300'
                          : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                      }`}>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span className="font-semibold">
                            {editPaymentStatus === 'pending' ? 'Vencimento em:' : 'Pago na data:'}{' '}
                            <strong className="font-black">
                              {editDate ? format(parseLocalDate(editDate), 'dd/MM/yyyy') : 'Hoje'}
                            </strong>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (editPaymentStatus === 'pending') setEditDueDate(editDate || getTodayLocalDateStr());
                            else setEditPaymentDate(editDate || getTodayLocalDateStr());
                            setEditCustomSecondaryDate(true);
                          }}
                          className="text-[11px] font-extrabold underline underline-offset-2 hover:opacity-80 cursor-pointer shrink-0"
                        >
                          {editPaymentStatus === 'pending' ? 'Vencimento diferente?' : 'Outra data?'}
                        </button>
                      </div>
                      {editPaymentStatus === 'pending' && (
                        <p className="text-[9.5px] text-amber-600/90 dark:text-amber-400/90 leading-tight px-0.5">
                          Despesas pendentes aparecem na seção <strong>"A Pagar / Pendentes"</strong> até a quitação.
                        </p>
                      )}
                    </div>
                  ) : editPaymentStatus === 'pending' ? (
                    <div className="space-y-1.5 animate-in fade-in duration-150">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                          Data de Vencimento
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setEditCustomSecondaryDate(false);
                            setEditDueDate(editDate);
                            setEditPaymentDate(editDate);
                          }}
                          className="text-[10px] font-extrabold text-primary hover:underline cursor-pointer"
                        >
                          Unificar com Data ({editDate ? format(parseLocalDate(editDate), 'dd/MM/yyyy') : 'hoje'})
                        </button>
                      </div>
                      <Input
                        type="date"
                        value={editDueDate || editDate}
                        onChange={(e) => setEditDueDate(e.target.value)}
                        className="h-9 rounded-lg border-amber-500/30 bg-card text-xs font-semibold focus:ring-amber-500"
                        required
                      />
                      <p className="text-[9.5px] text-amber-600/90 dark:text-amber-400/90 leading-tight">
                        Despesas pendentes aparecem na seção <strong>"A Pagar / Pendentes"</strong> até a quitação.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5 animate-in fade-in duration-150">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                          Data Efetiva de Pagamento
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setEditCustomSecondaryDate(false);
                            setEditPaymentDate(editDate);
                            setEditDueDate(editDate);
                          }}
                          className="text-[10px] font-extrabold text-primary hover:underline cursor-pointer"
                        >
                          Unificar com Data ({editDate ? format(parseLocalDate(editDate), 'dd/MM/yyyy') : 'hoje'})
                        </button>
                      </div>
                      <Input
                        type="date"
                        value={editPaymentDate || editDate}
                        onChange={(e) => setEditPaymentDate(e.target.value)}
                        className="h-9 rounded-lg border-emerald-500/30 bg-card text-xs font-semibold focus:ring-emerald-500"
                        required
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Card & Reserve Source Switcher inside Normal Expense Edit Modal */}
              {editType === 'expense' && (cards.length > 0 || activeReservesList.length > 0) && (
                <div className="space-y-2.5">
                  {cards.length > 0 && (() => {
                    const selectedEditCardObj = editCardId !== '__none__' ? cards.find(c => c.id === editCardId) || null : null;
                    const baseRefDate = editOriginalDate || editDate || getTodayLocalDateStr();
                    const cycleDue = selectedEditCardObj
                      ? computeCardStatementDueDate(baseRefDate, selectedEditCardObj.closingDay, selectedEditCardObj.dueDay, 1).statementDueDate
                      : null;
                    const nextCycleDue = cycleDue ? calculateNextOccurrence(cycleDue, 'monthly', 1) : null;
                    return (
                      <div className="p-3 rounded-xl border border-indigo-500/25 bg-indigo-500/[0.05] space-y-2">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5" />
                          Vincular à Fatura do Cartão
                        </label>
                        <Select
                          value={editCardId}
                          onValueChange={newCardId => {
                            const prevCardId = editCardId;
                            setEditCardId(newCardId);
                            if (newCardId !== '__none__' && prevCardId === '__none__') {
                              const cObj = cards.find(c => c.id === newCardId);
                              if (cObj) {
                                const { statementDueDate } = computeCardStatementDueDate(
                                  editOriginalDate || editDate || getTodayLocalDateStr(),
                                  cObj.closingDay,
                                  cObj.dueDay,
                                  1
                                );
                                setEditDate(statementDueDate);
                                setEditDueDate(statementDueDate);
                                setEditPaymentDate(statementDueDate);
                              }
                            } else if (newCardId === '__none__' && editOriginalDate) {
                              setEditDate(editOriginalDate);
                              setEditDueDate(editOriginalDate);
                            }
                          }}
                        >
                          <SelectTrigger className="h-9 rounded-lg bg-card border-border text-xs font-bold">
                            <SelectValue placeholder="Nenhum (Conta avulsa)">
                              {val => {
                                if (!val || val === '__none__') return 'Nenhum (Conta comum)';
                                const c = cards.find(item => item.id === val);
                                return c ? `${c.name} (Vence dia ${c.dueDay})` : 'Nenhum';
                              }}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">Nenhum (Conta comum)</SelectItem>
                            {cards.map(c => (
                              <SelectItem key={c.id} value={c.id}>
                                {c.name} (Fecha {c.closingDay} • Vence {c.dueDay})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {selectedEditCardObj && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {cycleDue && (
                              <button
                                type="button"
                                onClick={() => { setEditDate(cycleDue); setEditDueDate(cycleDue); setEditPaymentDate(cycleDue); }}
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${editDate === cycleDue ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300' : 'border-border/60 bg-card text-muted-foreground'}`}
                              >
                                Fatura do ciclo ({format(parseLocalDate(cycleDue), 'dd/MM')})
                              </button>
                            )}
                            {nextCycleDue && (
                              <button
                                type="button"
                                onClick={() => { setEditDate(nextCycleDue); setEditDueDate(nextCycleDue); setEditPaymentDate(nextCycleDue); }}
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${editDate === nextCycleDue ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300' : 'border-border/60 bg-card text-muted-foreground'}`}
                              >
                                Próx. fatura ({format(parseLocalDate(nextCycleDue), 'dd/MM')})
                              </button>
                            )}
                            {editOriginalDate && editOriginalDate !== cycleDue && (
                              <button
                                type="button"
                                onClick={() => { setEditDate(editOriginalDate); setEditDueDate(editOriginalDate); setEditPaymentDate(editOriginalDate); }}
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${editDate === editOriginalDate ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300' : 'border-border/60 bg-card text-muted-foreground'}`}
                              >
                                Original ({format(parseLocalDate(editOriginalDate), 'dd/MM')})
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {activeReservesList.length > 0 && (
                    <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                          <PiggyBank className="w-3.5 h-3.5 text-amber-500" />
                          Forma de Pagamento
                        </span>
                        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-muted/60 border border-border/50">
                          <button
                            type="button"
                            onClick={() => setEditUseReserve(false)}
                            className={`px-2.5 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                              !editUseReserve ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            Caixa Livre
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditUseReserve(true)}
                            className={`px-2.5 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                              editUseReserve ? 'bg-amber-500 text-zinc-950 shadow-xs' : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            Usar Reserva
                          </button>
                        </div>
                      </div>
                      {editUseReserve && (
                        <Select value={editReserveId} onValueChange={setEditReserveId}>
                          <SelectTrigger className="h-9 rounded-lg bg-card border-border text-xs font-bold">
                            <SelectValue placeholder="Selecione a reserva...">
                              {val => {
                                const found = activeReservesList.find(r => r.id === val);
                                return found ? `${found.name} (Saldo: ${formatCurrency(found.saldo_atual || 0)})` : 'Selecione a reserva...';
                              }}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {activeReservesList.map(r => (
                              <SelectItem key={r.id} value={r.id}>
                                {r.name} • Saldo: {formatCurrency(r.saldo_atual || 0)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Recurrence & Installments Section */}
              {(
                <div className="p-3.5 bg-primary/[0.03] border border-primary/20 rounded-xl space-y-3.5">
                  <div 
                    className="flex items-center justify-between cursor-pointer select-none"
                    onClick={() => setEditIsRecurring(!editIsRecurring)}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg transition-colors ${editIsRecurring ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                        <RefreshCw className={`w-3.5 h-3.5 ${editIsRecurring ? 'animate-spin-slow' : ''}`} />
                      </div>
                      <div>
                        <h4 className="text-xs font-extrabold text-foreground leading-tight">
                          {editItem?.is_recurring ? 'Configurações de Recorrência' : 'Converter em Recorrente ou Parcelado'}
                        </h4>
                        <p className="text-[9.5px] text-muted-foreground leading-tight">
                          {editItem?.is_recurring
                            ? isAutoRenewRecurring(editItem)
                              ? 'Conta recorrente automática (renova ao quitar)'
                              : `Parcela atual: ${editItem.installment_number || 1} de ${editItem.installment_total || editItem.recurrence_installments || '?'}`
                            : 'Gera próxima conta automaticamente ao pagar ou parcelas fixas'}
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={editIsRecurring}
                      onChange={(e) => setEditIsRecurring(e.target.checked)}
                      className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                    />
                  </div>

                  {editIsRecurring && (
                    <div className="space-y-3.5 pt-2 border-t border-primary/10 animate-in fade-in duration-200">
                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted/50 border border-border/50">
                        <button
                          type="button"
                          onClick={() => setEditRecurrenceMode('auto')}
                          className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                            editRecurrenceMode === 'auto'
                              ? 'bg-primary text-primary-foreground shadow-xs'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          🔄 Auto-renovável
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditRecurrenceMode('fixed')}
                          className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                            editRecurrenceMode === 'fixed'
                              ? 'bg-primary text-primary-foreground shadow-xs'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          📑 Parcelas fixas (Nx)
                        </button>
                      </div>

                      <div className={`grid grid-cols-1 ${editRecurrenceMode === 'fixed' ? 'sm:grid-cols-2' : ''} gap-3`}>
                        <div className="space-y-1">
                          <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                            Frequência
                          </label>
                          <Select
                            value={editRecurrenceFrequency}
                            onValueChange={(val: RecurrenceFrequency) => setEditRecurrenceFrequency(val)}
                          >
                            <SelectTrigger className="h-9 rounded-xl border-border bg-card text-xs font-semibold">
                              <SelectValue placeholder="Selecione a frequência" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="daily">Diário</SelectItem>
                              <SelectItem value="weekly">Semanal</SelectItem>
                              <SelectItem value="biweekly">Quinzenal (14 dias)</SelectItem>
                              <SelectItem value="monthly">Mensal</SelectItem>
                              <SelectItem value="bimonthly">Bimestral (2 meses)</SelectItem>
                              <SelectItem value="quarterly">Trimestral (3 meses)</SelectItem>
                              <SelectItem value="semiannual">Semestral (6 meses)</SelectItem>
                              <SelectItem value="yearly">Anual</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {editRecurrenceMode === 'fixed' && (
                          <div className="space-y-1">
                            <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                              Qtd. Parcelas / Repetições
                            </label>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditRecurrenceInstallments(String(Math.max(2, (Number(editRecurrenceInstallments) || 12) - 1)))}
                                className="h-9 w-9 shrink-0 rounded-lg bg-card border border-border flex items-center justify-center font-black text-sm hover:bg-muted cursor-pointer"
                              >
                                -
                              </button>
                              <Input
                                type="number"
                                min="2"
                                max="60"
                                value={editRecurrenceInstallments}
                                onChange={(e) => setEditRecurrenceInstallments(e.target.value)}
                                className="h-9 rounded-lg font-black text-center border-border bg-card text-xs"
                                placeholder="12"
                              />
                              <button
                                type="button"
                                onClick={() => setEditRecurrenceInstallments(String(Math.min(60, (Number(editRecurrenceInstallments) || 12) + 1)))}
                                className="h-9 w-9 shrink-0 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-black text-sm hover:bg-primary/90 cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {editRecurrenceMode === 'auto' ? (
                        <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold leading-snug bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-2.5">
                          Ao marcar como paga, a próxima conta será gerada automaticamente para{' '}
                          <strong>
                            {format(
                              parseLocalDate(
                                calculateNextOccurrence(((editCustomSecondaryDate && editDueDate ? editDueDate : editDate) || getTodayLocalDateStr()), editRecurrenceFrequency, 1)
                              ),
                              'dd/MM/yyyy'
                            )}
                          </strong>
                          .
                        </p>
                      ) : (
                        <>
                          {/* Quick Presets for Installments */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[9px] font-bold text-muted-foreground mr-1">Atalhos:</span>
                            {['2', '3', '6', '12', '24', '36'].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setEditRecurrenceInstallments(preset)}
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer border ${
                                  editRecurrenceInstallments === preset
                                    ? 'bg-primary text-primary-foreground border-primary'
                                    : 'bg-card text-muted-foreground border-border hover:bg-muted'
                                }`}
                              >
                                {preset}x
                              </button>
                            ))}
                          </div>

                          {/* Action Scope: New recurring vs Existing recurring */}
                          {editGroupSiblings.length <= 1 ? (
                            <div className="space-y-2">
                              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted/50 border border-border/50">
                                <button
                                  type="button"
                                  onClick={() => setEditRecurrenceAmountMode('installment')}
                                  className={`py-1 px-2 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                                    editRecurrenceAmountMode === 'installment'
                                      ? 'bg-card text-foreground shadow-xs'
                                      : 'text-muted-foreground hover:text-foreground'
                                  }`}
                                >
                                  Valor é da Parcela
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditRecurrenceAmountMode('total')}
                                  className={`py-1 px-2 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                                    editRecurrenceAmountMode === 'total'
                                      ? 'bg-card text-foreground shadow-xs'
                                      : 'text-muted-foreground hover:text-foreground'
                                  }`}
                                >
                                  Dividir Total em {Math.max(2, Number(editRecurrenceInstallments) || 12)}x
                                </button>
                              </div>

                              {Number(editAmount) > 0 && (() => {
                                const nInst = Math.max(2, Math.min(60, Number(editRecurrenceInstallments) || 12));
                                const rawVal = Number(editAmount) || 0;
                                const perInst = editRecurrenceAmountMode === 'total'
                                  ? Math.floor((rawVal / nInst) * 100) / 100
                                  : rawVal;
                                const totalAmt = editRecurrenceAmountMode === 'total'
                                  ? rawVal
                                  : Math.round(rawVal * nInst * 100) / 100;
                                return (
                                  <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold bg-indigo-500/10 border border-indigo-500/20 rounded-lg px-2.5 py-1.5">
                                    Gera <strong>{nInst}x</strong> de <strong className="font-mono">{formatCurrency(perInst)}</strong> (Total: <strong className="font-mono">{formatCurrency(totalAmt)}</strong>)
                                  </p>
                                );
                              })()}

                              <label className="flex items-start gap-2 p-2.5 bg-primary/5 rounded-lg border border-primary/15 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={editGenerateFuture}
                                  onChange={(e) => setEditGenerateFuture(e.target.checked)}
                                  className="h-4 w-4 mt-0.5 rounded border-border text-primary focus:ring-primary cursor-pointer"
                                />
                                <div className="space-y-0.5">
                                  <span className="text-xs font-bold text-foreground">
                                    Gerar as próximas parcelas automaticamente no extrato
                                  </span>
                                  <p className="text-[9.5px] text-muted-foreground leading-snug">
                                    Cria as {(Number(editRecurrenceInstallments) || 12) - 1} parcelas futuras com status "Pendente" e vencimentos programados por {getFrequencyLabel(editRecurrenceFrequency)}.
                                  </p>
                                </div>
                              </label>
                            </div>
                          ) : (
                            <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-2">
                              Escopo selecionado no topo: <strong>{editApplyScope === 'all' ? `Todas as ${editGroupSiblings.length} parcelas` : editApplyScope === 'future' ? 'Esta e as próximas' : 'Somente esta parcela'}</strong>.
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">Descrição</label>
                <Input
                  type="text"
                  placeholder="Ex: Corrida extra, Mensalidade..."
                  className="h-10 rounded-xl border-border"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                />
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-border/70 bg-muted/20 hover:bg-muted/35 transition-colors cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={editIgnoreInCharts}
                  onChange={(e) => setEditIgnoreInCharts(e.target.checked)}
                  className="h-4 w-4 mt-0.5 rounded border-border text-primary focus:ring-primary cursor-pointer accent-primary"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />
                    Ignorar nos gráficos e médias
                  </span>
                  <p className="text-[10px] text-muted-foreground leading-snug">
                    Mantém o lançamento no seu balanço e extrato, mas desconsidera dos gráficos, recordes e indicadores.
                  </p>
                </div>
              </label>

              <Button type="submit" className="w-full h-11 mt-3 rounded-xl font-black uppercase tracking-wider text-sm shadow-xs" disabled={saving}>
                {saving ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                {saving ? 'Salvando...' : 'Salvar Alterações'}
              </Button>
            </form>
          )}
        </SheetContent>
      </Sheet>

      {/* Quick Settle Confirmation Modal */}
      <Dialog open={!!settleItem} onOpenChange={(open) => !open && setSettleItem(null)}>
        <DialogContent className="max-w-md p-6 bg-card border border-border/80 rounded-2xl shadow-2xl">
          <DialogHeader className="space-y-2">
            <DialogTitle className="text-lg font-extrabold text-foreground tracking-tight flex items-center gap-2">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              Quitar / Registrar Pagamento
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Confirme a quitação da despesa para debitá-la do saldo e atualizar seu extrato.
            </DialogDescription>
          </DialogHeader>

          {settleItem && (
            <div className="my-3 p-4 bg-muted/20 border border-border/70 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-foreground">{settleItem.category}</span>
                <span className="text-sm font-mono font-black text-rose-600 dark:text-rose-400">
                  {formatCurrency(settleItem.amount)}
                </span>
              </div>
              {settleItem.description && (
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {settleItem.description}
                </p>
              )}
              {settleItem.due_date && (
                <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>Vencimento original: <strong className="text-foreground">{format(parseLocalDate(settleItem.due_date), 'dd/MM/yyyy')}</strong></span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-border/60">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                    Data em que foi pago:
                  </label>
                  <Input
                    type="date"
                    value={settlePaymentDate}
                    onChange={(e) => setSettlePaymentDate(e.target.value)}
                    className="h-10 rounded-xl border-border bg-card font-semibold text-xs"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                      Hora:
                    </label>
                    <button
                      type="button"
                      onClick={() => setSettlePaymentTime(getCurrentLocalTimeStr())}
                      className="text-[10px] font-extrabold text-primary hover:underline cursor-pointer"
                    >
                      Agora
                    </button>
                  </div>
                  <Input
                    type="time"
                    value={settlePaymentTime}
                    onChange={(e) => setSettlePaymentTime(e.target.value)}
                    className="h-10 rounded-xl border-border bg-card font-mono font-semibold text-xs"
                  />
                </div>
              </div>

              {settleItem.type === 'expense' && (reserves || []).filter(r => r.status !== 'inactive').length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-border/60">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <PiggyBank className="w-3.5 h-3.5 text-amber-500" />
                    Pagar com:
                  </label>
                  <Select value={settleReserveId} onValueChange={setSettleReserveId}>
                    <SelectTrigger className="h-10 rounded-xl border-border bg-card font-bold text-xs">
                      <SelectValue>
                        {val => {
                          if (!val || val === '__cash__') return '💵 Caixa Livre (padrão)';
                          const found = (reserves || []).find(r => r.id === val);
                          return found ? `🐷 ${found.name} (${formatCurrency(found.saldo_atual || 0)})` : '💵 Caixa Livre';
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__cash__">💵 Caixa Livre (padrão)</SelectItem>
                      {(reserves || []).filter(r => r.status !== 'inactive').map(r => (
                        <SelectItem key={r.id} value={r.id}>
                          🐷 {r.name} (Saldo: {formatCurrency(r.saldo_atual || 0)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSettleItem(null)}
              className="h-10 rounded-xl text-xs font-bold border-border"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleConfirmSettle}
              disabled={isSettling}
              className="h-10 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs flex items-center gap-1.5"
            >
              {isSettling ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4 stroke-[3]" />}
              {isSettling ? 'Quitando...' : 'Confirmar Pagamento'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Conciliação Rápida de Parcelas Recorrentes Modal */}
      <Dialog open={!!settleSeriesItem} onOpenChange={(open) => !open && setSettleSeriesItem(null)}>
        <DialogContent className="max-w-md p-6 bg-card border border-border/80 rounded-2xl shadow-2xl">
          <DialogHeader className="space-y-2">
            <DialogTitle className="text-lg font-extrabold text-foreground tracking-tight flex items-center gap-2">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <Layers className="w-5 h-5" />
              </div>
              Conciliação Rápida de Parcelas
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Antecipe ou quite em lote as próximas parcelas pendentes desta recorrência.
            </DialogDescription>
          </DialogHeader>

          {settleSeriesItem?.recurrence_group_id && (() => {
            const siblings = pendingSeriesMap[settleSeriesItem.recurrence_group_id] || [];
            const maxCount = siblings.length;
            const effectiveCount = Math.max(1, Math.min(settleSeriesCount, maxCount));
            const selectedSlice = siblings.slice(0, effectiveCount);
            const totalSliceAmount = selectedSlice.reduce(
              (sum, it) => sum + (Number((it as any).rawAmount !== undefined ? (it as any).rawAmount : it.amount) || 0),
              0
            );

            return (
              <div className="my-3 space-y-3">
                <div className="p-3.5 bg-muted/20 border border-border/70 rounded-xl space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-foreground">{settleSeriesItem.category}</span>
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      {maxCount} pendente(s) na série
                    </span>
                  </div>
                  {settleSeriesItem.description && (
                    <p className="text-xs text-muted-foreground line-clamp-1">{settleSeriesItem.description}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-muted-foreground block">
                    Quantas próximas parcelas quitar agora?
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[1, 2, 3, 6].filter(n => n < maxCount).map(n => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setSettleSeriesCount(n)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          effectiveCount === n
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                            : 'bg-muted/30 text-muted-foreground border-border/60 hover:text-foreground'
                        }`}
                      >
                        Próximas {n}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setSettleSeriesCount(maxCount)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        effectiveCount === maxCount
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                          : 'bg-muted/30 text-muted-foreground border-border/60 hover:text-foreground'
                      }`}
                    >
                      Todas ({maxCount})
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                      Quantidade
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={maxCount}
                      value={effectiveCount}
                      onChange={(e) => setSettleSeriesCount(Math.max(1, Math.min(maxCount, parseInt(e.target.value || '1', 10) || 1)))}
                      className="h-9 rounded-xl font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                      Data da Quitação
                    </label>
                    <Input
                      type="date"
                      value={settleSeriesDate}
                      onChange={(e) => setSettleSeriesDate(e.target.value)}
                      className="h-9 rounded-xl font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between text-xs">
                  <span className="font-bold text-foreground">
                    Total a liquidar ({effectiveCount}x):
                  </span>
                  <span className="text-sm font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(totalSliceAmount)}
                  </span>
                </div>
              </div>
            );
          })()}

          <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSettleSeriesItem(null)}
              className="h-10 rounded-xl text-xs font-bold border-border"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleConfirmSettleSeries}
              disabled={isSettlingSeries}
              className="h-10 rounded-xl text-xs font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs flex items-center gap-1.5"
            >
              {isSettlingSeries ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4 stroke-[3]" />}
              {isSettlingSeries ? 'Quitando...' : `Quitar ${settleSeriesCount} Parcela(s)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteConfirmId} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
        <DialogContent className="max-w-md p-6 bg-card border border-border/70 rounded-2xl shadow-xl">
          <DialogHeader className="space-y-3">
            <DialogTitle className="text-lg font-extrabold text-foreground tracking-tight flex items-center gap-2">
              <Trash className="w-5 h-5 text-rose-500" /> Confirmar Exclusão
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Tem certeza que deseja excluir permanentemente este lançamento? 
              Essa ação não poderá ser desfeita e os valores associados serão recalculados instantaneamente nos seus lucros e reservas.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-6 flex flex-col-reverse sm:flex-row gap-3">
            <Button
              variant="outline"
              type="button"
              onClick={() => setDeleteConfirmId(null)}
              disabled={isDeleting}
              className="h-11 rounded-xl font-bold border-border/80 hover:bg-muted/10 text-foreground"
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              type="button"
              onClick={handleExecuteDelete}
              disabled={isDeleting}
              className="h-11 bg-rose-500 hover:bg-rose-600 font-bold rounded-xl text-white flex items-center justify-center gap-1.5"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Excluindo...
                </>
              ) : (
                <>
                  <Trash className="w-4 h-4" /> Excluir Permanentemente
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Floating Batch Selection Bar */}
      {selectMode && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-lg bg-foreground text-background dark:bg-card dark:text-foreground border border-border/80 shadow-2xl rounded-2xl p-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={selectAllFiltered}
              className="p-1.5 rounded-lg bg-background/10 hover:bg-background/20 transition-colors cursor-pointer"
              title="Selecionar Todos"
            >
              {selectedIds.size === filteredTransactions.length && filteredTransactions.length > 0 ? (
                <CheckSquare className="w-5 h-5 text-indigo-400" />
              ) : (
                <Square className="w-5 h-5" />
              )}
            </button>
            <div>
              <p className="text-xs font-black uppercase tracking-wider">
                {selectedIds.size} selecionado(s)
              </p>
              <p className="text-[10px] opacity-80 font-mono font-bold">
                Total: {selectedTotals.total >= 0 ? '+' : ''}{formatCurrency(selectedTotals.total)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedIds.size > 0 && (
              <Button
                variant="destructive"
                size="sm"
                disabled={isDeleting}
                onClick={handleBatchDelete}
                className="h-9 text-xs font-extrabold rounded-xl px-3 bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash className="w-3.5 h-3.5" />}
                Excluir ({selectedIds.size})
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedIds(new Set());
                setSelectMode(false);
              }}
              className="h-9 text-xs font-bold rounded-xl px-3 border-border/60 bg-transparent cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </motion.div>
      )}

      {/* Executive Report Modal */}
      <ExecutiveReportModal
        open={showReportModal}
        onOpenChange={setShowReportModal}
        allTransactions={allTransactions}
        settings={settings}
        reserves={reserves}
      />

      {/* Expense Budgets Configuration Modal */}
      <BudgetLimitsModal
        open={showBudgetModal}
        onOpenChange={setShowBudgetModal}
        userId={historyUserId || 'default'}
        categories={allBudgetCategories}
        operationalCategories={settings?.operational_expense_categories || []}
        budgets={expenseBudgets}
        totals={expenseWindowTotals}
        formatCurrency={formatCurrency}
        hideValues={hideValues}
        focusCategory={budgetFocusCategory}
        onSaved={(next) => setExpenseBudgets(next)}
      />
    </div>
  );
}
