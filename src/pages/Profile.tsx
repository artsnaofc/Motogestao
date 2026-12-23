import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserSettings } from '../types';
import { useProfileSettings } from '../hooks/useProfileSettings';
import { ProfileHeroHeader } from '../components/profile/ProfileHeroHeader';
import { ProfileOverviewTab } from '../components/profile/ProfileOverviewTab';
import { ProfileSecurityTab } from '../components/profile/ProfileSecurityTab';
import { ProfileAccountTab } from '../components/profile/ProfileAccountTab';
import { ProfileCategoriesTab } from '../components/profile/ProfileCategoriesTab';
import { ProfileVehicleTab } from '../components/profile/ProfileVehicleTab';
import { ProfilePizzariaTab } from '../components/profile/ProfilePizzariaTab';
import { ProfileFinancialTab } from '../components/profile/ProfileFinancialTab';
import { ProfileModals } from '../components/profile/ProfileModals';
import { Button } from '@/components/ui/button';
import { RotateCcw, Save, Loader2 } from 'lucide-react';

interface ProfileProps {
  userSettings?: UserSettings | null;
  refreshData?: (force?: boolean) => Promise<any>;
  dataLoading?: boolean;
  transactions?: any[];
  reserves?: any[];
  vehicles?: any[];
  setActiveVehicle?: (id: string) => Promise<void>;
}

