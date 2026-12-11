import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Landmark, PiggyBank, Zap, Key, RefreshCw, Sparkles } from 'lucide-react';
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

export function ProfileFinancialTab({
  settings,
  setSettings,
  handleChange,
  reserves,
  handleTestQuotesInProfile,
  testingProfileQuote,
  profileQuoteTestResult,
}: ProfileFinancialTabProps) {
  return (
    <Card className="border border-border/80 shadow-sm rounded-2xl overflow-hidden transition-all hover:border-indigo-500/20 bg-card">
      <CardHeader className="border-b border-border/50 p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/10">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <CardTitle className="text-base font-black tracking-tight text-foreground">
              Banca & Reservas de Investimento
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Ajuste o seu saldo inicial principal e configure a integração com reservas de investimento e provedores de cotações B3.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Saldo Inicial */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              Saldo Inicial (Banca Principal)
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 text-xs font-black text-muted-foreground">
                R$
              </div>
              <Input
                type="number"
                step="0.01"
                name="initial_balance"
                placeholder="0.00"
                value={settings.initial_balance ?? ''}
                onChange={handleChange}
                className="h-11 pl-10 rounded-xl font-mono font-bold border-border/80 bg-background focus-visible:ring-indigo-500"
              />
            </div>
            <span className="text-[10px] text-muted-foreground block">
              Balanço de partida para relatórios globais de caixa
            </span>
          </div>

          {/* Reserva Padrão */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              Reserva de Ativos Padrão
            </label>
            <div className="relative flex items-center">
              <select
                name="default_investment_reserve_id"
                value={settings.default_investment_reserve_id || ''}
                onChange={(e) => setSettings((prev) => ({ ...prev, default_investment_reserve_id: e.target.value }))}
                className="w-full bg-background border border-border/80 rounded-xl h-11 px-3 py-2 text-xs font-extrabold text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer appearance-none"
              >
                <option value="">Nenhuma (Usar Saldo da Banca Principal)</option>
                {(reserves || []).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} (Saldo: R$ {Number(r.saldo_atual || 0).toFixed(2)})
                  </option>
                ))}
              </select>
              <div className="absolute right-3.5 pointer-events-none text-muted-foreground">
                <PiggyBank className="w-4 h-4 text-blue-500" />
              </div>
            </div>
            <span className="text-[10px] text-muted-foreground block">
              Origem de recursos automática para aportes e proventos de investimentos
            </span>
          </div>
        </div>

        {/* SEÇÃO PROVEDOR DE COTAÇÕES (AÇÕES & FIIS) */}
        <div className="pt-6 border-t border-border/50 space-y-5">
          <div className="space-y-1">
            <span className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-cyan-500" /> Provedor de Cotações da B3
            </span>
            <span className="text-[11px] text-muted-foreground block">
              Arquitetura tolerante a falhas com suporte em tempo real para ações, fundos imobiliários, BDRs e ETFs brasileiras.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                Provedor Ativo
              </label>
              <div className="relative flex items-center">
                <select
                  value={settings.quote_provider || 'auto'}
                  onChange={(e) => setSettings((prev) => ({ ...prev, quote_provider: e.target.value as any }))}
                  className="w-full bg-background border border-border/80 rounded-xl h-11 px-3 py-2 text-xs font-extrabold text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer appearance-none"
                >
                  <option value="auto">⚡ Multi-Fonte Automático (Recomendado)</option>
                  <option value="yahoo">Yahoo Finance B3 (Nativo Completo)</option>
                  <option value="mfinance">mFinance (Ações & FIIs)</option>
                  <option value="brapi">Brapi API (Requer Token para FIIs)</option>
                  <option value="hgbrasil">HG Brasil Finance</option>
                </select>
              </div>
              <span className="text-[10px] text-muted-foreground block">
                O modo <strong>Multi-Fonte</strong> busca dados sem bloqueio de CORS pelo servidor e alterna fontes automaticamente se alguma estiver fora do ar.
              </span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                <span>Token Brapi.dev</span>
                <span className="text-[10px] text-muted-foreground font-normal lowercase tracking-normal">Opcional</span>
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3.5 text-muted-foreground">
                  <Key className="w-4 h-4 text-amber-500" />
                </div>
                <Input
                  type="text"
                  name="brapi_token"
                  placeholder="Ex: token_exemplo_brapi..."
                  value={settings.brapi_token || ''}
                  onChange={handleChange}
                  className="h-11 pl-10 rounded-xl font-mono text-xs border-border/80 bg-background focus-visible:ring-indigo-500"
                />
              </div>
              <span className="text-[10px] text-muted-foreground block">
                Caso possua chave da Brapi, insira aqui para limites maiores de requisições.
              </span>
            </div>
          </div>

          {/* Instant Quote Tester in Profile */}
          <div className="bg-muted/40 p-4.5 rounded-xl border border-border/60 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-black text-foreground block">
                  Teste Rápido de Conectividade
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  Verifique em tempo real as respostas das cotações de ativos simulados (PETR4, MXRF11, HGLG11, VALE3).
                </span>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => handleTestQuotesInProfile()}
                disabled={testingProfileQuote}
                className="h-10 px-4 rounded-xl text-xs font-bold bg-background border-border text-foreground hover:bg-muted cursor-pointer shrink-0 flex items-center gap-1.5"
              >
                {testingProfileQuote ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-500" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                )}
                {testingProfileQuote ? 'Testando...' : 'Testar Agora'}
              </Button>
            </div>

            {/* Results preview */}
            {profileQuoteTestResult && (
              <div className="pt-3 border-t border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <span className="text-[11px] font-bold text-muted-foreground">
                  Fonte utilizada: <strong className="text-foreground">{profileQuoteTestResult.providerUsed}</strong> ({profileQuoteTestResult.durationMs}ms)
                </span>
                <div className="flex flex-wrap gap-1.5 sm:ml-auto">
                  {profileQuoteTestResult.details.map((d) => (
                    <span
                      key={d.ticker}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black border flex items-center gap-1.5 ${
                        d.price > 0
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                      }`}
                    >
                      <span>{d.ticker}:</span>
                      <span>{d.price > 0 ? `R$ ${d.price.toFixed(2)}` : 'Erro'}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
