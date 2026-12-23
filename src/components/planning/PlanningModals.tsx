import React from 'react';
import { PlanningCardModal } from './modals/PlanningCardModal';
import { PlanningEntryModal } from './modals/PlanningEntryModal';
import { PlanningEditModal } from './modals/PlanningEditModal';
import { PlanningActionModals } from './modals/PlanningActionModals';
import { RescheduleModal } from './RescheduleModal';
import { CardInvoiceModal } from './CardInvoiceModal';
import { BudgetLimitsModal } from '../BudgetLimitsModal';
import { CreditCardBrand, CreditCardConfig, ExpenseBudgetsMap } from '../../lib/planningStorage';
import type { CardInvoiceTarget, NormalizedPlannedItem } from '../../types/planningCalendar';
import type { RecurrenceFrequency, Reserve, UserSettings } from '../../types';
import type { RescheduleChoice } from './RescheduleModal';
import type { CardEntryPreset } from './cardInvoiceUtils';

export interface PlanningModalsProps {
  // Card modal
  showCardModal: boolean;
  setShowCardModal: (open: boolean) => void;
  editingCard: CreditCardConfig | null;
  cardBrand: CreditCardBrand;
  setCardBrand: (brand: CreditCardBrand) => void;
  cardName: string;
  setCardName: (name: string) => void;
  cardColor: string;
  setCardColor: (color: string) => void;
  cardDueDay: string;
  setCardDueDay: (day: string) => void;
  cardClosingDay: string;
  setCardClosingDay: (day: string) => void;
  cardAutoClosing: boolean;
  setCardAutoClosing: (auto: boolean) => void;
  cardLimit: string | number;
  setCardLimit: (limit: string) => void;
  reopenEntryAfterCard: boolean;
  setReopenEntryAfterCard: (reopen: boolean) => void;
  handleSaveCard: (e: React.FormEvent) => Promise<void>;

  // Entry modal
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
  handleOpenEditCard: (card: CreditCardConfig) => void;
  handleOpenNewEntry: (
    type: 'card' | 'bill' | 'income',
    dateStr?: string,
    cardId?: string,
    options?: { preset?: CardEntryPreset; invoiceTarget?: CardInvoiceTarget }
  ) => void;

  // Edit modal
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
  editCardId: string;
  setEditCardId: (id: string) => void;
  editOriginalDate: string;
  currentMonthKey: string;
  nextMonthKey: string;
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

  // Action Modals
  deleteTargetItem: NormalizedPlannedItem | null;
  setDeleteTargetItem: (item: NormalizedPlannedItem | null) => void;
  confirmingDelete: boolean;
  handleConfirmDeleteItem: (item: NormalizedPlannedItem) => Promise<void>;
  handleConfirmDeleteGroup: (item: NormalizedPlannedItem) => Promise<void>;
  deleteCardTarget: CreditCardConfig | null;
  setDeleteCardTarget: (card: CreditCardConfig | null) => void;
  handleDeleteCard: (cardId: string) => Promise<void>;
  settleInvoiceModal: {
    card: CreditCardConfig;
    totalPending: number;
    pendingItems: NormalizedPlannedItem[];
  } | null;
  setSettleInvoiceModal: (modal: any) => void;
  settlingInvoice: boolean;
  settleInvoiceDate: string;
  setSettleInvoiceDate: (d: string) => void;
  settleInvoiceTime: string;
  setSettleInvoiceTime: (t: string) => void;
  settleInvoiceReserveId: string;
  setSettleInvoiceReserveId: (id: string) => void;
  handleConfirmSettleCardInvoice: () => Promise<void>;
  payConfirmTarget: any;
  setPayConfirmTarget: (target: any) => void;
  confirmingPay: boolean;
  payConfirmDate: string;
  setPayConfirmDate: (d: string) => void;
  payConfirmTime: string;
  setPayConfirmTime: (t: string) => void;
  payConfirmReserveId: string;
  setPayConfirmReserveId: (id: string) => void;
  handleConfirmPayToggle: () => Promise<void>;
  duplicateConfirmTarget: any;
  setDuplicateConfirmTarget: (target: any) => void;
  confirmingDuplicate: boolean;
  handleConfirmDuplicateNextMonth: () => Promise<void>;

