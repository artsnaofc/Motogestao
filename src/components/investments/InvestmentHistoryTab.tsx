import React from 'react';
import { Search, Check, Edit3, Trash2 } from 'lucide-react';
import { InvestmentTransaction, ReserveTransaction } from '../../types';
import { addBusinessDays, formatLocalDateBR, getTodayLocalDateStr } from '../../lib/utils';
import { getInvestmentTransactionNetAmount } from '../../lib/investmentCalculations';

interface InvestmentHistoryTabProps {
  filteredTransactions: InvestmentTransaction[];
  reserveTransactions?: ReserveTransaction[];
  formatCurrency: (val: number) => string;
  txSearch: string;
  setTxSearch: (val: string) => void;
  txOpFilter: 'all' | 'buy' | 'sell';
  setTxOpFilter: (val: 'all' | 'buy' | 'sell') => void;
  openEditModal: (tx: InvestmentTransaction) => void;
  handleOpenDelete: (tx: InvestmentTransaction) => void;
  handleSettleSaleD2: (tx: InvestmentTransaction, linkedRt: ReserveTransaction) => Promise<void>;
}

export function InvestmentHistoryTab({
  filteredTransactions,
  reserveTransactions = [],
  formatCurrency,
  txSearch,
  setTxSearch,
  txOpFilter,
  setTxOpFilter,
  openEditModal,
  handleOpenDelete,
  handleSettleSaleD2,
}: InvestmentHistoryTabProps) {
  return (
    <div className="space-y-4 w-full min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 w-full min-w-0">
        <h3 className="text-base font-black text-foreground">Histórico de Movimentações</h3>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto min-w-0">
          <div className="relative w-full sm:w-48 min-w-0">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={txSearch}
              onChange={(e) => setTxSearch(e.target.value)}
              placeholder="Filtrar ticker..."
              className="w-full min-w-0 bg-card border border-border/50 rounded-xl pl-8 pr-2.5 py-2 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary h-10"
            />
          </div>

          <select
            value={txOpFilter}
            onChange={(e) => setTxOpFilter(e.target.value as any)}
            className="w-full sm:w-auto min-w-0 bg-card border border-border/50 rounded-xl px-3 py-2 text-xs font-bold text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary h-10"
          >
            <option value="all">Todas as Operações</option>
            <option value="buy">Compras</option>
            <option value="sell">Vendas</option>
          </select>
        </div>
      </div>

      {filteredTransactions.length === 0 ? (
        <div className="p-10 text-center text-xs text-muted-foreground border border-dashed border-border/50 rounded-2xl">
          Nenhuma movimentação registrada.
        </div>
      ) : (
        <div className="w-full max-w-full rounded-2xl border border-border/50 bg-card overflow-hidden shadow-xs">
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-muted/40 text-muted-foreground font-bold border-b border-border/50 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Operação</th>
                  <th className="px-4 py-3">Ativo</th>
                  <th className="px-4 py-3 text-right">Qtd</th>
                  <th className="px-4 py-3 text-right">Preço Cota</th>
                  <th className="px-4 py-3 text-right">Custos</th>
                  <th className="px-4 py-3 text-right">Total Operação</th>
                  <th className="px-4 py-3 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-medium">
                {filteredTransactions.map((tx) => {
                  const linkedRt =
                    tx.operation === 'sell' && tx.reserve_id
                      ? reserveTransactions.find(
                          (rt) => rt.id === tx.transaction_id || rt.linked_investment_id === tx.id
                        )
                      : undefined;
                  const settleDate =
                    linkedRt?.due_date || linkedRt?.date || addBusinessDays(tx.date, 2);
                  const isPendingD2 = Boolean(
                    tx.operation === 'sell' &&
                      tx.reserve_id &&
                      (linkedRt
                        ? linkedRt.payment_status === 'pending'
                        : settleDate > getTodayLocalDateStr())
                  );

                  return (
                    <tr key={tx.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(tx.date + 'T12:00:00Z').toLocaleDateString('pt-BR', {
                          timeZone: 'UTC',
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase ${
                              tx.operation === 'buy'
                                ? 'bg-emerald-500/10 text-emerald-600'
                                : 'bg-rose-500/10 text-rose-600'
                            }`}
                          >
                            {tx.operation === 'buy' ? 'Compra' : 'Venda'}
                          </span>
                          {tx.operation === 'sell' && tx.reserve_id && (
                            <span
                              className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded-md border ${
                                isPendingD2
                                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                                  : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                              }`}
                              title={
                                isPendingD2
                                  ? 'Aguardando liquidação automática em 2 dias úteis (D+2)'
                                  : 'Liquidado na reserva'
                              }
                            >
                              {isPendingD2
                                ? `⏳ D+2: ${formatLocalDateBR(settleDate)}`
                                : `✓ Liq. ${formatLocalDateBR(settleDate)}`}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-black text-foreground">{tx.ticker}</td>
                      <td className="px-4 py-3 text-right font-bold">{tx.quantity}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground">
                        {formatCurrency(tx.price)}
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">
                        {tx.costs ? formatCurrency(tx.costs) : '-'}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-bold ${
                          tx.operation === 'buy'
                            ? 'text-foreground'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {formatCurrency(getInvestmentTransactionNetAmount(tx))}
                      </td>
                      <td className="px-4 py-3 text-center space-x-1">
                        {isPendingD2 && linkedRt && (
                          <button
                            onClick={() => handleSettleSaleD2(tx, linkedRt)}
                            className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10 rounded-lg transition-colors inline-flex cursor-pointer"
                            title="Confirmar Recebimento D+2 e Creditar na Reserva"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </button>
                        )}
                        <button
                          onClick={() => openEditModal(tx)}
                          className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors inline-flex cursor-pointer"
                          title="Editar"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenDelete(tx)}
                          className="p-1.5 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors inline-flex cursor-pointer"
                          title="Excluir"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
