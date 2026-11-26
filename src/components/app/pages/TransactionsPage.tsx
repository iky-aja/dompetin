"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Inbox,
  Scale,
  ChevronDown,
} from "lucide-react";
import { useFinanceStore, useUiStore } from "@/lib/store";
import { thisMonthRange, sumIncome, sumExpense } from "@/lib/finance";
import { formatIDR } from "@/lib/format";
import type { Category, Transaction, Wallet } from "@/lib/types";
import { PageHeader } from "@/components/app/common/PageHeader";
import { EmptyState } from "@/components/app/common/EmptyState";
import { SearchInput } from "@/components/app/common/SearchInput";
import { TransactionItem } from "@/components/app/transactions/TransactionItem";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ============================================================
// PAGE: Transaksi — manajemen transaksi
// Stat strip bulan ini, quick actions, filter tab pill,
// pencarian, daftar transaksi (muat lebih banyak)
// ============================================================

const PAGE_SIZE = 15;

type TabKey = "all" | "income" | "expense" | "transfer" | "savings";

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "all", label: "Semua" },
  { key: "income", label: "Pemasukan" },
  { key: "expense", label: "Pengeluaran" },
  { key: "transfer", label: "Transfer" },
  { key: "savings", label: "Tabungan" },
];

/** Cocokkan transaksi dengan kata kunci (keterangan / kategori / dompet) */
function matchesSearch(
  tx: Transaction,
  query: string,
  categories: Category[],
  wallets: Wallet[]
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (tx.description.toLowerCase().includes(q)) return true;
  const category = categories.find((c) => c.id === tx.categoryId);
  if (category && category.name.toLowerCase().includes(q)) return true;
  const walletIds = [tx.walletId, tx.fromWalletId, tx.toWalletId];
  for (const id of walletIds) {
    const wallet = wallets.find((w) => w.id === id);
    if (wallet && wallet.name.toLowerCase().includes(q)) return true;
  }
  return false;
}

