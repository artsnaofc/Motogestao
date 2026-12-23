import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CalendarPlus, ArrowRight, Calendar } from 'lucide-react';
import { format, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { NormalizedPlannedItem } from '@/types/planningCalendar';
import { CreditCardConfig } from '@/lib/planningStorage';
import { calculateNextOccurrence } from '@/lib/recurrenceUtils';

export type RescheduleTarget =
  | { mode: 'single'; item: NormalizedPlannedItem; deltaMonths?: number }
  | { mode: 'batch'; items: NormalizedPlannedItem[]; deltaMonths?: number }
  | null;

export type RescheduleChoice =
  | { kind: 'days'; days: number }
  | { kind: 'months'; months: number }
  | { kind: 'exact'; dateStr: string };

interface RescheduleModalProps {
  target: RescheduleTarget;
  confirming: boolean;
  getCardById: (cardId: string | null) => CreditCardConfig | null;
  formatCurrency: (val: number) => string;
  onClose: () => void;
  onConfirm: (choice: RescheduleChoice) => Promise<void>;
}

export function computeRescheduledDate(baseDateStr: string, choice: RescheduleChoice): string {
  if (choice.kind === 'exact') {
    return choice.dateStr || baseDateStr;
  }
  if (choice.kind === 'days') {
    const base = new Date(baseDateStr + 'T12:00:00');
    return format(addDays(base, choice.days), 'yyyy-MM-dd');
  }
  return calculateNextOccurrence(baseDateStr, 'monthly', choice.months);
}

export function RescheduleModal({
  target,
  confirming,
  getCardById,
  formatCurrency,
  onClose,
  onConfirm,
}: RescheduleModalProps) {
  const [presetMode, setPresetMode] = useState<'days7' | 'days14' | 'months1' | 'exact'>('months1');
  const [customDate, setCustomDate] = useState<string>('');

  useEffect(() => {
    if (!target) return;
    setPresetMode('months1');
    if (target.mode === 'single') {
      setCustomDate(calculateNextOccurrence(target.item.dateStr, 'monthly', 1));
    } else if (target.items[0]) {
      setCustomDate(calculateNextOccurrence(target.items[0].dateStr, 'monthly', 1));
    }
  }, [target]);

  const activeChoice: RescheduleChoice =
    presetMode === 'days7'
      ? { kind: 'days', days: 7 }
      : presetMode === 'days14'
        ? { kind: 'days', days: 14 }
        : presetMode === 'months1'
          ? { kind: 'months', months: 1 }
          : { kind: 'exact', dateStr: customDate };

  const singleItem = target?.mode === 'single' ? target.item : null;
  const singleCard = singleItem ? getCardById(singleItem.cardId) : null;
  const previewNextDate = singleItem ? computeRescheduledDate(singleItem.dateStr, activeChoice) : null;

  return (
    <Dialog open={target !== null} onOpenChange={open => !open && !confirming && onClose()}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-base font-black flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
            <CalendarPlus className="w-5 h-5" />
            {target?.mode === 'batch'
              ? `Reagendar ${target.items.length} Lançamento(s)`
              : singleItem?.isCard
                ? 'Adiar ou Mudar Fatura'
                : 'Reagendar Vencimento'}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {target?.mode === 'batch'
              ? 'Escolha quanto tempo deseja adiar ou defina uma nova data fixa para os itens selecionados.'
              : 'Adie em +7 dias, +14 dias, +1 mês ou escolha uma data personalizada.'}
          </DialogDescription>
        </DialogHeader>

        {singleItem && previewNextDate && (
          <div className="rounded-xl border border-border/70 bg-muted/20 p-3.5 space-y-2.5 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-muted-foreground mb-0.5">
                  {singleCard && (
                    <span className="inline-flex items-center gap-1 text-foreground font-extrabold">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: singleCard.color }}
                      />
                      {singleCard.name}
                    </span>
                  )}
                  {singleCard && <span aria-hidden="true">·</span>}
                  <span>{singleItem.category}</span>
                </div>
                <p className="font-black text-foreground break-words">
                  {singleItem.description.replace(/^\[Cart[ãa]o [^\]]+\]\s*/i, '')}
                </p>
              </div>
              <span className="font-mono tabular-nums font-black text-sm text-foreground shrink-0">
                {formatCurrency(singleItem.amount)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50 text-[11px] font-bold">
              <div>
                <span className="text-[9.5px] uppercase text-muted-foreground block">Atual</span>
                <span className="font-mono tabular-nums text-foreground">
                  {format(new Date(singleItem.dateStr + 'T12:00:00'), 'dd/MM/yyyy (MMM)', { locale: ptBR })}
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-indigo-500 shrink-0" />
              <div className="text-right">
                <span className="text-[9.5px] uppercase text-indigo-600 dark:text-indigo-400 block">
                  {singleItem.isCard ? 'Nova Fatura / Data' : 'Novo Vencimento'}
                </span>
                <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400 font-black">
                  {format(new Date(previewNextDate + 'T12:00:00'), 'dd/MM/yyyy (MMM)', { locale: ptBR })}
                </span>
              </div>
            </div>
          </div>
        )}

        {target?.mode === 'batch' && (
          <div className="rounded-xl border border-border/70 bg-muted/20 p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between font-bold">
              <span className="text-muted-foreground">Itens selecionados:</span>
              <span className="font-mono tabular-nums font-black text-foreground">
                {target.items.length} ({formatCurrency(target.items.reduce((s, i) => s + i.amount, 0))})
              </span>
            </div>
            <div className="max-h-32 overflow-y-auto divide-y divide-border/40 border-t border-border/40 pt-1">
              {target.items.slice(0, 5).map(item => (
                <div key={item.id} className="py-1 flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate font-semibold text-foreground">{item.description}</span>
                  <span className="font-mono tabular-nums font-bold text-muted-foreground shrink-0">
                    {formatCurrency(item.amount)}
                  </span>
                </div>
              ))}
              {target.items.length > 5 && (
                <p className="pt-1 text-[10.5px] font-bold text-muted-foreground">
                  + {target.items.length - 5} outro(s) item(ns)
                </p>
              )}
            </div>
          </div>
        )}

        {/* Preset Options */}
        <div className="space-y-2.5">
          <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
            Escolha o novo prazo
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {(
              [
                { id: 'days7', label: '+7 dias' },
                { id: 'days14', label: '+14 dias' },
                { id: 'months1', label: '+1 mês' },
                { id: 'exact', label: 'Escolher data' },
              ] as const
            ).map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setPresetMode(opt.id);
                  if (opt.id !== 'exact' && singleItem) {
                    const nextChoice: RescheduleChoice =
                      opt.id === 'days7'
                        ? { kind: 'days', days: 7 }
                        : opt.id === 'days14'
                          ? { kind: 'days', days: 14 }
                          : { kind: 'months', months: 1 };
                    setCustomDate(computeRescheduledDate(singleItem.dateStr, nextChoice));
                  }
                }}
                className={`h-9 px-2 rounded-xl border text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                  presetMode === opt.id
                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                    : 'border-border/70 bg-muted/20 text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {presetMode === 'exact' && (
            <div className="space-y-1.5 pt-1">
              <label className="text-[10.5px] font-bold text-muted-foreground flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                Nova data exata
              </label>
              <Input
                type="date"
                value={customDate}
                onChange={e => setCustomDate(e.target.value)}
                className="h-10 rounded-xl text-xs font-bold tabular-nums"
              />
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={confirming}
            onClick={onClose}
            className="rounded-xl text-xs font-bold cursor-pointer"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={confirming || (presetMode === 'exact' && !customDate)}
            onClick={() => onConfirm(activeChoice)}
            className="rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
          >
            {confirming ? 'Salvando...' : 'Confirmar Reagendamento'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
