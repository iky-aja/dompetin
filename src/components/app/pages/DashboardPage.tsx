"use client";

import { useMemo, useState } from "react";
import {
  Eye,
  EyeOff,
  Plus,
  ArrowUpRight,
  ArrowLeftRight,
  ArrowDownLeft,
  History,
  ChartColumn,
  Target,
  Wallet as WalletIcon,
  Inbox,
} from "lucide-react";
import { useFinanceStore, useUiStore } from "@/lib/store";
import { walletBalance, totalBalance, thisMonthRange, lastMonthRange, sumIncome, sumExpense, budgetSpent, budgetLevel } from "@/lib/finance";
import { formatIDR, formatCompactIDR, greeting, greetingName, fmtDateLong, changePct } from "@/lib/format";
import { TransactionItem } from "@/components/app/transactions/TransactionItem";
import { ProgressBar, SectionHeader } from "@/components/app/common/PageHeader";
import { EmptyState } from "@/components/app/common/EmptyState";
import { CategoryIcon } from "@/components/app/common/CategoryIcon";
import { StaggerContainer, StaggerItem } from "@/components/app/common/MotionPrimitives";
import { cn } from "@/lib/utils";

// ============================================================
// PAGE: Dashboard — mengikuti referensi gambar 1
// Balance card besar, quick actions bulat, inflow/outflow,
// shortcut menu ikon bulat, transaksi terakhir
// ============================================================

