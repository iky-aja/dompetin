"use client";

import { useMemo, useState, type ReactNode } from "react";
import { SearchX, RotateCcw, ChevronDown } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import {
  thisMonthRange,
  last3MonthsRange,
  thisYearRange,
  dateInRange,
  groupTransactionsByDate,
} from "@/lib/finance";
import { formatIDR, fmtDayLabel } from "@/lib/format";
import type { Category, PeriodFilter, SortFilter, Transaction, Wallet } from "@/lib/types";
import { PageHeader } from "@/components/app/common/PageHeader";
import { EmptyState } from "@/components/app/common/EmptyState";
import { SearchInput } from "@/components/app/common/SearchInput";
import { TransactionItem } from "@/components/app/transactions/TransactionItem";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

// ============================================================
// PAGE: Riwayat Transaksi — filter lengkap (tipe, kategori,
// dompet, periode, urutan), hasil dikelompokkan per tanggal,
// pagination per grup tanggal
// ============================================================

const GROUP_PAGE_SIZE = 8;

type HistoryTypeFilter = "all" | "income" | "expense" | "transfer" | "savings";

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

function typeMatches(tx: Transaction, type: HistoryTypeFilter): boolean {
  if (type === "all") return true;
  if (type === "savings") return tx.type === "savings_deposit" || tx.type === "savings_withdraw";
  return tx.type === type;
}

