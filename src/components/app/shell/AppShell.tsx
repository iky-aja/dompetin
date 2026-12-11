"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import { Sidebar } from "./Sidebar";
import { TopNavbar } from "./TopNavbar";
import { BottomNav } from "./BottomNav";
import {
  DashboardSkeleton,
  EASE_OUT_EXPO,
  PageContentSkeleton,
  PageTransition,
  TopSyncIndicator,
} from "@/components/app/common/MotionPrimitives";
import { TransactionModal } from "@/components/app/transactions/TransactionModal";
import { TransferModal } from "@/components/app/transactions/TransferModal";
import { TransactionDetailModal } from "@/components/app/transactions/TransactionDetailModal";
import { useFinanceStore, useUiStore } from "@/lib/store";

import DashboardPage from "@/components/app/pages/DashboardPage";
import TransactionsPage from "@/components/app/pages/TransactionsPage";
import HistoryPage from "@/components/app/pages/HistoryPage";
import StatisticsPage from "@/components/app/pages/StatisticsPage";
import WalletsPage from "@/components/app/pages/WalletsPage";
import BudgetPage from "@/components/app/pages/BudgetPage";
import SavingsPage from "@/components/app/pages/SavingsPage";
import CalendarPage from "@/components/app/pages/CalendarPage";
import RecurringPage from "@/components/app/pages/RecurringPage";
import InsightsPage from "@/components/app/pages/InsightsPage";
import CategoriesPage from "@/components/app/pages/CategoriesPage";
import NotificationsPage from "@/components/app/pages/NotificationsPage";
import SettingsPage from "@/components/app/pages/SettingsPage";

// ============================================================
// AppShell — layout utama + router view berbasis state
// ============================================================

const VIEWS = {
  dashboard: DashboardPage,
  transactions: TransactionsPage,
  history: HistoryPage,
  statistics: StatisticsPage,
  wallets: WalletsPage,
  budget: BudgetPage,
  savings: SavingsPage,
  calendar: CalendarPage,
  recurring: RecurringPage,
  insights: InsightsPage,
  categories: CategoriesPage,
  notifications: NotificationsPage,
  settings: SettingsPage,
} as const;

export function AppShell() {
  const view = useUiStore((s) => s.view);
  const settings = useFinanceStore((s) => s.settings);
  const isSyncing = useFinanceStore((s) => s.isSyncing);
  const hasSynced = useFinanceStore((s) => s.hasSynced);
  const walletsCount = useFinanceStore((s) => s.wallets.length);
  const transactionsCount = useFinanceStore((s) => s.transactions.length);
  const processDueRecurrings = useFinanceStore((s) => s.processDueRecurrings);
  const setTheme = useTheme().setTheme;

  // Sinkronkan tema dengan pengaturan pengguna
  useEffect(() => {
    setTheme(settings.theme);
  }, [settings.theme, setTheme]);

  // Proses transaksi berulang yang jatuh tempo (simulasi lokal)
  useEffect(() => {
    const t = setTimeout(() => {
      processDueRecurrings();
    }, 800);
    return () => clearTimeout(t);
  }, [processDueRecurrings]);

  // Tampilkan structural skeleton hanya saat fetch awal & cache lokal masih kosong
  const showInitialSkeleton =
    isSyncing && !hasSynced && walletsCount === 0 && transactionsCount === 0;

  // Fallback jika view tersimpan tidak valid
  const CurrentView = VIEWS[view] ?? DashboardPage;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
      className="min-h-screen bg-background"
    >
      <TopSyncIndicator active={isSyncing} />
      <Sidebar />
      <div className="flex min-h-screen flex-col lg:pl-[264px]">
        <TopNavbar />
        <main
          className="mx-auto w-full max-w-[1240px] flex-1 px-4 pb-28 pt-5 md:px-8 lg:pb-10"
          id="main-content"
        >
          {showInitialSkeleton ? (
            view === "dashboard" ? (
              <DashboardSkeleton />
            ) : (
              <PageContentSkeleton />
            )
          ) : (
            <PageTransition viewKey={view}>
              <CurrentView />
            </PageTransition>
          )}
        </main>
      </div>
      <BottomNav />

      {/* Modal global */}
      <TransactionModal />
      <TransferModal />
      <TransactionDetailModal />

      {/* Scroll ke atas saat pindah view */}
      <ScrollTopOnViewChange />
    </motion.div>
  );
}

function ScrollTopOnViewChange() {
  const view = useUiStore((s) => s.view);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);
  return null;
}
