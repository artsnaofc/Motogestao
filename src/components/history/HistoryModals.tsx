import React from 'react';
import { format } from 'date-fns';
import { motion } from 'motion/react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  CheckSquare,
  Layers,
  Loader2,
  PiggyBank,
  Square,
  Trash,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Reserve, Transaction } from '../../types';
import { getCurrentLocalTimeStr } from '../../lib/timeUtils';
import { parseLocalDate } from './historyUtils';

export interface HistoryModalsProps {
  settleItem: Transaction | null;
  setSettleItem: (t: Transaction | null) => void;
  settlePaymentDate: string;
  setSettlePaymentDate: (d: string) => void;
  settlePaymentTime: string;
  setSettlePaymentTime: (t: string) => void;
  settleReserveId: string;
  setSettleReserveId: (id: string) => void;
  isSettling: boolean;
  handleConfirmSettle: () => void;
  reserves: Reserve[];
  settleSeriesItem: Transaction | null;
  setSettleSeriesItem: (t: Transaction | null) => void;
  pendingSeriesMap: Record<string, Transaction[]>;
  settleSeriesCount: number;
  setSettleSeriesCount: (c: number) => void;
  settleSeriesDate: string;
  setSettleSeriesDate: (d: string) => void;
  isSettlingSeries: boolean;
  handleConfirmSettleSeries: () => void;
  deleteConfirmId: string | null;
  setDeleteConfirmId: (id: string | null) => void;
  isDeleting: boolean;
  handleExecuteDelete: () => void;
  selectMode: boolean;
  setSelectMode: (v: boolean) => void;
  selectedIds: Set<string>;
  setSelectedIds: (s: Set<string>) => void;
  filteredTransactionsCount: number;
  selectedTotals: { total: number };
  selectAllFiltered: () => void;
  handleBatchDelete: () => void;
  formatCurrency: (val: any) => string;
}

export function HistoryModals({
  settleItem,
  setSettleItem,
  settlePaymentDate,
  setSettlePaymentDate,
  settlePaymentTime,
  setSettlePaymentTime,
  settleReserveId,
  setSettleReserveId,
  isSettling,
  handleConfirmSettle,
  reserves,
  settleSeriesItem,
  setSettleSeriesItem,
  pendingSeriesMap,
  settleSeriesCount,
  setSettleSeriesCount,
  settleSeriesDate,
  setSettleSeriesDate,
  isSettlingSeries,
  handleConfirmSettleSeries,
  deleteConfirmId,
  setDeleteConfirmId,
  isDeleting,
  handleExecuteDelete,
  selectMode,
  setSelectMode,
  selectedIds,
  setSelectedIds,
  filteredTransactionsCount,
  selectedTotals,
  selectAllFiltered,
  handleBatchDelete,
  formatCurrency,
}: HistoryModalsProps) {
  return (
    <>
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
                <p className="text-xs text-muted-foreground line-clamp-2">{settleItem.description}</p>
              )}
              {settleItem.due_date && (
                <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>
                    Vencimento original:{' '}
                    <strong className="text-foreground">
                      {format(parseLocalDate(settleItem.due_date), 'dd/MM/yyyy')}
                    </strong>
                  </span>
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

              {settleItem.type === 'expense' &&
                (reserves || []).filter((r) => r.status !== 'inactive').length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-border/60">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <PiggyBank className="w-3.5 h-3.5 text-amber-500" />
                      Pagar com:
                    </label>
                    <Select value={settleReserveId} onValueChange={setSettleReserveId}>
                      <SelectTrigger className="h-10 rounded-xl border-border bg-card font-bold text-xs">
                        <SelectValue>
                          {(val) => {
                            if (!val || val === '__cash__') return '💵 Caixa Livre (padrão)';
                            const found = (reserves || []).find((r) => r.id === val);
                            return found
                              ? `🐷 ${found.name} (${formatCurrency(found.saldo_atual || 0)})`
                              : '💵 Caixa Livre';
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__cash__">💵 Caixa Livre (padrão)</SelectItem>
                        {(reserves || [])
                          .filter((r) => r.status !== 'inactive')
                          .map((r) => (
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
              {isSettling ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4 stroke-[3]" />
              )}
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

          {settleSeriesItem?.recurrence_group_id &&
            (() => {
              const siblings = pendingSeriesMap[settleSeriesItem.recurrence_group_id] || [];
              const maxCount = siblings.length;
              const effectiveCount = Math.max(1, Math.min(settleSeriesCount, maxCount));
              const selectedSlice = siblings.slice(0, effectiveCount);
              const totalSliceAmount = selectedSlice.reduce(
                (sum, it) =>
                  sum +
                  (Number((it as any).rawAmount !== undefined ? (it as any).rawAmount : it.amount) || 0),
                0
              );

              return (
                <div className="my-3 space-y-3">
                  <div className="p-3.5 bg-muted/20 border border-border/70 rounded-xl space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-foreground">
                        {settleSeriesItem.category}
                      </span>
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {maxCount} pendente(s) na série
                      </span>
                    </div>
                    {settleSeriesItem.description && (
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        {settleSeriesItem.description}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-muted-foreground block">
                      Quantas próximas parcelas quitar agora?
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[1, 2, 3, 6]
                        .filter((n) => n < maxCount)
                        .map((n) => (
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
                        onChange={(e) =>
                          setSettleSeriesCount(
                            Math.max(1, Math.min(maxCount, parseInt(e.target.value || '1', 10) || 1))
                          )
                        }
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
              {isSettlingSeries ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4 stroke-[3]" />
              )}
              {isSettlingSeries ? 'Quitando...' : `Quitar ${settleSeriesCount} Parcela(s)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={!!deleteConfirmId} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
        <DialogContent className="max-w-md p-6 bg-card border border-border/70 rounded-2xl shadow-xl">
          <DialogHeader className="space-y-3">
            <DialogTitle className="text-lg font-extrabold text-foreground tracking-tight flex items-center gap-2">
              <Trash className="w-5 h-5 text-rose-500" /> Confirmar Exclusão
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Tem certeza que deseja excluir permanentemente este lançamento? Essa ação não poderá ser
              desfeita e os valores associados serão recalculados instantaneamente nos seus lucros e
              reservas.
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
          className="fixed bottom-[calc(3.75rem+env(safe-area-inset-bottom,0px)*0.45)] md:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-lg bg-foreground text-background dark:bg-card dark:text-foreground border border-border/80 shadow-2xl rounded-2xl p-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={selectAllFiltered}
              className="p-1.5 rounded-lg bg-background/10 hover:bg-background/20 transition-colors cursor-pointer"
              title="Selecionar Todos"
            >
              {selectedIds.size === filteredTransactionsCount && filteredTransactionsCount > 0 ? (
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
                Total: {selectedTotals.total >= 0 ? '+' : ''}
                {formatCurrency(selectedTotals.total)}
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
                {isDeleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash className="w-3.5 h-3.5" />
                )}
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
    </>
  );
}
