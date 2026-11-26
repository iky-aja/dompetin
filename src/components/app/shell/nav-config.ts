import {
  LayoutDashboard,
  ArrowLeftRight,
  History,
  ChartColumn,
  Wallet,
  Target,
  PiggyBank,
  CalendarDays,
  Repeat,
  Lightbulb,
  Shapes,
  Bell,
  Settings,
  type LucideIcon,
} from "lucide-react";
import type { ViewKey } from "@/lib/types";

// ============================================================
// Konfigurasi menu navigasi global
// ============================================================

export interface NavItem {
  key: ViewKey;
  label: string;
  icon: LucideIcon;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Utama",
    items: [
      { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { key: "transactions", label: "Transaksi", icon: ArrowLeftRight },
      { key: "history", label: "Riwayat", icon: History },
      { key: "statistics", label: "Statistik", icon: ChartColumn },
    ],
  },
  {
    title: "Kelola",
    items: [
      { key: "wallets", label: "Dompet", icon: Wallet },
      { key: "budget", label: "Anggaran", icon: Target },
      { key: "savings", label: "Target Tabungan", icon: PiggyBank },
      { key: "categories", label: "Kategori", icon: Shapes },
    ],
  },
  {
    title: "Analisis",
    items: [
      { key: "calendar", label: "Kalender", icon: CalendarDays },
      { key: "recurring", label: "Transaksi Berulang", icon: Repeat },
      { key: "insights", label: "Insight Keuangan", icon: Lightbulb },
    ],
  },
  {
    title: "Lainnya",
    items: [
      { key: "notifications", label: "Notifikasi", icon: Bell },
      { key: "settings", label: "Pengaturan", icon: Settings },
    ],
  },
];

export const NAV_TITLE: Record<ViewKey, string> = {
  dashboard: "Dashboard",
  transactions: "Transaksi",
  history: "Riwayat Transaksi",
  statistics: "Statistik & Analisis",
  wallets: "Dompet",
  budget: "Anggaran",
  savings: "Target Tabungan",
  calendar: "Kalender Keuangan",
  recurring: "Transaksi Berulang",
  insights: "Insight Keuangan",
  categories: "Kategori",
  notifications: "Notifikasi",
  settings: "Pengaturan",
};
