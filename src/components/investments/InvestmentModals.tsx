import React, { useRef } from 'react';
import {
  PlusCircle,
  RefreshCw,
  Trash2,
  X,
  AlertTriangle,
  Zap,
  ShieldCheck,
  Briefcase,
  Clock,
  Activity,
} from 'lucide-react';
import { CurrencyInput } from '../CurrencyInput';
import { CvmDocumentButton } from '../CvmDocumentButton';
import { AssetRaioXModal } from './AssetRaioXModal';
import { PortfolioReportModal } from './PortfolioReportModal';
import { QuoteProviderSelectorModal } from './QuoteProviderSelectorModal';
import { EditAssetMetadataModal } from './EditAssetMetadataModal';
import {
  ASSET_CLASS_OPTIONS,
  getAssetTypeForTicker as detectAssetClassFromTicker,
  isMarketQuotedAsset,
} from '../../lib/b3Fundamentals';
import { getAssetCnpj, formatCnpj, fetchCnpjOnline } from '../../lib/cnpjUtils';
import { parseNumericValue } from '../../lib/numberUtils';
import { addBusinessDays, formatLocalDateBR, getTodayLocalDateStr } from '../../lib/utils';
import { toast } from '@/lib/toast';
import { Position } from '../../hooks/useInvestmentsData';
import { InvestmentTransaction, Dividend, DividendType, Reserve } from '../../types';

export const TESOURO_DIRETO_GROUPS = [
  {
    category: 'Tesouro Selic (Pós-fixado)',
    options: ['Tesouro Selic 2029', 'Tesouro Selic 2031'],
  },
  {
    category: 'Tesouro IPCA+ (Inflação)',
    options: ['Tesouro IPCA+ 2029', 'Tesouro IPCA+ 2035', 'Tesouro IPCA+ 2045'],
  },
  {
    category: 'Tesouro IPCA+ c/ Juros Semestrais',
    options: [
      'Tesouro IPCA+ com Juros Semestrais 2035',
      'Tesouro IPCA+ com Juros Semestrais 2045',
      'Tesouro IPCA+ com Juros Semestrais 2055',
    ],
  },
  {
    category: 'Tesouro Prefixado',
    options: [
      'Tesouro Prefixado 2027',
      'Tesouro Prefixado 2031',
      'Tesouro Prefixado com Juros Semestrais 2035',
    ],
  },
  {
    category: 'Tesouro RendA+ (Aposentadoria)',
    options: [
      'Tesouro RendA+ 2030',
      'Tesouro RendA+ 2035',
      'Tesouro RendA+ 2040',
      'Tesouro RendA+ 2045',
    ],
  },
  {
    category: 'Tesouro Educa+ (Estudos)',
    options: ['Tesouro Educa+ 2030', 'Tesouro Educa+ 2035', 'Tesouro Educa+ 2040'],
  },
];

export const RENDA_FIXA_SUBTYPES = [
  { id: 'CDB', label: 'CDB', desc: 'Certificado de Depósito Bancário' },
  { id: 'RDB', label: 'RDB', desc: 'Recibo de Depósito Bancário' },
  { id: 'LCI', label: 'LCI', desc: 'Letra de Crédito Imobiliário' },
  { id: 'LCA', label: 'LCA', desc: 'Letra de Crédito do Agronegócio' },
  { id: 'CRI', label: 'CRI', desc: 'Certificado de Recebíveis Imobiliários' },
  { id: 'CRA', label: 'CRA', desc: 'Certificado de Recebíveis do Agro' },
  { id: 'Debênture', label: 'Debênture', desc: 'Dívida Corporativa' },
  { id: 'LC', label: 'LC', desc: 'Letra de Câmbio' },
  { id: 'Poupança', label: 'Poupança', desc: 'Poupança Tradicional' },
  { id: 'Outros', label: 'Outros', desc: 'Outro Ativo de Renda Fixa' },
];

export const RENDA_FIXA_INDEXER_PRESETS = [
  '100% CDI',
  '105% CDI',
  '110% CDI',
  '115% CDI',
  '120% CDI',
  'IPCA + 5,5%',
  'IPCA + 6,0%',
  'IPCA + 6,5%',
  'IPCA + 7,0%',
  '11,5% a.a.',
  '12,0% a.a.',
  '13,0% a.a.',
  '100% Selic',
];

export const RENDA_FIXA_ISSUER_PRESETS = [
  'Banco Inter',
  'Nubank',
  'Itaú',
  'Bradesco',
  'Banco do Brasil',
  'Santander',
  'BTG Pactual',
  'XP Investimentos',
  'C6 Bank',
  'Sofisa Direto',
  'Daycoval',
];

export const POPULAR_CRYPTOS = [
  { sym: 'BTC', name: 'Bitcoin' },
  { sym: 'ETH', name: 'Ethereum' },
  { sym: 'SOL', name: 'Solana' },
  { sym: 'USDT', name: 'Tether' },
  { sym: 'USDC', name: 'USD Coin' },
  { sym: 'BNB', name: 'BNB' },
  { sym: 'XRP', name: 'Ripple' },
  { sym: 'ADA', name: 'Cardano' },
  { sym: 'DOGE', name: 'Dogecoin' },
  { sym: 'AVAX', name: 'Avalanche' },
  { sym: 'LINK', name: 'Chainlink' },
  { sym: 'DOT', name: 'Polkadot' },
];

