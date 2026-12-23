import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Loader2,
  Save,
  RotateCcw,
  LayoutGrid,
  User,
  Fingerprint,
  Sliders,
  Bike,
  Pizza,
  Landmark,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useData } from '../contexts/DataContext';
import { useVehicles } from '../contexts/VehiclesContext';
import { useProfileSettings, ProfileTabId } from '../hooks/useProfileSettings';
import { ProfileHeroHeader } from '../components/profile/ProfileHeroHeader';
import { ProfileOverviewTab } from '../components/profile/ProfileOverviewTab';
import { ProfileAccountTab } from '../components/profile/ProfileAccountTab';
import { ProfileSecurityTab } from '../components/profile/ProfileSecurityTab';
import { ProfileCategoriesTab } from '../components/profile/ProfileCategoriesTab';
import { ProfileVehicleTab } from '../components/profile/ProfileVehicleTab';
import { ProfilePizzariaTab } from '../components/profile/ProfilePizzariaTab';
import { ProfileFinancialTab } from '../components/profile/ProfileFinancialTab';
import { ProfileModals } from '../components/profile/ProfileModals';

const NAV_ITEMS: Array<{ id: ProfileTabId; label: string; icon: React.ElementType }> = [
  { id: 'all', label: 'Visão geral', icon: LayoutGrid },
  { id: 'account', label: 'Conta e acesso', icon: User },
  { id: 'security', label: 'Segurança', icon: Fingerprint },
  { id: 'categories', label: 'Categorias', icon: Sliders },
  { id: 'vehicle', label: 'Veículo', icon: Bike },
  { id: 'pizzaria', label: 'Pizzaria', icon: Pizza },
  { id: 'financial', label: 'Banca e cotações', icon: Landmark },
];