export default function TransactionsPage() {
  const transactions = useFinanceStore((s) => s.transactions);
  const categories = useFinanceStore((s) => s.categories);
  const wallets = useFinanceStore((s) => s.wallets);

  const openTxModal = useUiStore((s) => s.openTxModal);
  const openTransferModal = useUiStore((s) => s.openTransferModal);

  const [tab, setTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Statistik bulan berjalan
  const monthStats = useMemo(() => {
    const range = thisMonthRange();
    const income = sumIncome(transactions, range);
    const expense = sumExpense(transactions, range);
    return { income, expense, diff: income - expense };
  }, [transactions]);

  // Jumlah transaksi per tab
  const counts = useMemo(() => {
    const c: Record<TabKey, number> = { all: transactions.length, income: 0, expense: 0, transfer: 0, savings: 0 };
    for (const t of transactions) {
      if (t.type === "income") c.income++;
      else if (t.type === "expense") c.expense++;
      else if (t.type === "transfer") c.transfer++;
      else c.savings++;
    }
    return c;
  }, [transactions]);

  // Daftar terfilter (tab + pencarian), terbaru dulu
  const filtered = useMemo(() => {
    const list = transactions.filter((t) => {
      const tabOk =
        tab === "all"
          ? true
          : tab === "savings"
            ? t.type === "savings_deposit" || t.type === "savings_withdraw"
            : t.type === tab;
      return tabOk && matchesSearch(t, query, categories, wallets);
    });
    return list.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [transactions, tab, query, categories, wallets]);

  const visibleTx = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;

  function changeTab(next: TabKey) {
    setTab(next);
    setVisibleCount(PAGE_SIZE);
  }

  function changeQuery(v: string) {
    setQuery(v);
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Transaksi"
        description="Kelola pemasukan, pengeluaran, dan transfer Anda."
        actions={
          <Button
            onClick={() => openTxModal({ type: "expense" })}
            className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold"
          >
            <Plus className="size-4" />
            Tambah Transaksi
          </Button>
        }
      />

      {/* ==== STAT STRIP BULAN INI ==== */}
      <section className="card-soft rounded-[20px] p-4 sm:px-5" aria-label="Ringkasan bulan ini">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-0">
          <MiniStat
            icon={ArrowDownLeft}
            label="Pemasukan bulan ini"
            value={formatIDR(monthStats.income)}
            valueClass="text-success"
            iconClass="bg-success/15 text-success"
          />
          <MiniStat
            icon={ArrowUpRight}
            label="Pengeluaran bulan ini"
            value={formatIDR(monthStats.expense)}
            valueClass="text-danger"
            iconClass="bg-danger/15 text-danger"
            className="sm:border-l sm:border-border sm:pl-5"
          />
          <MiniStat
            icon={Scale}
            label="Selisih"
            value={formatIDR(monthStats.diff)}
            valueClass={
              monthStats.diff > 0 ? "text-success" : monthStats.diff < 0 ? "text-danger" : "text-foreground"
            }
            iconClass="bg-primary/15 text-primary"
            className="sm:border-l sm:border-border sm:pl-5"
          />
        </div>
      </section>

      {/* ==== QUICK ACTIONS ==== */}
      <section aria-label="Aksi cepat" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <QuickActionButton
          icon={Plus}
          label="Tambah Pemasukan"
          sub="Catat uang masuk"
          iconClass="bg-success/15 text-success"
          onClick={() => openTxModal({ type: "income" })}
        />
        <QuickActionButton
          icon={ArrowUpRight}
          label="Tambah Pengeluaran"
          sub="Catat uang keluar"
          iconClass="bg-danger/15 text-danger"
          onClick={() => openTxModal({ type: "expense" })}
        />
        <QuickActionButton
          icon={ArrowLeftRight}
          label="Transfer Antar Dompet"
          sub="Pindahkan saldo"
          iconClass="bg-[#9B6EDC]/15 text-[#9B6EDC]"
          onClick={() => openTransferModal()}
        />
      </section>

      {/* ==== FILTER TABS ==== */}
      <section className="card-soft rounded-[20px] p-2.5" aria-label="Filter tipe transaksi">
        <div className="thin-scroll flex gap-1.5 overflow-x-auto">
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => changeTab(t.key)}
                aria-pressed={active}
                className={cn(
                  "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                {t.label}
                <span
                  className={cn(
                    "min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold leading-none",
                    active
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-secondary text-muted-foreground"
                  )}
                >
                  {counts[t.key]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ==== PENCARIAN ==== */}
      <SearchInput
        value={query}
        onChange={changeQuery}
        placeholder="Cari keterangan, kategori, atau dompet..."
      />

      {/* ==== DAFTAR TRANSAKSI ==== */}
      {filtered.length === 0 ? (
        <section className="card-soft rounded-[20px]">
          <EmptyState
            icon={Inbox}
            title="Tidak ada transaksi"
            description="Belum ada transaksi yang cocok. Catat transaksi baru atau ubah kata kunci pencarian."
            actionLabel="Tambah Transaksi"
            onAction={() => openTxModal({ type: "expense" })}
          />
        </section>
      ) : (
        <section aria-label="Daftar transaksi" className="space-y-3">
          <div className="space-y-2.5">
            {visibleTx.map((tx) => (
              <TransactionItem key={tx.id} tx={tx} />
            ))}
          </div>
          {hasMore && (
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              className="card-soft flex h-11 w-full items-center justify-center gap-2 rounded-[14px] text-sm font-semibold text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <ChevronDown className="size-4 text-muted-foreground" />
              Muat lebih banyak
            </button>
          )}
          <p className="text-center text-xs text-muted-foreground">
            Menampilkan {visibleTx.length} dari {filtered.length} transaksi
          </p>
        </section>
      )}
    </div>
  );
}

// ---- Sub komponen modul ----

interface MiniStatProps {
  icon: typeof ArrowDownLeft;
  label: string;
  value: string;
  valueClass?: string;
  iconClass?: string;
  className?: string;
}

function MiniStat({ icon: Ico, label, value, valueClass, iconClass, className }: MiniStatProps) {
  return (
    <div className={cn("flex items-center gap-3 py-0.5", className)}>
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", iconClass)}>
        <Ico className="size-[18px]" strokeWidth={2} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <p className={cn("truncate text-sm font-bold tracking-tight text-foreground sm:text-[15px]", valueClass)}>
          {value}
        </p>
      </div>
    </div>
  );
}

interface QuickActionButtonProps {
  icon: typeof Plus;
  label: string;
  sub: string;
  iconClass?: string;
  onClick: () => void;
}

function QuickActionButton({ icon: Ico, label, sub, iconClass, onClick }: QuickActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="card-soft card-hover flex items-center gap-3 rounded-[16px] p-3.5 text-left transition-all hover:border-primary/25 active:scale-[0.98]"
    >
      <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-full", iconClass)}>
        <Ico className="size-5" strokeWidth={2} />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-foreground">{label}</span>
        <span className="block truncate text-xs text-muted-foreground">{sub}</span>
      </span>
    </button>
  );
}
