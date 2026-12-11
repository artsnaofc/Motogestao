import React from 'react';
import { CreditCard, Plus, Edit2, Trash2, ChevronDown, ChevronUp, FileSearch } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CreditCardConfig, getCardCycleStatus } from '../../lib/planningStorage';

export interface PlanningCardsSectionProps {
  cards: CreditCardConfig[];
  cardsExpanded: boolean;
  setCardsExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  filterCardId: string;
  setFilterCardId: (id: string) => void;
  cardInvoices: Record<string, {
    currentMonthTotal: number;
    currentMonthPending: number;
    currentMonthPaid: number;
    currentMonthPendingIds: string[];
    nextMonthTotal: number;
    nextMonthPending: number;
    totalCommittedAllFuture: number;
  }>;
  todayStr: string;
  viewedMonthLabel: string;
  nextMonthLabel: string;
  formatCurrency: (value: number) => string;
  handleOpenNewCard: (isEdit?: boolean) => void;
  handleOpenEditCard: (card: CreditCardConfig) => void;
  handleOpenNewEntry: (type: 'card' | 'bill' | 'income', dateStr?: string, cardId?: string) => void;
  setDeleteCardTarget: (card: CreditCardConfig) => void;
  setInvoiceInspectCard: (card: CreditCardConfig) => void;
  handleSettleCardInvoice: (card: CreditCardConfig) => void;
}

