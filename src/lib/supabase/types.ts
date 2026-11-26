// ============================================================
// DOMPETACU — Supabase Database Types
// Tipe TypeScript yang mencerminkan skema database Supabase
// ============================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          name: string;
          avatar_color: string;
          currency: string;
          date_format: string;
          show_balance: boolean;
          notif_budget: boolean;
          notif_recurring: boolean;
          notif_savings: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          avatar_color?: string;
          currency?: string;
          date_format?: string;
          show_balance?: boolean;
          notif_budget?: boolean;
          notif_recurring?: boolean;
          notif_savings?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          avatar_color?: string;
          currency?: string;
          date_format?: string;
          show_balance?: boolean;
          notif_budget?: boolean;
          notif_recurring?: boolean;
          notif_savings?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      wallets: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          type: "cash" | "bank" | "ewallet" | "other";
          icon: string;
          color: string;
          initial_balance: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          type: "cash" | "bank" | "ewallet" | "other";
          icon?: string;
          color?: string;
          initial_balance?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          type?: "cash" | "bank" | "ewallet" | "other";
          icon?: string;
          color?: string;
          initial_balance?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      categories: {
        Row: {
          id: string;
          user_id: string | null;
          name: string;
          type: "income" | "expense";
          icon: string;
          color: string;
          is_default: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          name: string;
          type: "income" | "expense";
          icon?: string;
          color?: string;
          is_default?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          name?: string;
          type?: "income" | "expense";
          icon?: string;
          color?: string;
          is_default?: boolean;
          created_at?: string;
        };
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          wallet_id: string;
          category_id: string | null;
          from_wallet_id: string | null;
          to_wallet_id: string | null;
          goal_id: string | null;
          type: "income" | "expense" | "transfer" | "savings_deposit" | "savings_withdraw";
          amount: number;
          description: string;
          date: string;
          note: string | null;
          attachment_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          wallet_id: string;
          category_id?: string | null;
          from_wallet_id?: string | null;
          to_wallet_id?: string | null;
          goal_id?: string | null;
          type: "income" | "expense" | "transfer" | "savings_deposit" | "savings_withdraw";
          amount: number;
          description: string;
          date?: string;
          note?: string | null;
          attachment_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          wallet_id?: string;
          category_id?: string | null;
          from_wallet_id?: string | null;
          to_wallet_id?: string | null;
          goal_id?: string | null;
          type?: "income" | "expense" | "transfer" | "savings_deposit" | "savings_withdraw";
          amount?: number;
          description?: string;
          date?: string;
          note?: string | null;
          attachment_url?: string | null;
          created_at?: string;
        };
      };
      budgets: {
        Row: {
          id: string;
          user_id: string;
          category_id: string;
          amount: number;
          period: "monthly";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category_id: string;
          amount: number;
          period?: "monthly";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          category_id?: string;
          amount?: number;
          period?: "monthly";
          created_at?: string;
          updated_at?: string;
        };
      };
      savings_goals: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          target_amount: number;
          icon: string;
          color: string;
          deadline: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          target_amount: number;
          icon?: string;
          color?: string;
          deadline: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          target_amount?: number;
          icon?: string;
          color?: string;
          deadline?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      savings_entries: {
        Row: {
          id: string;
          goal_id: string;
          wallet_id: string | null;
          type: "deposit" | "withdraw";
          amount: number;
          date: string;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          goal_id: string;
          wallet_id?: string | null;
          type: "deposit" | "withdraw";
          amount: number;
          date?: string;
          note?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          goal_id?: string;
          wallet_id?: string | null;
          type?: "deposit" | "withdraw";
          amount?: number;
          date?: string;
          note?: string | null;
          created_at?: string;
        };
      };
      recurrings: {
        Row: {
          id: string;
          user_id: string;
          wallet_id: string;
          category_id: string | null;
          type: "income" | "expense";
          amount: number;
          description: string;
          frequency: "daily" | "weekly" | "monthly" | "yearly";
          day_of_month: number | null;
          day_of_week: number | null;
          last_processed: string | null;
          active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          wallet_id: string;
          category_id?: string | null;
          type: "income" | "expense";
          amount: number;
          description: string;
          frequency: "daily" | "weekly" | "monthly" | "yearly";
          day_of_month?: number | null;
          day_of_week?: number | null;
          last_processed?: string | null;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          wallet_id?: string;
          category_id?: string | null;
          type?: "income" | "expense";
          amount?: number;
          description?: string;
          frequency?: "daily" | "weekly" | "monthly" | "yearly";
          day_of_month?: number | null;
          day_of_week?: number | null;
          last_processed?: string | null;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: "budget" | "recurring" | "savings" | "account" | "system";
          title: string;
          message: string;
          read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: "budget" | "recurring" | "savings" | "account" | "system";
          title: string;
          message: string;
          read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: "budget" | "recurring" | "savings" | "account" | "system";
          title?: string;
          message?: string;
          read?: boolean;
          created_at?: string;
        };
      };
    };
  };
}
