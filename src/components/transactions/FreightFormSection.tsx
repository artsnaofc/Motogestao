import { ChevronDown, CreditCard, Plus, Trash2, X } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CurrencyInput } from '../CurrencyInput';
import { VehicleSelect } from '../VehicleSelect';
import { FreightExpensesBudgetSummary } from '../TransactionBudgetFeedback';
import type { ExpenseBudgetsMap } from '../../lib/planningStorage';
import type { ReserveTransaction, Transaction, Vehicle } from '../../types';

export interface FreightExpenseItem {
  id: string;
  category: string;
  amount: string;
}

interface FreightFormSectionProps {
  amount: string;
  onChangeAmount: (val: string) => void;
  vehicles: Vehicle[];
  effectiveSelectedVehicleValue: string;
  onChangeVehicleId: (val: string) => void;
  showFreightExpenses: boolean;
  onToggleFreightExpenses: () => void;
  freightExpenseItems: FreightExpenseItem[];
  filledFreightExpensesCount: number;
  freightExpensesTotal: number;
  freightExpenseCategoryOptions: string[];
  onAddFreightExpenseRow: () => void;
  onUpdateFreightExpenseRow: (id: string, patch: Partial<{ category: string; amount: string }>) => void;
  onRemoveFreightExpenseRow: (id: string) => void;
  date: string;
  expenseBudgets: ExpenseBudgetsMap;
  transactions: Transaction[];
  reserveTransactions: ReserveTransaction[];
  formatCurrency: (val: number) => string;
  hideValues: boolean;
  onOpenBudgetModal: (focusCat?: string | null) => void;
}

export function FreightFormSection({
  amount,
  onChangeAmount,
  vehicles,
  effectiveSelectedVehicleValue,
  onChangeVehicleId,
  showFreightExpenses,
  onToggleFreightExpenses,
  freightExpenseItems,
  filledFreightExpensesCount,
  freightExpensesTotal,
  freightExpenseCategoryOptions,
  onAddFreightExpenseRow,
  onUpdateFreightExpenseRow,
  onRemoveFreightExpenseRow,
  date,
  expenseBudgets,
  transactions,
  reserveTransactions,
  formatCurrency,
  hideValues,
  onOpenBudgetModal,
}: FreightFormSectionProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
          Valor Total do Frete (Receita)
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground/75 font-bold text-sm">
            R$
          </div>
          <CurrencyInput
            placeholder="0,00"
            className="pl-9 h-11 rounded-xl font-bold border-border"
            value={amount}
            onChange={onChangeAmount}
            required
          />
        </div>
      </div>

      {vehicles && vehicles.length > 0 && (
        <div className="space-y-1.5 animate-fade-in">
          <VehicleSelect
            value={effectiveSelectedVehicleValue}
            onChange={(val) => onChangeVehicleId(val === '' ? '__none__' : val)}
            label="Veículo / Moto Utilizada"
            showAddOption={true}
          />
        </div>
      )}

      <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.03] overflow-hidden">
        <button
          type="button"
          onClick={onToggleFreightExpenses}
          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-amber-500/[0.05] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CreditCard className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400 truncate">
              Gastos Operacionais
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {freightExpensesTotal > 0 ? (
              <span className="text-[10.5px] font-extrabold font-mono text-amber-700 dark:text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-md">
                {filledFreightExpensesCount}{' '}
                {filledFreightExpensesCount === 1 ? 'despesa' : 'despesas'} •{' '}
                {formatCurrency(freightExpensesTotal)}
              </span>
            ) : (
              <span className="text-[9.5px] text-muted-foreground bg-muted/65 px-2 py-0.5 rounded-md font-semibold">
                Opcional
              </span>
            )}
            <ChevronDown
              className={`w-4 h-4 text-amber-600 dark:text-amber-400 transition-transform duration-200 ${
                showFreightExpenses ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>

        {showFreightExpenses && (
          <div className="px-3.5 pb-3 pt-2 border-t border-amber-500/15 space-y-2 animate-fade-in">
            <div className="space-y-1.5">
              {freightExpenseItems.map((item) => (
                <div key={item.id} className="flex items-center gap-1.5">
                  <Select
                    value={item.category}
                    onValueChange={(val) => {
                      if (val) onUpdateFreightExpenseRow(item.id, { category: String(val) });
                    }}
                  >
                    <SelectTrigger className="h-9 flex-1 min-w-0 rounded-lg px-2.5 text-xs font-bold bg-card border-border/80">
                      <SelectValue>
                        {(val) => String(val || item.category || 'Pedágio')}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {freightExpenseCategoryOptions.map(cat => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className="relative w-[118px] sm:w-[136px] shrink-0">
                    <span className="absolute inset-y-0 left-2.5 flex items-center pointer-events-none text-muted-foreground/75 font-bold text-xs">
                      R$
                    </span>
                    <CurrencyInput
                      placeholder="0,00"
                      className="pl-8 h-9 rounded-lg font-bold text-xs border-border bg-card"
                      value={item.amount}
                      onChange={(val) => onUpdateFreightExpenseRow(item.id, { amount: val })}
                    />
                  </div>

                  {(freightExpenseItems.length > 1 || Boolean(item.amount)) && (
                    <button
                      type="button"
                      onClick={() => onRemoveFreightExpenseRow(item.id)}
                      title={freightExpenseItems.length > 1 ? 'Remover despesa' : 'Limpar valor'}
                      className="h-9 w-8 shrink-0 rounded-lg border border-border/70 bg-card text-muted-foreground hover:text-rose-500 hover:border-rose-500/40 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      {freightExpenseItems.length > 1 ? (
                        <Trash2 className="w-3.5 h-3.5" />
                      ) : (
                        <X className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={onAddFreightExpenseRow}
                className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar outra despesa</span>
              </button>

              {freightExpensesTotal > 0 && (
                <span className="text-[10.5px] font-bold font-mono text-amber-700 dark:text-amber-300">
                  Total: {formatCurrency(freightExpensesTotal)}
                </span>
              )}
            </div>

            <FreightExpensesBudgetSummary
              items={freightExpenseItems}
              dateStr={date}
              budgets={expenseBudgets}
              transactions={transactions}
              reserveTransactions={reserveTransactions}
              formatCurrency={formatCurrency}
              hideValues={hideValues}
              onOpenConfig={(focusCat) => onOpenBudgetModal(focusCat ?? null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