export function PlanningCardsSection({
  cards,
  cardsExpanded,
  setCardsExpanded,
  filterCardId,
  setFilterCardId,
  cardInvoices,
  todayStr,
  viewedMonthLabel,
  nextMonthLabel,
  formatCurrency,
  handleOpenNewCard,
  handleOpenEditCard,
  handleOpenNewEntry,
  setDeleteCardTarget,
  setInvoiceInspectCard,
  handleSettleCardInvoice,
}: PlanningCardsSectionProps) {
  return (
    <Card className="border border-border/80 rounded-2xl bg-card">
      <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <CreditCard className="w-4 h-4 text-purple-500 shrink-0" />
          <span className="text-xs font-black text-foreground shrink-0">
            Cartões ({cards.length})
          </span>

          {!cardsExpanded && cards.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pl-1">
              {cards.map(card => {
                const inv = cardInvoices[card.id];
                const isFiltered = filterCardId === card.id;
                return (
                  <button
                    key={`compact-${card.id}`}
                    type="button"
                    onClick={() => setInvoiceInspectCard(card)}
                    title={`Abrir Raio-X da fatura ${card.name}`}
                    className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                      isFiltered
                        ? 'border-purple-500 bg-purple-500/12 text-foreground'
                        : 'border-border/60 bg-muted/20 hover:bg-muted/45 text-foreground'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: card.color }} />
                    <span>{card.name}</span>
                    <span className="font-mono tabular-nums font-black text-muted-foreground">
                      {formatCurrency(inv?.currentMonthTotal || 0)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {cards.length === 0 && (
            <span className="text-[11px] text-muted-foreground truncate">
              Nenhum cartão cadastrado ainda
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {filterCardId !== 'all' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFilterCardId('all')}
              className="h-7 text-[11px] font-bold rounded-lg cursor-pointer"
            >
              Limpar Filtro
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setCardsExpanded(prev => !prev)}
            className="h-7 px-2.5 rounded-lg text-[11px] font-bold gap-1 cursor-pointer text-muted-foreground hover:text-foreground"
          >
            <span>{cardsExpanded ? 'Recolher' : 'Gerenciar'}</span>
            {cardsExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </Button>
        </div>
      </div>

      {cardsExpanded && (
        <CardContent className="p-3 sm:p-4 pt-2 border-t border-border/40">
          {cards.length === 0 ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed border-border bg-muted/20">
              <p className="text-xs text-muted-foreground font-medium">
                Adicione seu Nubank, Inter, Itaú ou outro cartão para acompanhar faturas e fechamentos no calendário.
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() => handleOpenNewCard(false)}
                className="rounded-xl text-xs font-black shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Cadastrar Cartão
              </Button>
            </div>
          ) : (
            <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:overflow-visible">
              {cards.map(card => {
                const inv = cardInvoices[card.id] || {
                  currentMonthTotal: 0,
                  currentMonthPending: 0,
                  currentMonthPaid: 0,
                  currentMonthPendingIds: [],
                  nextMonthTotal: 0,
                  nextMonthPending: 0,
                  totalCommittedAllFuture: 0,
                };
                const cycle = getCardCycleStatus(card, todayStr);
                const isFiltered = filterCardId === card.id;
                const limitUsagePct =
                  card.limit && card.limit > 0
                    ? Math.min(100, (inv.totalCommittedAllFuture / card.limit) * 100)
                    : 0;

                return (
                  <div
                    key={card.id}
                    onClick={() => setFilterCardId(isFiltered ? 'all' : card.id)}
                    className={`min-w-[265px] sm:min-w-0 snap-start rounded-xl border p-3.5 space-y-2.5 transition-colors cursor-pointer ${
                      isFiltered
                        ? 'border-purple-500 bg-purple-500/[0.06]'
                        : 'border-border/70 bg-muted/10 hover:bg-muted/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: card.color }}
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-black text-foreground truncate">{card.name}</p>
                          <p className="text-[10px] font-medium text-muted-foreground tabular-nums">
                            Fecha {card.closingDay} · Vence {card.dueDay} ·{' '}
                            <span className={cycle.isBestPurchaseWindow ? 'text-emerald-600 dark:text-emerald-400 font-bold' : ''}>
                              {cycle.isBestPurchaseWindow ? 'Melhor compra' : `Fecha em ${cycle.daysUntilClosing}d`}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0" onClick={e => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => handleOpenNewEntry('card', undefined, card.id)}
                          className="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                          title={`Nova compra no ${card.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditCard(card)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                          title="Editar cartão"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteCardTarget(card)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="Excluir cartão"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/40 text-[11px]">
                      <div>
                        <span className="text-[9.5px] font-semibold text-muted-foreground block">
                          Fatura {viewedMonthLabel}
                        </span>
                        <span className="font-mono tabular-nums font-black text-foreground">
                          {formatCurrency(inv.currentMonthTotal)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9.5px] font-semibold text-muted-foreground block">
                          Próx. {nextMonthLabel}
                        </span>
                        <span className="font-mono tabular-nums font-bold text-muted-foreground">
                          {formatCurrency(inv.nextMonthTotal)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[9.5px] font-semibold text-amber-600 dark:text-amber-400 block">
                          Aberto Geral
                        </span>
                        <span className="font-mono tabular-nums font-black text-amber-600 dark:text-amber-400">
                          {formatCurrency(inv.totalCommittedAllFuture)}
                        </span>
                      </div>
                    </div>

                    {card.limit && card.limit > 0 && (
                      <div className="space-y-1">
                        <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${limitUsagePct}%`,
                              backgroundColor: limitUsagePct > 85 ? '#dc2626' : card.color,
                            }}
                          />
                        </div>
                        <div className="flex justify-between text-[9.5px] font-medium text-muted-foreground tabular-nums">
                          <span>Disp.: {formatCurrency(Math.max(0, card.limit - inv.totalCommittedAllFuture))}</span>
                          <span>Limite: {formatCurrency(card.limit)} ({Math.round(limitUsagePct)}%)</span>
                        </div>
                      </div>
                    )}

                    <div onClick={e => e.stopPropagation()} className="pt-0.5 flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setInvoiceInspectCard(card)}
                        className="h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer shrink-0"
                      >
                        <FileSearch className="w-3 h-3 mr-1" /> Raio-X
                      </Button>
                      {inv.currentMonthPendingIds.length > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleSettleCardInvoice(card)}
                          className="flex-1 h-7 rounded-lg text-[11px] font-extrabold border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 cursor-pointer truncate"
                        >
                          Quitar ({formatCurrency(inv.currentMonthPending)})
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}
