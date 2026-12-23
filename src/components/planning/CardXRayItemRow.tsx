import React from 'react';
import { CalendarPlus, Copy, Edit2, Trash2 } from 'lucide-react';
import type { NormalizedPlannedItem } from '@/types/planningCalendar';
import { getFrequencyShortLabel, isAutoRenewRecurring } from '@/lib/recurrenceUtils';
import {
  cleanCardItemTitle,
  extractInstallmentNumbers,
  formatDateShort,
  formatMonthKeyShort,
  isCardItemOverdue,
} from './cardInvoiceUtils';

interface CardXRayItemRowProps {
  item: NormalizedPlannedItem;
  todayStr: string;
  formatCurrency: (val: number) => string;
  includeYear?: boolean;
  showMonthTag?: boolean;
  isHighlightedMonth?: boolean;
  stripInstallmentFromTitle?: boolean;
  compact?: boolean;
  hideCategory?: boolean;
  onTogglePay: (item: NormalizedPlannedItem) => void;
  onEdit: (item: NormalizedPlannedItem) => void;
  onReschedule: (item: NormalizedPlannedItem) => void;
  onDuplicate?: (item: NormalizedPlannedItem) => void;
  onDelete: (item: NormalizedPlannedItem) => void;
}

export function CardXRayItemRow({
  item,
  todayStr,
  formatCurrency,
  includeYear = false,
  showMonthTag = false,
  isHighlightedMonth = false,
  stripInstallmentFromTitle = false,
  compact = false,
  hideCategory = false,
  onTogglePay,
  onEdit,
  onReschedule,
  onDuplicate,
  onDelete,
}: CardXRayItemRowProps) {
  const isProjected = Boolean(item.isProjectedRecurring);
  const isPaid = !isProjected && item.paymentStatus === 'paid';
  const isOverdue = isCardItemOverdue(item, todayStr);
  const isAuto = isAutoRenewRecurring(item.rawTx);
  const { num, total } = extractInstallmentNumbers(item);
  const hasInstallmentRatio = !isAuto && Boolean(num && total && total > 1);
  const title = cleanCardItemTitle(item.description, item.category, stripInstallmentFromTitle);

  const metaParts: Array<{ key: string; node: React.ReactNode }> = [];

  if (showMonthTag) {
    metaParts.push({
      key: 'month',
      node: (
        <span className={isHighlightedMonth ? 'text-foreground font-bold' : ''}>
          {formatMonthKeyShort(item.monthKey)}
        </span>
      ),
    });
  }

  metaParts.push({
    key: 'date',
    node: <span className="tabular-nums">{formatDateShort(item.dateStr, includeYear)}</span>,
  });

  if (item.timeStr && !compact) {
    metaParts.push({
      key: 'time',
      node: <span className="font-mono tabular-nums">{item.timeStr}</span>,
    });
  }

  if (!hideCategory && item.category) {
    metaParts.push({
      key: 'cat',
      node: <span className="truncate max-w-[140px]">{item.category}</span>,
    });
  }

  if (hasInstallmentRatio && stripInstallmentFromTitle) {
    metaParts.push({
      key: 'inst',
      node: (
        <span className="font-mono tabular-nums text-foreground/80 font-semibold">
          {num}/{total}
        </span>
      ),
    });
  }

  if (isAuto) {
    metaParts.push({
      key: 'freq',
      node: (
        <span className="text-violet-600 dark:text-violet-400 font-semibold">
          {getFrequencyShortLabel(item.rawTx?.recurrence_frequency)}
        </span>
      ),
    });
  }

  if (item.isReserveTx) {
    metaParts.push({
      key: 'reserve',
      node: <span className="text-amber-600 dark:text-amber-400 font-semibold">Reserva</span>,
    });
  }

  if (isProjected) {
    metaParts.push({
      key: 'status',
      node: <span className="text-violet-600 dark:text-violet-400 font-semibold">Projeção</span>,
    });
  } else if (isPaid) {
    metaParts.push({
      key: 'status',
      node: <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Pago</span>,
    });
  } else if (isOverdue) {
    metaParts.push({
      key: 'status',
      node: <span className="text-rose-600 dark:text-rose-400 font-bold">Atrasado</span>,
    });
  } else {
    metaParts.push({
      key: 'status',
      node: <span>Em aberto</span>,
    });
  }

  if (isHighlightedMonth) {
    metaParts.push({
      key: 'current',
      node: <span className="text-primary font-bold">Fatura atual</span>,
    });
  }

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors min-w-0 ${
        compact ? 'px-3 py-2 text-xs' : 'px-3 py-2.5 text-xs sm:text-[13px]'
      } ${
        isHighlightedMonth
          ? 'bg-primary/[0.04]'
          : 'hover:bg-muted/35'
      }`}
    >
      {/* Left: Title + metadata */}
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-start justify-between gap-2 sm:block">
          <p
            className={`font-semibold text-foreground leading-snug break-words min-w-0 ${
              isPaid ? 'line-through opacity-65' : ''
            }`}
          >
            {title}
          </p>
          {/* Mobile amount aligned right of title */}
          <span
            className={`sm:hidden font-mono tabular-nums font-extrabold text-[13px] whitespace-nowrap shrink-0 ${
              isPaid
                ? 'text-emerald-600 dark:text-emerald-400'
                : isOverdue
                  ? 'text-rose-600 dark:text-rose-400'
                  : isProjected
                    ? 'text-violet-600 dark:text-violet-400'
                    : 'text-foreground'
            }`}
          >
            {formatCurrency(item.amount)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground min-w-0">
          {metaParts.map((part, idx) => (
            <React.Fragment key={part.key}>
              {idx > 0 && (
                <span aria-hidden="true" className="opacity-50">
                  ·
                </span>
              )}
              {part.node}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Right: Desktop amount + Actions */}
      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-0.5 sm:pt-0">
        <span
          className={`hidden sm:inline-block font-mono tabular-nums font-extrabold text-sm text-right whitespace-nowrap min-w-[86px] ${
            isPaid
              ? 'text-emerald-600 dark:text-emerald-400'
              : isOverdue
                ? 'text-rose-600 dark:text-rose-400'
                : isProjected
                  ? 'text-violet-600 dark:text-violet-400'
                  : 'text-foreground'
          }`}
        >
          {formatCurrency(item.amount)}
        </span>

        {!isProjected ? (
          <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-1.5">
            <button
              type="button"
              onClick={() => onTogglePay(item)}
              className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                isPaid
                  ? 'border-border text-muted-foreground hover:text-foreground hover:bg-muted/60'
                  : 'border-emerald-600/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20'
              }`}
            >
              {isPaid ? 'Reabrir' : 'Quitar'}
            </button>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                title="Editar lançamento"
                aria-label={`Editar ${title}`}
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onReschedule(item)}
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                title="Adiar / mudar fatura"
                aria-label={`Adiar ${title}`}
              >
                <CalendarPlus className="w-3.5 h-3.5" />
              </button>
              {onDuplicate && (
                <button
                  type="button"
                  onClick={() => onDuplicate(item)}
                  className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                  title="Copiar para o próximo mês"
                  aria-label={`Copiar ${title} para o próximo mês`}
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onDelete(item)}
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                title="Excluir lançamento"
                aria-label={`Excluir ${title}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onEdit(item.projectedFromItem || item)}
            className="h-7 px-2.5 rounded-lg border border-border text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer whitespace-nowrap ml-auto sm:ml-0"
          >
            Editar regra
          </button>
        )}
      </div>
    </div>
  );
}
