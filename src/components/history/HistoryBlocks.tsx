import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Coins, PiggyBank } from 'lucide-react';
import { iconOptions } from '../reserves/reserveUtils';

export interface CollapsibleContributionsBlockProps {
  contributions: { reserve: any; amount: number }[];
  formatCurrency: (val: any) => string;
}

export function CollapsibleContributionsBlock({
  contributions,
  formatCurrency,
}: CollapsibleContributionsBlockProps) {
  const [isOpen, setIsOpen] = useState(false);
  const totalAmount = contributions.reduce((acc, c) => acc + Number(c.amount), 0);

  return (
    <div className="p-2 bg-indigo-500/[0.015] dark:bg-indigo-500/[0.005] rounded-xl border border-indigo-500/10 transition-all duration-200">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-2 text-left focus:outline-none group/btn"
      >
        <div className="flex items-center gap-1.5 overflow-hidden">
          <PiggyBank className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <div className="flex flex-col min-w-0">
            <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-wider leading-none flex items-center gap-1">
              Aportes Sugeridos
              <span className="text-[9px] font-bold px-1 py-0.2 bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-full shrink-0 leading-none">
                {contributions.length}
              </span>
            </span>
            {!isOpen && (
              <span className="text-[9px] text-muted-foreground truncate leading-none mt-0.5">
                Simulação de regras ativas
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 font-mono">
            {formatCurrency(totalAmount)}
          </span>
          {isOpen ? (
            <ChevronUp className="w-3.5 h-3.5 text-indigo-500/80 group-hover/btn:text-indigo-600 transition-colors" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-indigo-500/80 group-hover/btn:text-indigo-600 transition-colors" />
          )}
        </div>
      </button>

      {isOpen && (
        <div className="mt-2 pt-2 border-t border-indigo-500/10 space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
          <p className="text-[8.5px] text-muted-foreground leading-relaxed">
            Valores simulados pelas regras — não retirados de seu saldo real.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
            {contributions.map(({ reserve, amount }) => {
              const IconComponent = iconOptions[reserve.icon as keyof typeof iconOptions] || PiggyBank;
              return (
                <div
                  key={reserve.id}
                  className="flex items-center justify-between p-1.5 bg-card/60 rounded-lg border border-border/40 hover:border-indigo-500/20 transition-all"
                >
                  <div className="flex items-center gap-1.5 overflow-hidden mr-2">
                    <div
                      className="w-4 h-4 rounded flex items-center justify-center text-white shrink-0 font-bold"
                      style={{ backgroundColor: reserve.color }}
                    >
                      <IconComponent className="w-2.5 h-2.5" />
                    </div>
                    <span className="font-bold text-foreground text-[9px] truncate leading-tight">
                      {reserve.name}
                    </span>
                  </div>
                  <span className="text-[9px] font-extrabold shrink-0 text-indigo-500 font-mono">
                    {formatCurrency(amount)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export interface CollapsibleCashFlowBlockProps {
  displayAmount: number;
  fuelCost: number;
  transactionNet: number;
  pocketRest: number;
  sumContributions: number;
  pizzariaBreakdown: any;
  formatCurrency: (val: any) => string;
}

export function CollapsibleCashFlowBlock({
  displayAmount,
  fuelCost,
  transactionNet,
  pocketRest,
  sumContributions,
  pizzariaBreakdown,
  formatCurrency,
}: CollapsibleCashFlowBlockProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative overflow-hidden p-2 bg-muted/35 dark:bg-muted/10 border border-border/40 rounded-xl transition-all duration-200">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-1.5 text-left focus:outline-none group/cf"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Coins className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <div className="flex flex-col min-w-0">
            <span className="text-[10px] font-black text-foreground uppercase tracking-wider leading-none">
              Fluxo Real vs. Planejado
            </span>
            {!isOpen && (
              <span className="text-[9px] text-muted-foreground truncate leading-none mt-1 flex items-center gap-1">
                <span>
                  Bruto:{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                    +{formatCurrency(displayAmount)}
                  </strong>
                </span>
                <span className="opacity-40">•</span>
                <span>
                  Líq:{' '}
                  <strong className="text-blue-600 dark:text-blue-400 font-mono font-bold">
                    {formatCurrency(transactionNet)}
                  </strong>
                </span>
                {sumContributions > 0 && (
                  <>
                    <span className="opacity-40">•</span>
                    <span>
                      Livre:{' '}
                      <strong className="text-amber-600 dark:text-amber-400 font-mono font-bold">
                        {formatCurrency(pocketRest)}
                      </strong>
                    </span>
                  </>
                )}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isOpen ? (
            <ChevronUp className="w-3.5 h-3.5 text-muted-foreground/80 group-hover/cf:text-foreground transition-colors" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground/80 group-hover/cf:text-foreground transition-colors" />
          )}
        </div>
      </button>

      {isOpen && (
        <div className="mt-2 pt-2 border-t border-border/40 space-y-2 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="space-y-1.5 text-[10px]">
            <div className="flex justify-between items-center text-foreground font-medium">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-muted-foreground">1. Faturamento Bruto:</span>
              </div>
              <span className="font-extrabold text-emerald-500 font-mono">
                +{formatCurrency(displayAmount)}
              </span>
            </div>

            {pizzariaBreakdown && (
              <div className="ml-3 p-1.5 bg-card/60 dark:bg-card/30 rounded-lg border border-border/30 space-y-1 text-[9px] text-muted-foreground font-mono">
                <div className="flex justify-between">
                  <span>• Diária de Apoio:</span>
                  <span className="font-bold text-foreground">
                    {formatCurrency(pizzariaBreakdown.diaria)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>• Bairro ({pizzariaBreakdown.dels}x):</span>
                  <span className="font-bold text-foreground">
                    {pizzariaBreakdown.dels <= pizzariaBreakdown.baseDels
                      ? 'Incluso'
                      : `+${formatCurrency(pizzariaBreakdown.valorEntregas)}`}
                  </span>
                </div>
                {pizzariaBreakdown.out > 0 && (
                  <div className="flex justify-between">
                    <span>• Fora Bairro ({pizzariaBreakdown.out}x):</span>
                    <span className="font-bold text-indigo-500">
                      +{formatCurrency(pizzariaBreakdown.valorForaBairro)}
                    </span>
                  </div>
                )}
              </div>
            )}

            {fuelCost > 0 && (
              <div className="flex justify-between items-center font-medium">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                  <span className="text-muted-foreground">2. Combustível Estimado:</span>
                </div>
                <span className="font-extrabold text-rose-500 font-mono">
                  -{formatCurrency(fuelCost)}
                </span>
              </div>
            )}

            <div className="flex justify-between items-center p-1.5 rounded-lg bg-blue-500/5 dark:bg-blue-500/10 border border-blue-500/15 font-bold">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                <span className="text-blue-600 dark:text-blue-400">3. Lucro Líquido Real:</span>
              </div>
              <span className="font-extrabold text-blue-600 dark:text-blue-400 font-mono">
                {formatCurrency(transactionNet)}
              </span>
            </div>

            {sumContributions > 0 && (
              <>
                <div className="flex justify-between items-center font-medium">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                    <span className="text-muted-foreground">4. Retenção de Reservas:</span>
                  </div>
                  <span className="font-extrabold text-indigo-500 font-mono">
                    -{formatCurrency(sumContributions)}
                  </span>
                </div>

                <div className="flex justify-between items-center p-1.5 rounded-lg bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/15 font-bold">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                    <span className="text-amber-600 dark:text-amber-400">
                      5. Sobra Livre Estimada:
                    </span>
                  </div>
                  <span className="font-extrabold text-amber-600 dark:text-amber-400 font-mono">
                    {formatCurrency(pocketRest)}
                  </span>
                </div>
              </>
            )}
          </div>

          {sumContributions > 0 && (
            <p className="text-[8.5px] leading-relaxed text-muted-foreground bg-indigo-500/[0.015] p-1.5 rounded-lg border border-indigo-500/5">
              💡 As regras são para simulação. Efetive os depósitos manualmente na aba de{' '}
              <strong>Reservas</strong>.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