interface InvestmentModalsProps {
  // Transaction Modal
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  editItem: InvestmentTransaction | null;
  operation: 'buy' | 'sell';
  setOperation: (op: 'buy' | 'sell') => void;
  type: string;
  setType: (type: string) => void;
  ticker: string;
  setTicker: (ticker: string) => void;
  formCnpj: string;
  setFormCnpj: (cnpj: string) => void;
  price: string;
  setPrice: (price: string) => void;
  quantity: string;
  setQuantity: (qty: string) => void;
  costs: string;
  setCosts: (costs: string) => void;
  reserveId: string;
  setReserveId: (resId: string) => void;
  date: string;
  setDate: (d: string) => void;
  isSaving: boolean;
  isLoadingQuote: boolean;
  handleSave: (e: React.FormEvent) => Promise<void>;
  handleFetchQuoteForTicker: (
    tk: string,
    force?: boolean,
    typeOverride?: string,
    silent?: boolean
  ) => Promise<void>;
  quoteAutoFillNotice?: {
    ticker: string;
    price: number;
    source: 'live' | 'cache' | 'last_tx';
  } | null;
  applyAutoFillForTransactionTicker: (
    targetTicker: string,
    explicitType?: string,
    options?: { repeatLastOp?: boolean }
  ) => void;
  // Dividend Modal
  isDivModalOpen: boolean;
  setIsDivModalOpen: (open: boolean) => void;
  editDiv: Dividend | null;
  divTicker: string;
  setDivTicker: (tk: string) => void;
  divAmount: string;
  setDivAmount: (amt: string) => void;
  divGrossAmount: string;
  setDivGrossAmount: (amt: string) => void;
  divType: DividendType;
  setDivType: (type: DividendType) => void;
  divDataCom: string;
  setDivDataCom: (d: string) => void;
  divDataEx: string;
  setDivDataEx: (d: string) => void;
  handleSaveDiv: (e: React.FormEvent) => Promise<void>;
  divAutoFillNotice: {
    ticker: string;
    unitAmount: number;
    lastPaymentDate: string;
    divType: DividendType;
    sourceLabel?: string;
    recentOptions?: Array<{
      id: string;
      divType: DividendType;
      unitAmount: number;
      dataCom?: string;
      dataEx: string;
    }>;
  } | null;
  applyAutoFillForDividendTicker: (
    targetTicker: string,
    options?: { keepRawInput?: boolean }
  ) => void;
  applyDividendRecordPattern: (
    cleanTicker: string,
    record: {
      divType: DividendType;
      unitAmount: number;
      dataCom?: string;
      dataEx: string;
    },
    recentOptions?: Array<{
      id: string;
      divType: DividendType;
      unitAmount: number;
      dataCom?: string;
      dataEx: string;
    }>,
    sourceLabel?: string
  ) => void;
  // Delete Transaction Modal
  isDeleteModalOpen: boolean;
  setIsDeleteModalOpen: (open: boolean) => void;
  txToDelete: InvestmentTransaction | null;
  deleteAllForTicker: boolean;
  setDeleteAllForTicker: (delAll: boolean) => void;
  handleConfirmDelete: () => Promise<void>;
  // Delete Dividend Modal
  isDivDeleteModalOpen: boolean;
  setIsDivDeleteModalOpen: (open: boolean) => void;
  divToDelete: Dividend | null;
  isDeletingDiv: boolean;
  handleConfirmDeleteDiv: () => Promise<void>;
  // Raio-X Modal
  selectedAssetDetail: Position | null;
  setSelectedAssetDetail: (pos: Position | null) => void;
  raioXInitialTab: 'geral' | 'proventos' | 'valuation' | 'historico' | 'fundamentos';
  // Other Modals
  isReportModalOpen: boolean;
  setIsReportModalOpen: (open: boolean) => void;
  isQuoteProviderModalOpen: boolean;
  setIsQuoteProviderModalOpen: (open: boolean) => void;
  editingAssetTicker: string | null;
  setEditingAssetTicker: (tk: string | null) => void;
  // Specialized asset class form state
  rfSubtype: string;
  setRfSubtype: (st: string) => void;
  rfIndexer: string;
  setRfIndexer: (idx: string) => void;
  rfIssuer: string;
  setRfIssuer: (iss: string) => void;
  selectedTesouroBond: string;
  setSelectedTesouroBond: (bond: string) => void;
  // Shared data
  positions: Position[];
  allPositions: Position[];
  investmentTransactions: InvestmentTransaction[];
  dividends: Dividend[];
  reserves: Reserve[];
  settings: any;
  quotes: Record<string, number>;
  dividendAnalysisMode: 'received_only' | 'include_provisioned';
  formatCurrency: (val: number) => string;
  formatPercent: (val: number) => string;
  openAddModal: (ticker?: string, op?: 'buy' | 'sell', type?: string) => void;
  openAddDivModal: (ticker?: string) => void;
  openEditModal: (tx: InvestmentTransaction) => void;
  handleOpenDelete: (tx: InvestmentTransaction) => void;
}

