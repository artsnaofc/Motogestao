import {
  Bike,
  Bookmark,
  Clock,
  Loader2,
  Package,
  PiggyBank,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FreightCalculatorModal } from '../components/FreightCalculatorModal';
import { BudgetLimitsModal } from '../components/BudgetLimitsModal';
import { QuickTemplatesBar } from '../components/transactions/QuickTemplatesBar';
import { ReserveTxFormSection } from '../components/transactions/ReserveTxFormSection';
import { PizzariaFormSection } from '../components/transactions/PizzariaFormSection';
import { FreightFormSection } from '../components/transactions/FreightFormSection';
import { ExpenseIncomeFormSection } from '../components/transactions/ExpenseIncomeFormSection';
import { PaymentAndRecurrenceSection } from '../components/transactions/PaymentAndRecurrenceSection';
import { OdometerAndNotesSection } from '../components/transactions/OdometerAndNotesSection';
import { getCurrentLocalTimeStr } from '../lib/timeUtils';
import { useAddTransactionForm } from '../hooks/useAddTransactionForm';

export function AddTransaction() {
  const form = useAddTransactionForm();

  return (
    <div className="flex-1 w-full max-w-2xl mx-auto p-3 sm:p-4 md:p-8 space-y-5 sm:space-y-6 animate-fade-in">
      <header className="border-b border-border/55 pb-4 sm:pb-5">
        <h1 className="text-xl sm:text-2xl font-black tracking-tight bg-gradient-to-r from-foreground via-foreground/90 to-muted-foreground bg-clip-text text-transparent">
          Registrar Atividade
        </h1>
        <p className="text-muted-foreground text-xs sm:text-sm font-medium mt-0.5">
          Escolha a modalidade e preencha os dados abaixo de forma rápida e segura.
        </p>
      </header>

      <div className="grid grid-cols-5 gap-1 md:gap-2">
        <button
          type="button"
          onClick={() => {
            form.setActiveTab('pizzaria');
            form.resetForm();
          }}
          className={`py-2.5 sm:py-3 px-1 flex flex-col items-center justify-center rounded-xl text-[9.5px] sm:text-xs font-bold transition-all duration-200 cursor-pointer truncate ${
            form.activeTab === 'pizzaria'
              ? 'bg-indigo-500/10 text-indigo-500 ring-1 ring-indigo-500/35 border border-indigo-500/15 shadow-xs'
              : 'bg-muted/30 text-muted-foreground/80 hover:bg-muted/60 hover:text-foreground border border-transparent'
          }`}
        >
          <Bike className="w-4 h-4 sm:w-5 sm:h-5 mb-1 sm:mb-1.5 transition-transform duration-200 hover:scale-105 shrink-0" />{' '}
          Pizzaria
        </button>
        <button
          type="button"
          onClick={() => {
            form.setActiveTab('frete');
            form.resetForm();
          }}
          className={`py-2.5 sm:py-3 px-1 flex flex-col items-center justify-center rounded-xl text-[9.5px] sm:text-xs font-bold transition-all duration-200 cursor-pointer truncate ${
            form.activeTab === 'frete'
              ? 'bg-blue-500/10 text-blue-500 ring-1 ring-blue-500/35 border border-blue-500/15 shadow-xs'
              : 'bg-muted/30 text-muted-foreground/80 hover:bg-muted/60 hover:text-foreground border border-transparent'
          }`}
        >
          <Package className="w-4 h-4 sm:w-5 sm:h-5 mb-1 sm:mb-1.5 transition-transform duration-200 hover:scale-105 shrink-0" />{' '}
          Frete
        </button>
        <button
          type="button"
          onClick={() => {
            form.setActiveTab('avulso');
            form.resetForm();
          }}
          className={`py-2.5 sm:py-3 px-1 flex flex-col items-center justify-center rounded-xl text-[9.5px] sm:text-xs font-bold transition-all duration-200 cursor-pointer truncate ${
            form.activeTab === 'avulso'
              ? 'bg-emerald-500/10 text-emerald-500 ring-1 ring-emerald-500/35 border border-emerald-500/15 shadow-xs'
              : 'bg-muted/30 text-muted-foreground/80 hover:bg-muted/60 hover:text-foreground border border-transparent'
          }`}
        >
          <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 mb-1 sm:mb-1.5 transition-transform duration-200 hover:scale-105 shrink-0" />{' '}
          Ganho
        </button>
        <button
          type="button"
          onClick={() => {
            form.setActiveTab('despesa');
            form.resetForm();
          }}
          className={`py-2.5 sm:py-3 px-1 flex flex-col items-center justify-center rounded-xl text-[9.5px] sm:text-xs font-bold transition-all duration-200 cursor-pointer truncate ${
            form.activeTab === 'despesa'
              ? 'bg-rose-500/10 text-rose-500 ring-1 ring-rose-500/35 border border-rose-500/15 shadow-xs'
              : 'bg-muted/30 text-muted-foreground/80 hover:bg-muted/60 hover:text-foreground border border-transparent'
          }`}
        >
          <TrendingDown className="w-4 h-4 sm:w-5 sm:h-5 mb-1 sm:mb-1.5 transition-transform duration-200 hover:scale-105 shrink-0" />{' '}
          Despesa
        </button>
        <button
          type="button"
          onClick={() => {
            form.setActiveTab('reserva');
            form.resetForm();
          }}
          className={`py-2.5 sm:py-3 px-1 flex flex-col items-center justify-center rounded-xl text-[9.5px] sm:text-xs font-bold transition-all duration-200 cursor-pointer truncate ${
            form.activeTab === 'reserva'
              ? 'bg-pink-500/10 text-pink-500 ring-1 ring-pink-500/35 border border-pink-500/15 shadow-xs'
              : 'bg-muted/30 text-muted-foreground/80 hover:bg-muted/60 hover:text-foreground border border-transparent'
          }`}
        >
          <PiggyBank className="w-4 h-4 sm:w-5 sm:h-5 mb-1 sm:mb-1.5 transition-transform duration-200 hover:scale-105 shrink-0" />{' '}
          Reserva
        </button>
      </div>

      <QuickTemplatesBar
        templates={form.quickTemplates}
        formatCurrency={form.formatCurrency}
        onApplyTemplate={form.handleApplyTemplate}
        onQuickLogTemplate={form.handleQuickLogTemplate}
        onDeleteTemplate={form.handleDeleteTemplate}
      />

      <Card className="w-full border border-border/80 shadow-md rounded-2xl">
        <CardContent className="w-full p-5 sm:p-6 md:p-8">
          <form onSubmit={form.handleSave} className="w-full space-y-5">
            {/* Common Top: Data e Hora */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-6 space-y-2">
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                  {form.selectedCardObj
                    ? 'Data da Compra'
                    : (form.activeTab === 'despesa' ||
                          (form.activeTab === 'reserva' && form.rtType === 'utilizacao')) &&
                        !form.useCustomSecondaryDate
                      ? form.paymentStatus === 'pending'
                        ? 'Data / Vencimento'
                        : 'Data / Pagamento'
                      : 'Data da Transação'}
                </label>
                <Input
                  type="date"
                  value={form.date}
                  className="h-11 rounded-xl border-border font-semibold focus:ring-1 focus:ring-primary focus-visible:ring-primary"
                  onChange={(e) => {
                    const newDate = e.target.value;
                    form.setDate(newDate);
                    if (!form.useCustomSecondaryDate) {
                      form.setPaymentDate(newDate);
                      form.setDueDate(newDate);
                    }
                  }}
                  required
                />
              </div>

              <div className="sm:col-span-6 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-primary" /> Hora (HH:mm)
                  </label>
                  <button
                    type="button"
                    onClick={() => form.setTime(getCurrentLocalTimeStr())}
                    className="text-[10px] font-extrabold text-primary hover:underline cursor-pointer"
                  >
                    Agora
                  </button>
                </div>
                <Input
                  type="time"
                  value={form.time}
                  onChange={(e) => form.setTime(e.target.value)}
                  className="h-11 rounded-xl border-border font-semibold font-mono focus:ring-1 focus:ring-primary focus-visible:ring-primary"
                />
              </div>
            </div>

            {form.activeTab === 'reserva' && (
              <ReserveTxFormSection
                rtType={form.rtType}
                onChangeRtType={form.setRtType}
                reserves={form.reserves}
                reserveId={form.reserveId}
                onChangeReserveId={form.setReserveId}
                amount={form.amount}
                onChangeAmount={form.setAmount}
                vehicles={form.vehicles}
                isCurrentCategoryVehicleRelated={form.isCurrentCategoryVehicleRelated}
                effectiveSelectedVehicleValue={form.effectiveSelectedVehicleValue}
                onChangeVehicleId={form.setSelectedVehicleId}
                expenseCategories={form.expenseCategories}
                rtCategory={form.rtCategory}
                onChangeRtCategory={form.setRtCategory}
                categoryIcons={form.settings?.category_icons}
                formatCurrency={form.formatCurrency}
              />
            )}

            {form.activeTab === 'pizzaria' && (
              <PizzariaFormSection
                deliveries={form.deliveries}
                onChangeDeliveries={form.setDeliveries}
                outOfNeighborhood={form.outOfNeighborhood}
                onChangeOutOfNeighborhood={form.setOutOfNeighborhood}
                estimatedTotal={form.calcPizzariaEarnings()}
                vehicles={form.vehicles}
                effectiveSelectedVehicleValue={form.effectiveSelectedVehicleValue}
                onChangeVehicleId={form.setSelectedVehicleId}
              />
            )}

            {form.activeTab === 'frete' && (
              <FreightFormSection
                amount={form.amount}
                onChangeAmount={form.setAmount}
                vehicles={form.vehicles}
                effectiveSelectedVehicleValue={form.effectiveSelectedVehicleValue}
                onChangeVehicleId={form.setSelectedVehicleId}
                showFreightExpenses={form.showFreightExpenses}
                onToggleFreightExpenses={() => form.setShowFreightExpenses(prev => !prev)}
                freightExpenseItems={form.freightExpenseItems}
                filledFreightExpensesCount={form.filledFreightExpenses.length}
                freightExpensesTotal={form.freightExpensesTotal}
                freightExpenseCategoryOptions={form.freightExpenseCategoryOptions}
                onAddFreightExpenseRow={form.handleAddFreightExpenseRow}
                onUpdateFreightExpenseRow={form.handleUpdateFreightExpenseRow}
                onRemoveFreightExpenseRow={form.handleRemoveFreightExpenseRow}
                date={form.date}
                expenseBudgets={form.expenseBudgets}
                transactions={form.transactions}
                reserveTransactions={form.reserveTransactions}
                formatCurrency={form.formatCurrency}
                hideValues={form.hideValues}
                onOpenBudgetModal={form.handleOpenBudgetModal}
              />
            )}

            {(form.activeTab === 'despesa' || form.activeTab === 'avulso') && (
              <ExpenseIncomeFormSection
                activeTab={form.activeTab}
                amount={form.amount}
                onChangeAmount={form.setAmount}
                vehicles={form.vehicles}
                isCurrentCategoryVehicleRelated={form.isCurrentCategoryVehicleRelated}
                effectiveSelectedVehicleValue={form.effectiveSelectedVehicleValue}
                onChangeVehicleId={form.setSelectedVehicleId}
                category={form.category}
                onSelectCategory={form.handleSelectCategory}
                globalPeriod={form.globalPeriod}
                getCategoryPeriodTotal={form.getCategoryPeriodTotal}
                categoriesList={
                  form.activeTab === 'despesa' ? form.displayedExpenseCategories : form.incomeCategories
                }
                categoryIcons={form.settings?.category_icons}
                expenseBudgets={form.expenseBudgets}
                expenseWindowTotals={form.expenseWindowTotals}
                date={form.date}
                paymentStatus={form.paymentStatus}
                transactions={form.transactions}
                reserveTransactions={form.reserveTransactions}
                formatCurrency={form.formatCurrency}
                hideValues={form.hideValues}
                onOpenBudgetModal={form.handleOpenBudgetModal}
                isCardCategorySelected={form.isCardCategorySelected}
                registeredCards={form.registeredCards}
                selectedCardId={form.selectedCardId}
                onSelectCardId={form.setSelectedCardId}
                selectedCardObj={form.selectedCardObj}
                cardIsRecurring={form.cardIsRecurring}
                onChangeCardIsRecurring={form.setCardIsRecurring}
                cardRecurrenceFrequency={form.cardRecurrenceFrequency}
                onChangeCardRecurrenceFrequency={form.setCardRecurrenceFrequency}
                cardInstallments={form.cardInstallments}
                onChangeCardInstallments={form.setCardInstallments}
                cardAmountMode={form.cardAmountMode}
                onChangeCardAmountMode={form.setCardAmountMode}
                cardPurchasePreview={form.cardPurchasePreview}
                onNavigatePlanning={() => form.navigate('/planning')}
                activeReservesList={form.activeReservesList}
                selectedDeductReserve={form.selectedDeductReserve}
                suggestedExpenseReserve={form.suggestedExpenseReserve}
                deductFromReserve={form.deductFromReserve}
                onChangeDeductFromReserve={form.setDeductFromReserve}
                onChangeDeductReserveId={form.setDeductReserveId}
              />
            )}

            <PaymentAndRecurrenceSection
              activeTab={form.activeTab}
              rtType={form.rtType}
              date={form.date}
              amount={form.amount}
              deductFromReserve={form.deductFromReserve}
              selectedDeductReserve={form.selectedDeductReserve}
              selectedCardObj={form.selectedCardObj}
              paymentStatus={form.paymentStatus}
              onChangePaymentStatus={form.setPaymentStatus}
              paymentDate={form.paymentDate}
              onChangePaymentDate={form.setPaymentDate}
              dueDate={form.dueDate}
              onChangeDueDate={form.setDueDate}
              useCustomSecondaryDate={form.useCustomSecondaryDate}
              onChangeUseCustomSecondaryDate={form.setUseCustomSecondaryDate}
              isRecurring={form.isRecurring}
              onChangeIsRecurring={form.setIsRecurring}
              recurrenceMode={form.recurrenceMode}
              onChangeRecurrenceMode={form.setRecurrenceMode}
              recurrenceFrequency={form.recurrenceFrequency}
              onChangeRecurrenceFrequency={form.setRecurrenceFrequency}
              recurrenceInstallments={form.recurrenceInstallments}
              onChangeRecurrenceInstallments={form.setRecurrenceInstallments}
            />

            <OdometerAndNotesSection
              requiresKm={form.requiresKm}
              startKm={form.startKm}
              onChangeStartKm={form.setStartKm}
              endKm={form.endKm}
              onChangeEndKm={form.setEndKm}
              estimatedFuelCost={form.calculateFuel()}
              description={form.description}
              onChangeDescription={form.setDescription}
              showIgnoreInCharts={form.activeTab !== 'reserva' || form.rtType === 'utilizacao'}
              ignoreInCharts={form.ignoreInCharts}
              onChangeIgnoreInCharts={form.setIgnoreInCharts}
            />

            <div className="space-y-3 pt-2">
              {form.activeTab !== 'reserva' && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {!form.showSaveTemplateInput ? (
                    <button
                      type="button"
                      onClick={() => {
                        form.setNewTemplateName(
                          form.description.trim() ||
                            (form.activeTab === 'pizzaria' ? 'Diária Pizzaria' : form.category) ||
                            ''
                        );
                        form.setShowSaveTemplateInput(true);
                      }}
                      className="text-xs font-extrabold text-amber-500 hover:text-amber-400 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>Salvar como Modelo Rápido (Favorito)</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 w-full">
                      <Input
                        type="text"
                        placeholder="Nome do atalho (ex: Gasolina Cheia, Almoço...)"
                        value={form.newTemplateName}
                        onChange={e => form.setNewTemplateName(e.target.value)}
                        className="h-9 rounded-xl text-xs flex-1"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={form.handleSaveCurrentAsTemplate}
                        className="h-9 rounded-xl text-xs font-black bg-amber-500 hover:bg-amber-600 text-zinc-950 cursor-pointer"
                      >
                        Salvar Favorito
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => form.setShowSaveTemplateInput(false)}
                        className="h-9 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Cancelar
                      </Button>
                    </div>
                  )}
                </div>
              )}

              <Button
                type="submit"
                className="w-full h-12 text-sm sm:text-base font-black uppercase tracking-wider bg-primary hover:bg-primary/95 text-primary-foreground focus:ring-1 focus:ring-offset-1 focus:ring-primary shadow-xs hover:shadow-md transition-all duration-200 rounded-xl cursor-pointer"
                disabled={form.loading}
              >
                {form.loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                {form.loading ? 'Sincronizando...' : 'Salvar no Faturamento'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <FreightCalculatorModal
        isOpen={form.showFreightCalc}
        onClose={() => form.setShowFreightCalc(false)}
        onApplyFreight={form.handleApplyFreight}
        defaultKm={form.startKm && form.endKm ? Math.max(0, Number(form.endKm) - Number(form.startKm)) : 0}
        vehicleKmPerLiter={form.settings?.vehicle_km_per_liter ?? 10}
        fuelPrice={form.settings?.fuel_price ?? 6.0}
        maintenanceRatePerKm={form.maintenanceRatePerKm}
        defaultDriverLabor={form.settings?.default_driver_labor ?? 100}
      />

      <BudgetLimitsModal
        open={form.showBudgetModal}
        onOpenChange={form.setShowBudgetModal}
        userId={form.templateUserId || 'default'}
        categories={form.allBudgetCategories}
        operationalCategories={form.settings?.operational_expense_categories || []}
        budgets={form.expenseBudgets}
        totals={form.expenseWindowTotals}
        formatCurrency={form.formatCurrency}
        hideValues={form.hideValues}
        focusCategory={form.budgetFocusCategory}
        onSaved={(next) => form.setExpenseBudgets(next)}
      />
    </div>
  );
}
