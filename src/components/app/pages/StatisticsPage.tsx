"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChartColumn,
  Gauge,
  Scale,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useFinanceStore } from "@/lib/store";
import type { Category, Transaction } from "@/lib/types";
import {
  thisMonthRange,
  last3MonthsRange,
  thisYearRange,
  sumIncome,
  sumExpense,
  expenseByCategory,
  type Range,
} from "@/lib/finance";
import { formatIDR, formatCompactIDR, fmtDate, safeDate } from "@/lib/format";
import { PageHeader, SectionHeader } from "@/components/app/common/PageHeader";
import { EmptyState } from "@/components/app/common/EmptyState";
import { CategoryIcon } from "@/components/app/common/CategoryIcon";
import { DatePicker } from "@/components/app/common/DatePicker";
import { cn } from "@/lib/utils";
import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  endOfDay,
  endOfMonth,
  format,
  startOfDay,
  startOfMonth,
} from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

// ============================================================
// PAGE: Statistik & Analisis — bar pemasukan vs pengeluaran
// + donut pengeluaran per kategori (recharts)
// ============================================================

type StatPeriod = "weekly" | "monthly" | "quarter" | "yearly" | "custom";

const PERIOD_OPTIONS: Array<{ key: StatPeriod; label: string }> = [
  { key: "weekly", label: "Mingguan" },
  { key: "monthly", label: "Bulanan" },
  { key: "quarter", label: "3 Bulan" },
  { key: "yearly", label: "Tahunan" },
  { key: "custom", label: "Custom" },
];

const COLOR_INCOME = "#55B879";
const COLOR_EXPENSE = "#E56C6C";
const COLOR_OTHER = "#9B6EDC";

interface SeriesPoint {
  label: string;
  income: number;
  expense: number;
}

interface DonutItem {
  name: string;
  value: number;
  color: string;
  category?: Category;
}

/** Bangun deret waktu (harian / bulanan) dari transaksi sesuai periode */
function buildSeries(
  transactions: Transaction[],
  period: StatPeriod,
  range: Range
): SeriesPoint[] {
  const points: SeriesPoint[] = [];
  const keys: string[] = [];
  const daily = period === "weekly";

  if (daily) {
    for (let i = 6; i >= 0; i--) {
      const d = addDays(startOfDay(range.end), -i);
      keys.push(format(d, "yyyy-MM-dd"));
      points.push({
        label: format(d, "EEEEEE", { locale: idLocale }),
        income: 0,
        expense: 0,
      });
    }
  } else {
    const lastKey = format(range.end, "yyyy-MM");
    let cursor = startOfMonth(range.start);
    let guard = 0;
    while (guard < 24 && format(cursor, "yyyy-MM") <= lastKey) {
      keys.push(format(cursor, "yyyy-MM"));
      points.push({
        label: format(cursor, "MMM", { locale: idLocale }),
        income: 0,
        expense: 0,
      });
      cursor = addMonths(cursor, 1);
      guard++;
    }
  }

  for (const t of transactions) {
    if (t.type !== "income" && t.type !== "expense") continue;
    const key = format(safeDate(t.date), daily ? "yyyy-MM-dd" : "yyyy-MM");
    const idx = keys.indexOf(key);
    if (idx === -1) continue;
    if (t.type === "income") points[idx].income += t.amount;
    else points[idx].expense += t.amount;
  }

  return points;
}

// ---- Sub komponen (module-level) ----

