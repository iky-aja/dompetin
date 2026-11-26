"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { format, getDay, getDaysInMonth, startOfMonth } from "date-fns";
import { PageHeader } from "@/components/app/common/PageHeader";
import { EmptyState } from "@/components/app/common/EmptyState";
import { TransactionItem } from "@/components/app/transactions/TransactionItem";
import { useFinanceStore } from "@/lib/store";
import { thisMonthRange, sumIncome, sumExpense } from "@/lib/finance";
import { formatIDR, formatCompactIDR, fmtDayLabel, fmtMonthYear, safeDate } from "@/lib/format";
import { cn } from "@/lib/utils";

// ============================================================
// PAGE: Kalender Keuangan — grid bulanan (mulai Senin) +
// ringkasan bulan + panel detail transaksi per tanggal
// ============================================================

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

interface DayStat {
  income: number;
  expense: number;
}

function dayKey(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

export default function CalendarPage() {
  const transactions = useFinanceStore((s) => s.transactions);

  // Cursor bulan & tanggal terpilih — hanya diubah lewat event handler
  const [cursor, setCursor] = useState<Date>(new Date());
  const [selected, setSelected] = useState<Date>(new Date());

  // Ringkasan bulan aktif
  const monthRange = useMemo(() => thisMonthRange(cursor), [cursor]);
  const monthIncome = useMemo(() => sumIncome(transactions, monthRange), [transactions, monthRange]);
  const monthExpense = useMemo(() => sumExpense(transactions, monthRange), [transactions, monthRange]);
  const monthNet = monthIncome - monthExpense;

  // Agregat per tanggal (hanya income/expense, konsisten dgn ringkasan)
  const dailyMap = useMemo(() => {
    const map = new Map<string, DayStat>();
    for (const tx of transactions) {
      if (tx.type !== "income" && tx.type !== "expense") continue;
      const key = dayKey(safeDate(tx.date));
      const cur = map.get(key) ?? { income: 0, expense: 0 };
      if (tx.type === "income") cur.income += tx.amount;
      else cur.expense += tx.amount;
      map.set(key, cur);
    }
    return map;
  }, [transactions]);

  // 42 sel (6 baris) mulai hari Senin
  const cells = useMemo(() => {
    const first = startOfMonth(cursor);
    const offset = (getDay(first) + 6) % 7;
    const out: Date[] = [];
    for (let i = 0; i < 42; i++) {
      out.push(new Date(first.getFullYear(), first.getMonth(), i - offset + 1));
    }
    return out;
  }, [cursor]);

  const todayKey = dayKey(new Date());
  const selectedKey = dayKey(selected);

  const selectedTxs = useMemo(() => {
    return transactions
      .filter((t) => dayKey(safeDate(t.date)) === selectedKey)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [transactions, selectedKey]);

  const selectedStats = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of selectedTxs) {
      if (tx.type === "income") income += tx.amount;
      else if (tx.type === "expense") expense += tx.amount;
    }
    return { income, expense };
  }, [selectedTxs]);

  function prevMonth() {
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() - 1, 1));
  }

  function nextMonth() {
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + 1, 1));
  }

  function goToday() {
    const now = new Date();
    setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelected(now);
  }

  function pickDay(d: Date) {
    setSelected(d);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kalender Keuangan"
        description="Lihat transaksi berdasarkan tanggal pada kalender."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={prevMonth}
              className="flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-accent"
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="min-w-[110px] text-center text-sm font-bold text-foreground sm:text-base" aria-live="polite">
              {fmtMonthYear(cursor)}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-accent"
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="size-4" />
            </button>
            <button type="button" onClick={goToday} className="pill-btn">
              Hari Ini
            </button>
          </div>
        }
      />

      {/* ==== RINGKASAN BULAN INI ==== */}
      <section className="card-soft rounded-[20px] p-4 sm:p-5" aria-label="Ringkasan bulan ini">
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <div className="min-w-0">
            <p className="truncate text-[10px] font-medium text-muted-foreground sm:text-xs">
              Pemasukan bulan ini
            </p>
            <p className="mt-1 truncate text-[13px] font-bold text-success sm:text-base lg:text-lg">
              {formatIDR(monthIncome)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="truncate text-[10px] font-medium text-muted-foreground sm:text-xs">
              Pengeluaran bulan ini
            </p>
            <p className="mt-1 truncate text-[13px] font-bold text-danger sm:text-base lg:text-lg">
              {formatIDR(monthExpense)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="truncate text-[10px] font-medium text-muted-foreground sm:text-xs">Net</p>
            <p
              className={cn(
                "mt-1 truncate text-[13px] font-bold sm:text-base lg:text-lg",
                monthNet >= 0 ? "text-success" : "text-danger"
              )}
            >
              {formatIDR(monthNet)}
            </p>
          </div>
        </div>
      </section>

      {/* ==== GRID KALENDER ==== */}
      <section className="card-soft rounded-[20px] p-3 sm:p-4" aria-label="Kalender transaksi">
        <div className="mb-1.5 grid grid-cols-7" aria-hidden="true">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-1.5 text-center text-[11px] font-semibold text-muted-foreground">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {cells.map((day, i) => {
            const key = dayKey(day);
            const inMonth = day.getMonth() === cursor.getMonth();
            const isToday = key === todayKey;
            const isSelected = key === selectedKey;
            const stat = dailyMap.get(key);
            const hasTxs = !!stat && (stat.income > 0 || stat.expense > 0);
            const net = stat ? stat.income - stat.expense : 0;
            return (
              <button
                key={`${key}-${i}`}
                type="button"
                onClick={() => pickDay(day)}
                aria-label={`Pilih tanggal ${format(day, "dd MMMM yyyy")}`}
                aria-pressed={isSelected}
                className={cn(
                  "flex min-h-12 flex-col items-center justify-start gap-0.5 rounded-[12px] border border-transparent p-1.5 transition-colors sm:min-h-[72px] md:min-h-[86px] sm:p-2",
                  inMonth ? "hover:bg-secondary" : "hover:bg-secondary/50",
                  isToday && "border-primary/50 bg-accent/50",
                  isSelected && "ring-2 ring-primary bg-accent"
                )}
              >
                <span
                  className={cn(
                    "text-xs font-semibold",
                    isToday ? "text-primary" : inMonth ? "text-foreground" : "text-muted-foreground/50"
                  )}
                >
                  {day.getDate()}
                </span>
                {hasTxs && (
                  <span className="flex items-center gap-1">
                    {stat!.income > 0 && <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />}
                    {stat!.expense > 0 && <span className="size-1.5 rounded-full bg-danger" aria-hidden="true" />}
                  </span>
                )}
                {hasTxs && net !== 0 && (
                  <span
                    className={cn(
                      "hidden text-[10px] font-semibold leading-none sm:block",
                      net > 0 ? "text-success" : "text-danger"
                    )}
                  >
                    {net > 0 ? "+" : "-"}
                    {formatCompactIDR(Math.abs(net))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* ==== DETAIL TANGGAL TERPILIH ==== */}
      <section className="card-soft rounded-[20px] p-4 sm:p-5" aria-label="Detail transaksi tanggal terpilih">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-[15px] font-bold text-foreground sm:text-base">
              {fmtDayLabel(selected.toISOString())}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {selectedTxs.length} transaksi tercatat
            </p>
          </div>
          <div className="flex items-center gap-5">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Pemasukan</p>
              <p className="mt-0.5 text-sm font-bold text-success">{formatIDR(selectedStats.income)}</p>
            </div>
            <div className="h-8 w-px bg-border" aria-hidden="true" />
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Pengeluaran</p>
              <p className="mt-0.5 text-sm font-bold text-danger">{formatIDR(selectedStats.expense)}</p>
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {selectedTxs.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="Tidak ada transaksi pada tanggal ini"
              description="Pilih tanggal lain pada kalender untuk melihat detailnya."
              className="py-8"
            />
          ) : (
            selectedTxs.map((tx) => <TransactionItem key={tx.id} tx={tx} dense showDate={false} />)
          )}
        </div>
      </section>
    </div>
  );
}
