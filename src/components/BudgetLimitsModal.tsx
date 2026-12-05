import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  SlidersHorizontal,
  Search,
  Sparkles,
  X,
  ShieldAlert,
  CalendarDays,
  CalendarRange,
  Calendar,
} from 'lucide-react';
import {
  CategoryBudgetRule,
  ExpenseBudgetsMap,
  GLOBAL_EXPENSE_BUDGET_KEY,
  planningStorage,
} from '../lib/planningStorage';
import {
  ExpenseWindowTotals,
  formatBudgetRangeLabel,
  getBudgetSeverity,
  getBudgetSeverityStyles,
  getCategoryRecordAmount,
} from '../lib/budgetUtils';
import { toast } from '@/lib/toast';

type BudgetPeriodKey = 'daily' | 'weekly' | 'monthly';
type BudgetEnabledKey = 'dailyEnabled' | 'weeklyEnabled' | 'monthlyEnabled';

interface DraftRule {
  daily: string;
  weekly: string;
  monthly: string;
  dailyEnabled: boolean;
  weeklyEnabled: boolean;
  monthlyEnabled: boolean;
}

interface BudgetLimitsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  categories: string[];
  operationalCategories?: string[];
  budgets: ExpenseBudgetsMap;
  totals: ExpenseWindowTotals;
  formatCurrency: (val: number) => string;
  hideValues?: boolean;
  focusCategory?: string | null;
  onSaved?: (next: ExpenseBudgetsMap) => void;
}

function formatNumToInput(val?: number): string {
  if (!val || !isFinite(val) || val <= 0) return '';
  return Number(val.toFixed(2)).toString().replace('.', ',');
}

function parseInputToNum(raw: string): number | undefined {
  const cleaned = String(raw || '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/R\$/gi, '');
  if (!cleaned) return undefined;
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }
  const num = parseFloat(normalized);
  if (!isFinite(num) || num <= 0) return undefined;
  return Math.round(num * 100) / 100;
}

function computeCrossValues(sourceField: BudgetPeriodKey, sourceValue: number) {
  const dailyNum =
    sourceField === 'daily'
      ? sourceValue
      : sourceField === 'weekly'
        ? sourceValue / 7
        : sourceValue / 30;
  return {
    daily: Math.round(dailyNum * 100) / 100,
    weekly: Math.round(dailyNum * 7 * 100) / 100,
    monthly: Math.round(dailyNum * 30 * 100) / 100,
  };
}

function buildInitialDraftFromRule(rule?: CategoryBudgetRule): DraftRule {
  const hasDaily = Boolean(rule?.daily && rule.daily > 0);
  const hasWeekly = Boolean(rule?.weekly && rule.weekly > 0);
  const hasMonthly = Boolean(rule?.monthly && rule.monthly > 0);
  const hasAnySaved = hasDaily || hasWeekly || hasMonthly;

  return {
    daily: formatNumToInput(rule?.daily),
    weekly: formatNumToInput(rule?.weekly),
    monthly: formatNumToInput(rule?.monthly),
    // Se já existe algum teto salvo na regra, respeita exatamente os períodos salvos;
    // se não há nenhum teto salvo ainda, todos começam habilitados para digitação imediata.
    dailyEnabled: hasAnySaved ? hasDaily : true,
    weeklyEnabled: hasAnySaved ? hasWeekly : true,
    monthlyEnabled: hasAnySaved ? hasMonthly : true,
  };
}

const DEFAULT_EMPTY_DRAFT: DraftRule = {
  daily: '',
  weekly: '',
  monthly: '',
  dailyEnabled: true,
  weeklyEnabled: true,
  monthlyEnabled: true,
};

