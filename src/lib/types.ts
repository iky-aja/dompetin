// ============================================================
// DOMPETACU — Tipe data inti aplikasi
// ============================================================

export type TxType =
  | "income"
  | "expense"
  | "transfer"
  | "savings_deposit"
  | "savings_withdraw";

export type WalletType = "cash" | "bank" | "ewallet" | "other";

export type CategoryType = "income" | "expense";

export type Frequency = "daily" | "weekly" | "monthly" | "yearly";

export type ViewKey =
  | "dashboard"
  | "transactions"
  | "history"
  | "statistics"
  | "wallets"
  | "budget"
  | "savings"
  | "calendar"
  | "recurring"
  | "insights"
  | "categories"
  | "notifications"
  | "settings";

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  icon: string;
  color: string;
  initialBalance: number;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  isDefault: boolean;
}

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  description: string;
  /** untuk income/expense */
  categoryId?: string;
  walletId: string;
  /** untuk transfer */
  fromWalletId?: string;
  toWalletId?: string;
  /** ISO string */
  date: string;
  note?: string;
  /** data URL foto struk (opsional) */
  attachment?: string;
  /** untuk transaksi tabungan */
  goalId?: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  amount: number;
  period: "monthly";
  createdAt: string;
}

export interface SavingsEntry {
  id: string;
  goalId: string;
  type: "deposit" | "withdraw";
  amount: number;
  date: string;
  walletId?: string;
  note?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  icon: string;
  color: string;
  /** ISO date */
  deadline: string;
  createdAt: string;
  entries: SavingsEntry[];
  /** guard agar notifikasi "tercapai" tidak dobel */
  reachedNotified?: boolean;
}

export interface Recurring {
  id: string;
  type: "income" | "expense";
  amount: number;
  description: string;
  categoryId: string;
  walletId: string;
  frequency: Frequency;
  startDate: string;
  endDate?: string;
  active: boolean;
  /** ISO date terakhir kali diproses simulasi */
  lastProcessed?: string;
  createdAt: string;
}

export type NotificationType = "budget" | "recurring" | "savings" | "account";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  date: string;
  read: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  avatarColor: string;
}

export interface AppSettings {
  currency: "IDR";
  dateFormat: "dd/MM/yyyy" | "dd MMM yyyy" | "dd MMMM yyyy";
  theme: "light" | "dark" | "system";
  showBalance: boolean;
  notifBudget: boolean;
  notifRecurring: boolean;
  notifSavings: boolean;
}

export type PeriodFilter = "this_month" | "3_months" | "this_year" | "all";

export type SortFilter = "newest" | "oldest" | "highest" | "lowest";

export interface AuthUser {
  name: string;
  email: string;
  password: string;
}
