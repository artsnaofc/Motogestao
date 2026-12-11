export type TransactionType = 'income' | 'expense';

export type GlobalPeriod =
  | 'today'
  | 'yesterday'
  | 'week'
  | 'month'
  | 'last_month'
  | 'year'
  | 'all'
  | 'custom'
  | string;

export interface CustomDateRange {
  start: string;
  end: string;
}

export type PaymentStatus = 'paid' | 'pending';

export type RecurrenceFrequency =
  | 'daily'
  | 'weekly'
  | 'biweekly'
  | 'monthly'
  | 'bimonthly'
  | 'quarterly'
  | 'semiannual'
  | 'yearly';

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  date: string; // ISO format YYYY-MM-DD
  time?: string | null; // Format HH:mm
  category: string;
  description?: string;
  start_km?: number | null;
  end_km?: number | null;
  deliveries?: number | null;
  out_of_neighborhood?: number | null;
  is_reserve_use?: boolean;
  ignore_in_charts?: boolean;
  notes?: string;
  dividend_id?: string;
  isInvestmentTx?: boolean;
  isReserveAporte?: boolean;
  isDividendTx?: boolean;

  // Status de Pagamento e Vencimento
  payment_status?: PaymentStatus;
  payment_date?: string | null;
  due_date?: string | null;

  // Sistema de Recorrência e Parcelamento
  is_recurring?: boolean;
  recurrence_frequency?: RecurrenceFrequency;
  recurrence_installments?: number | null;
  recurrence_group_id?: string | null;
  installment_number?: number | null;
  installment_total?: number | null;
  installment_index?: number | null;
  total_installments?: number | null;

  // Vínculo com Cartão de Crédito
  card_id?: string | null;
  card_name?: string | null;
  card_installments?: number | null;
  card_installment_index?: number | null;

  // Vínculo com Garagem / Veículo
  vehicle_id?: string;
  fuel_liters?: number | null;
  fuel_price_per_liter?: number | null;
  fuel_station?: string;
  refuel_km?: number | null;

  created_at?: string;
}

export interface UserSettings {
  user_id: string;
  full_name?: string;
  is_admin?: boolean;
  active_vehicle_id?: string;
  pizzaria_base_deliveries: number;
  pizzaria_base_rate: number;
  pizzaria_daily_rate_above_base: number;
  pizzaria_delivery_rate: number;
  pizzaria_out_of_neighborhood_rate: number;
  expense_categories?: string[];
  operational_expense_categories?: string[];
  personal_expense_categories?: string[];
  income_categories?: string[];
  vehicle_categories?: string[];
  vehicle_km_per_liter?: number;
  fuel_price?: number;
  initial_balance?: number;
  categories_with_km?: string[];
  category_icons?: Record<string, string>;
  default_investment_reserve_id?: string;
  cached_quotes?: Record<string, number>;
  quote_provider?: 'auto' | 'brapi' | 'yahoo' | 'hgbrasil' | 'mfinance';
  brapi_token?: string;
  asset_cnpjs?: Record<string, string>;
  rebalance_targets?: Record<string, number>;
  weekly_goal?: number;
  weekly_net_goal?: number;
  default_driver_labor?: number;
  biometrics_enabled?: boolean;
  biometrics_auto_lock_minutes?: number;
  biometrics_device_info?: any;
  monthly_patrimony_snapshots?: Record<string, MonthlyPatrimonySnapshot>;
}

export interface MonthlyPatrimonySnapshot {
  monthKey: string; // 'YYYY-MM'
  Investimentos: number;
  Reservas: number;
  Caixa: number;
  PatrimonioTotal: number;
  tickerPrices?: Record<string, number>;
  updatedAt: string;
}

export interface DashboardSummary {
  totalIncome: number;
  totalExpense: number;
  netProfit: number;
  incomeTrend: number;   // percentage vs last month
  expenseTrend: number;  // percentage vs last month
  profitTrend: number;   // percentage vs last month
}

