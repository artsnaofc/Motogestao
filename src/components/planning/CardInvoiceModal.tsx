import React, { useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  CreditCard,
  CheckCircle2,
  Copy,
  Edit2,
  CalendarPlus,
  Repeat,
  Layers,
  ReceiptText,
  Clock,
  Plus,
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { NormalizedPlannedItem } from '@/types/planningCalendar';
import { CreditCardConfig, getCardCycleStatus } from '@/lib/planningStorage';
import { isAutoRenewRecurring, getFrequencyShortLabel } from '@/lib/recurrenceUtils';
import { isItemInstallment } from '@/lib/planningCalendarUtils';

interface CardInvoiceModalProps {
  card: CreditCardConfig | null;
  currentMonth: Date;
  todayStr: string;
  items: NormalizedPlannedItem[];
  invoiceStats?: {
    currentMonthTotal: number;
    currentMonthPending: number;
    currentMonthPaid: number;
    nextMonthTotal: number;
    totalCommittedAllFuture: number;
  };
  formatCurrency: (val: number) => string;
  onClose: () => void;
  onAddPurchase: (cardId: string) => void;
  onSettleInvoice: (card: CreditCardConfig) => void;
  onDuplicateInvoice: (card: CreditCardConfig) => void;
  onTogglePayItem: (item: NormalizedPlannedItem) => void;
  onRescheduleItem: (item: NormalizedPlannedItem) => void;
  onEditItem: (item: NormalizedPlannedItem) => void;
}

export function CardInvoiceModal({
  card,
  currentMonth,
  todayStr,
  items,
  invoiceStats,
  formatCurrency,
  onClose,
  onAddPurchase,
  onSettleInvoice,
  onDuplicateInvoice,
  onTogglePayItem,
  onRescheduleItem,
  onEditItem,
}: CardInvoiceModalProps) {
  const monthKey = format(currentMonth, 'yyyy-MM');
  const monthLabel = format(currentMonth, "MMMM 'de' yyyy", { locale: ptBR });

  const cardMonthItems = useMemo(() => {
    if (!card) return [];
    return items.filter(
      item => item.kind === 'expense' && item.cardId === card.id && item.monthKey === monthKey
    );
  }, [card, items, monthKey]);

  const segmented = useMemo(() => {
    const installments: NormalizedPlannedItem[] = [];
    const recurring: NormalizedPlannedItem[] = [];
    const spot: NormalizedPlannedItem[] = [];

    cardMonthItems.forEach(item => {
      if (isAutoRenewRecurring(item.rawTx) || item.isProjectedRecurring) {
        recurring.push(item);
      } else if (isItemInstallment(item)) {
        installments.push(item);
      } else {
        spot.push(item);
      }
    });

    const sum = (list: NormalizedPlannedItem[]) => list.reduce((s, i) => s + i.amount, 0);

    return {
      installments,
      recurring,
      spot,
      installmentsTotal: sum(installments),
      recurringTotal: sum(recurring),
      spotTotal: sum(spot),
    };
  }, [cardMonthItems]);

  if (!card) return null;

  const totalMonth = invoiceStats?.currentMonthTotal ?? cardMonthItems.reduce((s, i) => s + i.amount, 0);
  const totalPending =
    invoiceStats?.currentMonthPending ??
    cardMonthItems.filter(i => i.paymentStatus === 'pending').reduce((s, i) => s + i.amount, 0);
  const totalPaid =
    invoiceStats?.currentMonthPaid ??
    cardMonthItems.filter(i => i.paymentStatus === 'paid').reduce((s, i) => s + i.amount, 0);
  const nextMonthTotal = invoiceStats?.nextMonthTotal ?? 0;
  const committedAllFuture = invoiceStats?.totalCommittedAllFuture ?? totalPending;
  const realPendingCount = cardMonthItems.filter(
    i => !i.isProjectedRecurring && i.paymentStatus === 'pending'
  ).length;

  const limitPct =
    card.limit && card.limit > 0
      ? Math.min(100, Math.round((committedAllFuture / card.limit) * 100))
      : 0;
  const cycle = getCardCycleStatus(card, todayStr);

  const renderSection = (
    title: string,
    icon: React.ReactNode,
    sectionItems: NormalizedPlannedItem[],
    sectionTotal: number
  ) => {
    if (sectionItems.length === 0) return null;
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-extrabold border-b border-border/50 pb-1.5">
          <span className="flex items-center gap-1.5 text-foreground">
            {icon}
            {title}
            <span className="text-muted-foreground font-semibold tabular-nums">
              ({sectionItems.length})
            </span>
          </span>
          <span className="font-mono tabular-nums text-foreground">
            {formatCurrency(sectionTotal)}
          </span>
        </div>

        <div className="divide-y divide-border/40 rounded-xl border border-border/70 bg-card">
          {sectionItems.map(item => {
            const isProjected = Boolean(item.isProjectedRecurring);
            const isPaid = !isProjected && item.paymentStatus === 'paid';
            const cleanDesc = (item.description || item.category)
              .replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '')
              .trim();

            return (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 text-xs hover:bg-muted/20 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted-foreground font-semibold tabular-nums">
                    <span>{format(new Date(item.dateStr + 'T12:00:00'), 'dd/MM')}</span>
                    {item.timeStr && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 font-mono">
                          <Clock className="w-2.5 h-2.5" />
                          {item.timeStr}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{item.category}</span>
                    {isAutoRenewRecurring(item.rawTx) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                          {getFrequencyShortLabel(item.rawTx?.recurrence_frequency)}
                        </span>
                      </>
                    )}
                    {isProjected && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-violet-600 dark:text-violet-400 font-bold">Simulado</span>
                      </>
                    )}
                  </div>
                  <p className={`font-bold text-foreground break-words ${isPaid ? 'line-through opacity-70' : ''}`}>
                    {cleanDesc}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                  <span
                    className={`font-mono tabular-nums font-black text-xs sm:text-sm ${
                      isPaid
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : isProjected
                          ? 'text-violet-600 dark:text-violet-400'
                          : 'text-foreground'
                    }`}
                  >
                    {formatCurrency(item.amount)}
                  </span>

                  {!isProjected ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onTogglePayItem(item)}
                        className={`h-7 px-2 rounded-lg border text-[10.5px] font-extrabold cursor-pointer transition-colors whitespace-nowrap ${
                          isPaid
                            ? 'border-border/60 text-muted-foreground hover:text-foreground'
                            : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'
                        }`}
                      >
                        {isPaid ? 'Reabrir' : 'Quitar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRescheduleItem(item)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-500/10 cursor-pointer"
                        title="Adiar / Mudar fatura"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditItem(item)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                        title="Editar lançamento"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onEditItem(item.projectedFromItem || item)}
                      className="h-7 px-2 rounded-lg border border-border/60 text-[10.5px] font-bold text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      Editar regra
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <Dialog open={card !== null} onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-2xl rounded-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-4 sm:p-5 border-b border-border/60 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: card.color }}
              >
                <CreditCard className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base sm:text-lg font-black text-foreground truncate">
                  Raio-X da Fatura · {card.name}
                </DialogTitle>
                <DialogDescription className="text-xs capitalize">
                  {monthLabel} · Fecha dia {card.closingDay} · Vence dia {card.dueDay} ·{' '}
                  {cycle.isBestPurchaseWindow ? 'Fatura aberta p/ próximo mês' : `Fecha em ${cycle.daysUntilClosing}d`}
                </DialogDescription>
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                onClose();
                onAddPurchase(card.id);
              }}
              className="h-8 rounded-xl text-xs font-extrabold gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Nova Compra
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 custom-scrollbar">
          {/* Summary metrics strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl border border-border/70 bg-muted/20 text-xs">
            <div>
              <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                Total Fatura
              </span>
              <span className="text-sm sm:text-base font-black font-mono tabular-nums text-foreground">
                {formatCurrency(totalMonth)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400 block">
                Em Aberto
              </span>
              <span className="text-sm sm:text-base font-black font-mono tabular-nums text-amber-600 dark:text-amber-400">
                {formatCurrency(totalPending)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 block">
                Quitada
              </span>
              <span className="text-sm sm:text-base font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatCurrency(totalPaid)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                Próximo Mês
              </span>
              <span className="text-sm sm:text-base font-black font-mono tabular-nums text-foreground">
                {formatCurrency(nextMonthTotal)}
              </span>
            </div>
          </div>

          {card.limit && card.limit > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground tabular-nums">
                <span>Uso total do limite (todas faturas abertas)</span>
                <span className="font-mono text-foreground">
                  {formatCurrency(committedAllFuture)} / {formatCurrency(card.limit)} ({limitPct}%)
                </span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${limitPct}%`,
                    backgroundColor: limitPct > 85 ? '#dc2626' : card.color,
                  }}
                />
              </div>
            </div>
          )}

          {cardMonthItems.length === 0 ? (
            <div className="py-10 text-center space-y-2 border border-dashed border-border/70 rounded-xl bg-muted/10">
              <CreditCard className="w-8 h-8 text-muted-foreground/40 mx-auto" />
              <p className="text-xs font-bold text-muted-foreground">
                Nenhum lançamento registrado neste cartão para {monthLabel}.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {renderSection(
                'Compras à Vista / Avulsas',
                <ReceiptText className="w-3.5 h-3.5 text-indigo-500" />,
                segmented.spot,
                segmented.spotTotal
              )}
              {renderSection(
                'Parcelamentos Ativos',
                <Layers className="w-3.5 h-3.5 text-amber-500" />,
                segmented.installments,
                segmented.installmentsTotal
              )}
              {renderSection(
                'Assinaturas & Recorrentes',
                <Repeat className="w-3.5 h-3.5 text-violet-500" />,
                segmented.recurring,
                segmented.recurringTotal
              )}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-border/60 bg-muted/15 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            {cardMonthItems.some(i => !i.isProjectedRecurring) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onDuplicateInvoice(card);
                }}
                className="h-9 rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copiar p/ Próx. Fatura
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {realPendingCount > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  onClose();
                  onSettleInvoice(card);
                }}
                className="h-9 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Quitar Fatura ({formatCurrency(totalPending)})
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="h-9 rounded-xl text-xs font-bold cursor-pointer"
            >
              Fechar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
