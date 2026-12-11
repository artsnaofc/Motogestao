import React from 'react';
import { format } from 'date-fns';
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  EyeOff,
  Loader2,
  PiggyBank,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CurrencyInput } from '../CurrencyInput';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { VehicleSelect } from '../VehicleSelect';
import { Reserve, Transaction, UserSettings } from '../../types';
import { CreditCardConfig, computeCardStatementDueDate } from '../../lib/planningStorage';
import {
  calculateNextOccurrence,
  getFrequencyLabel,
  isAutoRenewRecurring,
  RecurrenceFrequency,
} from '../../lib/recurrenceUtils';
import { getCurrentLocalTimeStr } from '../../lib/timeUtils';
import { getTodayLocalDateStr } from '../../lib/utils';
import { isVehicleRelatedCategory } from '../../lib/vehicleUtils';
import { parseLocalDate } from './historyUtils';

export interface HistoryEditSheetProps {
  editItem: Transaction | null;
  setEditItem: (t: Transaction | null) => void;
  editIsReserve: boolean;
  handleEditSubmit: (e: React.FormEvent) => void;
  editReserveTxType: 'aporte' | 'utilizacao' | 'rendimento';
  setEditReserveTxType: (v: 'aporte' | 'utilizacao' | 'rendimento') => void;
  setEditReserveCategory: (v: string) => void;
  editReserveId: string;
  setEditReserveId: (v: string) => void;
  editReserveCategory: string;
  reserves: Reserve[];
  selectedReserve?: Reserve;
  activeReservesList: Reserve[];
  editGroupSiblings: any[];
  editApplyScope: 'single' | 'future' | 'all';
  setEditApplyScope: (v: 'single' | 'future' | 'all') => void;
  editAmount: string;
  setEditAmount: (v: string) => void;
  editDate: string;
  setEditDate: (v: string) => void;
  editTime: string;
  setEditTime: (v: string) => void;
  editCustomSecondaryDate: boolean;
  setEditCustomSecondaryDate: (v: boolean) => void;
  editPaymentStatus: 'paid' | 'pending';
  setEditPaymentStatus: (v: 'paid' | 'pending') => void;
  editPaymentDate: string;
  setEditPaymentDate: (v: string) => void;
  editDueDate: string;
  setEditDueDate: (v: string) => void;
  vehicles: any[];
  editVehicleId: string;
  setEditVehicleId: (v: string) => void;
  settings: UserSettings | null;
  expenseCategories: string[];
  incomeCategories: string[];
  editDesc: string;
  setEditDesc: (v: string) => void;
  editUseReserve: boolean;
  setEditUseReserve: (v: boolean) => void;
  cards: CreditCardConfig[];
  editCardId: string;
  setEditCardId: (v: string) => void;
  editOriginalDate: string;
  editIsRecurring: boolean;
  setEditIsRecurring: (v: boolean) => void;
  editRecurrenceMode: 'auto' | 'fixed';
  setEditRecurrenceMode: (v: 'auto' | 'fixed') => void;
  editRecurrenceFrequency: RecurrenceFrequency;
  setEditRecurrenceFrequency: (v: RecurrenceFrequency) => void;
  editRecurrenceInstallments: string;
  setEditRecurrenceInstallments: (v: string) => void;
  editRecurrenceAmountMode: 'installment' | 'total';
  setEditRecurrenceAmountMode: (v: 'installment' | 'total') => void;
  editGenerateFuture: boolean;
  setEditGenerateFuture: (v: boolean) => void;
  editIgnoreInCharts: boolean;
  setEditIgnoreInCharts: (v: boolean) => void;
  editType: 'income' | 'expense';
  setEditType: (v: 'income' | 'expense') => void;
  editCategory: string;
  setEditCategory: (v: string) => void;
  isEditCategoryVehicleRelated: boolean;
  editDeliveries: string;
  setEditDeliveries: (v: string) => void;
  editOutOfNeighborhood: string;
  setEditOutOfNeighborhood: (v: string) => void;
  editStartKm: string;
  setEditStartKm: (v: string) => void;
  editEndKm: string;
  setEditEndKm: (v: string) => void;
  saving: boolean;
  formatCurrency: (val: any) => string;
}

