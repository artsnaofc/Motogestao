import { format } from 'date-fns';
import { AlertCircle, CreditCard, PiggyBank, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CurrencyInput } from '../CurrencyInput';
import { VehicleSelect } from '../VehicleSelect';
import { TransactionBudgetFeedback } from '../TransactionBudgetFeedback';
import { getCategoryIcon } from './transactionFormUtils';
import { getFrequencyLabel, parseLocalDate } from '../../lib/recurrenceUtils';
import {
  CreditCardConfig,
  ExpenseBudgetsMap,
  isCreditCardCategoryName,
} from '../../lib/planningStorage';
import {
  getBudgetSeverityStyles,
  getCategoryBudgetStatuses,
  getMostCriticalBudgetStatus,
  ExpenseWindowTotals,
} from '../../lib/budgetUtils';
import type {
  GlobalPeriod,
  PaymentStatus,
  RecurrenceFrequency,
  Reserve,
  ReserveTransaction,
  Transaction,
  Vehicle,
} from '../../types';

interface CardPurchasePreview {
  nInst: number;
  totalPurchase: number;
  perInstallment: number;
  first: { statementDueDate: string };
  last: { statementDueDate: string };
  nextRecurringDate: string | null;
}

interface ExpenseIncomeFormSectionProps {
  activeTab: 'despesa' | 'avulso';
  amount: string;
  onChangeAmount: (val: string) => void;
  vehicles: Vehicle[];
  isCurrentCategoryVehicleRelated: boolean;
  effectiveSelectedVehicleValue: string;
  onChangeVehicleId: (val: string) => void;
  category: string;
  onSelectCategory: (cat: string) => void;
  globalPeriod: GlobalPeriod;
  getCategoryPeriodTotal: (catName: string) => number | null;
  categoriesList: string[];
  categoryIcons?: Record<string, string> | null;
  expenseBudgets: ExpenseBudgetsMap;
  expenseWindowTotals: ExpenseWindowTotals;
  date: string;
  paymentStatus: PaymentStatus;
  transactions: Transaction[];
  reserveTransactions: ReserveTransaction[];
  formatCurrency: (val: number) => string;
  hideValues: boolean;
  onOpenBudgetModal: (focusCat?: string | null) => void;
  // Credit card section
  isCardCategorySelected: boolean;
  registeredCards: CreditCardConfig[];
  selectedCardId: string;
  onSelectCardId: (id: string) => void;
  selectedCardObj: CreditCardConfig | null;
  cardIsRecurring: boolean;
  onChangeCardIsRecurring: (val: boolean) => void;
  cardRecurrenceFrequency: RecurrenceFrequency;
  onChangeCardRecurrenceFrequency: (val: RecurrenceFrequency) => void;
  cardInstallments: string;
  onChangeCardInstallments: (val: string) => void;
  cardAmountMode: 'total' | 'installment';
  onChangeCardAmountMode: (val: 'total' | 'installment') => void;
  cardPurchasePreview: CardPurchasePreview | null;
  onNavigatePlanning: () => void;
  // Reserve allocation section
  activeReservesList: Reserve[];
  selectedDeductReserve: Reserve | null;
  suggestedExpenseReserve: Reserve | null;
  deductFromReserve: boolean;
  onChangeDeductFromReserve: (val: boolean) => void;
  onChangeDeductReserveId: (id: string) => void;
}