interface TooltipItem {
  name?: string | number;
  value?: number | string;
  color?: string;
  payload?: { fill?: string };
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipItem[];
  label?: string | number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="card-soft rounded-[12px] p-3 shadow-md">
      {label != null && label !== "" && (
        <p className="text-xs font-bold text-foreground">{label}</p>
      )}
      <div className={cn("space-y-1.5", label != null && label !== "" && "mt-2")}>
        {payload.map((p, i) => {
          const color = p.color ?? p.payload?.fill ?? "var(--primary)";
          return (
            <div key={i} className="flex items-center gap-2">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: color }}
              />
              <span className="text-[11px] text-muted-foreground">{p.name}</span>
              <span className="ml-auto pl-3 text-[11px] font-semibold text-foreground">
                {formatIDR(Number(p.value ?? 0))}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
      <span className="text-[11px] font-medium text-muted-foreground">{label}</span>
    </span>
  );
}

function ChartLegend() {
  return (
    <div className="flex items-center gap-4">
      <LegendDot color={COLOR_INCOME} label="Pemasukan" />
      <LegendDot color={COLOR_EXPENSE} label="Pengeluaran" />
    </div>
  );
}

interface SummaryCardProps {
  label: string;
  value: string;
  sublabel?: string;
  color: string;
  icon: LucideIcon;
}

function SummaryCard({ label, value, sublabel, color, icon: Ico }: SummaryCardProps) {
  return (
    <div className="card-soft rounded-[20px] p-4">
      <div className="flex items-center gap-2">
        <span
          className="flex size-7 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: `${color}1F` }}
        >
          <Ico className="size-3.5" style={{ color }} strokeWidth={2.2} />
        </span>
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
      </div>
      <p className="mt-3 truncate text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
        {value}
      </p>
      {sublabel && <p className="mt-0.5 text-[11px] text-muted-foreground">{sublabel}</p>}
    </div>
  );
}

export default function StatisticsPage() {
  const transactions = useFinanceStore((s) => s.transactions);
  const categories = useFinanceStore((s) => s.categories);

  const [period, setPeriod] = useState<StatPeriod>("monthly");
  const [customFrom, setCustomFrom] = useState<string | null>(null);
  const [customTo, setCustomTo] = useState<string | null>(null);

  const range = useMemo<Range>(() => {
    const now = new Date();
    switch (period) {
      case "weekly":
        return { start: startOfDay(addDays(now, -6)), end: endOfDay(now) };
      case "monthly":
        return { start: startOfMonth(addMonths(now, -5)), end: endOfMonth(now) };
      case "quarter":
        return last3MonthsRange(now);
      case "yearly":
        return thisYearRange(now);
      case "custom": {
        if (customFrom && customTo) {
          let a = safeDate(customFrom);
          let b = safeDate(customTo);
          if (a > b) {
            const tmp = a;
            a = b;
            b = tmp;
          }
          return { start: startOfDay(a), end: endOfDay(b) };
        }
        if (customFrom) return { start: startOfDay(safeDate(customFrom)), end: endOfDay(now) };
        if (customTo) return { start: startOfMonth(safeDate(customTo)), end: endOfDay(safeDate(customTo)) };
        return thisMonthRange(now);
      }
    }
  }, [period, customFrom, customTo]);

  const rangeLabel = useMemo(() => {
    const now = new Date();
    switch (period) {
      case "weekly":
        return "7 hari terakhir";
      case "monthly":
        return "6 bulan terakhir";
      case "quarter":
        return "3 bulan terakhir";
      case "yearly":
        return `Tahun ${format(now, "yyyy")}`;
      case "custom":
        if (customFrom && customTo) return `${fmtDate(customFrom)} – ${fmtDate(customTo)}`;
        if (customFrom) return `Sejak ${fmtDate(customFrom)}`;
        if (customTo) return `Sampai ${fmtDate(customTo)}`;
        return "Bulan ini";
    }
  }, [period, customFrom, customTo]);

  const totals = useMemo(
    () => ({
      income: sumIncome(transactions, range),
      expense: sumExpense(transactions, range),
    }),
    [transactions, range]
  );

  const series = useMemo(
    () => buildSeries(transactions, period, range),
    [transactions, period, range]
  );

  const donutData = useMemo<DonutItem[]>(() => {
    const byCat = expenseByCategory(transactions, range, categories);
    const top = byCat.slice(0, 8);
    const restTotal = byCat.slice(8).reduce((s, r) => s + r.amount, 0);
    const data: DonutItem[] = top.map((r) => ({
      name: r.category.name,
      value: r.amount,
      color: r.category.color,
      category: r.category,
    }));
    if (restTotal > 0) data.push({ name: "Lainnya", value: restTotal, color: COLOR_OTHER });
    return data;
  }, [transactions, categories, range]);

  const avgDivisor = useMemo(() => {
    if (period === "weekly") return 7;
    if (period === "custom") return Math.max(differenceInCalendarDays(range.end, range.start) + 1, 1);
    return Math.max(differenceInCalendarMonths(range.end, range.start) + 1, 1);
  }, [period, range]);

  const avgLabel = period === "weekly" || period === "custom" ? "per hari" : "per bulan";
  const net = totals.income - totals.expense;
  const hasData = totals.income > 0 || totals.expense > 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Statistik & Analisis"
        description="Analisis pemasukan dan pengeluaran berdasarkan periode."
      />

      {/* ==== FILTER PERIODE ==== */}
      <section className="card-soft rounded-[20px] p-4" aria-label="Filter periode">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] font-semibold text-foreground">Periode</p>
          <p className="truncate text-[11px] font-medium text-muted-foreground">{rangeLabel}</p>
        </div>
        <div className="mt-3 flex flex-wrap gap-1 rounded-[14px] bg-secondary p-1">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              onClick={() => setPeriod(opt.key)}
              className={cn(
                "rounded-[10px] px-3.5 py-2 text-xs font-semibold transition-colors",
                period === opt.key
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {period === "custom" && (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DatePicker
              value={customFrom ?? undefined}
              onChange={setCustomFrom}
              placeholder="Dari tanggal"
            />
            <DatePicker
              value={customTo ?? undefined}
              onChange={setCustomTo}
              placeholder="Sampai tanggal"
              disabledBefore={customFrom ? safeDate(customFrom) : undefined}
            />
          </div>
        )}
      </section>

      {/* ==== RINGKASAN ==== */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryCard
          label="Total Pemasukan"
          value={formatIDR(totals.income)}
          color={COLOR_INCOME}
          icon={ArrowDownLeft}
        />
        <SummaryCard
          label="Total Pengeluaran"
          value={formatIDR(totals.expense)}
          color={COLOR_EXPENSE}
          icon={ArrowUpRight}
        />
        <SummaryCard
          label="Selisih (Net)"
          value={formatIDR(net)}
          sublabel={net >= 0 ? "Surplus periode ini" : "Defisit periode ini"}
          color={net >= 0 ? COLOR_INCOME : COLOR_EXPENSE}
          icon={Scale}
        />
        <SummaryCard
          label="Rata-rata Pengeluaran"
          value={formatIDR(totals.expense / avgDivisor)}
          sublabel={avgLabel}
          color="#2589D8"
          icon={Gauge}
        />
      </div>

      {/* ==== CHART ==== */}
      {!hasData ? (
        <div className="card-soft rounded-[20px]">
          <EmptyState
            icon={ChartColumn}
            title="Belum ada data pada periode ini"
            description="Coba pilih periode lain atau catat transaksi baru untuk melihat analisis."
          />
        </div>
      ) : (
        <>
          {/* Pemasukan vs Pengeluaran */}
          <section className="card-soft rounded-[20px] p-5" aria-label="Grafik pemasukan vs pengeluaran">
            <SectionHeader title="Pemasukan vs Pengeluaran" action={<ChartLegend />} />
            <div className="mt-4">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={series} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="var(--border)" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tickFormatter={(v: number) => formatCompactIDR(v)}
                    tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                    width={44}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(23,25,29,0.04)" }}
                    content={<ChartTooltip />}
                  />
                  <Bar dataKey="income" name="Pemasukan" fill={COLOR_INCOME} barSize={14} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Pengeluaran" fill={COLOR_EXPENSE} barSize={14} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Pengeluaran per Kategori */}
          <section className="card-soft rounded-[20px] p-5" aria-label="Pengeluaran per kategori">
            <SectionHeader title="Pengeluaran per Kategori" />
            <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="relative">
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius="60%"
                      outerRadius="85%"
                      paddingAngle={2}
                    >
                      {donutData.map((d) => (
                        <Cell key={d.name} fill={d.color} stroke="var(--card)" strokeWidth={2} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-[11px] font-medium text-muted-foreground">Total Pengeluaran</p>
                  <p className="mt-0.5 text-base font-extrabold tracking-tight text-foreground sm:text-lg">
                    {formatIDR(totals.expense)}
                  </p>
                </div>
              </div>
              <div className="thin-scroll max-h-[248px] space-y-2.5 overflow-y-auto pr-1">
                {donutData.map((d) => (
                  <div key={d.name} className="flex items-center gap-2.5">
                    <CategoryIcon category={d.category} size="sm" />
                    <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-foreground">
                      {d.name}
                    </p>
                    <div className="text-right">
                      <p className="text-[13px] font-bold text-foreground">{formatIDR(d.value)}</p>
                      <p className="text-[11px] font-semibold text-muted-foreground">
                        {Math.round((d.value / totals.expense) * 100)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