  // Reschedule & Invoice modal
  shiftConfirmTarget: any;
  setShiftConfirmTarget: (target: any) => void;
  confirmingShift: boolean;
  handleConfirmReschedule: (choice: RescheduleChoice) => Promise<void>;
  invoiceInspectCard: CreditCardConfig | null;
  setInvoiceInspectCard: (card: CreditCardConfig | null) => void;
  currentMonth: Date;
  todayStr: string;
  calendarPlannedItems: NormalizedPlannedItem[];
  cardInvoices: any;
  handleSettleCardInvoice: (card: CreditCardConfig) => void;
  handleRequestDuplicateCardInvoice: (card: CreditCardConfig) => void;
  handleTogglePayItem: (item: NormalizedPlannedItem) => void;
  handleOpenEditItem: (
    item: NormalizedPlannedItem,
    initialScope?: 'single' | 'future' | 'all'
  ) => void;
  handleRequestDeleteItem: (item: NormalizedPlannedItem) => void;
  handleSettleInstallmentItems: (items: NormalizedPlannedItem[], label?: string) => void;
  handleStopRecurringItem: (item: NormalizedPlannedItem) => Promise<void>;
  navigateToMonth: (targetMonth: Date, preferredDayStr?: string) => void;

  // Budget Modal
  showBudgetModal: boolean;
  setShowBudgetModal: (open: boolean) => void;
  budgetModalCategory: string | null;
  setBudgetModalCategory: (cat: string | null) => void;
  userId: string;
  allBudgetCategories: string[];
  settings: UserSettings | null;
  expenseBudgets: ExpenseBudgetsMap;
  setExpenseBudgets: React.Dispatch<React.SetStateAction<ExpenseBudgetsMap>>;
  expenseWindowTotals: any;
  hideValues: boolean;

  // Lookups
  getCardById: (id?: string) => CreditCardConfig | undefined;
  reserveLookup: Record<string, Reserve>;
}