export function ExpenseIncomeFormSection({
  activeTab,
  amount,
  onChangeAmount,
  vehicles,
  isCurrentCategoryVehicleRelated,
  effectiveSelectedVehicleValue,
  onChangeVehicleId,
  category,
  onSelectCategory,
  globalPeriod,
  getCategoryPeriodTotal,
  categoriesList,
  categoryIcons,
  expenseBudgets,
  expenseWindowTotals,
  date,
  paymentStatus,
  transactions,
  reserveTransactions,
  formatCurrency,
  hideValues,
  onOpenBudgetModal,
  isCardCategorySelected,
  registeredCards,
  selectedCardId,
  onSelectCardId,
  selectedCardObj,
  cardIsRecurring,
  onChangeCardIsRecurring,
  cardRecurrenceFrequency,
  onChangeCardRecurrenceFrequency,
  cardInstallments,
  onChangeCardInstallments,
  cardAmountMode,
  onChangeCardAmountMode,
  cardPurchasePreview,
  onNavigatePlanning,
  activeReservesList,
  selectedDeductReserve,
  suggestedExpenseReserve,
  deductFromReserve,
  onChangeDeductFromReserve,
  onChangeDeductReserveId,
}: ExpenseIncomeFormSectionProps) {
  return (
    <>
      <div className="space-y-2">
        <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
          Valor (R$)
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

      {vehicles && vehicles.length > 0 && isCurrentCategoryVehicleRelated && (
        <div className="space-y-1.5 pt-1 animate-fade-in">
          <VehicleSelect
            value={effectiveSelectedVehicleValue}
            onChange={(val) => onChangeVehicleId(val === '' ? '__none__' : val)}
            label="Veículo / Moto Vinculada"
            showAddOption={true}
          />
        </div>
      )}

      <div className="space-y-3">
        <div className="flex justify-between items-center flex-wrap gap-1.5 mb-1">
          <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
            Escolha a Categoria
          </label>
          <div className="flex items-center gap-1.5 flex-wrap">
            {category && globalPeriod !== 'all' && (
              <span className="text-[10px] text-muted-foreground bg-muted p-1 px-2 rounded-md font-semibold">
                Gasto {globalPeriod === 'today' ? 'hoje' : globalPeriod === 'week' ? 'na semana' : 'no mês'}:{' '}
                <span className="font-extrabold text-foreground">
                  {formatCurrency(getCategoryPeriodTotal(category) || 0)}
                </span>
              </span>
            )}
            {activeTab === 'despesa' && (
              <button
                type="button"
                onClick={() => onOpenBudgetModal(category || null)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border/70 bg-muted/40 hover:bg-muted text-[10px] font-extrabold text-foreground transition-colors cursor-pointer"
                title="Configurar tetos diário, semanal e mensal"
              >
                <SlidersHorizontal className="w-3 h-3 text-primary" />
                <span>Tetos</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 xs:grid-cols-3 md:grid-cols-4 gap-2">
          {categoriesList.map(cat => {
            const Icon = getCategoryIcon(cat, categoryIcons, activeTab === 'despesa');
            const isSelected = category === cat;
            const catCapCritical =
              activeTab === 'despesa'
                ? getMostCriticalBudgetStatus(
                    getCategoryBudgetStatuses(cat, expenseBudgets, expenseWindowTotals)
                  )
                : null;
            const capStyles = catCapCritical
              ? getBudgetSeverityStyles(catCapCritical.severity)
              : null;

            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`relative flex flex-col items-center justify-center p-3 rounded-xl border transition-all duration-200 cursor-pointer gap-2 ${
                  isSelected
                    ? 'bg-primary/10 border-primary text-primary shadow-sm scale-[1.02]'
                    : 'bg-card border-border text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                }`}
              >
                {catCapCritical && capStyles && (
                  <span
                    className={`absolute top-1.5 right-1.5 px-1.5 py-0.2 rounded-md border text-[8.5px] font-black leading-tight ${capStyles.badge}`}
                    title={`Teto ${catCapCritical.label}: ${Math.round(catCapCritical.pct)}%`}
                  >
                    {catCapCritical.shortLabel} {Math.round(catCapCritical.pct)}%
                  </span>
                )}
                <div className={`p-2 rounded-lg ${isSelected ? 'bg-primary/20' : 'bg-muted/50'}`}>
                  <Icon className="w-5 h-5 md:w-6 md:h-6" />
                </div>
                <span className="text-[10px] font-bold text-center line-clamp-1">{cat}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'despesa' && category && (
          <TransactionBudgetFeedback
            category={category}
            amount={Number(amount) || 0}
            dateStr={date}
            isPending={paymentStatus === 'pending'}
            budgets={expenseBudgets}
            transactions={transactions}
            reserveTransactions={reserveTransactions}
            formatCurrency={formatCurrency}
            hideValues={hideValues}
            onOpenConfig={(focusCat) => onOpenBudgetModal(focusCat ?? null)}
          />
        )}
      </div>

      {/* Seleção de Cartão de Crédito Cadastrado */}
      {isCardCategorySelected && (
        <div className="p-4 rounded-xl border border-purple-500/30 bg-purple-500/[0.06] space-y-3.5 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-purple-500/15 text-purple-500">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-black text-foreground">Selecionar Cartão Cadastrado</h4>
                <p className="text-[10px] text-muted-foreground">
                  O vencimento da fatura e as parcelas caem automaticamente no Calendário.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onNavigatePlanning}
              className="text-[11px] font-extrabold text-purple-500 hover:underline cursor-pointer"
            >
              Gerenciar Cartões →
            </button>
          </div>

          {registeredCards.length === 0 ? (
            <div className="p-3 rounded-xl border border-dashed border-purple-500/40 bg-card/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted-foreground">
                Nenhum cartão cadastrado ainda. Cadastre em Calendário &amp; Cartões para vincular automaticamente.
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onNavigatePlanning}
                className="h-8 rounded-lg text-xs font-extrabold border-purple-500/30 text-purple-600 dark:text-purple-400 shrink-0 cursor-pointer"
              >
                Cadastrar Cartão
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-2">
                {registeredCards.map(card => {
                  const active = selectedCardId === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => onSelectCardId(card.id)}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-purple-500 bg-purple-500/15 ring-1 ring-purple-500/30 shadow-xs'
                          : 'border-border/70 bg-card hover:bg-muted/40'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: card.color }}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-foreground truncate">{card.name}</p>
                        <p className="text-[9.5px] font-semibold text-muted-foreground">
                          Fecha {card.closingDay} • Vence {card.dueDay}
                        </p>
                      </div>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => onSelectCardId('__none__')}
                  className={`flex items-center justify-center p-2.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                    selectedCardId === '__none__'
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border/60 bg-card/50 text-muted-foreground hover:bg-muted/40'
                  }`}
                >
                  Sem vínculo de cartão
                </button>
              </div>

              {selectedCardObj && (
                <div className="space-y-3 pt-2 border-t border-purple-500/20">
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted/50 border border-border/50">
                    <button
                      type="button"
                      onClick={() => onChangeCardIsRecurring(false)}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-black transition-colors cursor-pointer ${
                        !cardIsRecurring
                          ? 'bg-purple-600 text-white shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      💳 À vista / Parcelado
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeCardIsRecurring(true)}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-black transition-colors cursor-pointer ${
                        cardIsRecurring
                          ? 'bg-purple-600 text-white shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      🔄 Recorrente (Auto)
                    </button>
                  </div>

                  {cardIsRecurring ? (
                    <div className="space-y-2">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                          Frequência da Assinatura / Recorrência
                        </label>
                        <Select
                          value={cardRecurrenceFrequency}
                          onValueChange={(val: RecurrenceFrequency) => onChangeCardRecurrenceFrequency(val)}
                        >
                          <SelectTrigger className="h-9 rounded-xl bg-card text-xs font-bold">
                            <SelectValue>
                              {val => getFrequencyLabel(val as RecurrenceFrequency)}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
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
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                          Parcelas no Cartão
                        </label>
                        <Select value={cardInstallments} onValueChange={onChangeCardInstallments}>
                          <SelectTrigger className="h-9 rounded-xl bg-card text-xs font-bold">
                            <SelectValue>
                              {(val) => (val === '1' ? '1x (À vista na fatura)' : `${val || 1}x mensais`)}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: 24 }, (_, idx) => String(idx + 1)).map(n => (
                              <SelectItem key={n} value={n}>
                                {n === '1' ? '1x (À vista na fatura)' : `${n}x mensais`}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {Number(cardInstallments) > 1 && (
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                            Valor Informado Acima é:
                          </label>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => onChangeCardAmountMode('total')}
                              className={`h-9 rounded-xl border text-[11px] font-bold cursor-pointer transition-all ${
                                cardAmountMode === 'total'
                                  ? 'bg-purple-600 text-white border-purple-600'
                                  : 'bg-card border-border text-muted-foreground'
                              }`}
                            >
                              Total ({cardInstallments}x)
                            </button>
                            <button
                              type="button"
                              onClick={() => onChangeCardAmountMode('installment')}
                              className={`h-9 rounded-xl border text-[11px] font-bold cursor-pointer transition-all ${
                                cardAmountMode === 'installment'
                                  ? 'bg-purple-600 text-white border-purple-600'
                                  : 'bg-card border-border text-muted-foreground'
                              }`}
                            >
                              Por Parcela
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {cardPurchasePreview && (
                    <div className="p-2.5 rounded-xl bg-card/80 border border-purple-500/20 text-[11px] space-y-0.5">
                      <div className="flex flex-wrap items-center justify-between gap-1 font-bold text-foreground">
                        <span className="text-purple-500 font-black">
                          Fatura {selectedCardObj.name}{' '}
                          {cardIsRecurring ? `• Recorrente (${getFrequencyLabel(cardRecurrenceFrequency)})` : ''}
                        </span>
                        {Number(amount) > 0 && (
                          <span className="font-mono">
                            {cardIsRecurring ? (
                              `${formatCurrency(cardPurchasePreview.perInstallment)} / ciclo`
                            ) : (
                              <>
                                {cardPurchasePreview.nInst}x de {formatCurrency(cardPurchasePreview.perInstallment)}
                                {cardPurchasePreview.nInst > 1
                                  ? ` (Total ${formatCurrency(cardPurchasePreview.totalPurchase)})`
                                  : ''}
                              </>
                            )}
                          </span>
                        )}
                      </div>
                      {cardIsRecurring ? (
                        <p className="text-muted-foreground text-[10.5px]">
                          1ª cobrança cai em{' '}
                          <strong className="text-foreground">
                            {format(parseLocalDate(cardPurchasePreview.first.statementDueDate), 'dd/MM/yyyy')}
                          </strong>
                          {cardPurchasePreview.nextRecurringDate && (
                            <>
                              {' '}• Ao quitar, renova automaticamente para{' '}
                              <strong className="text-foreground">
                                {format(parseLocalDate(cardPurchasePreview.nextRecurringDate), 'dd/MM/yyyy')}
                              </strong>
                            </>
                          )}
                        </p>
                      ) : (
                        <p className="text-muted-foreground text-[10.5px]">
                          {cardPurchasePreview.nInst > 1 ? '1ª parcela' : 'Vencimento'} cai em{' '}
                          <strong className="text-foreground">
                            {format(parseLocalDate(cardPurchasePreview.first.statementDueDate), 'dd/MM/yyyy')}
                          </strong>
                          {cardPurchasePreview.nInst > 1 && (
                            <>
                              {' '}• Última em{' '}
                              <strong className="text-foreground">
                                {format(parseLocalDate(cardPurchasePreview.last.statementDueDate), 'dd/MM/yyyy')}
                              </strong>
                            </>
                          )}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Alocação por Reserva */}
      {activeTab === 'despesa' && activeReservesList.length > 0 && selectedDeductReserve && (
        <div className="p-3.5 rounded-xl border border-indigo-500/30 bg-indigo-500/[0.06] space-y-2.5 animate-fade-in">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={deductFromReserve}
              onChange={(e) => onChangeDeductFromReserve(e.target.checked)}
              className="h-4 w-4 mt-0.5 rounded border-border text-indigo-600 accent-indigo-600 cursor-pointer"
            />
            <div className="flex-1 space-y-0.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-extrabold text-foreground flex items-center gap-1.5">
                  <PiggyBank className="w-3.5 h-3.5 text-indigo-500" />
                  Pagar usando a reserva{' '}
                  <strong className="text-indigo-600 dark:text-indigo-400">
                    {selectedDeductReserve.name}
                  </strong>
                  ?
                </span>
                <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-card border border-border/70 text-foreground">
                  Saldo: {formatCurrency(selectedDeductReserve.saldo_atual || 0)}
                </span>
              </div>
              <p className="text-[10.5px] text-muted-foreground leading-snug">
                {selectedCardObj ? (
                  <>
                    Ao marcar, as parcelas entram na fatura do <strong>{selectedCardObj.name}</strong> sendo
                    pagas com o saldo da reserva (sem descontar do caixa livre).
                  </>
                ) : suggestedExpenseReserve ? (
                  <>
                    Detectamos uma reserva compatível com <strong>{category}</strong>. Ao marcar, o gasto usa
                    o saldo da reserva sem descontar do caixa livre.
                  </>
                ) : (
                  <>Ao marcar, esta conta será abatida da reserva selecionada (sem descontar do seu caixa livre).</>
                )}
              </p>
            </div>
          </label>

          {deductFromReserve && activeReservesList.length >= 1 && (
            <div className="pt-2 border-t border-indigo-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                Reserva selecionada:
              </span>
              <Select value={selectedDeductReserve.id} onValueChange={onChangeDeductReserveId}>
                <SelectTrigger className="h-8 text-xs font-bold rounded-lg bg-card sm:w-[240px]">
                  <SelectValue>
                    {(val) => {
                      const found = activeReservesList.find(r => r.id === val);
                      return found
                        ? `${found.name} (${formatCurrency(found.saldo_atual || 0)})`
                        : 'Selecione a reserva...';
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="text-xs">
                  {activeReservesList.map(r => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name} ({formatCurrency(r.saldo_atual || 0)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {deductFromReserve && Number(amount) > Number(selectedDeductReserve.saldo_atual || 0) && (
            <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span>
                Atenção: o valor informado excede o saldo disponível da reserva (o saldo ficará zerado).
              </span>
            </p>
          )}
        </div>
      )}
    </>
  );
}

// Re-export helper so callers can cleanly keep card logic DRY
export { isCreditCardCategoryName };