export function InvestmentModals({
  isModalOpen,
  setIsModalOpen,
  editItem,
  operation,
  setOperation,
  type,
  setType,
  ticker,
  setTicker,
  formCnpj,
  setFormCnpj,
  price,
  setPrice,
  quantity,
  setQuantity,
  costs,
  setCosts,
  reserveId,
  setReserveId,
  date,
  setDate,
  isSaving,
  isLoadingQuote,
  handleSave,
  handleFetchQuoteForTicker,
  quoteAutoFillNotice,
  applyAutoFillForTransactionTicker,
  isDivModalOpen,
  setIsDivModalOpen,
  editDiv,
  divTicker,
  setDivTicker,
  divAmount,
  setDivAmount,
  divGrossAmount,
  setDivGrossAmount,
  divType,
  setDivType,
  divDataCom,
  setDivDataCom,
  divDataEx,
  setDivDataEx,
  handleSaveDiv,
  divAutoFillNotice,
  applyAutoFillForDividendTicker,
  applyDividendRecordPattern,
  isDeleteModalOpen,
  setIsDeleteModalOpen,
  txToDelete,
  deleteAllForTicker,
  setDeleteAllForTicker,
  handleConfirmDelete,
  isDivDeleteModalOpen,
  setIsDivDeleteModalOpen,
  divToDelete,
  isDeletingDiv,
  handleConfirmDeleteDiv,
  selectedAssetDetail,
  setSelectedAssetDetail,
  raioXInitialTab,
  isReportModalOpen,
  setIsReportModalOpen,
  isQuoteProviderModalOpen,
  setIsQuoteProviderModalOpen,
  editingAssetTicker,
  setEditingAssetTicker,
  rfSubtype,
  setRfSubtype,
  rfIndexer,
  setRfIndexer,
  rfIssuer,
  setRfIssuer,
  selectedTesouroBond,
  setSelectedTesouroBond,
  positions,
  allPositions,
  investmentTransactions,
  dividends,
  reserves,
  settings,
  quotes,
  dividendAnalysisMode,
  formatCurrency,
  formatPercent,
  openAddModal,
  openAddDivModal,
  openEditModal,
  handleOpenDelete,
}: InvestmentModalsProps) {
  const hasManualTypeRef = useRef(false);
  const quoteFetchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const divAutoFillTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const portfolioDividendChips = React.useMemo(() => {
    const activeSet = new Set(positions.map((p) => p.ticker.toUpperCase()));
    const combined = [
      ...positions,
      ...allPositions.filter((ap) => !activeSet.has(ap.ticker.toUpperCase())),
    ];
    return combined
      .filter((p) => {
        const hasDivs = dividends.some(
          (d) => d.ticker.toUpperCase().trim() === p.ticker.toUpperCase().trim()
        );
        const isEquityOrFii = ['Ação', 'FII', 'ETF', 'BDR'].includes(p.type);
        return hasDivs || isEquityOrFii;
      })
      .map((p) => {
        const clean = p.ticker.toUpperCase().trim();
        const latestDiv = dividends
          .filter((d) => d.ticker.toUpperCase().trim() === clean && d.status !== 'cancelled')
          .sort((a, b) => (b.data_ex || b.date || '').localeCompare(a.data_ex || a.date || ''))[0];
        let unitAmount: number | null = null;
        if (latestDiv) {
          if (latestDiv.unit_amount && latestDiv.unit_amount > 0) {
            unitAmount = latestDiv.unit_amount;
          } else if (latestDiv.eligible_quantity && latestDiv.eligible_quantity > 0) {
            unitAmount = latestDiv.amount / latestDiv.eligible_quantity;
          } else if (p.totalQuantity > 0) {
            unitAmount = latestDiv.amount / p.totalQuantity;
          }
        }
        return {
          ...p,
          latestDiv,
          unitAmount,
        };
      });
  }, [positions, allPositions, dividends]);

  const cleanTxTicker = ticker.toUpperCase().trim();
  const lastTxForCurrentTicker = React.useMemo(() => {
    if (!cleanTxTicker) return null;
    return (
      investmentTransactions
        .filter((tx) => tx.ticker.toUpperCase().trim() === cleanTxTicker)
        .sort((a, b) => {
          if (a.date !== b.date) return b.date.localeCompare(a.date);
          return (b.created_at || '').localeCompare(a.created_at || '');
        })[0] || null
    );
  }, [investmentTransactions, cleanTxTicker]);

  return (
    <>
      {/* MODAL: NOVO / EDITAR LANÇAMENTO */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 safe-overlay-pad bg-background/80 backdrop-blur-md overflow-hidden">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg p-6 rounded-3xl border border-border/50 bg-card shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-200 safe-modal-max-h overflow-y-auto custom-scrollbar"
          >
            <header className="flex justify-between items-center pb-4 border-b border-border/50">
              <h2 className="text-lg font-black flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-primary" />
                {editItem ? 'Editar Lançamento' : 'Novo Lançamento de Ativo'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-muted-foreground hover:text-foreground transition-colors p-1"
              >
                ✕
              </button>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-bold text-muted-foreground">Operação</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOperation('buy')}
                    className={`py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                      operation === 'buy'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                        : 'bg-muted/30 text-muted-foreground hover:bg-muted/60 border-transparent'
                    }`}
                  >
                    Compra (Aporte)
                  </button>
                  <button
                    type="button"
                    onClick={() => setOperation('sell')}
                    className={`py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                      operation === 'sell'
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
                        : 'bg-muted/30 text-muted-foreground hover:bg-muted/60 border-transparent'
                    }`}
                  >
                    Venda (Resgate)
                  </button>
                </div>
              </div>

              {/* QUICK BUY PORTFOLIO AUTO-FILL SELECTOR */}
              {operation === 'buy' && !editItem && allPositions.length > 0 && (
                <div className="space-y-2 sm:col-span-2 p-3 sm:p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>Ativos da Carteira (Completar Dados)</span>
                    </span>
                    <span className="text-[10px] text-muted-foreground font-bold tabular-nums">
                      {allPositions.length} {allPositions.length === 1 ? 'ativo' : 'ativos'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2 max-h-40 overflow-y-auto custom-scrollbar p-0.5">
                    {[
                      ...positions,
                      ...allPositions.filter(
                        (ap) => !positions.some((p) => p.ticker.toUpperCase() === ap.ticker.toUpperCase())
                      ),
                    ].map((p) => {
                      const cleanP = p.ticker.toUpperCase();
                      const isSelected = cleanTxTicker === cleanP;
                      const liveOrAvgPrice =
                        quotes[cleanP] && quotes[cleanP] > 0
                          ? quotes[cleanP]
                          : p.averagePrice;
                      return (
                        <button
                          key={p.ticker}
                          type="button"
                          onClick={() => {
                            hasManualTypeRef.current = true;
                            applyAutoFillForTransactionTicker(p.ticker, p.type);
                          }}
                          className={`p-2 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between min-w-0 ${
                            isSelected
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20'
                              : 'bg-card hover:bg-emerald-500/10 hover:border-emerald-500/40 border-border/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 min-w-0">
                            <span className="font-mono font-black text-xs truncate">{p.ticker}</span>
                            <span
                              className={`text-[9px] px-1 py-0.2 rounded font-extrabold shrink-0 ${
                                isSelected
                                  ? 'bg-white/20 text-white'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {p.type}
                            </span>
                          </div>
                          <div className="mt-1 flex items-baseline justify-between gap-1 text-[10px] tabular-nums">
                            <span className={`truncate ${isSelected ? 'text-white/80' : 'text-muted-foreground'}`}>
                              {p.totalQuantity > 0 ? `${p.totalQuantity} cotas` : 'Zerado'}
                            </span>
                            <span className={`font-bold font-mono shrink-0 ${isSelected ? 'text-white' : 'text-foreground'}`}>
                              {liveOrAvgPrice > 0 ? formatCurrency(liveOrAvgPrice) : '-'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* QUICK SELL CUSTODY SELECTOR */}
              {operation === 'sell' && (
                <div className="space-y-2 sm:col-span-2 p-3.5 rounded-2xl bg-rose-500/5 border border-rose-500/25 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5" />
                      Selecione o ativo da sua carteira para vender:
                    </span>
                    <span className="text-[10px] text-muted-foreground font-bold">
                      {positions.filter((p) => p.totalQuantity > 0).length} ativos em custódia
                    </span>
                  </div>

                  {positions.filter((p) => p.totalQuantity > 0).length === 0 ? (
                    <p className="text-xs text-muted-foreground py-1">
                      Nenhum ativo com saldo em custódia disponível para venda.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto custom-scrollbar p-0.5">
                      {positions
                        .filter((p) => p.totalQuantity > 0)
                        .map((p) => {
                          const isSelected = ticker.toUpperCase() === p.ticker.toUpperCase();
                          const liveOrAvgPrice =
                            quotes[p.ticker] && quotes[p.ticker] > 0
                              ? quotes[p.ticker]
                              : p.averagePrice;
                          return (
                            <button
                              key={p.ticker}
                              type="button"
                              onClick={() => {
                                setTicker(p.ticker);
                                setType(p.type);
                                hasManualTypeRef.current = true;
                                const currentP =
                                  quotes[p.ticker] && quotes[p.ticker] > 0
                                    ? quotes[p.ticker]
                                    : p.averagePrice;
                                setPrice(currentP ? currentP.toString().replace('.', ',') : '');
                                setQuantity(p.totalQuantity.toString().replace('.', ','));
                                const isNoCnpj =
                                  p.type === 'Tesouro Direto' ||
                                  p.type === 'Renda Fixa' ||
                                  p.type === 'Cripto';
                                const knownCnpj = !isNoCnpj
                                  ? getAssetCnpj(p.ticker, settings)
                                  : null;
                                if (knownCnpj) setFormCnpj(knownCnpj);
                                else if (isNoCnpj) setFormCnpj('');
                                if (p.type === 'Tesouro Direto') setSelectedTesouroBond(p.ticker);
                              }}
                              className={`p-2 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ${
                                isSelected
                                  ? 'bg-rose-500 text-white border-rose-500 shadow-md shadow-rose-500/20 scale-[1.01]'
                                  : 'bg-card hover:bg-rose-500/10 hover:border-rose-500/40 border-border/60'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono font-black text-xs">{p.ticker}</span>
                                <span
                                  className={`text-[9px] px-1 py-0.2 rounded font-extrabold ${
                                    isSelected
                                      ? 'bg-white/20 text-white'
                                      : 'bg-muted text-muted-foreground'
                                  }`}
                                >
                                  {p.type}
                                </span>
                              </div>
                              <div className="mt-1 flex items-baseline justify-between text-[10px]">
                                <span className={isSelected ? 'text-white/80' : 'text-muted-foreground'}>
                                  {p.totalQuantity} {p.totalQuantity === 1 ? 'cota' : 'cotas'}
                                </span>
                                <span className={`font-bold ${isSelected ? 'text-white' : 'text-foreground'}`}>
                                  {formatCurrency(liveOrAvgPrice)}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  )}

                  {/* Quick percentage sell chips */}
                  {(() => {
                    const matchingPos = positions.find(
                      (p) => p.ticker.toUpperCase() === ticker.toUpperCase()
                    );
                    if (!matchingPos || matchingPos.totalQuantity <= 0) return null;
                    const numEnteredQ = parseNumericValue(quantity);
                    const isOverCustody = numEnteredQ > matchingPos.totalQuantity + 0.000001;

                    return (
                      <div className="pt-2 border-t border-rose-500/15 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] flex-wrap gap-1">
                          <span className="text-muted-foreground font-semibold">
                            Custódia de <strong>{matchingPos.ticker}</strong>: {matchingPos.totalQuantity}{' '}
                            cotas
                          </span>
                          <div className="flex items-center gap-1">
                            {[0.25, 0.5, 0.75, 1.0].map((frac) => {
                              const fracQty =
                                Math.round(matchingPos.totalQuantity * frac * 100000) / 100000;
                              return (
                                <button
                                  key={frac}
                                  type="button"
                                  onClick={() => setQuantity(fracQty.toString().replace('.', ','))}
                                  className="px-2 py-0.5 rounded-lg bg-card border border-border/60 hover:bg-rose-500 hover:text-white hover:border-rose-500 text-[10px] font-black transition-colors"
                                >
                                  {frac === 1 ? '100% (Tudo)' : `${frac * 100}%`}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        {isOverCustody && (
                          <div className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Atenção: A quantidade informada ({numEnteredQ}) excede o saldo em custódia (
                              {matchingPos.totalQuantity}).
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-bold text-muted-foreground">Tipo de Ativo</label>
                <select
                  value={type}
                  onChange={(e) => {
                    hasManualTypeRef.current = true;
                    const newType = e.target.value;
                    setType(newType);
                    if (
                      newType === 'Tesouro Direto' ||
                      newType === 'Renda Fixa' ||
                      newType === 'Cripto'
                    ) {
                      setFormCnpj('');
                    }
                    if (newType === 'Cripto' && ticker) {
                      handleFetchQuoteForTicker(ticker, true, 'Cripto');
                    }
                  }}
                  className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                >
                  {ASSET_CLASS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* DYNAMIC SUBSECTION: TESOURO DIRETO */}
              {type === 'Tesouro Direto' && (
                <div className="sm:col-span-2 space-y-2.5 p-3.5 rounded-2xl bg-sky-500/5 border border-sky-500/25 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-sky-500" />
                      Selecione o Título Oficial do Tesouro Nacional:
                    </label>
                  </div>

                  <select
                    value={selectedTesouroBond}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedTesouroBond(val);
                      if (val) setTicker(val);
                    }}
                    className="w-full bg-card border border-sky-500/30 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-sky-500/30 outline-none transition-all"
                  >
                    <option value="">Selecione na lista do Tesouro Direto...</option>
                    {TESOURO_DIRETO_GROUPS.map((grp) => (
                      <optgroup key={grp.category} label={grp.category}>
                        {grp.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>

                  <div className="space-y-1">
                    <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
                      Títulos mais populares:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Tesouro Selic 2029',
                        'Tesouro IPCA+ 2035',
                        'Tesouro Prefixado 2027',
                        'Tesouro RendA+ 2035',
                        'Tesouro Educa+ 2030',
                      ].map((t) => {
                        const isSelected = ticker === t;
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => {
                              setSelectedTesouroBond(t);
                              setTicker(t);
                            }}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-sky-500 text-white border-sky-500 shadow-sm'
                                : 'bg-card hover:bg-sky-500/10 border-border/60 text-muted-foreground'
                            }`}
                          >
                            {t}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* DYNAMIC SUBSECTION: RENDA FIXA */}
              {type === 'Renda Fixa' && (
                <div className="sm:col-span-2 space-y-3 p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/25 animate-in fade-in duration-200">
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-amber-600 dark:text-amber-400">
                      Modalidade de Renda Fixa:
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {RENDA_FIXA_SUBTYPES.map((sub) => {
                        const isSelected = rfSubtype === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              setRfSubtype(sub.id);
                              const generated = `${sub.id} ${
                                rfIssuer ? rfIssuer + ' ' : ''
                              }${rfIndexer}`.trim();
                              setTicker(generated);
                            }}
                            className={`px-2.5 py-1 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                                : 'bg-card hover:bg-amber-500/10 border-border/60 text-muted-foreground'
                            }`}
                          >
                            {sub.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-muted-foreground">
                      Indexador / Rentabilidade Estimada:
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {RENDA_FIXA_INDEXER_PRESETS.map((idx) => {
                        const isSelected = rfIndexer === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setRfIndexer(idx);
                              const generated = `${rfSubtype} ${
                                rfIssuer ? rfIssuer + ' ' : ''
                              }${idx}`.trim();
                              setTicker(generated);
                            }}
                            className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40 font-black'
                                : 'bg-card hover:bg-muted border-border/60 text-muted-foreground'
                            }`}
                          >
                            {idx}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-muted-foreground">
                      Emissores / Bancos Frequentes:
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {RENDA_FIXA_ISSUER_PRESETS.slice(0, 8).map((iss) => {
                        const isSelected = rfIssuer === iss;
                        return (
                          <button
                            key={iss}
                            type="button"
                            onClick={() => {
                              setRfIssuer(iss);
                              const generated = `${rfSubtype} ${iss} ${rfIndexer}`.trim();
                              setTicker(generated);
                            }}
                            className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40 font-black'
                                : 'bg-card hover:bg-muted border-border/60 text-muted-foreground'
                            }`}
                          >
                            {iss}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* DYNAMIC SUBSECTION: CRIPTO */}
              {type === 'Cripto' && (
                <div className="sm:col-span-2 space-y-2.5 p-3.5 rounded-2xl bg-indigo-500/5 border border-indigo-500/25 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      Selecione a Cripto para buscar a cotação em R$ ao vivo:
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {POPULAR_CRYPTOS.map((c) => {
                      const isSelected = ticker.toUpperCase() === c.sym;
                      return (
                        <button
                          key={c.sym}
                          type="button"
                          onClick={async () => {
                            setTicker(c.sym);
                            setType('Cripto');
                            hasManualTypeRef.current = true;
                            await handleFetchQuoteForTicker(c.sym, true, 'Cripto');
                          }}
                          className={`px-2.5 py-1 rounded-xl text-xs font-mono font-black border transition-all cursor-pointer flex items-center gap-1.5 ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20'
                              : 'bg-card hover:bg-indigo-500/10 border-border/60 text-foreground'
                          }`}
                        >
                          <span>{c.sym}</span>
                          <span
                            className={`text-[9.5px] font-sans font-normal ${
                              isSelected ? 'text-white/80' : 'text-muted-foreground'
                            }`}
                          >
                            {c.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TICKER INPUT */}
              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-muted-foreground">
                    {type === 'Tesouro Direto'
                      ? 'Título / Nome do Tesouro'
                      : type === 'Renda Fixa'
                      ? 'Nome / Descrição da Renda Fixa'
                      : type === 'Cripto'
                      ? 'Símbolo da Criptomoeda (Ex: BTC, ETH, SOL)'
                      : type === 'Outros'
                      ? 'Nome / Código do Ativo'
                      : 'Ticker do Ativo'}
                  </label>
                  {type === 'Cripto' && (
                    <button
                      type="button"
                      disabled={isLoadingQuote || !ticker}
                      onClick={() => handleFetchQuoteForTicker(ticker, true, 'Cripto')}
                      className="text-[10px] text-indigo-500 font-bold hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      {isLoadingQuote ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <Zap className="w-3 h-3 text-amber-500" />
                      )}
                      <span>⚡ Buscar Cotação em R$</span>
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={ticker}
                  onChange={(e) => {
                    const newTk = e.target.value.toUpperCase();
                    const cleanTk = newTk.trim();
                    setTicker(newTk);
                    let nextType = type;
                    if (
                      cleanTk.length >= 3 &&
                      type !== 'Tesouro Direto' &&
                      type !== 'Renda Fixa' &&
                      type !== 'Cripto'
                    ) {
                      const detected = detectAssetClassFromTicker(cleanTk);
                      const knownPos = allPositions.find((p) => p.ticker.toUpperCase() === cleanTk);
                      if (knownPos?.type) {
                        nextType = knownPos.type;
                        setType(knownPos.type);
                        hasManualTypeRef.current = true;
                      } else if (!hasManualTypeRef.current || detected !== 'Ação') {
                        nextType = detected;
                        setType(detected);
                      }
                    }
                    if (
                      nextType !== 'Tesouro Direto' &&
                      nextType !== 'Renda Fixa' &&
                      nextType !== 'Cripto'
                    ) {
                      const known = getAssetCnpj(cleanTk, settings);
                      if (known) setFormCnpj(known);
                    }

                    if (quoteFetchTimerRef.current) {
                      clearTimeout(quoteFetchTimerRef.current);
                    }

                    if (quotes[cleanTk] && quotes[cleanTk] > 0) {
                      setPrice(quotes[cleanTk].toString().replace('.', ','));
                      if (isMarketQuotedAsset(nextType, cleanTk)) {
                        quoteFetchTimerRef.current = setTimeout(() => {
                          handleFetchQuoteForTicker(cleanTk, true, nextType, true);
                        }, 500);
                      }
                    } else if (nextType === 'Cripto' && cleanTk.length >= 2) {
                      quoteFetchTimerRef.current = setTimeout(() => {
                        handleFetchQuoteForTicker(cleanTk, false, 'Cripto', true);
                      }, 450);
                    } else if (cleanTk.length >= 4 && isMarketQuotedAsset(nextType, cleanTk)) {
                      quoteFetchTimerRef.current = setTimeout(() => {
                        handleFetchQuoteForTicker(cleanTk, false, nextType, true);
                      }, 450);
                    }
                  }}
                  onBlur={async () => {
                    const clean = ticker.toUpperCase().trim();
                    if (!clean) return;
                    if (type === 'Cripto') {
                      if (!price || price === '0' || price === '0,00') {
                        handleFetchQuoteForTicker(clean, true, 'Cripto', true);
                      }
                      return;
                    }
                    const quotedOnline = isMarketQuotedAsset(type, clean);
                    if (
                      quotedOnline &&
                      (type === 'Ação' || type === 'FII' || type === 'ETF' || type === 'BDR') &&
                      !formCnpj
                    ) {
                      const auto = await fetchCnpjOnline(clean);
                      if (auto) setFormCnpj(auto);
                    }
                    if (quotedOnline && (!price || price === '0' || price === '0,00')) {
                      handleFetchQuoteForTicker(clean, true, type, true);
                    }
                  }}
                  placeholder={
                    type === 'Tesouro Direto'
                      ? 'Ex: TESOURO SELIC 2029, TESOURO IPCA+ 2035'
                      : type === 'Renda Fixa'
                      ? 'Ex: CDB BANCO INTER 110% CDI'
                      : type === 'Cripto'
                      ? 'Ex: BTC, ETH, SOL'
                      : 'Ex: PETR4, MXRF11, BOVA11, AAPL34'
                  }
                  className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all uppercase"
                  required
                />

                {/* AUTO-COMPLETE MATCHING PORTFOLIO / LAST TX BAR */}
                {!editItem && cleanTxTicker.length >= 1 && (
                  (() => {
                    const suggestions = allPositions
                      .filter(
                        (p) =>
                          p.ticker.toUpperCase().includes(cleanTxTicker) &&
                          p.ticker.toUpperCase() !== cleanTxTicker
                      )
                      .slice(0, 5);
                    if (suggestions.length === 0 && !lastTxForCurrentTicker && quoteAutoFillNotice?.ticker !== cleanTxTicker) {
                      return null;
                    }
                    return (
                      <div className="space-y-1.5 pt-1">
                        {suggestions.length > 0 && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold text-muted-foreground">Sugestões:</span>
                            {suggestions.map((s) => (
                              <button
                                key={s.ticker}
                                type="button"
                                onClick={() => applyAutoFillForTransactionTicker(s.ticker, s.type)}
                                className="px-2 py-0.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 text-[10px] font-black cursor-pointer transition-colors"
                              >
                                {s.ticker}
                                {quotes[s.ticker] ? ` • ${formatCurrency(quotes[s.ticker])}` : ''}
                              </button>
                            ))}
                          </div>
                        )}
                        {(lastTxForCurrentTicker || quoteAutoFillNotice?.ticker === cleanTxTicker) && (
                          <div className="p-2.5 rounded-xl bg-primary/5 border border-primary/20 flex items-center justify-between gap-2 flex-wrap text-[11px]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Zap className="w-3.5 h-3.5 text-primary shrink-0" />
                              <span className="font-bold text-foreground truncate">
                                {quoteAutoFillNotice?.ticker === cleanTxTicker
                                  ? quoteAutoFillNotice.source === 'live'
                                    ? `Cotação ao vivo: ${formatCurrency(quoteAutoFillNotice.price)}`
                                    : quoteAutoFillNotice.source === 'cache'
                                    ? `Cotação da carteira: ${formatCurrency(quoteAutoFillNotice.price)}`
                                    : `Último preço usado: ${formatCurrency(quoteAutoFillNotice.price)}`
                                  : `Histórico de ${cleanTxTicker} localizado`}
                              </span>
                            </div>
                            {lastTxForCurrentTicker && (
                              <button
                                type="button"
                                onClick={() =>
                                  applyAutoFillForTransactionTicker(cleanTxTicker, lastTxForCurrentTicker.type, {
                                    repeatLastOp: true,
                                  })
                                }
                                className="px-2 py-1 rounded-lg bg-card hover:bg-primary hover:text-primary-foreground border border-border/60 text-[10px] font-black transition-colors cursor-pointer whitespace-nowrap"
                              >
                                Repetir último ({lastTxForCurrentTicker.quantity} cotas)
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()
                )}
              </div>

              {/* LIVE OPERATION SUMMARY PREVIEW */}
              {(() => {
                const numP = parseNumericValue(price);
                const numQ = parseNumericValue(quantity);
                const numC = parseNumericValue(costs);
                const subtotal = numP * numQ;
                const isBuy = operation === 'buy';
                const totalOp = isBuy ? subtotal + numC : Math.max(0, subtotal - numC);
                const settlementStr = !isBuy
                  ? addBusinessDays(date || getTodayLocalDateStr(), 2)
                  : null;
                const isFutureSettlement = Boolean(
                  settlementStr && settlementStr > getTodayLocalDateStr()
                );

                if (subtotal <= 0) return null;

                return (
                  <div className="sm:col-span-2 p-3.5 rounded-2xl bg-muted/30 border border-border/50 space-y-1.5">
                    <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                      <span className="text-muted-foreground font-bold">Resumo da Operação:</span>
                      <span
                        className={`font-black text-sm ${
                          isBuy ? 'text-emerald-500' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {isBuy
                          ? 'Aporte Total (Retirado da Reserva): '
                          : 'Valor Líquido (Liquidação D+2): '}
                        {formatCurrency(totalOp)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-muted-foreground font-medium">
                      <span>
                        Subtotal ({numQ} {numQ === 1 ? 'unidade/cota' : 'unidades/cotas'} x{' '}
                        {formatCurrency(numP)}): {formatCurrency(subtotal)}
                      </span>
                      {numC > 0 && <span>Taxas: {formatCurrency(numC)}</span>}
                    </div>
                    {!isBuy && reserveId && settlementStr && (
                      <div
                        className={`text-[11px] font-bold flex items-center gap-1.5 pt-1 border-t border-border/40 ${
                          isFutureSettlement
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isFutureSettlement
                            ? `Crédito previsto na reserva em 2 dias úteis: ${formatLocalDateBR(
                                settlementStr
                              )} (pendente até liquidar)`
                            : `Liquidação D+2 concluída em ${formatLocalDateBR(
                                settlementStr
                              )} (creditado na reserva)`}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* CNPJ */}
              {type !== 'Tesouro Direto' && type !== 'Renda Fixa' && type !== 'Cripto' && (
                <div className="space-y-1.5 sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-muted-foreground">
                      CNPJ do Ativo (Opcional)
                    </label>
                    {isMarketQuotedAsset(type, ticker) && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!ticker) {
                            toast.error('Informe o ticker primeiro.');
                            return;
                          }
                          toast.info(`Buscando CNPJ de ${ticker}...`);
                          const auto = await fetchCnpjOnline(ticker);
                          if (auto) {
                            setFormCnpj(auto);
                            toast.success(`CNPJ localizado: ${auto}`);
                          } else {
                            toast.error(
                              'CNPJ não encontrado automaticamente. Digite manualmente.'
                            );
                          }
                        }}
                        className="text-[10px] text-sky-500 font-bold hover:underline cursor-pointer"
                      >
                        ⚡ Busca Automática
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={formCnpj}
                    onChange={(e) => setFormCnpj(formatCnpj(e.target.value))}
                    placeholder="00.000.000/0001-00"
                    maxLength={18}
                    className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  />
                </div>
              )}

              {/* PREÇO UNITÁRIO */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-muted-foreground">Preço Unitário</label>
                  {isMarketQuotedAsset(type, ticker) && (
                    <button
                      type="button"
                      disabled={isLoadingQuote || !ticker}
                      onClick={() => handleFetchQuoteForTicker(ticker, true, type)}
                      className="text-[10px] text-primary font-bold hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      {isLoadingQuote ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3 h-3" />
                      )}
                      <span>Cotação Ao Vivo</span>
                    </button>
                  )}
                </div>
                <CurrencyInput
                  value={price}
                  onChange={(val) => setPrice(val)}
                  placeholder="0,00"
                  className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>

              {/* QUANTIDADE */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground">Quantidade</label>
                <input
                  type="text"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="Ex: 10 ou 0.05"
                  className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>

              {/* CUSTOS / TAXAS */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground">
                  Taxas / Custos (B3/Corretagem)
                </label>
                <CurrencyInput
                  value={costs}
                  onChange={(val) => setCosts(val)}
                  placeholder="0,00"
                  className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                />
              </div>

              {/* RESERVA DE INVESTIMENTO */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground">
                  {operation === 'buy' ? 'Debitar da Reserva:' : 'Creditar na Reserva (D+2):'}
                </label>
                <select
                  value={reserveId}
                  onChange={(e) => setReserveId(e.target.value)}
                  className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                >
                  <option value="">Nenhuma Reserva (Não vincular ao caixa)</option>
                  {reserves.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} (Saldo: R$ {Number(r.saldo_atual || 0).toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              {/* DATA */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-bold text-muted-foreground">Data da Operação</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-b-0 border-t border-border/50">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-5 py-2 bg-muted text-muted-foreground text-xs font-bold rounded-xl hover:bg-muted/80 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-xl hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
              >
                {isSaving && <RefreshCw className="w-4 h-4 animate-spin" />}
                {editItem ? 'Salvar Alterações' : 'Confirmar Lançamento'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: NOVO / EDITAR PROVENTO */}
      {isDivModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 safe-overlay-pad bg-background/80 backdrop-blur-md overflow-hidden">
          <form
            onSubmit={handleSaveDiv}
            className="w-full max-w-lg p-6 rounded-3xl border border-border/50 bg-card shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-200 safe-modal-max-h overflow-y-auto custom-scrollbar"
          >
            <header className="flex justify-between items-center pb-4 border-b border-border/50">
              <h2 className="text-lg font-black flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-emerald-500" />
                {editDiv ? 'Editar Provento' : 'Novo Provento / Dividendo'}
              </h2>
              <button
                type="button"
                onClick={() => setIsDivModalOpen(false)}
                className="text-muted-foreground hover:text-foreground transition-colors p-1"
              >
                ✕
              </button>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* QUICK PORTFOLIO DIVIDEND AUTO-FILL SELECTOR */}
              {!editDiv && portfolioDividendChips.length > 0 && (
                <div className="space-y-2 sm:col-span-2 p-3 sm:p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>Ativos da Carteira (Últimos Proventos)</span>
                    </span>
                    <span className="text-[10px] text-muted-foreground font-bold tabular-nums">
                      {portfolioDividendChips.length} {portfolioDividendChips.length === 1 ? 'ativo' : 'ativos'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2 max-h-40 overflow-y-auto custom-scrollbar p-0.5">
                    {portfolioDividendChips.map((p) => {
                      const isSelected = divTicker.toUpperCase().trim() === p.ticker.toUpperCase();
                      return (
                        <button
                          key={p.ticker}
                          type="button"
                          onClick={() => applyAutoFillForDividendTicker(p.ticker)}
                          className={`p-2 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between min-w-0 ${
                            isSelected
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20'
                              : 'bg-card hover:bg-emerald-500/10 hover:border-emerald-500/40 border-border/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 min-w-0">
                            <span className="font-mono font-black text-xs truncate">{p.ticker}</span>
                            <span
                              className={`text-[9px] px-1 py-0.2 rounded font-extrabold shrink-0 ${
                                isSelected
                                  ? 'bg-white/20 text-white'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {p.type}
                            </span>
                          </div>
                          <div className="mt-1 flex items-baseline justify-between gap-1 text-[10px] tabular-nums">
                            <span className={`truncate ${isSelected ? 'text-white/80' : 'text-muted-foreground'}`}>
                              {p.unitAmount ? `Últ: R$ ${p.unitAmount.toFixed(4)}` : `${p.totalQuantity} cotas`}
                            </span>
                            {p.latestDiv && (
                              <span
                                className={`text-[9px] font-bold shrink-0 ${
                                  isSelected ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {p.latestDiv.type === 'JCP' || (p.latestDiv.type as string) === 'JSCP'
                                  ? 'JSCP'
                                  : p.latestDiv.type === 'Rendimento'
                                  ? 'Rend.'
                                  : 'Div.'}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-muted-foreground">Ticker do Ativo</label>
                  {!editDiv && divTicker.trim().length >= 3 && (
                    <button
                      type="button"
                      onClick={() => applyAutoFillForDividendTicker(divTicker)}
                      className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Zap className="w-3 h-3" />
                      <span>Puxar Último Provento</span>
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={divTicker}
                  onChange={(e) => {
                    const raw = e.target.value.toUpperCase();
                    setDivTicker(raw);
                    if (editDiv) return;
                    if (divAutoFillTimerRef.current) {
                      clearTimeout(divAutoFillTimerRef.current);
                    }
                    const clean = raw.trim();
                    const hasExactMatch =
                      dividends.some((d) => d.ticker.toUpperCase().trim() === clean) ||
                      allPositions.some((p) => p.ticker.toUpperCase().trim() === clean);
                    if (hasExactMatch) {
                      applyAutoFillForDividendTicker(clean, { keepRawInput: true });
                    } else if (clean.length >= 4) {
                      divAutoFillTimerRef.current = setTimeout(() => {
                        applyAutoFillForDividendTicker(clean, { keepRawInput: true });
                      }, 350);
                    }
                  }}
                  placeholder="Ex: PETR4, MXRF11"
                  className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all uppercase"
                  required
                />

                {!editDiv && divTicker.trim().length >= 1 && (
                  (() => {
                    const q = divTicker.toUpperCase().trim();
                    const matches = portfolioDividendChips
                      .filter(
                        (p) =>
                          p.ticker.toUpperCase().includes(q) &&
                          p.ticker.toUpperCase() !== q
                      )
                      .slice(0, 5);
                    if (matches.length === 0) return null;
                    return (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        <span className="text-[10px] font-bold text-muted-foreground">Carteira:</span>
                        {matches.map((m) => (
                          <button
                            key={m.ticker}
                            type="button"
                            onClick={() => applyAutoFillForDividendTicker(m.ticker)}
                            className="px-2 py-0.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-black cursor-pointer transition-colors"
                          >
                            {m.ticker}
                            {m.unitAmount ? ` • R$ ${m.unitAmount.toFixed(4)}` : ''}
                          </button>
                        ))}
                      </div>
                    );
                  })()
                )}
              </div>

              {divAutoFillNotice && (
                <div className="sm:col-span-2 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs space-y-2">
                  <div className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {divAutoFillNotice.sourceLabel ||
                        'Valores pré-preenchidos com base no histórico recente:'}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
                    Ativo: <strong className="text-foreground">{divAutoFillNotice.ticker}</strong> • Último valor por cota:{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      R$ {divAutoFillNotice.unitAmount.toFixed(4)}
                    </strong>{' '}
                    ({divAutoFillNotice.divType === 'JCP' ? 'JSCP' : divAutoFillNotice.divType})
                    {divAutoFillNotice.lastPaymentDate
                      ? ` • Em ${formatLocalDateBR(divAutoFillNotice.lastPaymentDate)}`
                      : ''}
                  </p>

                  {divAutoFillNotice.recentOptions && divAutoFillNotice.recentOptions.length > 1 && (
                    <div className="pt-1.5 border-t border-emerald-500/15 space-y-1">
                      <span className="text-[10px] font-bold text-muted-foreground block">
                        Últimos registros deste ativo (clique para usar como modelo):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {divAutoFillNotice.recentOptions.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              applyDividendRecordPattern(
                                divAutoFillNotice.ticker,
                                opt,
                                divAutoFillNotice.recentOptions,
                                'Preenchido a partir de provento anterior selecionado'
                              )
                            }
                            className="px-2 py-1 rounded-lg bg-card hover:bg-emerald-500 hover:text-white border border-emerald-500/30 text-[10px] font-bold font-mono tabular-nums transition-colors cursor-pointer"
                          >
                            {opt.divType === 'JCP' ? 'JSCP' : opt.divType} • R${' '}
                            {opt.unitAmount.toFixed(4)}
                            {opt.dataEx ? ` (${formatLocalDateBR(opt.dataEx)})` : ''}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-bold text-muted-foreground">Tipo de Provento</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Dividendo', 'JCP', 'Rendimento'] as DividendType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setDivType(t)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        divType === t
                          ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                          : 'bg-muted/40 text-muted-foreground hover:bg-muted border-border/60'
                      }`}
                    >
                      {t === 'JCP' ? 'JSCP' : t}
                    </button>
                  ))}
                </div>
              </div>

              {/* VALOR POR COTA */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-bold text-muted-foreground">
                  Valor por Cota (R$/cota) {divType === 'JCP' ? 'Líquido' : ''}
                </label>
                <CurrencyInput
                  value={divAmount}
                  onChange={(val) => {
                    setDivAmount(val);
                    if (divType === 'JCP') {
                      const netNum = parseNumericValue(val);
                      if (netNum > 0) {
                        const grossNum = Math.round((netNum / 0.85) * 100000) / 100000;
                        setDivGrossAmount(grossNum.toFixed(5));
                      } else {
                        setDivGrossAmount('');
                      }
                    } else {
                      setDivGrossAmount(val);
                    }
                  }}
                  placeholder="0,00000"
                  decimals={5}
                  className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />

                {/* LIVE ESTIMATED TOTAL PAYOUT PREVIEW */}
                {(() => {
                  const valUnit = parseNumericValue(divAmount);
                  const targetDate = (divDataCom || divDataEx || '').split('T')[0];
                  const tickerSearch = divTicker.toUpperCase().trim();
                  const txQtyOnDate =
                    targetDate && tickerSearch
                      ? investmentTransactions
                          .filter(
                            (tx) =>
                              tx.ticker.toUpperCase().trim() === tickerSearch &&
                              tx.date.split('T')[0] <= targetDate
                          )
                          .reduce(
                            (acc, tx) =>
                              tx.operation === 'buy' ? acc + tx.quantity : acc - tx.quantity,
                            0
                          )
                      : 0;
                  const matchingPos = positions.find(
                    (p) => p.ticker.toUpperCase() === tickerSearch
                  );
                  const q =
                    txQtyOnDate > 0
                      ? txQtyOnDate
                      : matchingPos
                      ? matchingPos.totalQuantity
                      : 0;
                  const totalEst = valUnit * q;

                  if (valUnit <= 0) return null;

                  return (
                    <div className="mt-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                          Total a Receber Estimado:
                        </span>
                        <span className="font-black text-emerald-600 dark:text-emerald-400 text-sm">
                          {formatCurrency(totalEst)}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground font-medium">
                        Cálculo: R$ {valUnit.toFixed(5).replace('.', ',')} x {q}{' '}
                        {q === 1 ? 'cota' : 'cotas'}.
                      </p>
                    </div>
                  );
                })()}
              </div>

              {divDataEx && (
                <div className="sm:col-span-2 text-[11px] text-muted-foreground bg-muted/40 p-2.5 rounded-xl flex items-center justify-between border border-border/40">
                  <span className="font-medium">Status definido pela Data de Pagamento:</span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded-md ${
                      divDataEx <= getTodayLocalDateStr()
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {divDataEx <= getTodayLocalDateStr()
                      ? 'Recebido (Creditado)'
                      : 'Provisionado (A Receber)'}
                  </span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground">Data Com</label>
                <input
                  type="date"
                  value={divDataCom}
                  onChange={(e) => setDivDataCom(e.target.value)}
                  className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground">
                  Data Ex / Pagamento
                </label>
                <input
                  type="date"
                  value={divDataEx}
                  onChange={(e) => setDivDataEx(e.target.value)}
                  className="w-full bg-muted/50 border border-border/50 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
              <button
                type="button"
                onClick={() => setIsDivModalOpen(false)}
                className="px-5 py-2 bg-muted text-muted-foreground text-xs font-bold rounded-xl hover:bg-muted/80 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 bg-emerald-500 text-white text-xs font-bold rounded-xl hover:bg-emerald-600 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
              >
                {isSaving && <RefreshCw className="w-4 h-4 animate-spin" />}
                {editDiv ? 'Salvar Alterações' : 'Salvar Provento'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: RAIO-X DO ATIVO */}
      {selectedAssetDetail && (
        <AssetRaioXModal
          position={selectedAssetDetail}
          transactions={investmentTransactions}
          dividends={dividends}
          onClose={() => setSelectedAssetDetail(null)}
          onOpenAddModal={openAddModal}
          onOpenAddDivModal={openAddDivModal}
          onSelectAnalytics={(ticker) => {
            setSelectedAssetDetail(null);
          }}
          onEditTx={openEditModal}
          onDeleteTx={handleOpenDelete}
          onOpenEditMetadata={(ticker) => setEditingAssetTicker(ticker)}
          formatCurrency={formatCurrency}
          formatPercent={formatPercent}
          analysisMode={dividendAnalysisMode}
          initialTab={raioXInitialTab as any}
        />
      )}

      {/* MODAL: EDITAR CNPJ / SEGMENTO DO ATIVO */}
      {editingAssetTicker && (
        <EditAssetMetadataModal
          ticker={editingAssetTicker}
          onClose={() => setEditingAssetTicker(null)}
        />
      )}

      {/* MODAL: EXCLUSÃO DE LANÇAMENTO */}
      {isDeleteModalOpen && txToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 safe-overlay-pad bg-background/80 backdrop-blur-md">
          <div className="w-full max-w-sm p-6 rounded-3xl border border-border/50 bg-card shadow-2xl space-y-6 safe-modal-max-h overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
            <header className="space-y-2 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-500 mb-4">
                <Trash2 className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-black">Confirmar Exclusão</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Deseja excluir o lançamento de <strong>{txToDelete.ticker}</strong> em{' '}
                <strong>
                  {new Date(txToDelete.date + 'T12:00:00Z').toLocaleDateString('pt-BR', {
                    timeZone: 'UTC',
                  })}
                </strong>
                ?
              </p>
            </header>

            <div className="bg-muted/50 p-4 rounded-2xl space-y-3">
              <label className="flex items-center gap-3 cursor-pointer group">
                <div
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                    deleteAllForTicker
                      ? 'bg-rose-500 border-rose-500'
                      : 'border-border/50 bg-background'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="hidden"
                    checked={deleteAllForTicker}
                    onChange={(e) => setDeleteAllForTicker(e.target.checked)}
                  />
                  {deleteAllForTicker && <X className="w-3.5 h-3.5 text-white stroke-[4]" />}
                </div>
                <span className="text-xs font-bold text-muted-foreground group-hover:text-foreground transition-colors">
                  Excluir TODOS os lançamentos de {txToDelete.ticker}
                </span>
              </label>
              {deleteAllForTicker && (
                <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wider flex items-center gap-1">
                  <Activity className="w-3 h-3" /> Atenção: Esta ação é irreversível
                </p>
              )}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 px-5 py-2.5 bg-muted text-foreground text-xs font-bold rounded-xl hover:bg-muted/80 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 px-5 py-2.5 bg-rose-500 text-white text-xs font-bold rounded-xl hover:bg-rose-600 transition-colors shadow-sm shadow-rose-500/20"
              >
                {deleteAllForTicker ? 'Excluir Tudo' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EXCLUSÃO DE PROVENTO */}
      {isDivDeleteModalOpen && divToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 safe-overlay-pad bg-background/80 backdrop-blur-md">
          <div className="w-full max-w-sm p-6 rounded-3xl border border-border/50 bg-card shadow-2xl space-y-6 safe-modal-max-h overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
            <header className="space-y-2 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-500 mb-4">
                <Trash2 className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-black">Excluir Provento</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Deseja excluir o provento de <strong>{divToDelete.ticker}</strong> no valor de{' '}
                <strong>{formatCurrency(divToDelete.amount)}</strong>?
              </p>
            </header>

            {divToDelete.status === 'received' && (
              <div className="bg-rose-500/10 p-4 rounded-2xl">
                <p className="text-[11px] text-rose-500 font-bold leading-relaxed">
                  Aviso: Este provento já foi recebido e creditado. O lançamento correspondente na sua reserva de investimento também será removido.
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                disabled={isDeletingDiv}
                onClick={() => setIsDivDeleteModalOpen(false)}
                className="flex-1 px-5 py-2.5 bg-muted text-foreground text-xs font-bold rounded-xl hover:bg-muted/80 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeletingDiv}
                onClick={handleConfirmDeleteDiv}
                className="flex-1 px-5 py-2.5 bg-rose-500 text-white text-xs font-bold rounded-xl hover:bg-rose-600 transition-colors shadow-sm shadow-rose-500/20 disabled:opacity-50 flex items-center justify-center gap-1"
              >
                {isDeletingDiv ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SELETOR DE FONTE DE COTAÇÕES */}
      <QuoteProviderSelectorModal
        open={isQuoteProviderModalOpen}
        onOpenChange={setIsQuoteProviderModalOpen}
      />
    </>
  );
}
