import React from 'react';
import { Search, DollarSign, Check, Edit3, Trash2 } from 'lucide-react';
import { Dividend } from '../../types';
import { DividendSummaryCards } from './DividendSummaryCards';

interface InvestmentDividendsTabProps {
  dividends: Dividend[];
  filteredDividends: Dividend[];
  totalInvested: number;
  formatCurrency: (val: number) => string;
  openAddDivModal: (ticker?: string) => void;
  openEditDivModal: (div: Dividend) => void;
  handleOpenDeleteDiv: (div: Dividend) => void;
  handleSettleDividend: (div: Dividend) => Promise<void>;
  dividendAnalysisMode: 'received_only' | 'include_provisioned';
  setDividendAnalysisMode: (mode: 'received_only' | 'include_provisioned') => void;
  divSearch: string;
  setDivSearch: (val: string) => void;
  divTypeFilter: string;
  setDivTypeFilter: (val: string) => void;
  divStatusFilter: string;
  setDivStatusFilter: (val: string) => void;
  divOriginFilter: string;
  setDivOriginFilter: (val: string) => void;
}

export function InvestmentDividendsTab({
  dividends,
  filteredDividends,
  totalInvested,
  formatCurrency,
  openAddDivModal,
  openEditDivModal,
  handleOpenDeleteDiv,
  handleSettleDividend,
  dividendAnalysisMode,
  setDividendAnalysisMode,
  divSearch,
  setDivSearch,
  divTypeFilter,
  setDivTypeFilter,
  divStatusFilter,
  setDivStatusFilter,
  divOriginFilter,
  setDivOriginFilter,
}: InvestmentDividendsTabProps) {
  return (
    <div className="space-y-6 w-full min-w-0">
      <DividendSummaryCards
        dividends={dividends}
        totalInvested={totalInvested}
        formatCurrency={formatCurrency}
        onOpenAddDivModal={openAddDivModal}
        analysisMode={dividendAnalysisMode}
        onAnalysisModeChange={setDividendAnalysisMode}
      />

      {/* CONTROLS */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-4 border-t border-border/40 min-w-0">
        <h3 className="text-base font-black text-foreground">Extrato Completo de Proventos</h3>

        <div className="grid grid-cols-1 sm:flex sm:items-center gap-2 sm:flex-wrap w-full lg:w-auto min-w-0">
          <div className="relative w-full sm:w-44 min-w-0">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={divSearch}
              onChange={(e) => setDivSearch(e.target.value)}
              placeholder="Buscar ticker..."
              className="w-full h-10 sm:h-9 bg-card border border-border/50 rounded-xl pl-9 pr-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>

          <select
            value={divTypeFilter}
            onChange={(e) => setDivTypeFilter(e.target.value)}
            className="w-full sm:w-auto min-w-0 h-10 sm:h-9 bg-card border border-border/50 rounded-xl px-3 text-xs font-bold text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          >
            <option value="all">Todos Tipos</option>
            <option value="Dividendo">Dividendo</option>
            <option value="JCP">JSCP</option>
            <option value="Rendimento">Rendimento</option>
            <option value="Amortizacao">Amortização</option>
            <option value="Outros">Outros</option>
          </select>

          <select
            value={divStatusFilter}
            onChange={(e) => setDivStatusFilter(e.target.value)}
            className="w-full sm:w-auto min-w-0 h-10 sm:h-9 bg-card border border-border/50 rounded-xl px-3 text-xs font-bold text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          >
            <option value="all">Todos Status</option>
            <option value="received">Recebido</option>
            <option value="provisioned">Provisionado</option>
            <option value="cancelled">Cancelado</option>
          </select>

          <select
            value={divOriginFilter}
            onChange={(e) => setDivOriginFilter(e.target.value)}
            className="w-full sm:w-auto min-w-0 h-10 sm:h-9 bg-card border border-border/50 rounded-xl px-3 text-xs font-bold text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          >
            <option value="all">Todas Origens</option>
            <option value="auto">Automáticos (CVM/B3)</option>
            <option value="cvm_ipe">CVM IPE (Ações)</option>
            <option value="fnet_b3">FNET B3 (FIIs)</option>
            <option value="brapi">Brapi</option>
            <option value="manual">Manual</option>
          </select>
        </div>
      </div>

      {/* DIVIDENDS TABLE */}
      {filteredDividends.length === 0 ? (
        <div className="p-8 sm:p-10 text-center rounded-3xl border border-dashed border-border/60 bg-muted/10 space-y-3">
          <DollarSign className="w-10 h-10 text-muted-foreground/30 mx-auto" />
          <p className="text-sm font-bold text-muted-foreground">
            Nenhum provento encontrado com os filtros atuais.
          </p>
          <p className="text-xs text-muted-foreground/70">
            Ajuste os filtros ou sincronize proventos automáticos da CVM/B3.
          </p>
        </div>
      ) : (
        <div className="w-full max-w-full rounded-2xl border border-border/50 bg-card overflow-hidden shadow-xs">
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-muted/40 text-muted-foreground font-bold border-b border-border/50 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Ativo</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Origem</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Data Com</th>
                  <th className="px-4 py-3">Data Pagamento</th>
                  <th className="px-4 py-3 text-right">Posição na Data</th>
                  <th className="px-4 py-3 text-right">R$ / Cota</th>
                  <th className="px-4 py-3 text-right">Valor Total</th>
                  <th className="px-4 py-3 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 font-medium">
                {filteredDividends.map((div) => {
                  const formattedPayDate = div.data_ex
                    ? new Date(div.data_ex + 'T12:00:00Z').toLocaleDateString('pt-BR', {
                        timeZone: 'UTC',
                      })
                    : div.date
                    ? new Date(div.date + 'T12:00:00Z').toLocaleDateString('pt-BR', {
                        timeZone: 'UTC',
                      })
                    : '-';
                  const formattedComDate = div.data_com
                    ? new Date(div.data_com + 'T12:00:00Z').toLocaleDateString('pt-BR', {
                        timeZone: 'UTC',
                      })
                    : '-';

                  return (
                    <tr
                      key={div.id}
                      className={`hover:bg-muted/20 transition-colors ${
                        div.status === 'cancelled' ? 'opacity-50 bg-muted/10' : ''
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-black text-foreground">{div.ticker}</span>
                          {div.source_document_version && div.source_document_version > 1 && (
                            <span
                              className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400"
                              title={`Retificação versão v${div.source_document_version}`}
                            >
                              v{div.source_document_version}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-secondary text-secondary-foreground uppercase">
                          {div.type === 'JCP' || (div.type as string) === 'JSCP' ? 'JSCP' : div.type}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {div.source_provider === 'cvm_ipe' ||
                        (div.source_provider as string) === 'cvm' ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 inline-flex items-center gap-1">
                            CVM IPE
                          </span>
                        ) : div.source_provider === 'fnet_b3' ||
                          (div.source_provider as string) === 'fnet' ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 inline-flex items-center gap-1">
                            FNET B3
                          </span>
                        ) : div.source_provider === 'brapi' ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 inline-flex items-center gap-1">
                            Brapi
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border/50">
                            Manual
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            div.status === 'received'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                              : div.status === 'provisioned'
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                              : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                          }`}
                        >
                          {div.status === 'received'
                            ? 'Recebido'
                            : div.status === 'provisioned'
                            ? 'Provisionado'
                            : 'Cancelado'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{formattedComDate}</td>
                      <td className="px-4 py-3 text-foreground font-semibold">
                        {formattedPayDate}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                        {div.eligible_quantity ? `${div.eligible_quantity} cotas` : '-'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                        {div.unit_amount
                          ? `R$ ${div.unit_amount.toFixed(4)}`
                          : div.eligible_quantity && div.amount
                          ? `R$ ${(div.amount / div.eligible_quantity).toFixed(4)}`
                          : '-'}
                      </td>
                      <td className="px-4 py-3 text-right font-black text-emerald-600 dark:text-emerald-400 font-mono">
                        {formatCurrency(div.amount)}
                      </td>
                      <td className="px-4 py-3 text-center space-x-1">
                        {div.status === 'provisioned' && (
                          <button
                            type="button"
                            onClick={() => handleSettleDividend(div)}
                            className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10 rounded-lg transition-colors inline-flex cursor-pointer"
                            title="Confirmar Recebimento e Creditar na Reserva"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditDivModal(div)}
                          className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors inline-flex cursor-pointer"
                          title="Editar Provento"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenDeleteDiv(div)}
                          className="p-1.5 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors inline-flex cursor-pointer"
                          title="Excluir Provento"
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
