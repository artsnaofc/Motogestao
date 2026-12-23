import React from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Trash2,
  Copy,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  PiggyBank,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { calculateNextOccurrence, isAutoRenewRecurring } from '../../../lib/recurrenceUtils';
import { getCurrentLocalTimeStr } from '../../../lib/timeUtils';
import { CreditCardConfig } from '../../../lib/planningStorage';
import type { NormalizedPlannedItem } from '../../../types/planningCalendar';
import type { Reserve } from '../../../types';

export interface PlanningActionModalsProps {
  // Delete item
  deleteTargetItem: NormalizedPlannedItem | null;
  setDeleteTargetItem: (item: NormalizedPlannedItem | null) => void;
  confirmingDelete: boolean;
  handleConfirmDeleteItem: (item: NormalizedPlannedItem) => Promise<void>;
  handleConfirmDeleteGroup: (item: NormalizedPlannedItem) => Promise<void>;

  // Delete card
  deleteCardTarget: CreditCardConfig | null;
  setDeleteCardTarget: (card: CreditCardConfig | null) => void;
  handleDeleteCard: (cardId: string) => Promise<void>;

  // Settle Invoice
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

  // Pay / Reopen confirmation
  payConfirmTarget: {
    mode: 'single' | 'batch';
    item: NormalizedPlannedItem;
    items: NormalizedPlannedItem[];
    title: string;
    subtitle: string;
  } | null;
  setPayConfirmTarget: (target: any) => void;
  confirmingPay: boolean;
  payConfirmDate: string;
  setPayConfirmDate: (d: string) => void;
  payConfirmTime: string;
  setPayConfirmTime: (t: string) => void;
  payConfirmReserveId: string;
  setPayConfirmReserveId: (id: string) => void;
  handleConfirmPayToggle: () => Promise<void>;

  // Duplicate confirmation
  duplicateConfirmTarget: {
    mode: 'single' | 'batch';
    item: NormalizedPlannedItem;
    items: NormalizedPlannedItem[];
    card?: CreditCardConfig;
    title: string;
    subtitle: string;
  } | null;
  setDuplicateConfirmTarget: (target: any) => void;
  confirmingDuplicate: boolean;
  handleConfirmDuplicateNextMonth: () => Promise<void>;

  // General lookups & utils
  getCardById: (id?: string) => CreditCardConfig | undefined;
  reserveLookup: Record<string, Reserve>;
  activeReserves: Reserve[];
  formatCurrency: (val: number) => string;
  viewedMonthLabel: string;
}

