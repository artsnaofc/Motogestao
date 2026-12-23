import React from 'react';
import { CreditCard, Sparkles } from 'lucide-react';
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
  CARD_BRAND_PRESETS,
  CreditCardBrand,
  CreditCardConfig,
  computeAutoClosingDay,
  getBankClosingOffsetDays,
} from '../../../lib/planningStorage';

export interface PlanningCardModalProps {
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
  setShowEntryModal: (show: boolean) => void;
  handleSaveCard: (e: React.FormEvent) => Promise<void>;
}

export function PlanningCardModal({
  showCardModal,
  setShowCardModal,
  editingCard,
  cardBrand,
  setCardBrand,
  cardName,
  setCardName,
  cardColor,
  setCardColor,
  cardDueDay,
  setCardDueDay,
  cardClosingDay,
  setCardClosingDay,
  cardAutoClosing,
  setCardAutoClosing,
  cardLimit,
  setCardLimit,
  reopenEntryAfterCard,
  setReopenEntryAfterCard,
  setShowEntryModal,
  handleSaveCard,
}: PlanningCardModalProps) {
  const parsedDue = Math.max(1, Math.min(31, Number(cardDueDay) || 12));
  const autoClosing = computeAutoClosingDay(parsedDue, cardBrand);
  const offsetDays = getBankClosingOffsetDays(cardBrand);
  const brandLabel = CARD_BRAND_PRESETS.find(p => p.value === cardBrand)?.label || 'Banco';
  const shownClosing = cardAutoClosing
    ? autoClosing
    : Math.max(1, Math.min(31, Number(cardClosingDay) || autoClosing));

  return (
    <Dialog open={showCardModal} onOpenChange={setShowCardModal}>
      <DialogContent className="sm:max-w-md rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-black flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-purple-500" />
            {editingCard ? 'Editar Cartão de Crédito' : 'Novo Cartão de Crédito'}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Escolha o banco e o dia fixo do vencimento — o dia de fechamento é calculado automaticamente.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSaveCard} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
              Instituição / Bandeira
            </label>
            <Select
              value={cardBrand}
              onValueChange={(v: CreditCardBrand) => {
                setCardBrand(v);
                const preset = CARD_BRAND_PRESETS.find(p => p.value === v);
                if (preset) {
                  setCardColor(preset.color);
                  if (!cardName.trim()) setCardName(preset.label);
                }
                if (cardAutoClosing) {
                  setCardClosingDay(String(computeAutoClosingDay(Number(cardDueDay) || 12, v)));
                }
              }}
            >
              <SelectTrigger className="h-10 rounded-xl text-xs font-bold">
                <SelectValue placeholder="Selecione a instituição...">
                  {val => {
                    const preset = CARD_BRAND_PRESETS.find(p => p.value === val);
                    if (!preset) return 'Selecione a instituição / bandeira...';
                    return (
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: preset.color }}
                        />
                        <span>{preset.label}</span>
                      </div>
                    );
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {CARD_BRAND_PRESETS.map(p => (
                  <SelectItem key={p.value} value={p.value}>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span>{p.label}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1.5">
              <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Nome do Cartão
              </label>
              <Input
                value={cardName}
                onChange={e => setCardName(e.target.value)}
                placeholder="Ex: Nubank Roxinho"
                className="h-10 rounded-xl text-xs font-bold"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Cor
              </label>
              <Input
                type="color"
                value={cardColor}
                onChange={e => setCardColor(e.target.value)}
                className="h-10 rounded-xl p-1 cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Dia Fixo do Vencimento
              </label>
              <Input
                type="number"
                min={1}
                max={31}
                value={cardDueDay}
                onChange={e => {
                  const val = e.target.value;
                  setCardDueDay(val);
                  if (cardAutoClosing) {
                    const parsed = Math.max(1, Math.min(31, Number(val) || 12));
                    setCardClosingDay(String(computeAutoClosingDay(parsed, cardBrand)));
                  }
                }}
                className="h-10 rounded-xl text-xs font-bold tabular-nums"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Limite (Opc.)
              </label>
              <CurrencyInput
                value={cardLimit}
                onChange={setCardLimit}
                placeholder="0,00"
                className="h-10 rounded-xl text-xs font-bold"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl border border-purple-500/25 bg-purple-500/[0.06] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Fechamento {cardAutoClosing ? 'Automático do Banco' : 'Manual'}
                </span>
                <p className="text-xs font-black text-foreground">
                  Fecha todo dia <span className="text-purple-600 dark:text-purple-400">dia {shownClosing}</span>
                  {cardAutoClosing && (
                    <span className="text-[10.5px] font-semibold text-muted-foreground ml-1">
                      ({offsetDays} dias antes do vencimento • padrão {brandLabel})
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextAuto = !cardAutoClosing;
                  setCardAutoClosing(nextAuto);
                  if (nextAuto) {
                    setCardClosingDay(String(autoClosing));
                  }
                }}
                className="text-[10.5px] font-extrabold text-primary hover:underline cursor-pointer shrink-0"
              >
                {cardAutoClosing ? 'Ajustar manual' : `Usar automático (dia ${autoClosing})`}
              </button>
            </div>

            {!cardAutoClosing && (
              <div className="pt-1 flex items-center gap-2">
                <label className="text-[10.5px] font-bold text-muted-foreground shrink-0">
                  Dia do fechamento:
                </label>
                <Input
                  type="number"
                  min={1}
                  max={31}
                  value={cardClosingDay}
                  onChange={e => setCardClosingDay(e.target.value)}
                  className="h-8 w-24 rounded-lg text-xs font-bold tabular-nums bg-card"
                  required
                />
              </div>
            )}

            <p className="text-[10px] text-muted-foreground leading-snug">
              Compras feitas a partir do dia <strong>{shownClosing}</strong> entram automaticamente na fatura do mês seguinte.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowCardModal(false);
                if (reopenEntryAfterCard) {
                  setReopenEntryAfterCard(false);
                  setShowEntryModal(true);
                }
              }}
              className="rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancelar
            </Button>
            <Button type="submit" className="rounded-xl text-xs font-black cursor-pointer">
              Salvar Cartão
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
