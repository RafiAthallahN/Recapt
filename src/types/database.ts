export type TransactionType =
  | 'income'
  | 'outcome'
  | 'saving'
  | 'saving_withdrawal'
  | 'paylater_expense'
  | 'debt_payment';
export type CategoryType = 'income' | 'outcome' | 'saving';
export type RecurringType = CategoryType | 'debt_payment';

export interface PaylaterProvider {
  id: string;
  name: string;
  default_due_day?: number | null;
  created_at: string;
  updated_at: string;
  is_deleted: number; // 0 or 1
}

export interface PaylaterProviderBalance {
  provider_id: string;
  provider_name: string;
  default_due_day?: number | null;
  total_charged: number;
  total_paid: number;
  remaining_debt: number;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  created_at: string;
  updated_at: string;
  is_deleted: number; // 0 or 1
}

export interface CategoryBudget {
  id: string;
  category_id: string;
  effective_month: string; // YYYY-MM
  amount: number | null; // NULL = unset from this month onward
  created_at: string;
  updated_at: string;
  is_deleted: number; // 0 or 1
}

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  description: string;
  amount: number; // Positive integer in Rupiah
  category?: string | null; // Legacy read-only text in v2
  category_id?: string | null;
  category_name?: string | null; // Joined from categories.name
  paylater_provider_id?: string | null;
  paylater_provider_name?: string | null; // Joined from paylater_providers.name
  recurring_template_id?: string | null;
  wishlist_item_id?: string | null;
  created_at: string;
  updated_at: string;
  is_deleted: number; // 0 or 1
}

export interface RecurringTemplate {
  id: string;
  description: string;
  amount: number; // Integer in Rupiah
  type: RecurringType;
  category?: string | null;
  category_id?: string | null;
  category_name?: string | null;
  paylater_provider_id?: string | null;
  paylater_provider_name?: string | null;
  day_of_month: number; // 1-31
  start_date: string; // YYYY-MM-DD
  total_installments?: number | null; // null = indefinite
  installments_paid: number;
  active: number; // 0 or 1
  created_at: string;
  updated_at: string;
  is_deleted: number;
}

export interface WishlistItem {
  id: string;
  name: string;
  price: number; // Integer in Rupiah
  bought: number; // 0 or 1
  created_at: string;
  updated_at: string;
  is_deleted: number;
}

export interface SyncMeta {
  key: string;
  value: string;
  updated_at: string;
}

// Computed Views & Analytics Interfaces
export interface WeeklyTotal {
  week: string; // e.g. 2026-W30
  income: number;
  outcome: number;
  saving: number;
}

export interface MonthlyTotal {
  month: string; // YYYY-MM
  income: number;
  outcome: number;
  saving: number;
  saving_withdrawal: number;
  paylater_expense: number;
  debt_payment: number;
  balance: number;
}

export interface WealthSummary {
  total_cash: number;
  total_asset: number;
  total_debt: number;
}

export interface CategoryBreakdownItem {
  category_id: string | null;
  name: string;
  total: number;
  percentage: number;
}

export interface CategoryBudgetProgress {
  category_id: string;
  category_name: string;
  category_type: CategoryType;
  budget_amount: number | null;
  effective_month: string | null;
  actual_amount: number;
  percentage: number | null;
  delta: number | null;
  is_archived?: boolean;
}

export interface CategoryMonthlySeries {
  category_id: string;
  category_name: string;
  category_type: CategoryType;
  points: { month: string; total: number }[];
}

export interface NetIncome {
  net: number;
}

export interface WishlistLeftover {
  leftover: number;
}
