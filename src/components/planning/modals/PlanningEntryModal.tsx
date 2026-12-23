import React from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  CreditCard,
  ArrowUpRight,
  Wallet,
  ArrowRight,
  PiggyBank,
  Repeat,
} from 'lucide-react';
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
import { CreditCardConfig } from '../../../lib/planningStorage';
import type { CardInvoiceTarget } from '../../../types/planningCalendar';
import type { RecurrenceFrequency, Reserve } from '../../../types';

export interface PlanningEntryModalProps {
  showEntryModal: boolean;
  setShowEntryModal: (open: boolean) => void;
  entryMode: 'card' | 'bill' | 'income';
  setEntryMode: (mode: 'card' | 'bill' | 'income') => void;
  expenseCategories: string[];
  incomeCategories: string[];
  cards: CreditCardConfig[];
  selectedCardId: string;
  setSelectedCardId: (id: string) => void;
  selectedCardObj?: CreditCardConfig;
  cardInvoiceTarget: CardInvoiceTarget;
  setCardInvoiceTarget: (target: CardInvoiceTarget) => void;
  viewedMonthLabel: string;
  nextMonthLabel: string;
  entryDate: string;
  setEntryDate: (d: string) => void;
  entryTime: string;
  setEntryTime: (t: string) => void;
  entryCategory: string;
  setEntryCategory: (cat: string) => void;
  cardRepeatAuto: boolean;
  setCardRepeatAuto: (repeat: boolean) => void;
  amountInputType: 'total' | 'installment';
  setAmountInputType: (type: 'total' | 'installment') => void;
  entryAmount: string | number;
  setEntryAmount: (amt: string) => void;
  installments: string;
  setInstallments: (inst: string) => void;
  billFrequency: RecurrenceFrequency;
  setBillFrequency: (freq: RecurrenceFrequency) => void;
  cardPreview: any;
  formatCurrency: (val: number) => string;
  activeReserves: Reserve[];
  billUseReserve: boolean;
  setBillUseReserve: (use: boolean) => void;
  billReserveId: string;
  setBillReserveId: (id: string) => void;
  billRepeat: boolean;
  setBillRepeat: (repeat: boolean) => void;
  billRecurrenceMode: 'auto' | 'fixed';
  setBillRecurrenceMode: (mode: 'auto' | 'fixed') => void;
  billRepeatCount: string;
  setBillRepeatCount: (count: string) => void;
  entryDescription: string;
  setEntryDescription: (desc: string) => void;
  savingEntry: boolean;
  handleSaveEntry: (e: React.FormEvent) => Promise<void>;
  handleOpenNewCard: (fromEntry?: boolean) => void;
}

