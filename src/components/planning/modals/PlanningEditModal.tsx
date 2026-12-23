import React from 'react';
import { format } from 'date-fns';
import { Edit2, CreditCard, PiggyBank, Repeat } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CurrencyInput } from '../../CurrencyInput';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  calculateNextOccurrence,
  getFrequencyLabel,
  parseLocalDate,
} from '../../../lib/recurrenceUtils';
import { getCurrentLocalTimeStr } from '../../../lib/timeUtils';
import { getTodayLocalDateStr } from '../../../lib/utils';
import { computeCardStatementDueDate, CreditCardConfig } from '../../../lib/planningStorage';
import type { NormalizedPlannedItem } from '../../../types/planningCalendar';
import type { RecurrenceFrequency, Reserve } from '../../../types';

export interface PlanningEditModalProps {
  editingItem: NormalizedPlannedItem | null;
  setEditingItem: (item: NormalizedPlannedItem | null) => void;
  editingGroupSiblings: NormalizedPlannedItem[];
  editScope: 'single' | 'future' | 'all';
  setEditScope: (scope: 'single' | 'future' | 'all') => void;
  editAmount: string | number;
  setEditAmount: (amt: string) => void;
  editDate: string;
  setEditDate: (d: string) => void;
  editTime: string;
  setEditTime: (t: string) => void;
  editCategory: string;
  setEditCategory: (c: string) => void;
  editStatus: 'paid' | 'pending';
  setEditStatus: (s: 'paid' | 'pending') => void;
  cards: CreditCardConfig[];
  editCardId: string;
  setEditCardId: (id: string) => void;
  editOriginalDate: string;
  currentMonthKey: string;
  nextMonthKey: string;
  viewedMonthLabel: string;
  nextMonthLabel: string;
  activeReserves: Reserve[];
  editUseReserve: boolean;
  setEditUseReserve: (use: boolean) => void;
  editReserveId: string;
  setEditReserveId: (id: string) => void;
  editIsRecurring: boolean;
  setEditIsRecurring: (rec: boolean) => void;
  editRecurrenceMode: 'auto' | 'fixed';
  setEditRecurrenceMode: (mode: 'auto' | 'fixed') => void;
  editRecurrenceFrequency: RecurrenceFrequency;
  setEditRecurrenceFrequency: (f: RecurrenceFrequency) => void;
  editInstallmentCount: string;
  setEditInstallmentCount: (cnt: string) => void;
  editInstallmentAmountMode: 'total' | 'installment';
  setEditInstallmentAmountMode: (mode: 'total' | 'installment') => void;
  editDescription: string;
  setEditDescription: (d: string) => void;
  savingEdit: boolean;
  handleSaveEditItem: (e: React.FormEvent) => Promise<void>;
  expenseCategories: string[];
  incomeCategories: string[];
  formatCurrency: (val: number) => string;
}

