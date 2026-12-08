export interface NormalizedPlannedItem {
  id: string;
  kind: 'expense' | 'income';
  dateStr: string;
  timeStr?: string | null;
  monthKey: string;
  amount: number;
  category: string;
  description: string;
  paymentStatus: 'paid' | 'pending';
  isCard: boolean;
  cardId: string | null;
  isReserveTx: boolean;
  recurrenceGroupId?: string | null;
  installmentNumber?: number | null;
  installmentTotal?: number | null;
  rawTx: any;
  isProjectedRecurring?: boolean;
  projectedFromItem?: NormalizedPlannedItem;
}

export type MainViewMode = 'calendar' | 'week' | 'list' | 'installments';
export type RightPanelTab = 'day' | 'pending' | 'categories';
export type KindFilter = 'all' | 'cards' | 'bills' | 'incomes';
export type StatusFilter = 'all' | 'pending' | 'overdue' | 'paid' | 'next7';
export type PendingScopeFilter = 'all' | 'overdue' | 'current_month' | 'future';
export type CardInvoiceTarget = 'auto' | 'viewed_month' | 'next_month';