export function BudgetLimitsModal({
  open,
  onOpenChange,
  userId,
  categories,
  operationalCategories = [],
  budgets,
  totals,
  formatCurrency,
  hideValues = false,
  focusCategory = null,
  onSaved,
}: BudgetLimitsModalProps) {
  const [drafts, setDrafts] = useState<Record<string, DraftRule>>({});
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'active' | 'op' | 'personal'>('all');
  const wasOpenRef = useRef(false);

  const opSet = useMemo(
    () => new Set(operationalCategories.map(c => c.toLowerCase().trim())),
    [operationalCategories]
  );

  const mergedCategories = useMemo(() => {
    const set = new Set<string>([
      ...categories,
      ...Object.keys(budgets || {}).filter(k => k !== GLOBAL_EXPENSE_BUDGET_KEY),
    ]);
    if (focusCategory && focusCategory !== GLOBAL_EXPENSE_BUDGET_KEY) {
      set.add(focusCategory);
    }
    return Array.from(set)
      .filter(Boolean)
      .sort((a, b) => {
        if (focusCategory && a === focusCategory) return -1;
        if (focusCategory && b === focusCategory) return 1;
        return a.localeCompare(b, 'pt-BR');
      });
  }, [categories, budgets, focusCategory]);

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    const nextDrafts: Record<string, DraftRule> = {};
    nextDrafts[GLOBAL_EXPENSE_BUDGET_KEY] = buildInitialDraftFromRule(budgets[GLOBAL_EXPENSE_BUDGET_KEY]);
    mergedCategories.forEach(cat => {
      nextDrafts[cat] = buildInitialDraftFromRule(budgets[cat]);
    });
    setDrafts(nextDrafts);
    setSearch('');
    setFilterMode('all');
  }, [open, budgets, mergedCategories]);

  const handleValueChange = (key: string, field: BudgetPeriodKey, rawValue: string) => {
    setDrafts(prev => {
      const current = prev[key] || { ...DEFAULT_EMPTY_DRAFT };
      const updated: DraftRule = {
        ...current,
        [field]: rawValue,
      };

      const numVal = parseInputToNum(rawValue);
      if (numVal !== undefined && numVal > 0) {
        const cross = computeCrossValues(field, numVal);
        if (field !== 'daily') updated.daily = formatNumToInput(cross.daily);
        if (field !== 'weekly') updated.weekly = formatNumToInput(cross.weekly);
        if (field !== 'monthly') updated.monthly = formatNumToInput(cross.monthly);
      } else if (!rawValue.trim()) {
        updated.daily = '';
        updated.weekly = '';
        updated.monthly = '';
      }

      return {
        ...prev,
        [key]: updated,
      };
    });
  };

  const handleTogglePeriod = (key: string, enabledKey: BudgetEnabledKey, checked: boolean) => {
    setDrafts(prev => {
      const current = prev[key] || { ...DEFAULT_EMPTY_DRAFT };
      const updated: DraftRule = {
        ...current,
        [enabledKey]: checked,
      };

      // Se ativou um período que estava vazio, preenche automaticamente a partir de outro campo preenchido
      if (checked) {
        const targetField: BudgetPeriodKey =
          enabledKey === 'dailyEnabled'
            ? 'daily'
            : enabledKey === 'weeklyEnabled'
              ? 'weekly'
              : 'monthly';

        if (!parseInputToNum(updated[targetField])) {
          const refMonthly = parseInputToNum(updated.monthly);
          const refWeekly = parseInputToNum(updated.weekly);
          const refDaily = parseInputToNum(updated.daily);
          if (refMonthly) {
            updated[targetField] = formatNumToInput(computeCrossValues('monthly', refMonthly)[targetField]);
          } else if (refWeekly) {
            updated[targetField] = formatNumToInput(computeCrossValues('weekly', refWeekly)[targetField]);
          } else if (refDaily) {
            updated[targetField] = formatNumToInput(computeCrossValues('daily', refDaily)[targetField]);
          }
        }
      }

      return {
        ...prev,
        [key]: updated,
      };
    });
  };

  const clearCategoryDraft = (key: string) => {
    setDrafts(prev => ({
      ...prev,
      [key]: { ...DEFAULT_EMPTY_DRAFT },
    }));
  };

  const activateAndDistributeAll = (key: string) => {
    const current = drafts[key] || { ...DEFAULT_EMPTY_DRAFT };
    const mVal = parseInputToNum(current.monthly);
    const wVal = parseInputToNum(current.weekly);
    const dVal = parseInputToNum(current.daily);
    const sourceField: BudgetPeriodKey | null = mVal ? 'monthly' : wVal ? 'weekly' : dVal ? 'daily' : null;
    const sourceNum = mVal || wVal || dVal;

    if (!sourceField || !sourceNum) {
      toast.info('Informe primeiro um valor em diário, semanal ou mensal para calcular todos.');
      return;
    }

    const cross = computeCrossValues(sourceField, sourceNum);
    setDrafts(prev => ({
      ...prev,
      [key]: {
        daily: sourceField === 'daily' ? current.daily : formatNumToInput(cross.daily),
        weekly: sourceField === 'weekly' ? current.weekly : formatNumToInput(cross.weekly),
        monthly: sourceField === 'monthly' ? current.monthly : formatNumToInput(cross.monthly),
        dailyEnabled: true,
        weeklyEnabled: true,
        monthlyEnabled: true,
      },
    }));
  };

  const isOpCat = (cat: string) => {
    const norm = cat.toLowerCase().trim();
    return (
      opSet.has(norm) ||
      norm === 'combustível' ||
      norm === 'pedágio' ||
      norm === 'manutenção' ||
      norm === 'gastos operacionais'
    );
  };

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mergedCategories.filter(cat => {
      if (q && !cat.toLowerCase().includes(q)) return false;
      if (filterMode === 'op' && !isOpCat(cat)) return false;
      if (filterMode === 'personal' && isOpCat(cat)) return false;
      if (filterMode === 'active') {
        const d = drafts[cat];
        if (!d) return false;
        const hasAny = Boolean(
          (d.dailyEnabled && parseInputToNum(d.daily)) ||
            (d.weeklyEnabled && parseInputToNum(d.weekly)) ||
            (d.monthlyEnabled && parseInputToNum(d.monthly))
        );
        if (!hasAny) return false;
      }
      return true;
    });
  }, [mergedCategories, search, filterMode, drafts]);

  const activeLimitsCount = useMemo(() => {
    let count = 0;
    Object.values(drafts).forEach(d => {
      if (d.dailyEnabled && parseInputToNum(d.daily)) count++;
      if (d.weeklyEnabled && parseInputToNum(d.weekly)) count++;
      if (d.monthlyEnabled && parseInputToNum(d.monthly)) count++;
    });
    return count;
  }, [drafts]);

  const handleSave = () => {
    const next: ExpenseBudgetsMap = {};
    Object.entries(drafts).forEach(([cat, d]) => {
      const rule: CategoryBudgetRule = {};
      const daily = d.dailyEnabled ? parseInputToNum(d.daily) : undefined;
      const weekly = d.weeklyEnabled ? parseInputToNum(d.weekly) : undefined;
      const monthly = d.monthlyEnabled ? parseInputToNum(d.monthly) : undefined;
      if (daily) rule.daily = daily;
      if (weekly) rule.weekly = weekly;
      if (monthly) rule.monthly = monthly;
      if (rule.daily || rule.weekly || rule.monthly) {
        next[cat] = rule;
      }
    });

    planningStorage.saveExpenseBudgets(userId || 'default', next);
    onSaved?.(next);
    onOpenChange(false);
    toast.success('Tetos de despesas (diário, semanal e mensal) salvos!');
  };

  const renderPeriodInputs = (key: string, d: DraftRule, isGlobal = false) => {
    const periods: Array<{
      field: BudgetPeriodKey;
      enabledKey: BudgetEnabledKey;
      label: string;
      icon: typeof CalendarDays;
    }> = [
      { field: 'daily', enabledKey: 'dailyEnabled', label: 'Diário', icon: CalendarDays },
      { field: 'weekly', enabledKey: 'weeklyEnabled', label: 'Semanal', icon: CalendarRange },
      { field: 'monthly', enabledKey: 'monthlyEnabled', label: 'Mensal', icon: Calendar },
    ];

    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {periods.map(({ field, enabledKey, label, icon: PeriodIcon }) => {
          const isEnabled = Boolean(d[enabledKey]);
          return (
            <div
              key={field}
              className={`space-y-1.5 p-2 rounded-xl border transition-colors ${
                isEnabled
                  ? isGlobal
                    ? 'bg-card border-primary/25'
                    : 'bg-card border-border/75'
                  : 'bg-muted/30 border-border/40 opacity-65'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <label className="flex items-center gap-1.5 cursor-pointer select-none min-w-0">
                  <input
                    type="checkbox"
                    checked={isEnabled}
                    onChange={(e) => handleTogglePeriod(key, enabledKey, e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-border text-primary focus:ring-primary cursor-pointer accent-primary shrink-0"
                  />
                  <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1 truncate">
                    <PeriodIcon className="w-3 h-3 text-primary/80 shrink-0" />
                    <span>{label}</span>
                  </span>
                </label>
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.2 rounded border shrink-0 ${
                    isEnabled
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : 'bg-muted text-muted-foreground border-border/60'
                  }`}
                >
                  {isEnabled ? 'Ativo' : 'Off'}
                </span>
              </div>

              <div className="relative">
                <span className="absolute inset-y-0 left-2 flex items-center text-[10px] font-bold text-muted-foreground pointer-events-none">
                  R$
                </span>
                <Input
                  type="text"
                  inputMode="decimal"
                  placeholder={isEnabled ? 'Sem teto' : 'Desativado'}
                  disabled={!isEnabled}
                  value={d[field]}
                  onChange={(e) => handleValueChange(key, field, e.target.value)}
                  className={`h-8 pl-7 pr-2 text-xs font-mono text-right bg-background/80 border-border/75 rounded-lg disabled:cursor-not-allowed ${
                    !isEnabled ? 'line-through text-muted-foreground' : ''
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderGlobalRow = () => {
    const d = drafts[GLOBAL_EXPENSE_BUDGET_KEY] || { ...DEFAULT_EMPTY_DRAFT };
    const dailyLim = d.dailyEnabled ? parseInputToNum(d.daily) : undefined;
    const weeklyLim = d.weeklyEnabled ? parseInputToNum(d.weekly) : undefined;
    const monthlyLim = d.monthlyEnabled ? parseInputToNum(d.monthly) : undefined;
    const hasAnyActive = Boolean(dailyLim || weeklyLim || monthlyLim);
    const hasAnyInput = Boolean(
      parseInputToNum(d.daily) || parseInputToNum(d.weekly) || parseInputToNum(d.monthly)
    );
    const hasDisabledWithValue =
      (!d.dailyEnabled || !d.weeklyEnabled || !d.monthlyEnabled) && hasAnyInput;

    const worstPct = Math.max(
      dailyLim ? (totals.totalDaily / dailyLim) * 100 : 0,
      weeklyLim ? (totals.totalWeekly / weeklyLim) * 100 : 0,
      monthlyLim ? (totals.totalMonthly / monthlyLim) * 100 : 0
    );
    const styles = getBudgetSeverityStyles(getBudgetSeverity(worstPct));

    return (
      <div className="rounded-2xl border border-primary/30 bg-primary/[0.04] p-3.5 space-y-2.5">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-primary shrink-0" />
              <span className="text-xs font-black text-foreground">
                Teto Geral de Despesas (Todas as Categorias)
              </span>
              {hasAnyActive && (
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md border ${styles.badge}`}>
                  Ativo
                </span>
              )}
            </div>
            <p className="text-[10.5px] text-muted-foreground font-mono">
              Gasto ({formatBudgetRangeLabel('daily', totals.bounds)}):{' '}
              {hideValues ? '•••' : formatCurrency(totals.totalDaily)} • Sem ({formatBudgetRangeLabel('weekly', totals.bounds)}):{' '}
              {hideValues ? '•••' : formatCurrency(totals.totalWeekly)} • Mês ({formatBudgetRangeLabel('monthly', totals.bounds)}):{' '}
              {hideValues ? '•••' : formatCurrency(totals.totalMonthly)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {hasDisabledWithValue && (
              <button
                type="button"
                onClick={() => activateAndDistributeAll(GLOBAL_EXPENSE_BUDGET_KEY)}
                className="text-[10px] font-bold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
                title="Ativar e preencher os 3 períodos proporcionalmente"
              >
                <Sparkles className="w-3 h-3" />
                <span>Ativar os 3</span>
              </button>
            )}
            {hasAnyInput && (
              <button
                type="button"
                onClick={() => clearCategoryDraft(GLOBAL_EXPENSE_BUDGET_KEY)}
                className="text-[10px] font-bold text-muted-foreground hover:text-rose-500 inline-flex items-center gap-0.5 cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>Limpar</span>
              </button>
            )}
          </div>
        </div>

        {renderPeriodInputs(GLOBAL_EXPENSE_BUDGET_KEY, d, true)}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[88vh] p-0 bg-card border-border/70 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <DialogHeader className="p-5 pb-3 border-b border-border/40 shrink-0">
          <div className="flex items-center justify-between gap-2 pr-6">
            <DialogTitle className="text-base sm:text-lg font-black text-foreground flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-primary shrink-0" />
              <span>Tetos de Despesas (Diário, Semanal e Mensal)</span>
            </DialogTitle>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 shrink-0">
              {activeLimitsCount} {activeLimitsCount === 1 ? 'limite' : 'limites'}
            </span>
          </div>
          <DialogDescription className="text-xs font-medium text-muted-foreground">
            Ao definir qualquer campo (diário, semanal ou mensal), os outros dois são calculados automaticamente. Use os checkboxes para ativar ou desativar cada período.
          </DialogDescription>
        </DialogHeader>

        <div className="px-5 pt-3 pb-2 border-b border-border/40 space-y-2.5 shrink-0 bg-muted/10">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="text"
                placeholder="Filtrar categoria..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-8 pl-8 pr-8 text-xs rounded-xl bg-card"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
              {[
                { id: 'all', label: 'Todas' },
                { id: 'active', label: 'Com Teto' },
                { id: 'op', label: 'Operacionais' },
                { id: 'personal', label: 'Pessoais' },
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id as typeof filterMode)}
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition-all shrink-0 cursor-pointer ${
                    filterMode === tab.id
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-card text-muted-foreground border-border/60 hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3 custom-scrollbar">
          {!search.trim() && filterMode !== 'op' && filterMode !== 'personal' && renderGlobalRow()}

          {filteredCategories.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground italic">
              Nenhuma categoria encontrada para o filtro selecionado.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredCategories.map(cat => {
                const d = drafts[cat] || { ...DEFAULT_EMPTY_DRAFT };
                const spentDay = getCategoryRecordAmount(totals.daily, cat);
                const spentWeek = getCategoryRecordAmount(totals.weekly, cat);
                const spentMonth = getCategoryRecordAmount(totals.monthly, cat);
                const dailyLim = d.dailyEnabled ? parseInputToNum(d.daily) : undefined;
                const weeklyLim = d.weeklyEnabled ? parseInputToNum(d.weekly) : undefined;
                const monthlyLim = d.monthlyEnabled ? parseInputToNum(d.monthly) : undefined;
                const hasAnyActive = Boolean(dailyLim || weeklyLim || monthlyLim);
                const hasAnyInput = Boolean(
                  parseInputToNum(d.daily) || parseInputToNum(d.weekly) || parseInputToNum(d.monthly)
                );
                const hasDisabledWithValue =
                  (!d.dailyEnabled || !d.weeklyEnabled || !d.monthlyEnabled) && hasAnyInput;
                const isOp = isOpCat(cat);
                const isFocused = Boolean(focusCategory && cat === focusCategory);

                return (
                  <div
                    key={cat}
                    className={`rounded-xl border p-3 space-y-2 transition-colors ${
                      isFocused
                        ? 'border-primary bg-primary/[0.05] ring-1 ring-primary/30'
                        : hasAnyActive
                          ? 'border-border/80 bg-muted/25'
                          : 'border-border/50 bg-muted/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-extrabold text-foreground truncate">{cat}</span>
                          <span
                            className={`text-[8.5px] font-black uppercase px-1.5 py-0.2 rounded-sm border ${
                              isOp
                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                            }`}
                          >
                            {isOp ? 'Op' : 'Pessoal'}
                          </span>
                          {isFocused && (
                            <span className="text-[8.5px] font-black uppercase px-1.5 py-0.2 rounded-sm bg-primary text-primary-foreground">
                              Selecionada
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-muted-foreground font-mono">
                          {formatBudgetRangeLabel('daily', totals.bounds)}: {hideValues ? '•••' : formatCurrency(spentDay)} • Sem ({formatBudgetRangeLabel('weekly', totals.bounds)}):{' '}
                          {hideValues ? '•••' : formatCurrency(spentWeek)} • Mês ({formatBudgetRangeLabel('monthly', totals.bounds)}):{' '}
                          {hideValues ? '•••' : formatCurrency(spentMonth)}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {hasDisabledWithValue && (
                          <button
                            type="button"
                            onClick={() => activateAndDistributeAll(cat)}
                            className="text-[10px] font-bold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
                            title="Ativar e preencher os 3 períodos proporcionalmente"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Ativar os 3</span>
                          </button>
                        )}
                        {hasAnyInput && (
                          <button
                            type="button"
                            onClick={() => clearCategoryDraft(cat)}
                            className="text-[10px] font-bold text-muted-foreground hover:text-rose-500 inline-flex items-center gap-0.5 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                            <span>Limpar</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {renderPeriodInputs(cat, d, false)}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-border/40 flex items-center justify-between gap-2 shrink-0 bg-muted/10">
          <span className="text-[10.5px] text-muted-foreground font-medium hidden sm:inline">
            Alertas automáticos ativam em 80% e 100% do limite ativo.
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="button" size="sm" onClick={handleSave} className="font-bold">
              Salvar Tetos
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