export function Profile() {
  const navigate = useNavigate();
  const {
    settings: globalSettings,
    transactions,
    reserves,
    loading: dataLoading,
    refreshData,
  } = useData();
  const { vehicles, activeVehicle: contextActiveVehicle, setActiveVehicle } = useVehicles();

  const profile = useProfileSettings({
    globalSettings,
    refreshData,
    dataLoading,
    transactions: transactions || [],
    setActiveVehicle,
  });

  const userInitials = useMemo(() => {
    const raw = (profile.settings.full_name || profile.email || '').trim();
    if (!raw) return 'MG';
    const base = raw.includes('@') ? raw.split('@')[0] : raw;
    const parts = base.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return base.slice(0, 2).toUpperCase();
  }, [profile.settings.full_name, profile.email]);

  const selectedVehicle = useMemo(() => {
    const id = profile.settings.active_vehicle_id;
    if (id) {
      return vehicles.find((v) => v.id === id) || null;
    }
    return null;
  }, [vehicles, profile.settings.active_vehicle_id]);

  const effectiveVehicleForStats = selectedVehicle || contextActiveVehicle || null;
  const activeConsumption = useMemo(() => {
    const vCons = Number(effectiveVehicleForStats?.avg_km_per_liter) || 0;
    if (vCons > 0) return vCons;
    return Number(profile.settings.vehicle_km_per_liter) || 0;
  }, [effectiveVehicleForStats, profile.settings.vehicle_km_per_liter]);

  const costPer100Km = useMemo(() => {
    const fuel = Number(profile.settings.fuel_price) || 0;
    if (activeConsumption <= 0 || fuel <= 0) return 0;
    return (100 / activeConsumption) * fuel;
  }, [activeConsumption, profile.settings.fuel_price]);

  const defaultReserveName = useMemo(() => {
    const id = profile.settings.default_investment_reserve_id;
    if (!id) return undefined;
    return (reserves || []).find((r: any) => r.id === id)?.name;
  }, [reserves, profile.settings.default_investment_reserve_id]);

  const totalCategoriesCount =
    profile.incomeCategories.length +
    profile.operationalCategories.length +
    profile.personalCategories.length;

  if (profile.loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
        <span className="text-sm font-medium">Carregando seu perfil...</span>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-28 md:pb-24">
      <ProfileHeroHeader
        fullName={profile.settings.full_name}
        email={profile.email}
        userInitials={userInitials}
        categoriesCount={totalCategoriesCount}
        reservesCount={(reserves || []).length}
        activeConsumption={activeConsumption}
        onEditAccount={() => profile.setActiveTab('account')}
        onRequestSignOut={() => profile.setShowSignOutConfirm(true)}
      />

      {/* Mobile horizontal scrollable tab strip */}
      <nav
        aria-label="Seções do perfil"
        className="lg:hidden -mx-1 px-1 overflow-x-auto no-scrollbar border-b border-border/70"
      >
        <div className="flex items-center gap-1 min-w-max pb-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = profile.activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => profile.setActiveTab(item.id)}
                className={`h-9 px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Desktop 2-column settings layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[224px_1fr] gap-5 lg:gap-6 items-start">
        <aside className="hidden lg:block sticky top-5">
          <nav
            aria-label="Navegação de configurações"
            className="rounded-2xl border border-border/80 bg-card p-2 space-y-0.5"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = profile.activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => profile.setActiveTab(item.id)}
                  className={`w-full h-9 px-3 rounded-xl text-xs font-medium flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-primary/10 text-primary font-semibold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0">
          {profile.activeTab === 'all' && (
            <ProfileOverviewTab
              settings={profile.settings}
              email={profile.email}
              bioConfigured={profile.bioConfigured}
              bioLabel={profile.bioLabel}
              incomeCategoriesCount={profile.incomeCategories.length}
              operationalCategoriesCount={profile.operationalCategories.length}
              personalCategoriesCount={profile.personalCategories.length}
              categoriesWithKmCount={profile.categoriesWithKm.length}
              activeVehicle={effectiveVehicleForStats}
              activeConsumption={activeConsumption}
              costPer100Km={costPer100Km}
              defaultReserveName={defaultReserveName}
              isDirty={profile.isDirty}
              onSelectTab={profile.setActiveTab}
              onNavigate={navigate}
            />
          )}

          {profile.activeTab === 'account' && (
            <ProfileAccountTab
              settings={profile.settings}
              handleChange={profile.handleChange}
              email={profile.email}
              originalEmail={profile.originalEmail}
              initialFullName={globalSettings?.full_name || ''}
              setEmail={profile.setEmail}
              newPassword={profile.newPassword}
              setNewPassword={profile.setNewPassword}
              showPassword={profile.showPassword}
              setShowPassword={profile.setShowPassword}
              savingAuth={profile.savingAuth}
              handleUpdateAuth={profile.handleUpdateAuth}
            />
          )}

          {profile.activeTab === 'security' && (
            <ProfileSecurityTab
              bioLabel={profile.bioLabel}
              bioSupported={profile.bioSupported}
              bioConfigured={profile.bioConfigured}
              bioSettings={profile.bioSettings}
              enrollingBio={profile.enrollingBio}
              testingBio={profile.testingBio}
              globalSettings={globalSettings}
              handleToggleBiometrics={profile.handleToggleBiometrics}
              handleUpdateAutoLock={profile.handleUpdateAutoLock}
              handleTestBiometrics={profile.handleTestBiometrics}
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
              moveCategory={profile.moveCategory}
              confirmEditCategory={profile.confirmEditCategory}
              confirmRemoveCategory={profile.confirmRemoveCategory}
              handleUpdateIcon={profile.handleUpdateIcon}
              toggleCategoryKm={profile.toggleCategoryKm}
            />
          )}

          {profile.activeTab === 'vehicle' && (
            <ProfileVehicleTab
              settings={profile.settings}
              setSettings={profile.setSettings}
              handleChange={profile.handleChange}
              activeVehicle={selectedVehicle}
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
            />
          )}

          {profile.activeTab === 'financial' && (
            <ProfileFinancialTab
              settings={profile.settings}
              setSettings={profile.setSettings}
              handleChange={profile.handleChange}
              reserves={reserves || []}
              handleTestQuotesInProfile={profile.handleTestQuotesInProfile}
              testingProfileQuote={profile.testingProfileQuote}
              profileQuoteTestResult={profile.profileQuoteTestResult}
            />
          )}
        </main>
      </div>

      {/* Compact sticky save bar */}
      {profile.isDirty && (
        <div className="fixed left-4 right-4 bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px)*0.45)] md:bottom-5 z-40 flex justify-center pointer-events-none">
          <div className="pointer-events-auto w-full max-w-xl rounded-2xl border border-border bg-card/95 backdrop-blur-md shadow-lg px-4 py-2.5 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-foreground truncate">
              Alterações não salvas
            </span>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={profile.handleDiscardChanges}
                disabled={profile.savingSettings}
                className="h-8 px-3 rounded-xl text-xs font-medium cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                Descartar
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={profile.handleSaveSettings}
                disabled={profile.savingSettings}
                className="h-8 px-4 rounded-xl text-xs font-semibold cursor-pointer"
              >
                {profile.savingSettings ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5 mr-1.5" />
                    Salvar alterações
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ProfileModals
        deleteCategoryConfirm={profile.deleteCategoryConfirm}
        setDeleteCategoryConfirm={profile.setDeleteCategoryConfirm}
        performDeleteCategory={profile.performDeleteCategory}
        editCategoryData={profile.editCategoryData}
        setEditCategoryData={profile.setEditCategoryData}
        performEditCategory={profile.performEditCategory}
        savingCategoryAction={profile.savingCategoryAction}
        transactions={transactions || []}
        showSignOutConfirm={profile.showSignOutConfirm}
        setShowSignOutConfirm={profile.setShowSignOutConfirm}
        handleSignOut={profile.handleSignOut}
        signingOut={profile.signingOut}
      />
    </div>
  );
}

export default Profile;
