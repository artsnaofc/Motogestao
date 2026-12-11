import React, { useState, useEffect } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import { useData } from '../contexts/DataContext';
import { useInvestments } from '../contexts/InvestmentsContext';
import { useInvestmentsData } from '../hooks/useInvestmentsData';
import { InvestmentPortfolioTab } from '../components/investments/InvestmentPortfolioTab';
import { InvestmentDividendsTab } from '../components/investments/InvestmentDividendsTab';
import { InvestmentHistoryTab } from '../components/investments/InvestmentHistoryTab';
import { InvestmentModals } from '../components/investments/InvestmentModals';
import { InvestmentAnalytics } from '../components/InvestmentAnalytics';
import { PortfolioDiagnosisDashboard } from '../components/investments/PortfolioDiagnosisDashboard';
import { runPortfolioDiagnosis } from '../lib/portfolioDiagnosis';
import {
  Briefcase,
  DollarSign,
  History,
  BarChart3,
  RefreshCw,
  Eye,
  EyeOff,
  Sliders,
  Share2,
  ShieldCheck,
  PlusCircle,
} from 'lucide-react';

export {
  TESOURO_DIRETO_GROUPS,
  RENDA_FIXA_SUBTYPES,
  RENDA_FIXA_INDEXER_PRESETS,
  RENDA_FIXA_ISSUER_PRESETS,
  POPULAR_CRYPTOS,
} from '../components/investments/InvestmentModals';
export { estimateNextDividendDate } from '../hooks/useInvestmentsData';