export interface Reserve {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  color: string;
  icon: string;
  saldo_inicial: number;
  saldo_atual?: number;
  meta_objetivo?: number | null;
  target_date?: string | null;
  status: 'active' | 'inactive';
  regra_tipo?: 'km' | 'bruto' | 'liquido' | 'fixo' | 'personalizado' | null;
  regra_valor?: number;
  regra_categorias?: string[];
  regra_base?: 'bruto' | 'liquido' | 'lucro';
  regra_ativa?: boolean;
  require_category_on_use?: boolean;
  default_use_category?: string;
  rule_history?: any[];
  is_paused?: boolean;
  regra_inicio_validade?: string;
  regra_inicio_hora?: string | null;
  boost_ativo?: boolean;
  boost_tipo?: 'increment' | 'multiplier' | null;
  boost_valor?: number | null;
  reset_suggestion_on_withdraw?: boolean;
  weekly_goal_mode?: 'dynamic' | 'rule_week' | 'fixed' | 'off' | null;
  weekly_goal_amount?: number | null;
  weekly_goal_include_manual?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type ReserveTransactionType = 'aporte' | 'utilizacao' | 'rendimento';

export interface ReserveTransaction {
  id: string;
  user_id: string;
  reserve_id: string;
  type: ReserveTransactionType;
  amount: number;
  date: string; // YYYY-MM-DD
  time?: string | null; // Format HH:mm
  category?: string; // used in 'utilizacao'
  description?: string;
  linked_investment_id?: string;
  transaction_id?: string;
  source?: 'manual' | 'mass_contribution' | 'automation' | 'investment' | 'dividends';
  batch_id?: string;
  boost_extra?: number;

  // Status de Pagamento e Vencimento
  payment_status?: PaymentStatus;
  payment_date?: string | null;
  due_date?: string | null;

  // Sistema de Recorrência e Parcelamento
  is_recurring?: boolean;
  recurrence_frequency?: RecurrenceFrequency;
  recurrence_installments?: number | null;
  recurrence_group_id?: string | null;
  installment_number?: number | null;
  installment_total?: number | null;
  installment_index?: number | null;
  total_installments?: number | null;

  // Vínculo com Garagem / Veículo
  vehicle_id?: string;
  ignore_in_charts?: boolean;

  created_at?: string;
}

export type InvestmentType =
  | 'Ação'
  | 'FII'
  | 'ETF'
  | 'BDR'
  | 'Tesouro Direto'
  | 'Renda Fixa'
  | 'Cripto'
  | 'Outros'
  | string;

export interface InvestmentTransaction {
  id: string;
  user_id: string;
  operation: 'buy' | 'sell';
  type: InvestmentType;
  ticker: string;
  cnpj?: string;
  amount: number;
  price: number;
  quantity: number;
  costs?: number;
  reserve_id?: string;
  transaction_id?: string;
  date: string;
  time?: string | null;
  description?: string;
  asset_type?: string;
  created_at?: string;
}

export type DividendType = 'Dividendo' | 'JCP' | 'Rendimento' | 'Amortizacao' | 'Outros';
export type DividendStatus = 'received' | 'provisioned' | 'cancelled';
export type DividendAnalysisMode = 'received_only' | 'include_provisioned';
export type CorporateEventProvider = 'cvm_ipe' | 'fnet_b3' | 'b3_market' | 'brapi' | 'manual';
export type EventValidationStatus = 'valid' | 'pending_review' | 'cancelled';

export interface Dividend {
  id: string;
  user_id: string;
  ticker: string;
  amount: number;
  unit_amount?: number;
  type: DividendType;
  status: DividendStatus;
  date: string; // Payment date
  data_com?: string;
  data_ex?: string;
  description?: string;
  transaction_id?: string;
  created_at?: string;