export default function DashboardPage() {
  const user = useFinanceStore((s) => s.user);
  const settings = useFinanceStore((s) => s.settings);
  const updateSettings = useFinanceStore((s) => s.updateSettings);

  const transactions = useFinanceStore((s) => s.transactions);
  const wallets = useFinanceStore((s) => s.wallets);
  const budgets = useFinanceStore((s) => s.budgets);
  const categories = useFinanceStore((s) => s.categories);

  const setView = useUiStore((s) => s.setView);
  const openTxModal = useUiStore((s) => s.openTxModal);
  const openTransferModal = useUiStore((s) => s.openTransferModal);

  const [hidden, setHidden] = useState(!settings.showBalance);
  const show = !hidden && settings.showBalance;

  // Statistik bulan ini & bulan lalu
  const stats = useMemo(() => {
    const thisMonth = thisMonthRange();
    const lastMonth = lastMonthRange();
    const income = sumIncome(transactions, thisMonth);
    const expense = sumExpense(transactions, thisMonth);
    const prevIncome = sumIncome(transactions, lastMonth);
    const prevExpense = sumExpense(transactions, lastMonth);
    return {
      income,
      expense,
      prevIncome,
      prevExpense,
      incomeChange: changePct(income, prevIncome),
      expenseChange: changePct(expense, prevExpense),
      balance: totalBalance(wallets, transactions),
    };
  }, [transactions, wallets]);

  const recent = useMemo(
    () => [...transactions].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5),
    [transactions]
  );

  const topBudgets = useMemo(() => {
    return budgets
      .map((b) => {
        const spent = budgetSpent(transactions, b);
        return { budget: b, spent, ...budgetLevel(spent, b.amount) };
      })
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 3);
  }, [budgets, transactions]);

  function toggleHidden() {
    const next = !hidden;
    setHidden(next);
    updateSettings({ showBalance: !next });
  }

  const SHORTCUTS = [
    { key: "history", label: "Riwayat", icon: History, view: "history" as const },
    { key: "statistics", label: "Statistik", icon: ChartColumn, view: "statistics" as const },
    { key: "budget", label: "Anggaran", icon: Target, view: "budget" as const },
    { key: "wallets", label: "Dompet", icon: WalletIcon, view: "wallets" as const },
  ];

  return (
    <StaggerContainer className="space-y-5">
      {/* Sapaan mobile (desktop sudah di navbar) */}
      <StaggerItem className="lg:hidden">
        <p className="text-lg font-bold tracking-tight text-foreground">
          {greeting()}, {user ? greetingName(user.name) : "Pengguna"}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">{fmtDateLong(new Date().toISOString())}</p>
      </StaggerItem>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Kolom kiri */}
        <div className="space-y-5 lg:col-span-2">
          {/* ==== BALANCE CARD ==== */}
          <StaggerItem>
            <section className="card-soft rounded-[24px] p-5 sm:p-6" aria-label="Ringkasan saldo">
              {/* Total saldo */}
              <div className="flex items-center justify-center gap-2">
                <p className="text-[13px] font-medium text-muted-foreground">Total Saldo</p>
                <button
                  onClick={toggleHidden}
                  className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  aria-label={hidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
                >
                  {hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <p
                className={cn(
                  "mt-1.5 text-center text-[34px] font-extrabold leading-tight tracking-tight text-foreground sm:text-[40px]",
                  hidden && "tracking-[0.2em]"
                )}
              >
                {show ? formatIDR(stats.balance) : "Rp • • • • • •"}
              </p>

              {/* Quick actions */}
              <div className="mt-6 grid grid-cols-3 gap-3">
                <QuickAction
                  icon={Plus}
                  label="Pemasukan"
                  onClick={() => openTxModal({ type: "income" })}
                />
                <QuickAction
                  icon={ArrowUpRight}
                  label="Pengeluaran"
                  onClick={() => openTxModal({ type: "expense" })}
                />
                <QuickAction
                  icon={ArrowLeftRight}
                  label="Transfer"
                  onClick={() => openTransferModal()}
                />
              </div>

              {/* Inflow / Outflow */}
              <div className="mt-6 grid grid-cols-2 border-t border-border pt-5">
                <div className="pr-4">
                  <div className="flex items-center gap-2">
                    <span className="flex size-6 items-center justify-center rounded-full bg-success/15">
                      <ArrowDownLeft className="size-3.5 text-success" strokeWidth={2.2} />
                    </span>
                    <p className="text-[13px] font-semibold text-foreground">Pemasukan</p>
                  </div>
                  <p className="mt-2 text-lg font-bold tracking-tight text-foreground sm:text-xl">
                    {show ? formatIDR(stats.income) : "Rp • • •"}
                  </p>
                  <MonthCompare change={stats.incomeChange} positiveIsGood />
                </div>
                <div className="border-l border-border pl-4">
                  <div className="flex items-center gap-2">
                    <span className="flex size-6 items-center justify-center rounded-full bg-danger/15">
                      <ArrowUpRight className="size-3.5 text-danger" strokeWidth={2.2} />
                    </span>
                    <p className="text-[13px] font-semibold text-foreground">Pengeluaran</p>
                  </div>
                  <p className="mt-2 text-lg font-bold tracking-tight text-foreground sm:text-xl">
                    {show ? formatIDR(stats.expense) : "Rp • • •"}
                  </p>
                  <MonthCompare change={stats.expenseChange} positiveIsGood={false} />
                </div>
              </div>
            </section>
          </StaggerItem>

          {/* ==== TRANSAKSI TERAKHIR ==== */}
          <StaggerItem>
            <section aria-label="Transaksi terakhir">
              <SectionHeader
                title="Transaksi Terakhir"
                action={
                  <button onClick={() => setView("history")} className="pill-btn">
                    Lihat semua
                  </button>
                }
              />
              <div className="mt-3 space-y-2.5">
                {recent.length === 0 ? (
                  <div className="card-soft rounded-[20px]">
                    <EmptyState
                      icon={Inbox}
                      title="Belum ada transaksi"
                      description="Catat pemasukan atau pengeluaran pertama Anda untuk melihat ringkasan di sini."
                      actionLabel="Tambah Transaksi"
                      onAction={() => openTxModal({ type: "expense" })}
                    />
                  </div>
                ) : (
                  recent.map((tx) => <TransactionItem key={tx.id} tx={tx} />)
                )}
              </div>
            </section>
          </StaggerItem>
        </div>

        {/* Kolom kanan */}
        <div className="space-y-5">
          {/* ==== SHORTCUT MENU ==== */}
          <StaggerItem>
            <section className="card-soft rounded-[20px] p-4" aria-label="Menu pintasan">
              <div className="grid grid-cols-4 gap-2 lg:grid-cols-2">
                {SHORTCUTS.map((s) => (
                  <button
                    key={s.key}
                    onClick={() => setView(s.view)}
                    className="group flex flex-col items-center gap-2 rounded-[14px] px-2 py-3 transition-colors hover:bg-secondary"
                  >
                    <span className="flex size-11 items-center justify-center rounded-full bg-secondary transition-colors group-hover:bg-accent">
                      <s.icon className="size-5 text-foreground" strokeWidth={1.7} />
                    </span>
                    <span className="text-xs font-semibold text-foreground">{s.label}</span>
                  </button>
                ))}
              </div>
            </section>
          </StaggerItem>

          {/* ==== RINGKASAN DOMPET ==== */}
          <StaggerItem>
            <section className="card-soft rounded-[20px] p-4" aria-label="Ringkasan dompet">
              <SectionHeader
                title="Dompet Saya"
                action={
                  <button onClick={() => setView("wallets")} className="pill-btn">
                    Kelola
                  </button>
                }
              />
              <div className="mt-3 space-y-2">
                {wallets.slice(0, 4).map((w) => (
                  <button
                    key={w.id}
                    onClick={() => setView("wallets")}
                    className="flex w-full items-center gap-3 rounded-[12px] p-2 text-left transition-colors hover:bg-secondary"
                  >
                    <CategoryIcon category={{ id: w.id, name: w.name, type: "expense", icon: w.icon, color: w.color, isDefault: false }} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-foreground">{w.name}</span>
                      <span className="text-[11px] text-muted-foreground">{w.type === "cash" ? "Tunai" : w.type === "bank" ? "Bank" : w.type === "ewallet" ? "E-Wallet" : "Lainnya"}</span>
                    </span>
                    <span className="text-[13px] font-bold text-foreground">
                      {show ? formatIDR(walletBalance(w, transactions)) : "Rp • • •"}
                    </span>
                  </button>
                ))}
                {wallets.length === 0 && (
                  <p className="py-4 text-center text-[13px] text-muted-foreground">Belum ada dompet</p>
                )}
              </div>
            </section>
          </StaggerItem>

          {/* ==== BUDGET OVERVIEW ==== */}
          <StaggerItem>
            <section aria-label="Ringkasan anggaran">
              <SectionHeader
                title="Anggaran"
                action={
                  <button onClick={() => setView("budget")} className="pill-btn">
                    Lihat semua
                  </button>
                }
              />
              <div className="card-soft mt-3 rounded-[20px] p-4">
                {topBudgets.length === 0 ? (
                  <EmptyState
                    icon={Target}
                    title="Belum ada anggaran"
                    description="Buat anggaran untuk mengontrol pengeluaran per kategori."
                    actionLabel="Buat Anggaran"
                    onAction={() => setView("budget")}
                    className="py-8"
                  />
                ) : (
                  <div className="space-y-4">
                    {topBudgets.map(({ budget, spent, pct, level, remaining }) => {
                      const category = categories.find((c) => c.id === budget.categoryId);
                      const color = level === "over" ? "#E56C6C" : level === "warn" ? "#E9AC49" : "#55B879";
                      return (
                        <div key={budget.id}>
                          <div className="mb-2 flex items-center gap-2.5">
                            <CategoryIcon category={category} size="sm" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13px] font-semibold text-foreground">
                                {category?.name ?? "Kategori"}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {formatIDR(spent)} / {formatIDR(budget.amount)}
                              </p>
                            </div>
                            <span className="text-xs font-bold" style={{ color }}>
                              {Math.round(pct)}%
                            </span>
                          </div>
                          <ProgressBar value={pct} color={color} />
                          <p className="mt-1.5 text-[11px] font-medium" style={{ color }}>
                            {remaining >= 0
                              ? `Sisa ${formatIDR(remaining)}`
                              : `Lewat ${formatIDR(Math.abs(remaining))}`}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </StaggerItem>
        </div>
      </div>
    </StaggerContainer>
  );
}

// ---- Sub komponen dashboard ----

function QuickAction({ icon: Ico, label, onClick }: { icon: typeof Plus; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group flex flex-col items-center gap-2 rounded-[16px] py-1 transition-transform active:scale-95"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-secondary transition-colors group-hover:bg-accent">
        <Ico className="size-5 text-primary" strokeWidth={2} />
      </span>
      <span className="text-xs font-semibold text-foreground">{label}</span>
    </button>
  );
}

function MonthCompare({ change, positiveIsGood }: { change: number | null; positiveIsGood: boolean }) {
  if (change === null) {
    return <p className="mt-1 text-[11px] font-medium text-muted-foreground">vs bulan lalu</p>;
  }
  const up = change >= 0;
  const good = positiveIsGood ? up : !up;
  return (
    <p
      className={cn(
        "mt-1 flex items-center gap-1 text-[11px] font-semibold",
        good ? "text-success" : "text-danger"
      )}
    >
      {up ? "▲" : "▼"} {Math.abs(Math.round(change))}% vs bulan lalu
    </p>
  );
}
