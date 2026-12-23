import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Eye, EyeOff, RefreshCw, Play } from 'lucide-react';
import { UserSettings } from '../../types';
import { QuoteFetchResult } from '../../lib/quoteService';

interface ProfileFinancialTabProps {
  settings: UserSettings;
  setSettings: React.Dispatch<React.SetStateAction<UserSettings>>;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  reserves: any[];
  handleTestQuotesInProfile: (customTickers?: string) => Promise<void>;
  testingProfileQuote: boolean;
  profileQuoteTestResult: QuoteFetchResult | null;
}

const formatBRL = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function ProfileFinancialTab({
  settings,
  setSettings,
  handleChange,
  reserves,
  handleTestQuotesInProfile,
  testingProfileQuote,
  profileQuoteTestResult,
}: ProfileFinancialTabProps) {
  const [showToken, setShowToken] = useState(false);
  const [tickersInput, setTickersInput] = useState('PETR4, MXRF11, HGLG11, VALE3');

  return (
    <section className="rounded-2xl border border-border/80 bg-card overflow-hidden divide-y divide-border/60">
      <div className="px-5 py-4 sm:px-6">
        <h2 className="text-base font-semibold text-foreground">Banca e cotações</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Configure o saldo inicial da banca principal, a reserva padrão de investimentos e o provedor de cotações B3.
        </p>
      </div>

      {/* Balance & default reserve */}
      <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="fin-initial-balance" className="text-xs font-medium text-foreground block">
            Saldo inicial (banca principal)
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3 text-xs font-medium text-muted-foreground">R$</span>
            <Input
              id="fin-initial-balance"
              type="number"
              step="0.01"
              name="initial_balance"
              placeholder="0.00"
              value={settings.initial_balance ?? ''}
              onChange={handleChange}
              className="h-10 pl-9 rounded-xl bg-background border-border/80 font-mono tabular-nums font-medium"
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Ponto de partida usado no cálculo do saldo global de caixa.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="fin-default-reserve" className="text-xs font-medium text-foreground block">
            Reserva de investimentos padrão
          </label>
          <select
            id="fin-default-reserve"
            name="default_investment_reserve_id"
            value={settings.default_investment_reserve_id || ''}
            onChange={(e) =>
              setSettings((prev) => ({
                ...prev,
                default_investment_reserve_id: e.target.value,
              }))
            }
            className="w-full h-10 px-3 rounded-xl border border-border/80 bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
          >
            <option value="">Nenhuma (usar banca principal)</option>
            {(reserves || []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({formatBRL(Number(r.saldo_atual || 0))})
              </option>
            ))}
          </select>
          <p className="text-[11px] text-muted-foreground">
            Origem automática para aportes e destino de proventos.
          </p>
        </div>
      </div>

      {/* Quote provider settings */}
      <div className="p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Provedor de cotações B3</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Fonte utilizada para atualizar preços de ações, FIIs, BDRs e ETFs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="fin-quote-provider" className="text-xs font-medium text-foreground block">
              Provedor ativo
            </label>
            <select
              id="fin-quote-provider"
              value={settings.quote_provider || 'auto'}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, quote_provider: e.target.value as any }))
              }
              className="w-full h-10 px-3 rounded-xl border border-border/80 bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
            >
              <option value="auto">Multi-fonte automático (recomendado)</option>
              <option value="yahoo">Yahoo Finance B3</option>
              <option value="mfinance">mFinance (ações e FIIs)</option>
              <option value="brapi">Brapi API</option>
              <option value="hgbrasil">HG Brasil Finance</option>
            </select>
            <p className="text-[11px] text-muted-foreground">
              O modo multi-fonte alterna automaticamente se alguma fonte falhar.
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fin-brapi-token" className="text-xs font-medium text-foreground block">
              Token Brapi.dev <span className="text-muted-foreground font-normal">(opcional)</span>
            </label>
            <div className="relative flex items-center">
              <Input
                id="fin-brapi-token"
                type={showToken ? 'text' : 'password'}
                name="brapi_token"
                placeholder="Cole seu token da Brapi"
                value={settings.brapi_token || ''}
                onChange={handleChange}
                autoComplete="off"
                className="h-10 pr-10 rounded-xl bg-background border-border/80 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                aria-label={showToken ? 'Ocultar token' : 'Mostrar token'}
                className="absolute right-2 h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Necessário apenas se você escolher a Brapi com limite ampliado.
            </p>
          </div>
        </div>

        {/* Connectivity tester */}
        <div className="pt-4 border-t border-border/50 space-y-3">
          <label htmlFor="fin-test-tickers" className="text-xs font-medium text-foreground block">
            Testar conectividade de cotações
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              id="fin-test-tickers"
              type="text"
              value={tickersInput}
              onChange={(e) => setTickersInput(e.target.value)}
              placeholder="PETR4, MXRF11, VALE3"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleTestQuotesInProfile(tickersInput);
                }
              }}
              className="h-9 rounded-xl bg-background border-border/80 font-mono text-xs uppercase"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleTestQuotesInProfile(tickersInput)}
              disabled={testingProfileQuote}
              className="h-9 px-4 rounded-xl text-xs font-medium shrink-0 cursor-pointer"
            >
              {testingProfileQuote ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  Testando...
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 mr-1.5" />
                  Testar agora
                </>
              )}
            </Button>
          </div>

          {profileQuoteTestResult && (
            <div className="pt-2 space-y-2 text-xs">
              <div className="text-muted-foreground">
                Fonte: <strong className="text-foreground">{profileQuoteTestResult.providerUsed}</strong>
                <span className="mx-1.5 text-border">·</span>
                <span className="tabular-nums">{profileQuoteTestResult.durationMs}ms</span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 font-mono tabular-nums">
                {profileQuoteTestResult.details.map((d) => (
                  <span key={d.ticker} className="inline-flex items-center gap-1.5">
                    <span className="font-semibold text-foreground">{d.ticker}</span>
                    <span
                      className={
                        d.price > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-destructive'
                      }
                    >
                      {d.price > 0 ? formatBRL(d.price) : 'Erro'}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