export function PlanningEntryModal({
  showEntryModal,
  setShowEntryModal,
  entryMode,
  setEntryMode,
  expenseCategories,
  incomeCategories,
  cards,
  selectedCardId,
  setSelectedCardId,
  selectedCardObj,
  cardInvoiceTarget,
  setCardInvoiceTarget,
  viewedMonthLabel,
  nextMonthLabel,
  entryDate,
  setEntryDate,
  entryTime,
  setEntryTime,
  entryCategory,
  setEntryCategory,
  cardRepeatAuto,
  setCardRepeatAuto,
  amountInputType,
  setAmountInputType,
  entryAmount,
  setEntryAmount,
  installments,
  setInstallments,
  billFrequency,
  setBillFrequency,
  cardPreview,
  formatCurrency,
  activeReserves,
  billUseReserve,
  setBillUseReserve,
  billReserveId,
  setBillReserveId,
  billRepeat,
  setBillRepeat,
  billRecurrenceMode,
  setBillRecurrenceMode,
  billRepeatCount,
  setBillRepeatCount,
  entryDescription,
  setEntryDescription,
  savingEntry,
  handleSaveEntry,
  handleOpenNewCard,
}: PlanningEntryModalProps) {
  return (
    <Dialog open={showEntryModal} onOpenChange={setShowEntryModal}>
      <DialogContent className="sm:max-w-lg rounded-3xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-black flex items-center gap-2">
            {entryMode === 'card' ? (
              <CreditCard className="w-5 h-5 text-indigo-500" />
            ) : entryMode === 'income' ? (
              <ArrowUpRight className="w-5 h-5 text-emerald-500" />
            ) : (
              <Wallet className="w-5 h-5 text-amber-500" />
            )}
            {entryMode === 'card'
              ? 'Registrar Compra no Cartão'
              : entryMode === 'income'
                ? 'Agendar Receita Prevista'
                : 'Agendar Conta / Despesa Futura'}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Ficam organizadas no calendário e alimentam a projeção do seu caixa.
          </DialogDescription>
        </DialogHeader>

        {/* 3-Way Mode Toggle */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-muted/50 rounded-xl border border-border/50">
          <button
            type="button"
            onClick={() => {
              setEntryMode('card');
              setEntryCategory(
                (expenseCategories.find(c => c.toLowerCase().includes('cart')) as string) ||
                  expenseCategories[0] ||
                  'Outras Despesas'
              );
            }}
            className={`py-2 px-1 rounded-lg text-[11px] font-black transition-colors cursor-pointer ${
              entryMode === 'card'
                ? 'bg-indigo-600 text-white'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            💳 Cartão
          </button>
          <button
            type="button"
            onClick={() => {
              setEntryMode('bill');
              setEntryCategory(expenseCategories[0] || 'Outras Despesas');
            }}
            className={`py-2 px-1 rounded-lg text-[11px] font-black transition-colors cursor-pointer ${
              entryMode === 'bill'
                ? 'bg-amber-500 text-zinc-950'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            📅 Conta a Pagar
          </button>
          <button
            type="button"
            onClick={() => {
              setEntryMode('income');
              setEntryCategory(incomeCategories[0] || 'Outras Receitas');
            }}
            className={`py-2 px-1 rounded-lg text-[11px] font-black transition-colors cursor-pointer ${
              entryMode === 'income'
                ? 'bg-emerald-600 text-white'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            💵 Receita Prevista
          </button>
        </div>

        <form onSubmit={handleSaveEntry} className="space-y-4">
          {entryMode === 'card' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Cartão Utilizado
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowEntryModal(false);
                      handleOpenNewCard(true);
                    }}
                    className="text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    + Cadastrar Cartão
                  </button>
                </div>
                {cards.length === 0 ? (
                  <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-400 font-bold">
                    Cadastre um cartão acima para calcular o vencimento automático da fatura.
                  </div>
                ) : (
                  <Select value={selectedCardId} onValueChange={setSelectedCardId}>
                    <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                      <SelectValue placeholder="Selecione o cartão...">
                        {val => {
                          const c = cards.find(item => item.id === val);
                          if (!c) return 'Selecione o cartão...';
                          return (
                            <div className="flex items-center gap-2 truncate">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: c.color }}
                              />
                              <span className="font-bold">{c.name}</span>
                              <span className="text-muted-foreground text-[10px]">
                                (Fecha {c.closingDay} • Vence {c.dueDay})
                              </span>
                            </div>
                          );
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {cards.map(c => (
                        <SelectItem key={c.id} value={c.id}>
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: c.color }}
                            />
                            <span className="font-bold">{c.name}</span>
                            <span className="text-muted-foreground text-[10px]">
                              (Fecha {c.closingDay} • Vence {c.dueDay})
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Explicit Target Invoice Month Control */}
              {selectedCardObj && (
                <div className="space-y-1.5">
                  <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Fatura de Destino (1ª Parcela)
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCardInvoiceTarget('auto')}
                      className={`py-1.5 px-2 rounded-xl border text-[10.5px] font-extrabold transition-colors cursor-pointer ${
                        cardInvoiceTarget === 'auto'
                          ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                          : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Automático
                    </button>
                    <button
                      type="button"
                      onClick={() => setCardInvoiceTarget('viewed_month')}
                      className={`py-1.5 px-2 rounded-xl border text-[10.5px] font-extrabold transition-colors cursor-pointer capitalize ${
                        cardInvoiceTarget === 'viewed_month'
                          ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                          : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Fatura {viewedMonthLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCardInvoiceTarget('next_month')}
                      className={`py-1.5 px-2 rounded-xl border text-[10.5px] font-extrabold transition-colors cursor-pointer capitalize ${
                        cardInvoiceTarget === 'next_month'
                          ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                          : 'border-border/60 bg-muted/20 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Próx. ({nextMonthLabel})
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                {entryMode === 'card'
                  ? 'Data da Compra'
                  : entryMode === 'income'
                    ? 'Data Prevista'
                    : 'Data de Vencimento'}
              </label>
              <Input
                type="date"
                value={entryDate}
                onChange={e => setEntryDate(e.target.value)}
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
                  onClick={() => setEntryTime(getCurrentLocalTimeStr())}
                  className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Agora
                </button>
              </div>
              <Input
                type="time"
                value={entryTime}
                onChange={e => setEntryTime(e.target.value)}
                className="h-10 rounded-xl text-xs font-bold tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
              Categoria
            </label>
            <Select value={entryCategory} onValueChange={setEntryCategory}>
              <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                <SelectValue>{val => val || 'Selecione a categoria'}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {(entryMode === 'income' ? incomeCategories : expenseCategories).map(cat => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {entryMode === 'card' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted/50 border border-border/50">
                <button
                  type="button"
                  onClick={() => setCardRepeatAuto(false)}
                  className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                    !cardRepeatAuto
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  💳 À vista / Parcelado
                </button>
                <button
                  type="button"
                  onClick={() => setCardRepeatAuto(true)}
                  className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                    cardRepeatAuto
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  🔄 Recorrente (Auto)
                </button>
              </div>

              {!cardRepeatAuto ? (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2 space-y-1.5">
                      <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                        {amountInputType === 'total' ? 'Valor Total da Compra (R$)' : 'Valor de Cada Parcela (R$)'}
                      </label>
                      <CurrencyInput
                        value={entryAmount}
                        onChange={setEntryAmount}
                        placeholder="0,00"
                        className="h-10 rounded-xl font-bold"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                        Parcelas
                      </label>
                      <Select value={installments} onValueChange={setInstallments}>
                        <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                          <SelectValue>{val => (val ? `${val}x` : '1x')}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 24 }, (_, idx) => String(idx + 1)).map(n => (
                            <SelectItem key={n} value={n}>
                              {n}x
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {Number(installments) > 1 && (
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setAmountInputType('total')}
                        className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                          amountInputType === 'total'
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-muted/30 border-border/60 text-muted-foreground'
                        }`}
                      >
                        Valor é o Total
                      </button>
                      <button
                        type="button"
                        onClick={() => setAmountInputType('installment')}
                        className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                          amountInputType === 'installment'
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-muted/30 border-border/60 text-muted-foreground'
                        }`}
                      >
                        Valor é da Parcela
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Valor por Ciclo (R$)
                    </label>
                    <CurrencyInput
                      value={entryAmount}
                      onChange={setEntryAmount}
                      placeholder="0,00"
                      className="h-10 rounded-xl font-bold"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Frequência
                    </label>
                    <Select value={billFrequency} onValueChange={(v: RecurrenceFrequency) => setBillFrequency(v)}>
                      <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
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
                </div>
              )}

              {cardPreview && (
                <div className="p-3 rounded-xl border border-indigo-500/25 bg-indigo-500/[0.06] text-[11px] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-black text-indigo-600 dark:text-indigo-400">
                      Vencimento ({selectedCardObj?.name}):{' '}
                      <span className="font-mono tabular-nums">
                        {format(new Date(cardPreview.first.statementDueDate + 'T12:00:00'), 'dd/MM/yyyy')}
                      </span>
                    </p>
                    <span className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400 capitalize">
                      {format(new Date(cardPreview.first.statementDueDate + 'T12:00:00'), 'MMM/yy', { locale: ptBR })}
                    </span>
                  </div>

                  {cardRepeatAuto ? (
                    <div className="space-y-1 text-foreground">
                      {Number(entryAmount) > 0 && (
                        <p className="font-semibold tabular-nums">
                          Assinatura / Recorrência {getFrequencyLabel(billFrequency)} de{' '}
                          <strong className="font-mono">{formatCurrency(Number(entryAmount))}</strong>
                        </p>
                      )}
                      {cardPreview.nextRecurringDate && (
                        <p className="text-[10.5px] text-indigo-700 dark:text-indigo-300 font-semibold leading-snug">
                          Ao quitar a fatura, renova automaticamente para{' '}
                          <strong>
                            {format(parseLocalDate(cardPreview.nextRecurringDate), 'dd/MM/yyyy')}
                          </strong>
                          .
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      {Number(entryAmount) > 0 && (
                        <p className="text-foreground font-semibold tabular-nums">
                          {cardPreview.nInst}x de{' '}
                          <strong className="font-mono">{formatCurrency(cardPreview.perInstallment)}</strong>{' '}
                          (Total: {formatCurrency(cardPreview.totalPurchase)})
                        </p>
                      )}

                      {cardPreview.nInst > 1 && (
                        <p className="text-muted-foreground tabular-nums">
                          Última parcela em{' '}
                          <strong>
                            {format(new Date(cardPreview.last.statementDueDate + 'T12:00:00'), 'dd/MM/yyyy')}
                          </strong>
                        </p>
                      )}
                    </>
                  )}

                  {cardInvoiceTarget === 'auto' && cardPreview.isAutoInDifferentMonthThanViewed && (
                    <div className="pt-1.5 border-t border-indigo-500/20 flex items-center justify-between gap-2 text-[10.5px] text-amber-700 dark:text-amber-400 font-bold">
                      <span>
                        Após fechamento (dia {selectedCardObj?.closingDay}) → vai para o mês seguinte.
                      </span>
                      <button
                        type="button"
                        onClick={() => setCardInvoiceTarget('viewed_month')}
                        className="underline font-black whitespace-nowrap cursor-pointer inline-flex items-center gap-0.5"
                      >
                        Usar {viewedMonthLabel} <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {activeReserves.length > 0 && (
                <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                      <PiggyBank className="w-3.5 h-3.5 text-amber-500" />
                      Onde debitar quando pagar?
                    </span>
                    <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-muted/60 border border-border/50">
                      <button
                        type="button"
                        onClick={() => setBillUseReserve(false)}
                        className={`px-2 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                          !billUseReserve
                            ? 'bg-card text-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Caixa Livre
                      </button>
                      <button
                        type="button"
                        onClick={() => setBillUseReserve(true)}
                        className={`px-2 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                          billUseReserve
                            ? 'bg-amber-500 text-zinc-950 shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Usar Reserva
                      </button>
                    </div>
                  </div>

                  {billUseReserve && (
                    <div className="space-y-1.5 animate-fade-in">
                      <Select value={billReserveId} onValueChange={setBillReserveId}>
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
                      <p className="text-[10px] text-muted-foreground leading-snug">
                        Fica na fatura do cartão como pendente e, ao quitar, desconta direto da reserva sem sair do Caixa Livre.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  {entryMode === 'income' ? 'Valor Previsto (R$)' : 'Valor da Conta (R$)'}
                </label>
                <CurrencyInput
                  value={entryAmount}
                  onChange={setEntryAmount}
                  placeholder="0,00"
                  className="h-10 rounded-xl font-bold"
                  required
                />
              </div>

              {/* Fonte de Pagamento: Caixa Livre vs Reserva */}
              {entryMode === 'bill' && (
                <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                      <PiggyBank className="w-3.5 h-3.5 text-amber-500" />
                      Onde debitar quando pagar?
                    </span>
                    <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-muted/60 border border-border/50">
                      <button
                        type="button"
                        onClick={() => setBillUseReserve(false)}
                        className={`px-2 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
                          !billUseReserve
                            ? 'bg-card text-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Caixa Livre
                      </button>
                      <button
                        type="button"
                        onClick={() => activeReserves.length > 0 && setBillUseReserve(true)}
                        disabled={activeReserves.length === 0}
                        className={`px-2 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer disabled:opacity-40 ${
                          billUseReserve
                            ? 'bg-amber-500 text-zinc-950 shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Usar Reserva
                      </button>
                    </div>
                  </div>

                  {billUseReserve && activeReserves.length > 0 && (
                    <div className="space-y-1.5 animate-fade-in">
                      <Select value={billReserveId} onValueChange={setBillReserveId}>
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
                      <p className="text-[10px] text-muted-foreground leading-snug">
                        Fica pendente no calendário e, ao quitar, desconta diretamente do saldo da reserva escolhida.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Recorrência Auto-renovável vs Parcelada */}
              <div className="p-3 rounded-xl border border-primary/20 bg-primary/[0.04] space-y-2.5">
                <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={billRepeat}
                    onChange={e => setBillRepeat(e.target.checked)}
                    className="h-4 w-4 rounded accent-primary cursor-pointer"
                  />
                  <Repeat className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>
                    {entryMode === 'income'
                      ? 'Receita recorrente'
                      : 'Conta recorrente (renovação automática)'}
                  </span>
                </label>

                {billRepeat && (
                  <div className="space-y-2.5 pt-2 border-t border-primary/15 animate-fade-in">
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted/50 border border-border/50">
                      <button
                        type="button"
                        onClick={() => setBillRecurrenceMode('auto')}
                        className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                          billRecurrenceMode === 'auto'
                            ? 'bg-primary text-primary-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        🔄 Auto-renovável
                      </button>
                      <button
                        type="button"
                        onClick={() => setBillRecurrenceMode('fixed')}
                        className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black transition-colors cursor-pointer ${
                          billRecurrenceMode === 'fixed'
                            ? 'bg-primary text-primary-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        📑 Parcelas fixas (Nx)
                      </button>
                    </div>

                    <div className={`grid gap-2.5 ${billRecurrenceMode === 'fixed' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      <Select value={billFrequency} onValueChange={(v: RecurrenceFrequency) => setBillFrequency(v)}>
                        <SelectTrigger className="h-10 rounded-xl bg-card text-xs font-bold">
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
                      {billRecurrenceMode === 'fixed' && (
                        <Input
                          type="number"
                          min={2}
                          max={36}
                          value={billRepeatCount}
                          onChange={e => setBillRepeatCount(e.target.value)}
                          placeholder="Qtd. repetições"
                          className="h-10 rounded-xl bg-card text-xs font-bold tabular-nums"
                        />
                      )}
                    </div>

                    {billRecurrenceMode === 'auto' ? (
                      <p className="text-[10.5px] text-indigo-700 dark:text-indigo-300 font-semibold leading-snug bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-2">
                        Cria a conta pendente para{' '}
                        <strong>
                          {entryDate ? format(parseLocalDate(entryDate), 'dd/MM/yyyy') : 'a data escolhida'}
                        </strong>
                        . Assim que for quitada, o próximo lançamento é gerado automaticamente para{' '}
                        <strong>
                          {format(
                            parseLocalDate(
                              calculateNextOccurrence(entryDate || getTodayLocalDateStr(), billFrequency, 1)
                            ),
                            'dd/MM/yyyy'
                          )}
                        </strong>
                        .
                      </p>
                    ) : (
                      <p className="text-[10px] text-muted-foreground">
                        Gera {Math.max(2, Math.min(36, Number(billRepeatCount) || 6))} lançamentos pendentes adiantados.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
              Descrição
            </label>
            <Input
              value={entryDescription}
              onChange={e => setEntryDescription(e.target.value)}
              placeholder={
                entryMode === 'card'
                  ? 'Ex: Capacete novo, Pneu traseiro, Mercado...'
                  : entryMode === 'income'
                    ? 'Ex: Repasse quinzenal, Frete fechado...'
                    : 'Ex: Aluguel, Internet, IPVA...'
              }
              className="h-10 rounded-xl text-xs font-semibold"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowEntryModal(false)}
              className="rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={savingEntry}
              className={`rounded-xl text-xs font-black text-white cursor-pointer ${
                entryMode === 'income'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {savingEntry
                ? 'Salvando...'
                : entryMode === 'card'
                  ? 'Lançar na Fatura'
                  : entryMode === 'income'
                    ? 'Agendar Receita'
                    : 'Agendar Conta'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