export function HistoryEditSheet(props: HistoryEditSheetProps) {
  const {
    editItem,
    setEditItem,
    editIsReserve,
    handleEditSubmit,
    editReserveTxType,
    setEditReserveTxType,
    setEditReserveCategory,
    editReserveId,
    setEditReserveId,
    editReserveCategory,
    reserves,
    selectedReserve,
    activeReservesList,
    editGroupSiblings,
    editApplyScope,
    setEditApplyScope,
    editAmount,
    setEditAmount,
    editDate,
    setEditDate,
    editTime,
    setEditTime,
    editCustomSecondaryDate,
    setEditCustomSecondaryDate,
    editPaymentStatus,
    setEditPaymentStatus,
    editPaymentDate,
    setEditPaymentDate,
    editDueDate,
    setEditDueDate,
    vehicles,
    editVehicleId,
    setEditVehicleId,
    settings,
    expenseCategories,
    incomeCategories,
    editDesc,
    setEditDesc,
    editUseReserve,
    setEditUseReserve,
    cards,
    editCardId,
    setEditCardId,
    editOriginalDate,
    editIsRecurring,
    setEditIsRecurring,
    editRecurrenceMode,
    setEditRecurrenceMode,
    editRecurrenceFrequency,
    setEditRecurrenceFrequency,
    editRecurrenceInstallments,
    setEditRecurrenceInstallments,
    editRecurrenceAmountMode,
    setEditRecurrenceAmountMode,
    editGenerateFuture,
    setEditGenerateFuture,
    editIgnoreInCharts,
    setEditIgnoreInCharts,
    editType,
    setEditType,
    editCategory,
    setEditCategory,
    isEditCategoryVehicleRelated,
    editDeliveries,
    setEditDeliveries,
    editOutOfNeighborhood,
    setEditOutOfNeighborhood,
    editStartKm,
    setEditStartKm,
    editEndKm,
    setEditEndKm,
    saving,
    formatCurrency,
  } = props;

  return (
    <Sheet open={!!editItem} onOpenChange={(open) => !open && setEditItem(null)}>
      <SheetContent
        side="bottom"
        className="w-full max-w-full overflow-x-hidden max-h-[85dvh] rounded-t-3xl px-4 sm:max-w-md sm:mx-auto overflow-y-auto pb-8"
      >
        <SheetHeader className="mb-4 mt-2">
          <SheetTitle>
            {editIsReserve ? 'Editar Movimentação de Reserva' : 'Editar Lançamento'}
          </SheetTitle>
          <SheetDescription className="text-xs">
            {editIsReserve
              ? 'Altere as informações desta movimentação específica.'
              : 'Altere os dados do seu lançamento abaixo.'}
          </SheetDescription>
        </SheetHeader>

        {editIsReserve ? (
          <form onSubmit={handleEditSubmit} className="space-y-3">
            {/* Type toggle */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground uppercase">
                Tipo de Registro
              </label>
              <div className="grid grid-cols-3 gap-2 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setEditReserveTxType('aporte');
                    setEditReserveCategory('');
                  }}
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
                  onClick={() => {
                    setEditReserveTxType('rendimento');
                    setEditReserveCategory('');
                  }}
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

            {editReserveTxType !== 'utilizacao' && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Reserva Destino/Origem
                </label>
                <Select
                  value={editReserveId}
                  onValueChange={(val) => {
                    setEditReserveId(val);
                    const chosenRes = (reserves || []).find((r) => r.id === val);
                    if (chosenRes && chosenRes.require_category_on_use === false) {
                      setEditReserveCategory(chosenRes.default_use_category || chosenRes.name);
                    }
                  }}
                >
                  <SelectTrigger className="h-9 rounded-lg bg-card border-border text-xs font-bold">
                    <SelectValue placeholder="Selecione a reserva...">
                      {(val) => {
                        const found = (reserves || []).find((r) => r.id === val);
                        return found
                          ? `${found.name} (Saldo: ${formatCurrency(found.saldo_atual || 0)})`
                          : 'Selecione a reserva...';
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(reserves || [])
                      .filter((r) => r.status !== 'inactive' || r.id === editReserveId)
                      .map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name} • Saldo: {formatCurrency(r.saldo_atual || 0)}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {!editReserveId && (
                  <p className="text-[10px] text-rose-500 font-semibold px-1">
                    Por favor, selecione uma reserva para continuar.
                  </p>
                )}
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
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Valor (R$)
                </label>
                <CurrencyInput
                  placeholder="0,00"
                  value={editAmount}
                  onChange={setEditAmount}
                  className="rounded-lg border-border"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {editReserveTxType === 'utilizacao' && !editCustomSecondaryDate
                    ? editPaymentStatus === 'pending'
                      ? 'Data / Vencimento'
                      : 'Data / Pagamento'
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

            {editReserveTxType === 'utilizacao' &&
              vehicles &&
              vehicles.length > 0 &&
              (() => {
                const effCategory =
                  editReserveCategory ||
                  selectedReserve?.default_use_category ||
                  selectedReserve?.name ||
                  '';
                const isVehRelated =
                  isVehicleRelatedCategory(effCategory, 'reserva', 'expense', settings) ||
                  (selectedReserve?.name
                    ? isVehicleRelatedCategory(selectedReserve.name, 'reserva', 'expense', settings)
                    : false) ||
                  (selectedReserve?.default_use_category
                    ? isVehicleRelatedCategory(
                        selectedReserve.default_use_category,
                        'reserva',
                        'expense',
                        settings
                      )
                    : false);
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

            {editReserveTxType === 'utilizacao' &&
              (!selectedReserve || selectedReserve.require_category_on_use !== false) && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Categoria do Gasto (Opcional)
                  </label>
                  <Select
                    value={editReserveCategory || 'none'}
                    onValueChange={(val) => setEditReserveCategory(val === 'none' ? '' : val)}
                  >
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

            {editReserveTxType === 'utilizacao' &&
              selectedReserve &&
              selectedReserve.require_category_on_use === false && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Categoria (Padrão Obrigatória)
                  </label>
                  <Input
                    value={selectedReserve.default_use_category || selectedReserve.name}
                    disabled
                    className="rounded-lg bg-muted text-muted-foreground font-semibold"
                  />
                </div>
              )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Descrição (Opcional)
              </label>
              <Input
                type="text"
                placeholder="Ex: Reforma da caixa de marcha, Aporte extra..."
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="rounded-lg border-border"
              />
            </div>

            {editReserveTxType === 'utilizacao' && (
              <div className="space-y-3 pt-2 border-t border-border/60">
                <div className="p-3 bg-muted/20 border border-border/80 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90 flex items-center gap-1.5">
                      <CalendarClock className="w-3.5 h-3.5 text-primary" /> Status do Pagamento
                    </label>
                    <span className="text-[10px] text-muted-foreground">
                      {editUseReserve
                        ? editPaymentStatus === 'paid'
                          ? 'Abatido da reserva'
                          : 'Pendente na reserva'
                        : editPaymentStatus === 'paid'
                          ? 'Liquidado no caixa'
                          : 'Pendente de quitação'}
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
                      <div
                        className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${
                          editPaymentStatus === 'pending'
                            ? 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300'
                            : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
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
                            if (editPaymentStatus === 'pending')
                              setEditDueDate(editDate || getTodayLocalDateStr());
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
                          Resgates pendentes aparecem na seção <strong>&quot;A Pagar / Pendentes&quot;</strong>{' '}
                          até a quitação.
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
                          Unificar com Data (
                          {editDate ? format(parseLocalDate(editDate), 'dd/MM/yyyy') : 'hoje'})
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
                        Resgates pendentes aparecem na seção <strong>&quot;A Pagar / Pendentes&quot;</strong>{' '}
                        até a quitação.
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
                          Unificar com Data (
                          {editDate ? format(parseLocalDate(editDate), 'dd/MM/yyyy') : 'hoje'})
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

            {editReserveTxType === 'utilizacao' &&
              (cards.length > 0 || activeReservesList.length > 0) && (
                <div className="space-y-2.5 pt-2 border-t border-border/60">
                  {cards.length > 0 &&
                    (() => {
                      const selectedEditCardObj =
                        editCardId !== '__none__' ? cards.find((c) => c.id === editCardId) || null : null;
                      const baseRefDate =
                        (editCustomSecondaryDate && editDueDate ? editDueDate : editDate) ||
                        editOriginalDate ||
                        getTodayLocalDateStr();
                      const cycleDue = selectedEditCardObj
                        ? computeCardStatementDueDate(
                            editOriginalDate || baseRefDate,
                            selectedEditCardObj.closingDay,
                            selectedEditCardObj.dueDay,
                            1
                          ).statementDueDate
                        : null;
                      const nextCycleDue = cycleDue
                        ? calculateNextOccurrence(cycleDue, 'monthly', 1)
                        : null;
                      return (
                        <div className="p-3 rounded-xl border border-indigo-500/25 bg-indigo-500/[0.05] space-y-2">
                          <label className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5" />
                            Vincular à Fatura do Cartão
                          </label>
                          <Select
                            value={editCardId}
                            onValueChange={(newCardId) => {
                              const prevCardId = editCardId;
                              setEditCardId(newCardId);
                              if (newCardId !== '__none__' && prevCardId === '__none__') {
                                const cObj = cards.find((c) => c.id === newCardId);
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
                                {(val) => {
                                  if (!val || val === '__none__') return 'Nenhum (Fora de cartão)';
                                  const c = cards.find((item) => item.id === val);
                                  return c ? `${c.name} (Vence dia ${c.dueDay})` : 'Nenhum';
                                }}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__none__">Nenhum (Fora de cartão)</SelectItem>
                              {cards.map((c) => (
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
                                  onClick={() => {
                                    setEditDate(cycleDue);
                                    setEditDueDate(cycleDue);
                                    setEditPaymentDate(cycleDue);
                                  }}
                                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${
                                    editDate === cycleDue
                                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                                      : 'border-border/60 bg-card text-muted-foreground'
                                  }`}
                                >
                                  Fatura do ciclo ({format(parseLocalDate(cycleDue), 'dd/MM')})
                                </button>
                              )}
                              {nextCycleDue && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditDate(nextCycleDue);
                                    setEditDueDate(nextCycleDue);
                                    setEditPaymentDate(nextCycleDue);
                                  }}
                                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${
                                    editDate === nextCycleDue
                                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                                      : 'border-border/60 bg-card text-muted-foreground'
                                  }`}
                                >
                                  Próx. fatura ({format(parseLocalDate(nextCycleDue), 'dd/MM')})
                                </button>
                              )}
                              {editOriginalDate && editOriginalDate !== cycleDue && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditDate(editOriginalDate);
                                    setEditDueDate(editOriginalDate);
                                    setEditPaymentDate(editOriginalDate);
                                  }}
                                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${
                                    editDate === editOriginalDate
                                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                                      : 'border-border/60 bg-card text-muted-foreground'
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

                  {(reserves || []).filter((r) => r.status !== 'inactive' || r.id === editReserveId)
                    .length > 0 && (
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
                            className={`px-2.5 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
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
                        <Select
                          value={editReserveId}
                          onValueChange={(val) => {
                            setEditReserveId(val);
                            const chosenRes = (reserves || []).find((r) => r.id === val);
                            if (chosenRes && chosenRes.require_category_on_use === false) {
                              setEditReserveCategory(
                                chosenRes.default_use_category || chosenRes.name
                              );
                            }
                          }}
                        >
                          <SelectTrigger className="h-9 rounded-lg bg-card border-border text-xs font-bold">
                            <SelectValue placeholder="Selecione a reserva...">
                              {(val) => {
                                const found = (reserves || []).find((r) => r.id === val);
                                return found
                                  ? `${found.name} (Saldo: ${formatCurrency(found.saldo_atual || 0)})`
                                  : 'Selecione a reserva...';
                              }}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {(reserves || [])
                              .filter((r) => r.status !== 'inactive' || r.id === editReserveId)
                              .map((r) => (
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

            {editReserveTxType === 'utilizacao' && (
              <div className="p-3.5 bg-primary/[0.03] border border-primary/20 rounded-xl space-y-3.5">
                <div
                  className="flex items-center justify-between cursor-pointer select-none"
                  onClick={() => setEditIsRecurring(!editIsRecurring)}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`p-1.5 rounded-lg transition-colors ${
                        editIsRecurring
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${editIsRecurring ? 'animate-spin-slow' : ''}`}
                      />
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-foreground leading-tight">
                        {editItem?.is_recurring
                          ? 'Configurações de Recorrência'
                          : 'Tornar Resgate Recorrente / Parcelado'}
                      </h4>
                      <p className="text-[9.5px] text-muted-foreground leading-tight">
                        {editItem?.is_recurring
                          ? isAutoRenewRecurring(editItem)
                            ? 'Conta recorrente automática (renova ao quitar)'
                            : `Parcela atual: ${editItem.installment_number || 1} de ${
                                editItem.installment_total || editItem.recurrence_installments || '?'
                              }`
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

                    <div
                      className={`grid grid-cols-1 ${
                        editRecurrenceMode === 'fixed' ? 'sm:grid-cols-2' : ''
                      } gap-3`}
                    >
                      <div className="space-y-1">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                          Frequência
                        </label>
                        <Select
                          value={editRecurrenceFrequency}
                          onValueChange={(val: RecurrenceFrequency) =>
                            setEditRecurrenceFrequency(val)
                          }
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
                              onClick={() =>
                                setEditRecurrenceInstallments(
                                  String(Math.max(2, (Number(editRecurrenceInstallments) || 12) - 1))
                                )
                              }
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
                              onClick={() =>
                                setEditRecurrenceInstallments(
                                  String(Math.min(60, (Number(editRecurrenceInstallments) || 12) + 1))
                                )
                              }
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
                              calculateNextOccurrence(
                                (editCustomSecondaryDate && editDueDate
                                  ? editDueDate
                                  : editDate) || getTodayLocalDateStr(),
                                editRecurrenceFrequency,
                                1
                              )
                            ),
                            'dd/MM/yyyy'
                          )}
                        </strong>
                        .
                      </p>
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[9px] font-bold text-muted-foreground mr-1">
                            Atalhos:
                          </span>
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
                                Dividir Total em{' '}
                                {Math.max(2, Number(editRecurrenceInstallments) || 12)}x
                              </button>
                            </div>

                            {Number(editAmount) > 0 &&
                              (() => {
                                const nInst = Math.max(
                                  2,
                                  Math.min(60, Number(editRecurrenceInstallments) || 12)
                                );
                                const rawVal = Number(editAmount) || 0;
                                const perInst =
                                  editRecurrenceAmountMode === 'total'
                                    ? Math.floor((rawVal / nInst) * 100) / 100
                                    : rawVal;
                                const totalAmt =
                                  editRecurrenceAmountMode === 'total'
                                    ? rawVal
                                    : Math.round(rawVal * nInst * 100) / 100;
                                return (
                                  <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold bg-indigo-500/10 border border-indigo-500/20 rounded-lg px-2.5 py-1.5">
                                    Gera <strong>{nInst}x</strong> de{' '}
                                    <strong className="font-mono">{formatCurrency(perInst)}</strong>{' '}
                                    (Total:{' '}
                                    <strong className="font-mono">{formatCurrency(totalAmt)}</strong>)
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
                                  Cria as {(Number(editRecurrenceInstallments) || 12) - 1} parcelas
                                  futuras com status &quot;Pendente&quot; e vencimentos programados por{' '}
                                  {getFrequencyLabel(editRecurrenceFrequency)}.
                                </p>
                              </div>
                            </label>
                          </div>
                        )}

                        {editGroupSiblings.length > 1 && (
                          <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-2">
                            Escopo selecionado no topo:{' '}
                            <strong>
                              {editApplyScope === 'all'
                                ? `Todas as ${editGroupSiblings.length} parcelas`
                                : editApplyScope === 'future'
                                  ? 'Esta e as próximas'
                                  : 'Somente esta parcela'}
                            </strong>
                            .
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
                    Mantém o lançamento no seu balanço e extrato, mas desconsidera dos gráficos,
                    recordes e indicadores.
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
                onClick={() => {
                  setEditType('income');
                  setEditCategory('');
                }}
                className={`py-2 text-xs uppercase tracking-wider font-extrabold rounded-lg transition-all ${
                  editType === 'income'
                    ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shadow-sm'
                    : 'text-muted-foreground hover:bg-muted/80'
                }`}
              >
                Ganho
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditType('expense');
                  setEditCategory('');
                }}
                className={`py-2 text-xs uppercase tracking-wider font-extrabold rounded-lg transition-all ${
                  editType === 'expense'
                    ? 'bg-rose-500/10 border border-rose-500/20 text-rose-500 shadow-sm'
                    : 'text-muted-foreground hover:bg-muted/80'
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
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                  Valor (R$)
                </label>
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
                    ? editPaymentStatus === 'pending'
                      ? 'Data / Vencimento'
                      : 'Data / Pagamento'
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

            {vehicles &&
              vehicles.length > 0 &&
              (isEditCategoryVehicleRelated || (editVehicleId && editVehicleId !== '__none__')) && (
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
              <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                Categoria
              </label>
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
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                    Qtd. Entregas
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEditDeliveries(String(Math.max(0, (Number(editDeliveries) || 0) - 1)))
                      }
                      className="h-10 w-10 shrink-0 rounded-lg bg-background text-foreground flex items-center justify-center border border-border shadow-sm hover:bg-muted transition-colors font-black text-xl cursor-pointer"
                    >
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
                    <button
                      type="button"
                      onClick={() => setEditDeliveries(String((Number(editDeliveries) || 0) + 1))}
                      className="h-10 w-10 shrink-0 rounded-lg bg-indigo-500 text-white flex items-center justify-center shadow-md hover:bg-indigo-600 transition-colors font-black text-xl cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                    Entregas (Fora)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEditOutOfNeighborhood(
                          String(Math.max(0, (Number(editOutOfNeighborhood) || 0) - 1))
                        )
                      }
                      className="h-10 w-10 shrink-0 rounded-lg bg-background text-foreground flex items-center justify-center border border-border shadow-sm hover:bg-muted transition-colors font-black text-xl cursor-pointer"
                    >
                      -
                    </button>
                    <Input
                      type="number"
                      placeholder="0"
                      className="h-10 rounded-lg font-black text-base text-center border-border shadow-sm px-1 min-w-0 w-full"
                      value={editOutOfNeighborhood}
                      onChange={(e) => setEditOutOfNeighborhood(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditOutOfNeighborhood(String((Number(editOutOfNeighborhood) || 0) + 1))
                      }
                      className="h-10 w-10 shrink-0 rounded-lg bg-indigo-500 text-white flex items-center justify-center shadow-md hover:bg-indigo-600 transition-colors font-black text-xl cursor-pointer"
                    >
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
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                      KM Inicial
                    </label>
                    <Input
                      type="number"
                      className="h-9 rounded-lg font-semibold border-border bg-card min-w-0 w-full"
                      value={editStartKm}
                      onChange={(e) => setEditStartKm(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                      KM Final
                    </label>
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
                    <div
                      className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${
                        editPaymentStatus === 'pending'
                          ? 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300'
                          : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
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
                          if (editPaymentStatus === 'pending')
                            setEditDueDate(editDate || getTodayLocalDateStr());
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
                        Despesas pendentes aparecem na seção <strong>&quot;A Pagar / Pendentes&quot;</strong>{' '}
                        até a quitação.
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
                        Unificar com Data (
                        {editDate ? format(parseLocalDate(editDate), 'dd/MM/yyyy') : 'hoje'})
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
                      Despesas pendentes aparecem na seção <strong>&quot;A Pagar / Pendentes&quot;</strong>{' '}
                      até a quitação.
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
                        Unificar com Data (
                        {editDate ? format(parseLocalDate(editDate), 'dd/MM/yyyy') : 'hoje'})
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

            {editType === 'expense' && (cards.length > 0 || activeReservesList.length > 0) && (
              <div className="space-y-2.5">
                {cards.length > 0 &&
                  (() => {
                    const selectedEditCardObj =
                      editCardId !== '__none__' ? cards.find((c) => c.id === editCardId) || null : null;
                    const baseRefDate = editOriginalDate || editDate || getTodayLocalDateStr();
                    const cycleDue = selectedEditCardObj
                      ? computeCardStatementDueDate(
                          baseRefDate,
                          selectedEditCardObj.closingDay,
                          selectedEditCardObj.dueDay,
                          1
                        ).statementDueDate
                      : null;
                    const nextCycleDue = cycleDue
                      ? calculateNextOccurrence(cycleDue, 'monthly', 1)
                      : null;
                    return (
                      <div className="p-3 rounded-xl border border-indigo-500/25 bg-indigo-500/[0.05] space-y-2">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5" />
                          Vincular à Fatura do Cartão
                        </label>
                        <Select
                          value={editCardId}
                          onValueChange={(newCardId) => {
                            const prevCardId = editCardId;
                            setEditCardId(newCardId);
                            if (newCardId !== '__none__' && prevCardId === '__none__') {
                              const cObj = cards.find((c) => c.id === newCardId);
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
                              {(val) => {
                                if (!val || val === '__none__') return 'Nenhum (Conta comum)';
                                const c = cards.find((item) => item.id === val);
                                return c ? `${c.name} (Vence dia ${c.dueDay})` : 'Nenhum';
                              }}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">Nenhum (Conta comum)</SelectItem>
                            {cards.map((c) => (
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
                                onClick={() => {
                                  setEditDate(cycleDue);
                                  setEditDueDate(cycleDue);
                                  setEditPaymentDate(cycleDue);
                                }}
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${
                                  editDate === cycleDue
                                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                                    : 'border-border/60 bg-card text-muted-foreground'
                                }`}
                              >
                                Fatura do ciclo ({format(parseLocalDate(cycleDue), 'dd/MM')})
                              </button>
                            )}
                            {nextCycleDue && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditDate(nextCycleDue);
                                  setEditDueDate(nextCycleDue);
                                  setEditPaymentDate(nextCycleDue);
                                }}
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${
                                  editDate === nextCycleDue
                                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                                    : 'border-border/60 bg-card text-muted-foreground'
                                }`}
                              >
                                Próx. fatura ({format(parseLocalDate(nextCycleDue), 'dd/MM')})
                              </button>
                            )}
                            {editOriginalDate && editOriginalDate !== cycleDue && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditDate(editOriginalDate);
                                  setEditDueDate(editOriginalDate);
                                  setEditPaymentDate(editOriginalDate);
                                }}
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${
                                  editDate === editOriginalDate
                                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                                    : 'border-border/60 bg-card text-muted-foreground'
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
                          className={`px-2.5 py-1 rounded-md text-[10px] font-black transition-colors cursor-pointer ${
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
                      <Select value={editReserveId} onValueChange={setEditReserveId}>
                        <SelectTrigger className="h-9 rounded-lg bg-card border-border text-xs font-bold">
                          <SelectValue placeholder="Selecione a reserva...">
                            {(val) => {
                              const found = activeReservesList.find((r) => r.id === val);
                              return found
                                ? `${found.name} (Saldo: ${formatCurrency(found.saldo_atual || 0)})`
                                : 'Selecione a reserva...';
                            }}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {activeReservesList.map((r) => (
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

            <div className="p-3.5 bg-primary/[0.03] border border-primary/20 rounded-xl space-y-3.5">
              <div
                className="flex items-center justify-between cursor-pointer select-none"
                onClick={() => setEditIsRecurring(!editIsRecurring)}
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`p-1.5 rounded-lg transition-colors ${
                      editIsRecurring
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${editIsRecurring ? 'animate-spin-slow' : ''}`}
                    />
                  </div>
                  <div>
                    <h4 className="text-xs font-extrabold text-foreground leading-tight">
                      {editItem?.is_recurring
                        ? 'Configurações de Recorrência'
                        : 'Converter em Recorrente ou Parcelado'}
                    </h4>
                    <p className="text-[9.5px] text-muted-foreground leading-tight">
                      {editItem?.is_recurring
                        ? isAutoRenewRecurring(editItem)
                          ? 'Conta recorrente automática (renova ao quitar)'
                          : `Parcela atual: ${editItem.installment_number || 1} de ${
                              editItem.installment_total || editItem.recurrence_installments || '?'
                            }`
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

                  <div
                    className={`grid grid-cols-1 ${
                      editRecurrenceMode === 'fixed' ? 'sm:grid-cols-2' : ''
                    } gap-3`}
                  >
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
                            onClick={() =>
                              setEditRecurrenceInstallments(
                                String(Math.max(2, (Number(editRecurrenceInstallments) || 12) - 1))
                              )
                            }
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
                            onClick={() =>
                              setEditRecurrenceInstallments(
                                String(Math.min(60, (Number(editRecurrenceInstallments) || 12) + 1))
                              )
                            }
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
                            calculateNextOccurrence(
                              (editCustomSecondaryDate && editDueDate ? editDueDate : editDate) ||
                                getTodayLocalDateStr(),
                              editRecurrenceFrequency,
                              1
                            )
                          ),
                          'dd/MM/yyyy'
                        )}
                      </strong>
                      .
                    </p>
                  ) : (
                    <>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[9px] font-bold text-muted-foreground mr-1">
                          Atalhos:
                        </span>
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
                              Dividir Total em{' '}
                              {Math.max(2, Number(editRecurrenceInstallments) || 12)}x
                            </button>
                          </div>

                          {Number(editAmount) > 0 &&
                            (() => {
                              const nInst = Math.max(
                                2,
                                Math.min(60, Number(editRecurrenceInstallments) || 12)
                              );
                              const rawVal = Number(editAmount) || 0;
                              const perInst =
                                editRecurrenceAmountMode === 'total'
                                  ? Math.floor((rawVal / nInst) * 100) / 100
                                  : rawVal;
                              const totalAmt =
                                editRecurrenceAmountMode === 'total'
                                  ? rawVal
                                  : Math.round(rawVal * nInst * 100) / 100;
                              return (
                                <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold bg-indigo-500/10 border border-indigo-500/20 rounded-lg px-2.5 py-1.5">
                                  Gera <strong>{nInst}x</strong> de{' '}
                                  <strong className="font-mono">{formatCurrency(perInst)}</strong>{' '}
                                  (Total:{' '}
                                  <strong className="font-mono">{formatCurrency(totalAmt)}</strong>)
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
                                Cria as {(Number(editRecurrenceInstallments) || 12) - 1} parcelas
                                futuras com status &quot;Pendente&quot; e vencimentos programados por{' '}
                                {getFrequencyLabel(editRecurrenceFrequency)}.
                              </p>
                            </div>
                          </label>
                        </div>
                      ) : (
                        <p className="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-2">
                          Escopo selecionado no topo:{' '}
                          <strong>
                            {editApplyScope === 'all'
                              ? `Todas as ${editGroupSiblings.length} parcelas`
                              : editApplyScope === 'future'
                                ? 'Esta e as próximas'
                                : 'Somente esta parcela'}
                          </strong>
                          .
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                Descrição
              </label>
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
                  Mantém o lançamento no seu balanço e extrato, mas desconsidera dos gráficos,
                  recordes e indicadores.
                </p>
              </div>
            </label>

            <Button
              type="submit"
              className="w-full h-11 mt-3 rounded-xl font-black uppercase tracking-wider text-sm shadow-xs"
              disabled={saving}
            >
              {saving ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}