export function Investments() {
  const {
    investmentTransactions,
    addInvestmentTransaction,
    updateInvestmentTransaction,
    deleteInvestmentTransaction,
    deleteInvestmentTransactionsByTicker,
    dividends,
    addDividend,
    updateDividend,
    deleteDividend,
    hideValues,
    setHideValues,
    quotes,
    isFetchingQuotes,
    fetchQuotes,
    reserves,
    reserveTransactions,
    updateReserveTransaction,
    settings,
    updateAssetCnpj,
    dividendAnalysisMode,
    setDividendAnalysisMode,
    valuationTargets,
  } = useData();

  const {
    targetAllocations,
    rulesConfig,
    b3AssetsMetadata,
  } = useInvestments();

  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const getInitialInvestmentTab = (): 'carteira' | 'proventos' | 'historico' | 'analise' => {
    const tabParam = searchParams.get('tab') || (location.state as any)?.tab;
    if (tabParam) {
      const norm = String(tabParam).toLowerCase().trim();
      if (
        [
          'historico',
          'history',
          'lancamentos',
          'lançamentos',
          'movimentacoes',
          'movimentações',
        ].includes(norm)
      ) {
        return 'historico';
      }
      if (norm === 'carteira' || norm === 'portfolio') {
        return 'carteira';
      }
      if (['proventos', 'analise'].includes(norm)) {
        return norm as any;
      }
    }
    return 'carteira';
  };

  const [activeTab, setActiveTab] = useState<'carteira' | 'proventos' | 'historico' | 'analise'>(
    getInitialInvestmentTab
  );
  const [showDiagnosis, setShowDiagnosis] = useState(false);

  useEffect(() => {
    const tabParam = searchParams.get('tab') || (location.state as any)?.tab;
    if (tabParam) {
      const norm = String(tabParam).toLowerCase().trim();
      if (
        [
          'historico',
          'history',
          'lancamentos',
          'lançamentos',
          'movimentacoes',
          'movimentações',
        ].includes(norm)
      ) {
        setActiveTab('historico');
      } else if (norm === 'carteira' || norm === 'portfolio') {
        setActiveTab('carteira');
      } else if (['proventos', 'analise'].includes(norm)) {
        setActiveTab(norm as any);
      }
    }
  }, [searchParams, location.state]);

  const handleTabChange = (tab: 'carteira' | 'proventos' | 'historico' | 'analise') => {
    setActiveTab(tab);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (tab === 'carteira') {
          next.delete('tab');
        } else {
          next.set('tab', tab);
        }
        return next;
      },
      { replace: true }
    );
  };

  const invData = useInvestmentsData({
    investmentTransactions,
    dividends,
    quotes,
    reserveTransactions,
    settings,
    dividendAnalysisMode,
    b3AssetsMetadata,
    valuationTargets,
    addInvestmentTransaction,
    updateInvestmentTransaction,
    deleteInvestmentTransaction,
    deleteInvestmentTransactionsByTicker,
    addDividend,
    updateDividend,
    deleteDividend,
    updateReserveTransaction,
    updateAssetCnpj,
    fetchQuotes,
  });

  const formatCurrency = (val: number) => {
    if (hideValues) return 'R$ •••••';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const formatPercent = (val: number) => {
    if (hideValues) return '•••%';
    const sign = val > 0 ? '+' : '';
    return `${sign}${val.toFixed(2)}%`;
  };

  const portfolioDiagnosis = React.useMemo(() => {
    return runPortfolioDiagnosis(invData.positions, quotes);
  }, [invData.positions, quotes]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-24 md:pb-16 px-3 sm:px-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black tracking-tight text-foreground">
              Investimentos & Carteira
            </h1>
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
              B3 & Ativos
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Controle de posições, proventos, cotações ao vivo e rentabilidade real sem ruídos.
          </p>
        </div>

        {/* HEADER ACTIONS */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setHideValues(!hideValues)}
            className="p-2.5 rounded-xl border border-border/60 bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
            title={hideValues ? 'Mostrar Valores' : 'Ocultar Valores'}
          >
            {hideValues ? <EyeOff className="w-4 h-4 text-primary" /> : <Eye className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShowDiagnosis(!showDiagnosis)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
              showDiagnosis
                ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                : 'bg-card border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-500 group-hover:text-white" />
            <span className="hidden sm:inline">Diagnóstico</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-black">
              {portfolioDiagnosis.diversificationScore}
            </span>
          </button>

          <button
            type="button"
            onClick={() => invData.setIsReportModalOpen(true)}
            className="px-3 py-2 rounded-xl text-xs font-bold border border-border/60 bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer flex items-center gap-1.5"
            title="Exportar Relatório Completo"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">Relatório</span>
          </button>

          <button
            type="button"
            onClick={() => invData.setIsQuoteProviderModalOpen(true)}
            className="p-2.5 rounded-xl border border-border/60 bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
            title="Provedor de Cotações"
          >
            <Sliders className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={isFetchingQuotes}
            onClick={invData.handleManualRefreshQuotes}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetchingQuotes ? 'animate-spin' : ''}`} />
            <span>Atualizar Cotações</span>
          </button>
        </div>
      </div>

      {/* PORTFOLIO DIAGNOSIS BANNER (IF TOGGLED) */}
      {showDiagnosis && (
        <div className="animate-in fade-in zoom-in-95 duration-200">
          <PortfolioDiagnosisDashboard
            diagnosis={portfolioDiagnosis}
            hideValues={hideValues}
            onNavigateToRebalance={() => handleTabChange('analise')}
            onOpenAssetRaioX={(ticker) => invData.handleOpenRaioXModal(ticker)}
          />
        </div>
      )}

      {/* MAIN NAVIGATION TABS */}
      <div className="flex p-1.5 bg-muted/40 rounded-2xl border border-border/50 w-full overflow-x-auto scrollbar-none gap-1">
        <button
          onClick={() => handleTabChange('carteira')}
          className={`flex-1 min-w-[120px] px-4 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'carteira'
              ? 'bg-card text-foreground shadow-xs border border-border/60'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Briefcase className="w-4 h-4 text-primary" />
          <span>Minha Carteira</span>
          <span className="text-[10px] font-black px-1.5 py-0.2 rounded-full bg-muted">
            {invData.positions.length}
          </span>
        </button>

        <button
          onClick={() => handleTabChange('proventos')}
          className={`flex-1 min-w-[120px] px-4 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'proventos'
              ? 'bg-card text-foreground shadow-xs border border-border/60'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <DollarSign className="w-4 h-4 text-emerald-500" />
          <span>Proventos & Dividendos</span>
          <span className="text-[10px] font-black px-1.5 py-0.2 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            {dividends.length}
          </span>
        </button>

        <button
          onClick={() => handleTabChange('historico')}
          className={`flex-1 min-w-[120px] px-4 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'historico'
              ? 'bg-card text-foreground shadow-xs border border-border/60'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <History className="w-4 h-4 text-sky-500" />
          <span>Movimentações</span>
          <span className="text-[10px] font-black px-1.5 py-0.2 rounded-full bg-muted">
            {investmentTransactions.length}
          </span>
        </button>

        <button
          onClick={() => handleTabChange('analise')}
          className={`flex-1 min-w-[120px] px-4 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'analise'
              ? 'bg-card text-foreground shadow-xs border border-border/60'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <BarChart3 className="w-4 h-4 text-amber-500" />
          <span>Valuation & Preço Teto</span>
        </button>
      </div>

      {/* ACTIVE TAB VIEW */}
      {activeTab === 'carteira' && (
        <InvestmentPortfolioTab
          carteiraSubTab={invData.carteiraSubTab}
          setCarteiraSubTab={invData.setCarteiraSubTab}
          totalInvested={invData.totalInvested}
          currentPortfolioValue={invData.currentPortfolioValue}
          totalCapitalGain={invData.totalCapitalGain}
          capitalGainPercent={invData.capitalGainPercent}
          overallYieldOnCost={invData.overallYieldOnCost}
          totalReturnWithDividends={invData.totalReturnWithDividends}
          totalReturnPercent={invData.totalReturnPercent}
          portfolioProjections={invData.portfolioProjections}
          performanceMetrics={invData.performanceMetrics}
          allocationBreakdown={invData.allocationBreakdown}
          portfolioSearch={invData.portfolioSearch}
          setPortfolioSearch={invData.setPortfolioSearch}
          portfolioTypeFilter={invData.portfolioTypeFilter}
          setPortfolioTypeFilter={invData.setPortfolioTypeFilter}
          portfolioSort={invData.portfolioSort}
          setPortfolioSort={invData.setPortfolioSort}
          portfolioViewMode={invData.portfolioViewMode}
          setPortfolioViewMode={invData.setPortfolioViewMode}
          filteredPositions={invData.filteredPositions}
          positions={invData.positions}
          tirMode={invData.tirMode}
          setTirMode={invData.setTirMode}
          showTooltipInfo={invData.showTooltipInfo}
          setShowTooltipInfo={invData.setShowTooltipInfo}
          dividendAnalysisMode={dividendAnalysisMode}
          setDividendAnalysisMode={setDividendAnalysisMode}
          divTotals={invData.divTotals}
          hideValues={hideValues}
          formatCurrency={formatCurrency}
          formatPercent={formatPercent}
          handleOpenRaioXModal={invData.handleOpenRaioXModal}
          openAddModal={invData.openAddModal}
          investmentTransactions={investmentTransactions}
          dividends={dividends}
          quotes={quotes}
          reserves={reserves}
          settings={settings}
          analyticsTicker={invData.analyticsTicker}
        />
      )}

      {activeTab === 'proventos' && (
        <InvestmentDividendsTab
          dividends={dividends}
          filteredDividends={invData.filteredDividends}
          totalInvested={invData.totalInvested}
          formatCurrency={formatCurrency}
          openAddDivModal={invData.openAddDivModal}
          openEditDivModal={invData.openEditDivModal}
          handleOpenDeleteDiv={invData.handleOpenDeleteDiv}
          handleSettleDividend={invData.handleSettleDividend}
          dividendAnalysisMode={dividendAnalysisMode}
          setDividendAnalysisMode={setDividendAnalysisMode}
          divSearch={invData.divSearch}
          setDivSearch={invData.setDivSearch}
          divTypeFilter={invData.divTypeFilter}
          setDivTypeFilter={invData.setDivTypeFilter}
          divStatusFilter={invData.divStatusFilter}
          setDivStatusFilter={invData.setDivStatusFilter}
          divOriginFilter={invData.divOriginFilter}
          setDivOriginFilter={invData.setDivOriginFilter}
        />
      )}

      {activeTab === 'historico' && (
        <InvestmentHistoryTab
          filteredTransactions={invData.filteredTransactions}
          reserveTransactions={reserveTransactions}
          formatCurrency={formatCurrency}
          txSearch={invData.txSearch}
          setTxSearch={invData.setTxSearch}
          txOpFilter={invData.txOpFilter}
          setTxOpFilter={invData.setTxOpFilter}
          openEditModal={invData.openEditModal}
          handleOpenDelete={invData.handleOpenDelete}
          handleSettleSaleD2={invData.handleSettleSaleD2}
        />
      )}

      {activeTab === 'analise' && (
        <InvestmentAnalytics
          investmentTransactions={investmentTransactions}
          dividends={dividends}
          quotes={quotes}
          reserves={reserves}
          settings={settings}
          hideValues={hideValues}
          initialSubTab="preco_teto"
          activeSubTab="preco_teto"
          initialTicker={invData.analyticsTicker}
          includeProvisioned={dividendAnalysisMode === 'include_provisioned'}
          onIncludeProvisionedChange={(incl) =>
            setDividendAnalysisMode(incl ? 'include_provisioned' : 'received_only')
          }
        />
      )}

      {/* MOBILE FLOATING ACTION BAR */}
      <div className="fixed bottom-[calc(3.75rem+env(safe-area-inset-bottom,0px)*0.45)] left-1/2 -translate-x-1/2 z-40 sm:hidden bg-card/95 backdrop-blur-lg border border-border/60 p-2 rounded-2xl shadow-xl flex items-center gap-2">
        <button
          onClick={() => invData.openAddModal()}
          className="px-3.5 py-2 text-xs font-bold rounded-xl bg-primary text-primary-foreground flex items-center gap-1.5 shadow-sm"
        >
          <PlusCircle className="w-4 h-4" />
          Aporte
        </button>
        <button
          onClick={() => invData.openAddDivModal()}
          className="px-3.5 py-2 text-xs font-bold rounded-xl bg-emerald-500 text-white flex items-center gap-1.5 shadow-sm"
        >
          <DollarSign className="w-4 h-4" />
          Provento
        </button>
      </div>

      {/* ALL MODALS ORCHESTRATOR */}
      <InvestmentModals
        isModalOpen={invData.isModalOpen}
        setIsModalOpen={invData.setIsModalOpen}
        editItem={invData.editItem}
        operation={invData.operation}
        setOperation={invData.setOperation}
        type={invData.type}
        setType={invData.setType}
        ticker={invData.ticker}
        setTicker={invData.setTicker}
        formCnpj={invData.formCnpj}
        setFormCnpj={invData.setFormCnpj}
        price={invData.price}
        setPrice={invData.setPrice}
        quantity={invData.quantity}
        setQuantity={invData.setQuantity}
        costs={invData.costs}
        setCosts={invData.setCosts}
        reserveId={invData.reserveId}
        setReserveId={invData.setReserveId}
        date={invData.date}
        setDate={invData.setDate}
        isSaving={invData.isSaving}
        isLoadingQuote={invData.isLoadingQuote}
        handleSave={invData.handleSave}
        handleFetchQuoteForTicker={invData.handleFetchQuoteForTicker}
        isDivModalOpen={invData.isDivModalOpen}
        setIsDivModalOpen={invData.setIsDivModalOpen}
        editDiv={invData.editDiv}
        divTicker={invData.divTicker}
        setDivTicker={invData.setDivTicker}
        divAmount={invData.divAmount}
        setDivAmount={invData.setDivAmount}
        divGrossAmount={invData.divGrossAmount}
        setDivGrossAmount={invData.setDivGrossAmount}
        divType={invData.divType}
        setDivType={invData.setDivType}
        divDataCom={invData.divDataCom}
        setDivDataCom={invData.setDivDataCom}
        divDataEx={invData.divDataEx}
        setDivDataEx={invData.setDivDataEx}
        handleSaveDiv={invData.handleSaveDiv}
        divAutoFillNotice={invData.divAutoFillNotice}
        isDeleteModalOpen={invData.isDeleteModalOpen}
        setIsDeleteModalOpen={invData.setIsDeleteModalOpen}
        txToDelete={invData.txToDelete}
        deleteAllForTicker={invData.deleteAllForTicker}
        setDeleteAllForTicker={invData.setDeleteAllForTicker}
        handleConfirmDelete={invData.handleConfirmDelete}
        isDivDeleteModalOpen={invData.isDivDeleteModalOpen}
        setIsDivDeleteModalOpen={invData.setIsDivDeleteModalOpen}
        divToDelete={invData.divToDelete}
        isDeletingDiv={invData.isDeletingDiv}
        handleConfirmDeleteDiv={invData.handleConfirmDeleteDiv}
        selectedAssetDetail={invData.selectedAssetDetail}
        setSelectedAssetDetail={invData.setSelectedAssetDetail}
        raioXInitialTab={invData.raioXInitialTab}
        isReportModalOpen={invData.isReportModalOpen}
        setIsReportModalOpen={invData.setIsReportModalOpen}
        isQuoteProviderModalOpen={invData.isQuoteProviderModalOpen}
        setIsQuoteProviderModalOpen={invData.setIsQuoteProviderModalOpen}
        editingAssetTicker={invData.editingAssetTicker}
        setEditingAssetTicker={invData.setEditingAssetTicker}
        rfSubtype={invData.rfSubtype}
        setRfSubtype={invData.setRfSubtype}
        rfIndexer={invData.rfIndexer}
        setRfIndexer={invData.setRfIndexer}
        rfIssuer={invData.rfIssuer}
        setRfIssuer={invData.setRfIssuer}
        selectedTesouroBond={invData.selectedTesouroBond}
        setSelectedTesouroBond={invData.setSelectedTesouroBond}
        positions={invData.positions}
        allPositions={invData.allPositions}
        investmentTransactions={investmentTransactions}
        dividends={dividends}
        reserves={reserves}
        settings={settings}
        quotes={quotes}
        dividendAnalysisMode={dividendAnalysisMode}
        formatCurrency={formatCurrency}
        formatPercent={formatPercent}
        openAddModal={invData.openAddModal}
        openAddDivModal={invData.openAddDivModal}
        openEditModal={invData.openEditModal}
        handleOpenDelete={invData.handleOpenDelete}
      />
    </div>
  );
}

export default Investments;