  // Corporate Event & Auto-Import Provenance Metadata
  source_provider?: CorporateEventProvider;
  source_event_id?: string; // Deterministic hash or event unique key
  source_document_id?: string; // e.g. CVM Protocol / FNET ID
  source_document_version?: number; // e.g. 1, 2, 3 (retificação)
  source_url?: string;
  source_published_at?: string;
  source_updated_at?: string;
  last_synced_at?: string;
  eligible_quantity?: number; // Quantity on data_com
  validation_status?: EventValidationStatus;
  notes?: string;
}

export interface CorporateEvent {
  eventId: string; // Deterministic identifier
  provider: CorporateEventProvider;
  ticker: string;
  companyName?: string;
  companyCnpj?: string;
  isin?: string;
  type: DividendType;
  unitAmount: number;
  dateCom: string; // YYYY-MM-DD
  dateEx?: string; // YYYY-MM-DD
  paymentDate: string; // YYYY-MM-DD
  announcementDate?: string; // YYYY-MM-DD
  documentId?: string;
  documentVersion?: number;
  documentUrl?: string;
  referenceMonthYear?: string;
  status: 'active' | 'revised' | 'cancelled';
  validationStatus: EventValidationStatus;
  notes?: string;
  rawPayload?: any;
}

export interface DividendSyncResult {
  provider: CorporateEventProvider | string;
  discovered: number;
  imported: number;
  updated: number;
  ignored: number;
  errors: number;
  durationMs: number;
  timestamp: string;
  details: {
    ticker: string;
    type: string;
    unitAmount: number;
    paymentDate: string;
    status: string;
    reason?: string;
  }[];
}

export interface DividendSyncStatus {
  lastSyncAt: string | null;
  isRunning: boolean;
  activeProvider: string;
  lastResult?: DividendSyncResult;
  history: DividendSyncResult[];
}

export interface ValuationTarget {
  id?: string;
  user_id?: string;
  ticker: string;
  asset_type?: InvestmentType;
  cnpj?: string;
  calc_current_price?: number;
  targetPrice?: number;
  notes?: string;
  bazin_dpa?: number;
  bazin_target_yield?: number;
  bazin_ceiling?: number;
  graham_lpa?: number;
  graham_vpa?: number;
  graham_ceiling?: number;
  gordon_d1?: number;
  gordon_k?: number;
  gordon_g?: number;
  gordon_required_return?: number;
  gordon_growth_rate?: number;
  gordon_ceiling?: number;
  pl_target?: number;
  pvp_target?: number;
  pvp_ceiling?: number;
  current_price?: number;
  updated_at?: string;
}

export interface Vehicle {
  id: string;
  user_id: string;
  nickname?: string | null; // Apelido do veículo para identificação rápida (ex: Titan Vermelha)
  brand: string;
  model: string;
  version?: string;
  year_manufacture?: number;
  year_model: number;
  color?: string;
  plate?: string;
  renavam?: string;
  chassis?: string;
  acquisition_date?: string;
  acquisition_value?: number;
  acquisition_type?: string;
  notes?: string;
  initial_km?: number;
  current_km: number;
  avg_km_per_liter?: number;
  fuel_type?: string;
  is_active?: boolean;
  // Freight / Cargo & Pricing Configurations
  default_load_capacity_kg?: number;
  base_fee?: number;
  price_per_km?: number;
  extra_stop_fee?: number;
  photo_url?: string;
  fipe_code?: string;
  fipe_value?: number;
  fipe_updated_at?: string;
  fipe_ref_month?: string;
  created_at?: string;
  updated_at?: string;
}

export interface VehicleFipeHistory {
  id: string;
  user_id: string;
  vehicle_id: string;
  fipe_code: string;
  fipe_value: number;
  ref_month: string;
  fetched_at: string;
  created_at?: string;
}

export interface VehicleOdometerLog {
  id: string;
  user_id: string;
  vehicle_id: string;
  date: string;
  km: number;
  notes?: string;
  source?: 'manual' | 'abastecimento' | 'manutencao' | 'frete';
  created_at?: string;
}

export type MaintenanceType =
  | 'Óleo'
  | 'Filtro de Óleo'
  | 'Filtro de Ar'
  | 'Pneus'
  | 'Relação'
  | 'Freios / Pastilhas'
  | 'Vela'
  | 'Bateria'
  | 'Suspensão'
  | 'Motor'
  | 'Elétrica'
  | 'Revisão Geral'
  | 'Outros';

export interface VehicleMaintenanceRecord {
  id: string;
  user_id: string;
  vehicle_id: string;
  type: MaintenanceType | string;
  description?: string;
  last_service_date?: string;
  last_service_km?: number;
  cost?: number;
  workshop?: string;
  next_due_date?: string;
  next_due_km?: number;
  status?: 'ok' | 'warning' | 'overdue' | 'completed';
  notes?: string;
  created_at?: string;
}