export default function HistoryPage() {
  const transactions = useFinanceStore((s) => s.transactions);
  const categories = useFinanceStore((s) => s.categories);
  const wallets = useFinanceStore((s) => s.wallets);

  const [query, setQuery] = useState("");
  const [type, setType] = useState<HistoryTypeFilter>("all");
  const [categoryId, setCategoryId] = useState("all");
  const [walletId, setWalletId] = useState("all");
  const [period, setPeriod] = useState<PeriodFilter>("all");
  const [sort, setSort] = useState<SortFilter>("newest");
  const [visibleGroups, setVisibleGroups] = useState(GROUP_PAGE_SIZE);

  const filtersActive =
    query.trim() !== "" ||
    type !== "all" ||
    categoryId !== "all" ||
    walletId !== "all" ||
    period !== "all" ||
    sort !== "newest";

  // Filter + urutkan
  const filtered = useMemo(() => {
    const range =
      period === "this_month"
        ? thisMonthRange()
        : period === "3_months"
          ? last3MonthsRange()
          : period === "this_year"
            ? thisYearRange()
            : null;
    const list = transactions.filter((t) => {
      if (!typeMatches(t, type)) return false;
      if (categoryId !== "all" && t.categoryId !== categoryId) return false;
      if (walletId !== "all" && t.walletId !== walletId && t.fromWalletId !== walletId && t.toWalletId !== walletId)
        return false;
      if (range && !dateInRange(t.date, range)) return false;
      return matchesSearch(t, query, categories, wallets);
    });
    switch (sort) {
      case "oldest":
        return list.sort((a, b) => (a.date > b.date ? 1 : -1));
      case "highest":
        return list.sort((a, b) => b.amount - a.amount);
      case "lowest":
        return list.sort((a, b) => a.amount - b.amount);
      default:
        return list.sort((a, b) => (a.date < b.date ? 1 : -1));
    }
  }, [transactions, type, categoryId, walletId, period, sort, query, categories, wallets]);

  // Kelompokkan per tanggal
  const groups = useMemo(() => groupTransactionsByDate(filtered), [filtered]);
  const shown = groups.slice(0, visibleGroups);
  const shownCount = shown.reduce((sum, g) => sum + g.items.length, 0);
  const hasMore = groups.length > visibleGroups;

  function resetFilters() {
    setQuery("");
    setType("all");
    setCategoryId("all");
    setWalletId("all");
    setPeriod("all");
    setSort("newest");
    setVisibleGroups(GROUP_PAGE_SIZE);
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Riwayat Transaksi" description="Telusuri dan filter seluruh transaksi Anda." />

      {/* ==== BAR FILTER ==== */}
      <section className="card-soft space-y-3 rounded-[20px] p-4" aria-label="Filter riwayat">
        <SearchInput
          value={query}
          onChange={(v) => {
            setQuery(v);
            setVisibleGroups(GROUP_PAGE_SIZE);
          }}
          placeholder="Cari keterangan, kategori, atau dompet..."
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <FilterSelect
            label="Tipe"
            value={type}
            onValueChange={(v) => {
              setType(v as HistoryTypeFilter);
              setVisibleGroups(GROUP_PAGE_SIZE);
            }}
          >
            <SelectItem value="all">Semua Tipe</SelectItem>
            <SelectItem value="income">Pemasukan</SelectItem>
            <SelectItem value="expense">Pengeluaran</SelectItem>
            <SelectItem value="transfer">Transfer</SelectItem>
            <SelectItem value="savings">Tabungan</SelectItem>
          </FilterSelect>

          <FilterSelect
            label="Kategori"
            value={categoryId}
            onValueChange={(v) => {
              setCategoryId(v);
              setVisibleGroups(GROUP_PAGE_SIZE);
            }}
          >
            <SelectItem value="all">Semua Kategori</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </FilterSelect>

          <FilterSelect
            label="Dompet"
            value={walletId}
            onValueChange={(v) => {
              setWalletId(v);
              setVisibleGroups(GROUP_PAGE_SIZE);
            }}
          >
            <SelectItem value="all">Semua Dompet</SelectItem>
            {wallets.map((w) => (
              <SelectItem key={w.id} value={w.id}>
                {w.name}
              </SelectItem>
            ))}
          </FilterSelect>

          <FilterSelect
            label="Periode"
            value={period}
            onValueChange={(v) => {
              setPeriod(v as PeriodFilter);
              setVisibleGroups(GROUP_PAGE_SIZE);
            }}
          >
            <SelectItem value="this_month">Bulan Ini</SelectItem>
            <SelectItem value="3_months">3 Bulan Terakhir</SelectItem>
            <SelectItem value="this_year">Tahun Ini</SelectItem>
            <SelectItem value="all">Semua Waktu</SelectItem>
          </FilterSelect>

          <FilterSelect
            label="Urutkan"
            value={sort}
            onValueChange={(v) => {
              setSort(v as SortFilter);
              setVisibleGroups(GROUP_PAGE_SIZE);
            }}
          >
            <SelectItem value="newest">Terbaru</SelectItem>
            <SelectItem value="oldest">Terlama</SelectItem>
            <SelectItem value="highest">Nominal Terbesar</SelectItem>
            <SelectItem value="lowest">Nominal Terkecil</SelectItem>
          </FilterSelect>
        </div>
        {filtersActive && (
          <div className="flex justify-end">
            <Button
              variant="ghost"
              onClick={resetFilters}
              className="h-9 rounded-xl px-3 text-[13px] font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <RotateCcw className="size-3.5" />
              Reset
            </Button>
          </div>
        )}
      </section>

      {/* ==== HASIL ==== */}
      {filtered.length === 0 ? (
        <section className="card-soft rounded-[20px]">
          <EmptyState
            icon={SearchX}
            title="Tidak ditemukan"
            description="Coba ubah filter atau kata kunci pencarian."
          />
          {filtersActive && (
            <div className="flex justify-center pb-8">
              <Button
                variant="outline"
                onClick={resetFilters}
                className="h-10 rounded-xl border-border px-4 text-[13px] font-semibold hover:bg-secondary"
              >
                <RotateCcw className="size-4" />
                Reset Filter
              </Button>
            </div>
          )}
        </section>
      ) : (
        <section aria-label="Hasil riwayat transaksi" className="space-y-5">
          {shown.map((group) => {
            const dayIncome = group.items.reduce((s, t) => (t.type === "income" ? s + t.amount : s), 0);
            const dayExpense = group.items.reduce((s, t) => (t.type === "expense" ? s + t.amount : s), 0);
            return (
              <div key={group.date} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <p className="text-xs font-bold text-muted-foreground uppercase">{fmtDayLabel(group.date)}</p>
                  <div className="flex items-center gap-2.5 text-[11px] font-bold">
                    {dayIncome > 0 && <span className="text-success">+{formatIDR(dayIncome)}</span>}
                    {dayExpense > 0 && <span className="text-danger">-{formatIDR(dayExpense)}</span>}
                  </div>
                </div>
                <div className="space-y-2.5">
                  {group.items.map((tx) => (
                    <TransactionItem key={tx.id} tx={tx} showDate={false} />
                  ))}
                </div>
              </div>
            );
          })}

          <p className="text-center text-xs text-muted-foreground">
            Menampilkan {shownCount} dari {filtered.length} transaksi
          </p>

          {hasMore && (
            <button
              type="button"
              onClick={() => setVisibleGroups((c) => c + GROUP_PAGE_SIZE)}
              className="card-soft flex h-11 w-full items-center justify-center gap-2 rounded-[14px] text-sm font-semibold text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <ChevronDown className="size-4 text-muted-foreground" />
              Muat lebih banyak
            </button>
          )}
        </section>
      )}
    </div>
  );
}

// ---- Sub komponen modul ----

interface FilterSelectProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  children: ReactNode;
}

function FilterSelect({ label, value, onValueChange, children }: FilterSelectProps) {
  return (
    <div className="space-y-1.5">
      <span className="block text-[11px] font-semibold text-muted-foreground">{label}</span>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger
          className={cn(
            "h-11 w-full rounded-[12px] border-border bg-card text-sm",
            "data-[size=default]:h-11"
          )}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="rounded-[14px] border-border">{children}</SelectContent>
      </Select>
    </div>
  );
}