export function PlanningEditModal({
  editingItem,
  setEditingItem,
  editingGroupSiblings,
  editScope,
  setEditScope,
  editAmount,
  setEditAmount,
  editDate,
  setEditDate,
  editTime,
  setEditTime,
  editCategory,
  setEditCategory,
  editStatus,
  setEditStatus,
  cards,
  editCardId,
  setEditCardId,
  editOriginalDate,
  currentMonthKey,
  nextMonthKey,
  viewedMonthLabel,
  nextMonthLabel,
  activeReserves,
  editUseReserve,
  setEditUseReserve,
  editReserveId,
  setEditReserveId,
  editIsRecurring,
  setEditIsRecurring,
  editRecurrenceMode,
  setEditRecurrenceMode,
  editRecurrenceFrequency,
  setEditRecurrenceFrequency,
  editInstallmentCount,
  setEditInstallmentCount,
  editInstallmentAmountMode,
  setEditInstallmentAmountMode,
  editDescription,
  setEditDescription,
  savingEdit,
  handleSaveEditItem,
  expenseCategories,
  incomeCategories,
  formatCurrency,
}: PlanningEditModalProps) {
  return (
    <Dialog open={editingItem !== null} onOpenChange={open => !open && setEditingItem(null)}>
      <DialogContent className="sm:max-w-lg rounded-3xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-black flex items-center gap-2">
            <Edit2 className="w-4 h-4 text-primary" />
            {editingItem?.kind === 'income' ? 'Editar Receita Prevista' : 'Editar Conta / Fatura'}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Altere valor, data de vencimento, descrição, cartão, parcelamento ou recorrência.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSaveEditItem} className="space-y-4 pt-1">
          {editingGroupSiblings.length > 1 && (
            <div className="p-3 rounded-xl border border-indigo-500/30 bg-indigo-500/[0.06] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  Escopo da Edição ({editingGroupSiblings.length} lançamentos no grupo)
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-muted/60 border border-border/50">
                <button
                  type="button"
                  onClick={() => setEditScope('single')}
                  className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                    editScope === 'single'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Só este
                </button>
                <button
                  type="button"
                  onClick={() => setEditScope('future')}
                  className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                    editScope === 'future'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Este e próximos
                </button>
                <button
                  type="button"
                  onClick={() => setEditScope('all')}
                  className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                    editScope === 'all'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Todos ({editingGroupSiblings.length})
                </button>
              </div>
              <p className="text-[10px] text-muted-foreground leading-snug">
                {editScope === 'single'
                  ? 'Aplica as mudanças somente neste lançamento, mantendo as outras parcelas intactas.'
                  : editScope === 'future'
                    ? 'Atualiza este lançamento e todas as parcelas seguintes do grupo.'
                    : `Aplica valor, descrição, categoria, cartão e reserva para todas as ${editingGroupSiblings.length} parcelas do grupo.`}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Valor (R$)
              </label>
              <CurrencyInput
                value={editAmount}
                onChange={setEditAmount}
                className="h-10 rounded-xl font-bold"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                {editingItem?.kind === 'income' ? 'Data Prevista' : 'Vencimento'}
              </label>
              <Input
                type="date"
                value={editDate}
                onChange={e => setEditDate(e.target.value)}
                className="h-10 rounded-xl text-xs font-bold tabular-nums"
                required
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Hora
                </label>
                <button
                  type="button"
                  onClick={() => setEditTime(getCurrentLocalTimeStr())}
                  className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Agora
                </button>
              </div>
              <Input
                type="time"
                value={editTime}
                onChange={e => setEditTime(e.target.value)}
                className="h-10 rounded-xl text-xs font-bold tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Categoria
              </label>
              <Select value={editCategory} onValueChange={setEditCategory}>
                <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                  <SelectValue>{val => val || 'Selecione a categoria'}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {Array.from(
                    new Set([
                      ...(editingItem?.kind === 'income' ? incomeCategories : expenseCategories),
                      ...(editCategory ? [editCategory] : []),
                    ])
                  ).map(c => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Status
              </label>
              <Select value={editStatus} onValueChange={(v: 'paid' | 'pending') => setEditStatus(v)}>
                <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                  <SelectValue>
                    {v =>
                      editingItem?.kind === 'income'
                        ? v === 'paid'
                          ? 'Recebida (No Caixa)'
                          : 'Prevista (A Receber)'
                        : v === 'paid'
                          ? 'Quitado (Pago)'
                          : 'Pendente (A pagar)'
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">
                    {editingItem?.kind === 'income' ? 'Prevista (A Receber)' : 'Pendente (A pagar)'}
                  </SelectItem>
                  <SelectItem value="paid">
                    {editingItem?.kind === 'income' ? 'Recebida (No Caixa)' : 'Quitado (Pago)'}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {editingItem?.kind !== 'income' && cards.length > 0 && (() => {
            const selectedEditCardObj = editCardId !== '__none__' ? cards.find(c => c.id === editCardId) || null : null;
            const cycleDueDate = selectedEditCardObj
              ? computeCardStatementDueDate(
                  editOriginalDate || editDate || getTodayLocalDateStr(),
                  selectedEditCardObj.closingDay,
                  selectedEditCardObj.dueDay,
                  1
                ).statementDueDate
              : null;
            const viewedMonthDueDate = selectedEditCardObj
              ? computeCardStatementDueDate(
                  editOriginalDate || editDate || getTodayLocalDateStr(),
                  selectedEditCardObj.closingDay,
                  selectedEditCardObj.dueDay,
                  1,
                  { forceFirstStatementMonthKey: currentMonthKey }
                ).statementDueDate
              : null;
            const nextMonthDueDate = selectedEditCardObj
              ? computeCardStatementDueDate(
                  editOriginalDate || editDate || getTodayLocalDateStr(),
                  selectedEditCardObj.closingDay,
                  selectedEditCardObj.dueDay,
                  1,
                  { forceFirstStatementMonthKey: nextMonthKey }
                ).statementDueDate
              : null;

            return (
              <div className="space-y-2">
                <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-indigo-500" />
                  Cartão Vinculado (Fatura)
                </label>
                <Select
                  value={editCardId}
                  onValueChange={newCardId => {
                    const prevCardId = editCardId;
                    setEditCardId(newCardId);
                    if (newCardId !== '__none__' && prevCardId === '__none__') {
                      const targetCard = cards.find(c => c.id === newCardId);
                      if (targetCard) {
                        const { statementDueDate } = computeCardStatementDueDate(
                          editOriginalDate || editDate || getTodayLocalDateStr(),
                          targetCard.closingDay,
                          targetCard.dueDay,
                          1
                        );
                        setEditDate(statementDueDate);
                      }
                    } else if (newCardId === '__none__' && editOriginalDate) {
                      setEditDate(editOriginalDate);
                    }
                  }}
                >
                  <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                    <SelectValue placeholder="Nenhum (Conta avulsa)">
                      {val => {
                        if (val === '__none__' || !val) return 'Nenhum (Conta avulsa)';
                        const c = cards.find(card => card.id === val);
                        if (!c) return 'Nenhum (Conta avulsa)';
                        return (
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: c.color }}
                            />
                            <span>{c.name}</span>
                          </div>
                        );
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Nenhum (Conta avulsa)</SelectItem>
                    {cards.map(c => (
                      <SelectItem key={c.id} value={c.id}>
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: c.color }}
                          />
                          <span>{c.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {selectedEditCardObj && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {cycleDueDate && (
                      <button
                        type="button"
                        onClick={() => setEditDate(cycleDueDate)}
                        className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors ${
                          editDate === cycleDueDate
                            ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                            : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Ciclo ({format(parseLocalDate(cycleDueDate), 'dd/MM')})
                      </button>
                    )}
                    {viewedMonthDueDate && viewedMonthDueDate !== cycleDueDate && (
                      <button
                        type="button"
                        onClick={() => setEditDate(viewedMonthDueDate)}
                        className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer capitalize transition-colors ${
                          editDate === viewedMonthDueDate
                            ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                            : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Fatura {viewedMonthLabel} ({format(parseLocalDate(viewedMonthDueDate), 'dd/MM')})
                      </button>
                    )}
                    {nextMonthDueDate && nextMonthDueDate !== cycleDueDate && (
                      <button
                        type="button"
                        onClick={() => setEditDate(nextMonthDueDate)}
                        className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer capitalize transition-colors ${
                          editDate === nextMonthDueDate
                            ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                            : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Próx. {nextMonthLabel} ({format(parseLocalDate(nextMonthDueDate), 'dd/MM')})
                      </button>
                    )}
                    {editOriginalDate && editOriginalDate !== cycleDueDate && (
                      <button
                        type="button"
                        onClick={() => setEditDate(editOriginalDate)}
                        className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors ${
                          editDate === editOriginalDate
                            ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                            : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Original ({format(parseLocalDate(editOriginalDate), 'dd/MM')})
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Pagar usando Reserva */}
          {editingItem?.kind === 'expense' && activeReserves.length > 0 && (
            <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                  <PiggyBank className="w-3.5 h-3.5 text-amber-500" />
                  Forma de Pagamento
                </span>
                <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-muted/60 border border-border/50">
                  <button
                    type="button"
                    onClick={() => setEditUseReserve(false)}
                    className={`px-2 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                      !editUseReserve
                        ? 'bg-card text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Caixa Livre
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditUseReserve(true)}
                    className={`px-2 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                      editUseReserve
                        ? 'bg-amber-500 text-zinc-950 shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Usar Reserva
                  </button>
                </div>
              </div>
              {editUseReserve && (
                <div className="space-y-1.5">
                  <Select value={editReserveId} onValueChange={setEditReserveId}>
                    <SelectTrigger className="h-9 rounded-xl bg-card text-xs font-bold">
                      <SelectValue placeholder="Selecione a reserva...">
                        {val => {
                          const found = activeReserves.find(r => r.id === val);
                          return found
                            ? `${found.name} (Saldo: ${formatCurrency(found.saldo_atual || 0)})`
                            : 'Selecione a reserva...';
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {activeReserves.map(r => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name} • Saldo: {formatCurrency(r.saldo_atual || 0)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {editCardId !== '__none__' && (
                    <p className="text-[10px] text-muted-foreground leading-snug">
                      O item continua aparecendo na fatura do cartão, porém o valor sai do saldo desta reserva ao quitar.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Recorrência / Parcelamento no Modal de Edição */}
          <div className="p-3 rounded-xl border border-primary/20 bg-primary/[0.04] space-y-2.5">
            <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer select-none">
              <input
                type="checkbox"
                checked={editIsRecurring}
                onChange={e => {
                  const checked = e.target.checked;
                  setEditIsRecurring(checked);
                  if (checked && !editIsRecurring) {
                    setEditRecurrenceMode(
                      editingGroupSiblings.length > 1 ||
                        Number(editingItem?.rawTx?.installment_total || editingItem?.rawTx?.recurrence_installments || 0) > 1
                        ? 'fixed'
                        : 'auto'
                    );
                  }
                }}
                className="h-4 w-4 rounded accent-primary cursor-pointer"
              />
              <Repeat className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>
                {editingGroupSiblings.length > 1
                  ? 'Parcelamento / Recorrência ativa'
                  : 'Converter em Recorrente ou Parcelado'}
              </span>
            </label>

            {editIsRecurring && (
              <div className="space-y-2.5 pt-2 border-t border-primary/15">
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted/50 border border-border/50">
                  <button
                    type="button"
                    onClick={() => setEditRecurrenceMode('auto')}
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                      editRecurrenceMode === 'auto'
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    🔄 Recorrente (Auto)
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditRecurrenceMode('fixed')}
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                      editRecurrenceMode === 'fixed'
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    📑 Parcelas fixas (Nx)
                  </button>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Frequência
                  </label>
                  <Select
                    value={editRecurrenceFrequency}
                    onValueChange={(v: RecurrenceFrequency) => setEditRecurrenceFrequency(v)}
                  >
                    <SelectTrigger className="h-9 rounded-xl bg-card text-xs font-bold">
                      <SelectValue>
                        {val => getFrequencyLabel(val as RecurrenceFrequency)}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">Semanal</SelectItem>
                      <SelectItem value="biweekly">Quinzenal</SelectItem>
                      <SelectItem value="monthly">Mensal</SelectItem>
                      <SelectItem value="bimonthly">Bimestral</SelectItem>
                      <SelectItem value="quarterly">Trimestral</SelectItem>
                      <SelectItem value="semiannual">Semestral</SelectItem>
                      <SelectItem value="yearly">Anual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {editRecurrenceMode === 'fixed' && editingGroupSiblings.length <= 1 && (() => {
                  const nInst = Math.max(2, Math.min(36, Number(editInstallmentCount) || 6));
                  const rawVal = Number(editAmount) || 0;
                  const perInst =
                    editInstallmentAmountMode === 'total'
                      ? Math.floor((rawVal / nInst) * 100) / 100
                      : rawVal;
                  const totalAmt =
                    editInstallmentAmountMode === 'total' ? rawVal : Math.round(rawVal * nInst * 100) / 100;
                  const lastInstDate = calculateNextOccurrence(
                    editDate || getTodayLocalDateStr(),
                    editRecurrenceFrequency,
                    nInst - 1
                  );
                  return (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                          Qtd. de Parcelas
                        </label>
                        <div className="flex items-center gap-1">
                          {['2', '3', '6', '12'].map(preset => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setEditInstallmentCount(preset)}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-black border cursor-pointer transition-colors ${
                                editInstallmentCount === preset
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-card border-border/60 text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            {preset}x
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <Input
                        type="number"
                        min={2}
                        max={36}
                        value={editInstallmentCount}
                        onChange={e => setEditInstallmentCount(e.target.value)}
                        className="h-9 rounded-xl bg-card text-xs font-bold tabular-nums"
                      />
                      <div className="col-span-2 grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-muted/60 border border-border/50">
                        <button
                          type="button"
                          onClick={() => setEditInstallmentAmountMode('installment')}
                          className={`px-1.5 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-colors ${
                            editInstallmentAmountMode === 'installment'
                              ? 'bg-card text-foreground shadow-xs'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          Valor da Parcela
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditInstallmentAmountMode('total')}
                          className={`px-1.5 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-colors ${
                            editInstallmentAmountMode === 'total'
                              ? 'bg-card text-foreground shadow-xs'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          Dividir Total em {nInst}x
                        </button>
                      </div>
                    </div>

                    {rawVal > 0 && (
                      <p className="text-[10.5px] text-indigo-700 dark:text-indigo-300 font-semibold leading-snug bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-2">
                        Gera <strong>{nInst}x</strong> de{' '}
                        <strong className="font-mono">{formatCurrency(perInst)}</strong> (Total:{' '}
                        <strong className="font-mono">{formatCurrency(totalAmt)}</strong>) • última em{' '}
                        <strong>{format(parseLocalDate(lastInstDate), 'dd/MM/yyyy')}</strong>.
                      </p>
                    )}
                  </div>
                );
              })()}

              {editRecurrenceMode === 'auto' && (
                <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold leading-snug">
                  Ao quitar este lançamento, o próximo será gerado automaticamente para{' '}
                  <strong>
                    {format(
                      parseLocalDate(
                        calculateNextOccurrence(editDate || getTodayLocalDateStr(), editRecurrenceFrequency, 1)
                      ),
                      'dd/MM/yyyy'
                    )}
                  </strong>
                  .
                </p>
              )}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
            Descrição
          </label>
          <Input
            value={editDescription}
            onChange={e => setEditDescription(e.target.value)}
            className="h-10 rounded-xl text-xs font-semibold"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setEditingItem(null)}
            className="rounded-xl text-xs font-bold cursor-pointer"
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={savingEdit} className="rounded-xl text-xs font-black cursor-pointer">
            {savingEdit ? 'Salvando...' : 'Salvar Alterações'}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
  );
}