export function PlanningModals(props: PlanningModalsProps) {
  const activeInspectCard = props.invoiceInspectCard
    ? props.cards.find(c => c.id === props.invoiceInspectCard?.id) ?? null
    : null;

  const isCardSubModalOpen = Boolean(
    props.showCardModal ||
      props.showEntryModal ||
      props.editingItem ||
      props.deleteTargetItem ||
      props.deleteCardTarget ||
      props.settleInvoiceModal ||
      props.payConfirmTarget ||
      props.duplicateConfirmTarget ||
      props.shiftConfirmTarget
  );

  return (
    <>
      <PlanningCardModal
        showCardModal={props.showCardModal}
        setShowCardModal={props.setShowCardModal}
        editingCard={props.editingCard}
        cardBrand={props.cardBrand}
        setCardBrand={props.setCardBrand}
        cardName={props.cardName}
        setCardName={props.setCardName}
        cardColor={props.cardColor}
        setCardColor={props.setCardColor}
        cardDueDay={props.cardDueDay}
        setCardDueDay={props.setCardDueDay}
        cardClosingDay={props.cardClosingDay}
        setCardClosingDay={props.setCardClosingDay}
        cardAutoClosing={props.cardAutoClosing}
        setCardAutoClosing={props.setCardAutoClosing}
        cardLimit={props.cardLimit}
        setCardLimit={props.setCardLimit}
        reopenEntryAfterCard={props.reopenEntryAfterCard}
        setReopenEntryAfterCard={props.setReopenEntryAfterCard}
        setShowEntryModal={props.setShowEntryModal}
        handleSaveCard={props.handleSaveCard}
      />

      <PlanningEntryModal
        showEntryModal={props.showEntryModal}
        setShowEntryModal={props.setShowEntryModal}
        entryMode={props.entryMode}
        setEntryMode={props.setEntryMode}
        expenseCategories={props.expenseCategories}
        incomeCategories={props.incomeCategories}
        cards={props.cards}
        selectedCardId={props.selectedCardId}
        setSelectedCardId={props.setSelectedCardId}
        selectedCardObj={props.selectedCardObj}
        cardInvoiceTarget={props.cardInvoiceTarget}
        setCardInvoiceTarget={props.setCardInvoiceTarget}
        viewedMonthLabel={props.viewedMonthLabel}
        nextMonthLabel={props.nextMonthLabel}
        entryDate={props.entryDate}
        setEntryDate={props.setEntryDate}
        entryTime={props.entryTime}
        setEntryTime={props.setEntryTime}
        entryCategory={props.entryCategory}
        setEntryCategory={props.setEntryCategory}
        cardRepeatAuto={props.cardRepeatAuto}
        setCardRepeatAuto={props.setCardRepeatAuto}
        amountInputType={props.amountInputType}
        setAmountInputType={props.setAmountInputType}
        entryAmount={props.entryAmount}
        setEntryAmount={props.setEntryAmount}
        installments={props.installments}
        setInstallments={props.setInstallments}
        billFrequency={props.billFrequency}
        setBillFrequency={props.setBillFrequency}
        cardPreview={props.cardPreview}
        formatCurrency={props.formatCurrency}
        activeReserves={props.activeReserves}
        billUseReserve={props.billUseReserve}
        setBillUseReserve={props.setBillUseReserve}
        billReserveId={props.billReserveId}
        setBillReserveId={props.setBillReserveId}
        billRepeat={props.billRepeat}
        setBillRepeat={props.setBillRepeat}
        billRecurrenceMode={props.billRecurrenceMode}
        setBillRecurrenceMode={props.setBillRecurrenceMode}
        billRepeatCount={props.billRepeatCount}
        setBillRepeatCount={props.setBillRepeatCount}
        entryDescription={props.entryDescription}
        setEntryDescription={props.setEntryDescription}
        savingEntry={props.savingEntry}
        handleSaveEntry={props.handleSaveEntry}
        handleOpenNewCard={props.handleOpenNewCard}
      />

      <PlanningEditModal
        editingItem={props.editingItem}
        setEditingItem={props.setEditingItem}
        editingGroupSiblings={props.editingGroupSiblings}
        editScope={props.editScope}
        setEditScope={props.setEditScope}
        editAmount={props.editAmount}
        setEditAmount={props.setEditAmount}
        editDate={props.editDate}
        setEditDate={props.setEditDate}
        editTime={props.editTime}
        setEditTime={props.setEditTime}
        editCategory={props.editCategory}
        setEditCategory={props.setEditCategory}
        editStatus={props.editStatus}
        setEditStatus={props.setEditStatus}
        cards={props.cards}
        editCardId={props.editCardId}
        setEditCardId={props.setEditCardId}
        editOriginalDate={props.editOriginalDate}
        currentMonthKey={props.currentMonthKey}
        nextMonthKey={props.nextMonthKey}
        viewedMonthLabel={props.viewedMonthLabel}
        nextMonthLabel={props.nextMonthLabel}
        activeReserves={props.activeReserves}
        editUseReserve={props.editUseReserve}
        setEditUseReserve={props.setEditUseReserve}
        editReserveId={props.editReserveId}
        setEditReserveId={props.setEditReserveId}
        editIsRecurring={props.editIsRecurring}
        setEditIsRecurring={props.setEditIsRecurring}
        editRecurrenceMode={props.editRecurrenceMode}
        setEditRecurrenceMode={props.setEditRecurrenceMode}
        editRecurrenceFrequency={props.editRecurrenceFrequency}
        setEditRecurrenceFrequency={props.setEditRecurrenceFrequency}
        editInstallmentCount={props.editInstallmentCount}
        setEditInstallmentCount={props.setEditInstallmentCount}
        editInstallmentAmountMode={props.editInstallmentAmountMode}
        setEditInstallmentAmountMode={props.setEditInstallmentAmountMode}
        editDescription={props.editDescription}
        setEditDescription={props.setEditDescription}
        savingEdit={props.savingEdit}
        handleSaveEditItem={props.handleSaveEditItem}
        expenseCategories={props.expenseCategories}
        incomeCategories={props.incomeCategories}
        formatCurrency={props.formatCurrency}
      />

      <PlanningActionModals
        deleteTargetItem={props.deleteTargetItem}
        setDeleteTargetItem={props.setDeleteTargetItem}
        confirmingDelete={props.confirmingDelete}
        handleConfirmDeleteItem={props.handleConfirmDeleteItem}
        handleConfirmDeleteGroup={props.handleConfirmDeleteGroup}
        deleteCardTarget={props.deleteCardTarget}
        setDeleteCardTarget={props.setDeleteCardTarget}
        handleDeleteCard={props.handleDeleteCard}
        settleInvoiceModal={props.settleInvoiceModal}
        setSettleInvoiceModal={props.setSettleInvoiceModal}
        settlingInvoice={props.settlingInvoice}
        settleInvoiceDate={props.settleInvoiceDate}
        setSettleInvoiceDate={props.setSettleInvoiceDate}
        settleInvoiceTime={props.settleInvoiceTime}
        setSettleInvoiceTime={props.setSettleInvoiceTime}
        settleInvoiceReserveId={props.settleInvoiceReserveId}
        setSettleInvoiceReserveId={props.setSettleInvoiceReserveId}
        handleConfirmSettleCardInvoice={props.handleConfirmSettleCardInvoice}
        payConfirmTarget={props.payConfirmTarget}
        setPayConfirmTarget={props.setPayConfirmTarget}
        confirmingPay={props.confirmingPay}
        payConfirmDate={props.payConfirmDate}
        setPayConfirmDate={props.setPayConfirmDate}
        payConfirmTime={props.payConfirmTime}
        setPayConfirmTime={props.setPayConfirmTime}
        payConfirmReserveId={props.payConfirmReserveId}
        setPayConfirmReserveId={props.setPayConfirmReserveId}
        handleConfirmPayToggle={props.handleConfirmPayToggle}
        duplicateConfirmTarget={props.duplicateConfirmTarget}
        setDuplicateConfirmTarget={props.setDuplicateConfirmTarget}
        confirmingDuplicate={props.confirmingDuplicate}
        handleConfirmDuplicateNextMonth={props.handleConfirmDuplicateNextMonth}
        getCardById={props.getCardById}
        reserveLookup={props.reserveLookup}
        activeReserves={props.activeReserves}
        formatCurrency={props.formatCurrency}
        viewedMonthLabel={props.viewedMonthLabel}
      />

      <RescheduleModal
        target={props.shiftConfirmTarget}
        confirming={props.confirmingShift}
        getCardById={props.getCardById}
        formatCurrency={props.formatCurrency}
        onClose={() => props.setShiftConfirmTarget(null)}
        onConfirm={props.handleConfirmReschedule}
      />

      <CardInvoiceModal
        card={activeInspectCard}
        cards={props.cards}
        hiddenBySubModal={isCardSubModalOpen}
        currentMonth={props.currentMonth}
        todayStr={props.todayStr}
        items={props.calendarPlannedItems}
        hideValues={props.hideValues}
        formatCurrency={props.formatCurrency}
        onClose={() => props.setInvoiceInspectCard(null)}
        onSelectCard={nextCard => props.setInvoiceInspectCard(nextCard)}
        onChangeMonth={nextMonth => props.navigateToMonth(nextMonth)}
        onEditCard={props.handleOpenEditCard}
        onAddEntry={(cardId, preset, invoiceTarget) =>
          props.handleOpenNewEntry('card', undefined, cardId, { preset, invoiceTarget })
        }
        onSettleInvoice={props.handleSettleCardInvoice}
        onDuplicateInvoice={props.handleRequestDuplicateCardInvoice}
        onTogglePayItem={props.handleTogglePayItem}
        onRescheduleItem={item => props.setShiftConfirmTarget({ mode: 'single', item })}
        onDuplicateItem={item => props.setDuplicateConfirmTarget({ mode: 'single', item })}
        onEditItem={props.handleOpenEditItem}
        onDeleteItem={props.handleRequestDeleteItem}
        onSettleInstallmentItems={props.handleSettleInstallmentItems}
        onStopRecurringItem={props.handleStopRecurringItem}
      />

      <BudgetLimitsModal
        open={props.showBudgetModal}
        onOpenChange={open => {
          props.setShowBudgetModal(open);
          if (!open) props.setBudgetModalCategory(null);
        }}
        userId={props.userId || 'default'}
        categories={props.allBudgetCategories}
        operationalCategories={props.settings?.operational_expense_categories || []}
        budgets={props.expenseBudgets}
        totals={props.expenseWindowTotals}
        formatCurrency={props.formatCurrency}
        hideValues={props.hideValues}
        focusCategory={props.budgetModalCategory}
        onSaved={next => props.setExpenseBudgets(next)}
      />
    </>
  );
}