export function Profile({
  userSettings = null,
  refreshData = async () => {},
  dataLoading = false,
  transactions = [],
  reserves = [],
  vehicles = [],
  setActiveVehicle,
}: ProfileProps) {
  const navigate = useNavigate();

  const profile = useProfileSettings({
    globalSettings: userSettings,
    refreshData,
    dataLoading,
    transactions,
    setActiveVehicle,
  });

  const activeVehicle = useMemo(() => {
    return (
      vehicles?.find((v) => v.id === profile.settings.active_vehicle_id) ||
      vehicles?.find((v) => v.is_active) ||
      vehicles?.[0] ||
      null
    );
  }, [vehicles, profile.settings.active_vehicle_id]);

  const activeConsumption = activeVehicle?.avg_km_per_liter || profile.settings.vehicle_km_per_liter || 30;
  const costPer100Km = (100 / (activeConsumption || 30)) * Number(profile.settings.fuel_price || 0);

  const pizzariaSimulatedDeliveries = 15;
  const pizzariaExtraCount = Math.max(
    0,
    pizzariaSimulatedDeliveries - (profile.settings.pizzaria_base_deliveries || 8)
  );
  const pizzariaTotalSimulated =
    pizzariaExtraCount > 0
      ? Number(profile.settings.pizzaria_daily_rate_above_base || 50) +
        pizzariaExtraCount * Number(profile.settings.pizzaria_delivery_rate || 5)
      : Number(profile.settings.pizzaria_base_rate || 90);

  const navigationTabs = [
    { id: 'all', label: 'Visão Geral' },
    { id: 'security', label: 'Segurança & Biometria' },
    { id: 'account', label: 'Conta & Acesso' },
    { id: 'categories', label: 'Categorias & Ícones' },
    { id: 'vehicle', label: 'Veículo & Odômetro' },
    { id: 'pizzaria', label: 'Pizzaria & Diárias' },
    { id: 'financial', label: 'Banca & B3' },
  ] as const;

  const totalCategoriesCount =
    profile.incomeCategories.length +
    profile.operationalCategories.length +
    profile.personalCategories.length;

  const userInitials = useMemo(() => {
    const raw = (profile.settings.full_name || profile.email || 'M').trim();
    const parts = raw.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return raw.slice(0, 2).toUpperCase();
  }, [profile.settings.full_name, profile.email]);

  if (profile.loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
          Carregando Preferências...
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-20 md:pb-24 px-3 sm:px-6">
      {/* HERO HEADER */}
      <ProfileHeroHeader
        settings={profile.settings}
        email={profile.email}
        userInitials={userInitials}
        totalCategoriesCount={totalCategoriesCount}
        reservesCount={reserves.length}
        activeConsumption={activeConsumption}
        handleSignOut={profile.handleSignOut}
      />

      {/* QUICK HORIZONTAL NAVIGATION PILLS */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none -mx-3 px-3 sm:mx-0 sm:px-0">
        {navigationTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => profile.setActiveTab(tab.id as any)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              profile.activeTab === tab.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-card text-muted-foreground hover:bg-muted border border-border/60'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ACTIVE TAB CONTENT */}
      <div className="space-y-6">
        {profile.activeTab === 'all' && (
          <ProfileOverviewTab
            setActiveTab={profile.setActiveTab}
            bioLabel={profile.bioLabel}
            bioConfigured={profile.bioConfigured}
            bioSupported={profile.bioSupported}
            settings={profile.settings}
            email={profile.email}
            incomeCategories={profile.incomeCategories}
            operationalCategories={profile.operationalCategories}
            personalCategories={profile.personalCategories}
            activeConsumption={activeConsumption}
            costPer100Km={costPer100Km}
          />
        )}

        {profile.activeTab === 'security' && (
          <ProfileSecurityTab
            bioSupported={profile.bioSupported}
            bioConfigured={profile.bioConfigured}
            bioSettings={profile.bioSettings}
            bioLabel={profile.bioLabel}
            enrollingBio={profile.enrollingBio}
            testingBio={profile.testingBio}
            globalSettings={userSettings}
            handleToggleBiometrics={profile.handleToggleBiometrics}
            handleUpdateAutoLock={profile.handleUpdateAutoLock}
            handleTestBiometrics={profile.handleTestBiometrics}
          />
        )}

        {profile.activeTab === 'account' && (
          <ProfileAccountTab
            settings={profile.settings}
            handleChange={profile.handleChange}
            email={profile.email}
            setEmail={profile.setEmail}
            newPassword={profile.newPassword}
            setNewPassword={profile.setNewPassword}
            showPassword={profile.showPassword}
            setShowPassword={profile.setShowPassword}
            savingAuth={profile.savingAuth}
            handleUpdateAuth={profile.handleUpdateAuth}
          />
        )}

        {profile.activeTab === 'categories' && (
          <ProfileCategoriesTab
            incomeCategories={profile.incomeCategories}
            operationalCategories={profile.operationalCategories}
            personalCategories={profile.personalCategories}
            categoriesWithKm={profile.categoriesWithKm}
            categoryIcons={profile.categoryIcons}
            newIncomeCat={profile.newIncomeCat}
            setNewIncomeCat={profile.setNewIncomeCat}
            newOperationalCat={profile.newOperationalCat}
            setNewOperationalCat={profile.setNewOperationalCat}
            newPersonalCat={profile.newPersonalCat}
            setNewPersonalCat={profile.setNewPersonalCat}
            addCategory={profile.addCategory}
            confirmEditCategory={profile.confirmEditCategory}
            confirmRemoveCategory={profile.confirmRemoveCategory}
            moveCategory={profile.moveCategory}
            toggleCategoryKm={profile.toggleCategoryKm}
            handleUpdateIcon={profile.handleUpdateIcon}
          />
        )}

        {profile.activeTab === 'vehicle' && (
          <ProfileVehicleTab
            settings={profile.settings}
            setSettings={profile.setSettings}
            handleChange={profile.handleChange}
            activeVehicle={activeVehicle}
            activeConsumption={activeConsumption}
            costPer100Km={costPer100Km}
            vehicles={vehicles}
            incomeCategories={profile.incomeCategories}
            operationalCategories={profile.operationalCategories}
            personalCategories={profile.personalCategories}
            vehicleCategories={profile.vehicleCategories}
            toggleVehicleCategory={profile.toggleVehicleCategory}
            handleResetVehicleCategories={profile.handleResetVehicleCategories}
            navigate={navigate}
          />
        )}

        {profile.activeTab === 'pizzaria' && (
          <ProfilePizzariaTab
            settings={profile.settings}
            handleChange={profile.handleChange}
            pizzariaSimulatedDeliveries={pizzariaSimulatedDeliveries}
            pizzariaExtraCount={pizzariaExtraCount}
            pizzariaTotalSimulated={pizzariaTotalSimulated}
          />
        )}

        {profile.activeTab === 'financial' && (
          <ProfileFinancialTab
            settings={profile.settings}
            setSettings={profile.setSettings}
            handleChange={profile.handleChange}
            reserves={reserves}
            handleTestQuotesInProfile={profile.handleTestQuotesInProfile}
            testingProfileQuote={profile.testingProfileQuote}
            profileQuoteTestResult={profile.profileQuoteTestResult}
          />
        )}
      </div>

      {/* GLOBAL STICKY SAVE BAR */}
      {profile.isDirty && (
        <div className="fixed bottom-[calc(3.75rem+env(safe-area-inset-bottom,0px)*0.45)] md:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-2xl bg-slate-950/95 dark:bg-slate-900/95 text-white backdrop-blur-xl border border-indigo-500/30 rounded-2xl p-3 sm:p-3.5 shadow-2xl flex items-center justify-between gap-3 transition-all animate-in slide-in-from-bottom duration-300">
          <div className="flex items-center gap-2.5 pl-2 min-w-0">
            <div className="w-2.5 h-2.5 rounded-full shrink-0 bg-amber-400 animate-pulse ring-4 ring-amber-400/20" />
            <div className="min-w-0">
              <span className="text-xs font-black text-white block truncate">
                Alterações não salvas
              </span>
              <span className="text-[10px] text-slate-400 hidden sm:block truncate">
                Clique em salvar para persistir os novos ajustes
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={profile.handleDiscardChanges}
              disabled={profile.savingSettings}
              className="h-10 px-3.5 rounded-xl font-bold text-xs border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer flex items-center gap-1.5"
              title="Reverter para o estado original"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Descartar</span>
            </Button>

            <Button
              onClick={profile.handleSaveSettings}
              disabled={profile.savingSettings}
              className="h-10 px-5 rounded-xl font-extrabold text-xs uppercase tracking-wider shadow-lg transition-all cursor-pointer flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white ring-2 ring-indigo-400/30"
            >
              {profile.savingSettings ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {profile.savingSettings ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </div>
        </div>
      )}

      {/* CATEGORY MODALS */}
      <ProfileModals
        deleteCategoryConfirm={profile.deleteCategoryConfirm}
        setDeleteCategoryConfirm={profile.setDeleteCategoryConfirm}
        performDeleteCategory={profile.performDeleteCategory}
        editCategoryData={profile.editCategoryData}
        setEditCategoryData={profile.setEditCategoryData}
        performEditCategory={profile.performEditCategory}
        transactions={transactions}
      />

      <div className="text-center text-xs text-muted-foreground pt-4">
        MotoGestão v1.2.0 • Sistema Financeiro de Alta Performance
      </div>
    </div>
  );
}

export default Profile;