export function PlanningActionModals({
  deleteTargetItem,
  setDeleteTargetItem,
  confirmingDelete,
  handleConfirmDeleteItem,
  handleConfirmDeleteGroup,
  deleteCardTarget,
  setDeleteCardTarget,
  handleDeleteCard,
  settleInvoiceModal,
  setSettleInvoiceModal,
  settlingInvoice,
  settleInvoiceDate,
  setSettleInvoiceDate,
  settleInvoiceTime,
  setSettleInvoiceTime,
  settleInvoiceReserveId,
  setSettleInvoiceReserveId,
  handleConfirmSettleCardInvoice,
  payConfirmTarget,
  setPayConfirmTarget,
  confirmingPay,
  payConfirmDate,
  setPayConfirmDate,
  payConfirmTime,
  setPayConfirmTime,
  payConfirmReserveId,
  setPayConfirmReserveId,
  handleConfirmPayToggle,
  duplicateConfirmTarget,
  setDuplicateConfirmTarget,
  confirmingDuplicate,
  handleConfirmDuplicateNextMonth,
  getCardById,
  reserveLookup,
  activeReserves,
  formatCurrency,
  viewedMonthLabel,
}: PlanningActionModalsProps) {
  return (
    <>
      {/* Modal: Confirmação de Exclusão (Item Individual ou Grupo Recorrente/Parcelado) */}
      <Dialog open={deleteTargetItem !== null} onOpenChange={open => !open && !confirmingDelete && setDeleteTargetItem(null)}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2 text-rose-500">
              <Trash2 className="w-4 h-4" />
              {deleteTargetItem?.recurrenceGroupId ? 'Excluir Lançamento Parcelado' : 'Confirmar Exclusão'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {deleteTargetItem?.recurrenceGroupId
                ? `Este item faz parte de um parcelamento ou recorrência (${deleteTargetItem?.description}). Deseja excluir somente esta parcela ou todas as pendentes do grupo?`
                : 'Tem certeza que deseja excluir este lançamento da agenda? Esta ação não pode ser desfeita.'}
            </DialogDescription>
          </DialogHeader>

          {deleteTargetItem && !deleteTargetItem.recurrenceGroupId && (() => {
            const cardObj = getCardById(deleteTargetItem.cardId);
            const resObj = deleteTargetItem.isReserveTx
              ? reserveLookup[deleteTargetItem.rawTx?.reserve_id]
              : null;
            return (
              <div className="p-3 rounded-2xl border border-rose-500/25 bg-rose-500/5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-foreground truncate">
                    {deleteTargetItem.description || deleteTargetItem.category}
                  </span>
                  <span className={`font-mono font-black shrink-0 ${deleteTargetItem.kind === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {deleteTargetItem.kind === 'income' ? '+' : '-'}{formatCurrency(deleteTargetItem.amount)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted-foreground font-semibold">
                  <span>{format(new Date(deleteTargetItem.dateStr + 'T12:00:00'), 'dd/MM/yyyy')}</span>
                  <span>•</span>
                  <span>{deleteTargetItem.category}</span>
                  {cardObj && (
                    <span className="px-1.5 py-0.5 rounded text-[9.5px] font-black text-white" style={{ backgroundColor: cardObj.color }}>
                      {cardObj.name}
                    </span>
                  )}
                  {resObj && (
                    <span className="px-1.5 py-0.5 rounded text-[9.5px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300">
                      🐷 {resObj.name}
                    </span>
                  )}
                </div>
              </div>
            );
          })()}

          {deleteTargetItem?.recurrenceGroupId ? (
            <div className="flex flex-col gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={confirmingDelete}
                onClick={() => deleteTargetItem && handleConfirmDeleteItem(deleteTargetItem)}
                className="rounded-xl text-xs font-extrabold cursor-pointer justify-start"
              >
                Excluir apenas esta parcela ({formatCurrency(deleteTargetItem?.amount || 0)})
              </Button>
              <Button
                type="button"
                disabled={confirmingDelete}
                onClick={() => deleteTargetItem && handleConfirmDeleteGroup(deleteTargetItem)}
                className="rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white cursor-pointer justify-start"
              >
                {confirmingDelete ? 'Excluindo...' : 'Excluir todo o grupo (todas as parcelas)'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={confirmingDelete}
                onClick={() => setDeleteTargetItem(null)}
                className="rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancelar
              </Button>
            </div>
          ) : (
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={confirmingDelete}
                onClick={() => setDeleteTargetItem(null)}
                className="rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={confirmingDelete}
                onClick={() => deleteTargetItem && handleConfirmDeleteItem(deleteTargetItem)}
                className="rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                {confirmingDelete ? 'Excluindo...' : 'Confirmar Exclusão'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal: Confirmação de Cópia para a Próxima Fatura / Próximo Mês */}
      <Dialog
        open={duplicateConfirmTarget !== null}
        onOpenChange={open => !open && !confirmingDuplicate && setDuplicateConfirmTarget(null)}
      >
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2 text-primary">
              <Copy className="w-5 h-5" />
              {duplicateConfirmTarget?.mode === 'batch'
                ? duplicateConfirmTarget.title
                : duplicateConfirmTarget?.item.isCard
                  ? 'Copiar para a Próxima Fatura?'
                  : 'Copiar Lançamento para o Próximo Mês?'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {duplicateConfirmTarget?.mode === 'batch'
                ? duplicateConfirmTarget.subtitle
                : duplicateConfirmTarget?.item.isCard
                  ? 'Será criada uma nova cópia pendente na fatura do próximo mês, mantendo este lançamento original intacto.'
                  : 'Será criada uma nova cópia pendente no próximo mês, mantendo este lançamento original intacto.'}
            </DialogDescription>
          </DialogHeader>

          {duplicateConfirmTarget?.mode === 'single' && (() => {
            const target = duplicateConfirmTarget.item;
            const nextDateStr = calculateNextOccurrence(target.dateStr, 'monthly', 1);
            const cardObj = getCardById(target.cardId);
            const resObj = target.isReserveTx ? reserveLookup[target.rawTx?.reserve_id] : null;
            return (
              <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      <span
                        className={`inline-flex items-center px-1.5 py-0.5 rounded font-extrabold text-[9.5px] ${
                          target.kind === 'income'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {target.kind === 'income' ? '↑ Receita' : '↓ Despesa'}
                      </span>
                      {cardObj && (
                        <span
                          className="inline-block text-[9px] font-black text-white px-1.5 py-0.5 rounded"
                          style={{ backgroundColor: cardObj.color }}
                        >
                          {cardObj.name}
                        </span>
                      )}
                      {resObj && (
                        <span className="inline-block text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                          🐷 {resObj.name}
                        </span>
                      )}
                    </div>
                    <p className="font-black text-foreground break-words">
                      {target.description.replace(/\s*\(\d+\/\d+\)\s*$/, '')}
                    </p>
                    <p className="text-[11px] text-muted-foreground font-semibold">{target.category}</p>
                  </div>
                  <span
                    className={`font-mono tabular-nums font-black text-sm shrink-0 ${
                      target.kind === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {target.kind === 'income' ? '+' : '-'}
                    {formatCurrency(target.amount)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50 text-[11px] font-bold">
                  <div>
                    <span className="text-[9.5px] uppercase text-muted-foreground block">Original</span>
                    <span className="font-mono tabular-nums text-foreground">
                      {format(new Date(target.dateStr + 'T12:00:00'), "dd/MM/yyyy (MMM)", { locale: ptBR })}
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-primary shrink-0" />
                  <div className="text-right">
                    <span className="text-[9.5px] uppercase text-primary block">
                      {target.isCard ? 'Nova Cópia (Próx. Fatura)' : 'Nova Cópia (Pendente)'}
                    </span>
                    <span className="font-mono tabular-nums text-primary font-black">
                      {format(new Date(nextDateStr + 'T12:00:00'), "dd/MM/yyyy (MMM)", { locale: ptBR })}
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {duplicateConfirmTarget?.mode === 'batch' && (
            <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-muted-foreground">Itens a copiar (como pendentes):</span>
                <span className="font-black font-mono text-primary">
                  {duplicateConfirmTarget.items.length} ({formatCurrency(duplicateConfirmTarget.items.reduce((s, i) => s + i.amount, 0))})
                </span>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                {duplicateConfirmTarget.items.slice(0, 6).map(item => (
                  <div key={item.id} className="flex items-center justify-between text-[11px] text-foreground">
                    <span className="truncate max-w-[230px]">
                      • {item.description.replace(/\s*\(\d+\/\d+\)\s*$/, '') || item.category}
                    </span>
                    <span className="font-mono font-bold shrink-0">{formatCurrency(item.amount)}</span>
                  </div>
                ))}
                {duplicateConfirmTarget.items.length > 6 && (
                  <p className="text-[10.5px] text-muted-foreground font-semibold">
                    + {duplicateConfirmTarget.items.length - 6} outro(s) item(ns)
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={confirmingDuplicate}
              onClick={() => setDuplicateConfirmTarget(null)}
              className="rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={confirmingDuplicate}
              onClick={handleConfirmDuplicateNextMonth}
              className="rounded-xl text-xs font-black bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
            >
              {confirmingDuplicate
                ? 'Copiando...'
                : duplicateConfirmTarget?.mode === 'batch' && duplicateConfirmTarget.card
                  ? 'Confirmar Cópia da Fatura'
                  : duplicateConfirmTarget?.mode === 'single' && duplicateConfirmTarget.item.isCard
                    ? 'Confirmar Cópia p/ Fatura'
                    : 'Confirmar Cópia'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal: Quitar Fatura do Cartão (Caixa Livre ou Reserva) */}
      <Dialog
        open={settleInvoiceModal !== null}
        onOpenChange={open => !open && !settlingInvoice && setSettleInvoiceModal(null)}
      >
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              Quitar Fatura — {settleInvoiceModal?.card.name}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Escolha a data de quitação e se o pagamento sairá do Caixa Livre ou do saldo de alguma Reserva.
            </DialogDescription>
          </DialogHeader>

          {settleInvoiceModal && (
            <div className="space-y-4 pt-1">
              <div className="p-3.5 rounded-xl border border-border/70 bg-muted/25 flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: settleInvoiceModal.card.color }}
                    />
                    <span className="text-xs font-black text-foreground capitalize">
                      Fatura {viewedMonthLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground font-semibold mt-0.5">
                    {settleInvoiceModal.pendingItems.length}{' '}
                    {settleInvoiceModal.pendingItems.length === 1 ? 'lançamento pendente' : 'lançamentos pendentes'}
                  </p>
                </div>
                <span className="text-base font-black font-mono tabular-nums text-foreground">
                  {formatCurrency(settleInvoiceModal.totalPending)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Data do Pagamento
                  </label>
                  <Input
                    type="date"
                    value={settleInvoiceDate}
                    onChange={e => setSettleInvoiceDate(e.target.value)}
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
                      onClick={() => setSettleInvoiceTime(getCurrentLocalTimeStr())}
                      className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Agora
                    </button>
                  </div>
                  <Input
                    type="time"
                    value={settleInvoiceTime}
                    onChange={e => setSettleInvoiceTime(e.target.value)}
                    className="h-10 rounded-xl text-xs font-bold tabular-nums"
                  />
                </div>
              </div>

              {activeReserves.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <PiggyBank className="w-3.5 h-3.5 text-amber-500" />
                    Origem do Pagamento
                  </label>
                  <Select value={settleInvoiceReserveId} onValueChange={setSettleInvoiceReserveId}>
                    <SelectTrigger className="h-10 rounded-xl text-xs font-bold bg-card">
                      <SelectValue>
                        {val => {
                          if (!val || val === '__cash__') return '💵 Caixa Livre (Banca Livre)';
                          const found = activeReserves.find(r => r.id === val);
                          return found
                            ? `🐷 ${found.name} (Saldo: ${formatCurrency(found.saldo_atual || 0)})`
                            : '💵 Caixa Livre';
                        }}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__cash__">💵 Caixa Livre (Banca Livre)</SelectItem>
                      {activeReserves.map(r => (
                        <SelectItem key={r.id} value={r.id}>
                          🐷 {r.name} • Saldo: {formatCurrency(r.saldo_atual || 0)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {settleInvoiceReserveId !== '__cash__' && (() => {
                    const selRes = activeReserves.find(r => r.id === settleInvoiceReserveId);
                    if (!selRes) return null;
                    const exceeds = settleInvoiceModal.totalPending > Number(selRes.saldo_atual || 0);
                    return (
                      <p className={`text-[10.5px] leading-snug ${exceeds ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-muted-foreground'}`}>
                        {exceeds
                          ? `Atenção: o valor da fatura excede o saldo atual de ${selRes.name} (${formatCurrency(selRes.saldo_atual || 0)}).`
                          : `O valor será abatido da reserva "${selRes.name}" sem descontar do seu Caixa Livre.`}
                      </p>
                    );
                  })()}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={settlingInvoice}
                  onClick={() => setSettleInvoiceModal(null)}
                  className="rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  disabled={settlingInvoice}
                  onClick={handleConfirmSettleCardInvoice}
                  className="rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  {settlingInvoice ? 'Quitando...' : 'Confirmar Quitação'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal: Confirmação de Quitar / Receber / Reabrir Lançamento */}
      <Dialog
        open={payConfirmTarget !== null}
        onOpenChange={open => !open && !confirmingPay && setPayConfirmTarget(null)}
      >
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle
              className={`text-base font-black flex items-center gap-2 ${
                payConfirmTarget?.mode === 'single' && payConfirmTarget.item.paymentStatus === 'paid'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {payConfirmTarget?.mode === 'single' && payConfirmTarget.item.paymentStatus === 'paid' ? (
                <>
                  <RotateCcw className="w-4 h-4" />
                  {payConfirmTarget.item.kind === 'income' ? 'Reabrir Receita?' : 'Reabrir Lançamento?'}
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  {payConfirmTarget?.mode === 'batch'
                    ? payConfirmTarget.title
                    : payConfirmTarget?.item.kind === 'income'
                      ? 'Confirmar Recebimento?'
                      : 'Confirmar Quitação?'}
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {payConfirmTarget?.mode === 'batch'
                ? payConfirmTarget.subtitle
                : payConfirmTarget?.item.paymentStatus === 'paid'
                  ? 'O lançamento voltará para o status Pendente e deixará de constar como quitado/efetuado no saldo.'
                  : payConfirmTarget?.item.kind === 'income'
                    ? 'Confirme os dados para marcar esta receita prevista como recebida no caixa.'
                    : 'Confirme os dados e a forma de pagamento para marcar este lançamento como quitado.'}
            </DialogDescription>
          </DialogHeader>

          {payConfirmTarget?.mode === 'single' && (() => {
            const target = payConfirmTarget.item;
            const isReopening = target.paymentStatus === 'paid';
            const cardObj = getCardById(target.cardId);
            const curResObj = target.isReserveTx ? reserveLookup[target.rawTx?.reserve_id] : null;
            const showReserveSelector = !isReopening && target.kind === 'expense' && activeReserves.length > 0;

            return (
              <div className="space-y-4">
                <div
                  className={`p-3 rounded-2xl border space-y-1.5 text-xs ${
                    isReopening
                      ? 'border-amber-500/30 bg-amber-500/5'
                      : 'border-emerald-500/30 bg-emerald-500/5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-foreground truncate">
                      {target.description || target.category}
                    </span>
                    <span
                      className={`font-mono font-black shrink-0 ${
                        target.kind === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {target.kind === 'income' ? '+' : '-'}{formatCurrency(target.amount)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted-foreground font-semibold">
                    <span>Vencimento: {format(new Date(target.dateStr + 'T12:00:00'), 'dd/MM/yyyy')}</span>
                    <span>•</span>
                    <span>{target.category}</span>
                    {cardObj && (
                      <span
                        className="px-1.5 py-0.5 rounded text-[9.5px] font-black text-white"
                        style={{ backgroundColor: cardObj.color }}
                      >
                        {cardObj.name}
                      </span>
                    )}
                    {curResObj && (
                      <span className="px-1.5 py-0.5 rounded text-[9.5px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        🐷 {curResObj.name}
                      </span>
                    )}
                  </div>
                </div>

                {!isReopening && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                        {target.kind === 'income' ? 'Data do Recebimento' : 'Data do Pagamento'}
                      </label>
                      <Input
                        type="date"
                        value={payConfirmDate}
                        onChange={e => setPayConfirmDate(e.target.value)}
                        className="h-9 rounded-xl text-xs font-bold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                          Hora
                        </label>
                        <button
                          type="button"
                          onClick={() => setPayConfirmTime(getCurrentLocalTimeStr())}
                          className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                        >
                          Agora
                        </button>
                      </div>
                      <Input
                        type="time"
                        value={payConfirmTime}
                        onChange={e => setPayConfirmTime(e.target.value)}
                        className="h-9 rounded-xl text-xs font-bold"
                      />
                    </div>
                  </div>
                )}

                {showReserveSelector && (
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <PiggyBank className="w-3.5 h-3.5 text-amber-500" /> Pagar Com
                    </label>
                    <Select value={payConfirmReserveId} onValueChange={setPayConfirmReserveId}>
                      <SelectTrigger className="h-9 rounded-xl text-xs font-bold">
                        <SelectValue>
                          {val => {
                            if (!val || val === '__cash__') return '💵 Caixa Livre (Saldo Principal)';
                            const r = activeReserves.find(res => res.id === val);
                            return r ? `🐷 ${r.name} (${formatCurrency(r.saldo_atual || 0)})` : 'Selecione a reserva...';
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__cash__">💵 Caixa Livre (Saldo Principal)</SelectItem>
                        {activeReserves.map(r => (
                          <SelectItem key={r.id} value={r.id}>
                            🐷 {r.name} — Saldo: {formatCurrency(r.saldo_atual || 0)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {payConfirmReserveId !== '__cash__' && (() => {
                      const selRes = activeReserves.find(r => r.id === payConfirmReserveId);
                      if (!selRes) return null;
                      const exceeds = target.amount > Number(selRes.saldo_atual || 0);
                      return (
                        <p className={`text-[10.5px] leading-snug ${exceeds ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-muted-foreground'}`}>
                          {exceeds
                            ? `Atenção: o valor excede o saldo atual de ${selRes.name} (${formatCurrency(selRes.saldo_atual || 0)}).`
                            : `O valor será abatido da reserva "${selRes.name}" sem descontar do Caixa Livre.`}
                        </p>
                      );
                    })()}
                  </div>
                )}

                {!isReopening && isAutoRenewRecurring(target.rawTx) && (
                  <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-2.5">
                    Conta recorrente: ao quitar, o próximo vencimento será agendado automaticamente.
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={confirmingPay}
                    onClick={() => setPayConfirmTarget(null)}
                    className="rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    disabled={confirmingPay}
                    onClick={handleConfirmPayToggle}
                    className={`rounded-xl text-xs font-black text-white cursor-pointer ${
                      isReopening
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    {confirmingPay
                      ? 'Processando...'
                      : isReopening
                        ? 'Confirmar Reabertura'
                        : target.kind === 'income'
                          ? 'Confirmar Recebimento'
                          : 'Confirmar Quitação'}
                  </Button>
                </div>
              </div>
            );
          })()}

          {payConfirmTarget?.mode === 'batch' && (
            <div className="space-y-4">
              <div className="p-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-muted-foreground">Itens selecionados:</span>
                  <span className="font-black font-mono text-emerald-600 dark:text-emerald-400">
                    {payConfirmTarget.items.length} ({formatCurrency(payConfirmTarget.items.reduce((s, i) => s + i.amount, 0))})
                  </span>
                </div>
                <div className="max-h-32 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                  {payConfirmTarget.items.slice(0, 6).map(item => (
                    <div key={item.id} className="flex items-center justify-between text-[11px] text-foreground">
                      <span className="truncate max-w-[230px]">• {item.description || item.category}</span>
                      <span className="font-mono font-bold shrink-0">{formatCurrency(item.amount)}</span>
                    </div>
                  ))}
                  {payConfirmTarget.items.length > 6 && (
                    <p className="text-[10.5px] text-muted-foreground font-semibold">
                      + {payConfirmTarget.items.length - 6} outro(s) item(ns)
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Data da Quitação
                  </label>
                  <Input
                    type="date"
                    value={payConfirmDate}
                    onChange={e => setPayConfirmDate(e.target.value)}
                    className="h-9 rounded-xl text-xs font-bold"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                      Hora
                    </label>
                    <button
                      type="button"
                      onClick={() => setPayConfirmTime(getCurrentLocalTimeStr())}
                      className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Agora
                    </button>
                  </div>
                  <Input
                    type="time"
                    value={payConfirmTime}
                    onChange={e => setPayConfirmTime(e.target.value)}
                    className="h-9 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  disabled={confirmingPay}
                  onClick={() => setPayConfirmTarget(null)}
                  className="rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  disabled={confirmingPay}
                  onClick={handleConfirmPayToggle}
                  className="rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  {confirmingPay ? 'Quitando...' : 'Confirmar Quitação'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal: Confirmação de Exclusão de Cartão */}
      <Dialog
        open={deleteCardTarget !== null}
        onOpenChange={open => !open && setDeleteCardTarget(null)}
      >
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2 text-rose-500">
              <Trash2 className="w-4 h-4" /> Excluir Cartão?
            </DialogTitle>
            <DialogDescription className="text-xs">
              Deseja remover o cartão <strong className="text-foreground">{deleteCardTarget?.name}</strong> das suas configurações? Os lançamentos já registrados no histórico não serão apagados.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteCardTarget(null)}
              className="rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => deleteCardTarget && handleDeleteCard(deleteCardTarget.id)}
              className="rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              Confirmar Exclusão
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
