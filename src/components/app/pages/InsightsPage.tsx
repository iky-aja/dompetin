"use client";

import { useMemo } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CircleCheck,
  Lightbulb,
  Sparkles,
  Target,
  TriangleAlert,
} from "lucide-react";
import { useFinanceStore, useUiStore } from "@/lib/store";
import {
  thisMonthRange,
  lastMonthRange,
  sumIncome,
  sumExpense,
  expenseByCategory,
  budgetSpent,
  budgetLevel,
  goalProgress,
  dateInRange,
  type Range,
} from "@/lib/finance";
import { formatIDR, changePct, safeDate } from "@/lib/format";
import { PageHeader, ProgressBar, SectionHeader } from "@/components/app/common/PageHeader";
import { EmptyState } from "@/components/app/common/EmptyState";
import { CategoryIcon } from "@/components/app/common/CategoryIcon";
import { cn } from "@/lib/utils";
import { differenceInCalendarDays } from "date-fns";

// ============================================================
// PAGE: Insight Keuangan — ringkasan otomatis dari data bulan
// ini vs bulan lalu (semua angka dihitung dari store)
// ============================================================

const COLOR_SUCCESS = "#55B879";
const COLOR_WARNING = "#E9AC49";
const COLOR_DANGER = "#E56C6C";

interface IncreaseRow {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  delta: number;
  pct: number;
}

interface BudgetRow {
  id: string;
  name: string;
  pct: number;
  level: "safe" | "warn" | "over";
  remaining: number;
}

function savingsRateMeta(rate: number): { color: string; sentence: string } {
  if (rate >= 20) {
    return {
      color: COLOR_SUCCESS,
      sentence: "Kondisi keuangan sehat. Pemasukan Anda jauh lebih besar dari pengeluaran.",
    };
  }
  if (rate >= 0) {
    return {
      color: COLOR_WARNING,
      sentence: "Masih ada sisa pemasukan, namun rasio menabung bisa ditingkatkan lagi.",
    };
  }
  return {
    color: COLOR_DANGER,
    sentence: "Pengeluaran melebihi pemasukan bulan ini. Perlu penyesuaian agar tidak defisit.",
  };
}

// ---- Sub komponen (module-level) ----

function ChangeChip({ change, positiveIsGood }: { change: number | null; positiveIsGood: boolean }) {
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
      {up ? (
        <ArrowUpRight className="size-3" strokeWidth={2.5} />
      ) : (
        <ArrowDownLeft className="size-3" strokeWidth={2.5} />
      )}
      {Math.abs(Math.round(change))}% vs bulan lalu
    </p>
  );
}

export default function InsightsPage() {
  const transactions = useFinanceStore((s) => s.transactions);
  const categories = useFinanceStore((s) => s.categories);
  const budgets = useFinanceStore((s) => s.budgets);
  const savingsGoals = useFinanceStore((s) => s.savingsGoals);
  const openTxModal = useUiStore((s) => s.openTxModal);

  const insight = useMemo(() => {
    const thisMonth = thisMonthRange();
    const lastMonth = lastMonthRange();

    const countInRange = (range: Range) =>
      transactions.filter(
        (t) => (t.type === "income" || t.type === "expense") && dateInRange(t.date, range)
      ).length;

    const incomeNow = sumIncome(transactions, thisMonth);
    const expenseNow = sumExpense(transactions, thisMonth);
    const incomePrev = sumIncome(transactions, lastMonth);
    const expensePrev = sumExpense(transactions, lastMonth);
    const net = incomeNow - expenseNow;

    const topCat = expenseByCategory(transactions, thisMonth, categories)[0] ?? null;

    // Kategori dengan kenaikan pengeluaran (bulan ini > bulan lalu)
    const nowByCat = expenseByCategory(transactions, thisMonth, categories);
    const prevByCat = new Map(
      expenseByCategory(transactions, lastMonth, categories).map((r) => [r.category.id, r.amount])
    );
    const increases: IncreaseRow[] = nowByCat
      .map((r) => {
        const prev = prevByCat.get(r.category.id) ?? 0;
        return {
          categoryId: r.category.id,
          name: r.category.name,
          icon: r.category.icon,
          color: r.category.color,
          delta: r.amount - prev,
          pct: prev > 0 ? ((r.amount - prev) / prev) * 100 : 0,
          prev,
        };
      })
      .filter((r) => r.prev > 0 && r.delta > 0)
      .sort((a, b) => b.delta - a.delta)
      .slice(0, 3)
      .map(({ categoryId, name, icon, color, delta, pct }) => ({ categoryId, name, icon, color, delta, pct }));

    // Status anggaran
    const budgetRows: BudgetRow[] = budgets
      .map((b) => {
        const spent = budgetSpent(transactions, b);
        const { pct, level, remaining } = budgetLevel(spent, b.amount);
        const category = categories.find((c) => c.id === b.categoryId);
        return {
          id: b.id,
          name: category?.name ?? "Kategori",
          pct,
          level,
          remaining,
        };
      })
      .sort((a, b) => b.pct - a.pct);
    const warnBudgets = budgetRows.filter((r) => r.pct >= 80);
    const overBudget = budgetRows.find((r) => r.level === "over");

    // Kesehatan keuangan: tingkat tabungan
    const savingsRate = incomeNow > 0 ? ((incomeNow - expenseNow) / incomeNow) * 100 : null;

    // Target tabungan yang tertinggal dengan deadline dekat (< 3 bulan)
    const urgentGoals = savingsGoals
      .map((g) => ({ goal: g, ...goalProgress(g) }))
      .filter((r) => {
        const daysLeft = differenceInCalendarDays(safeDate(r.goal.deadline), new Date());
        return r.pct < 25 && daysLeft >= 0 && daysLeft <= 90;
      });

    // Rekomendasi
    const recs: string[] = [];
    if (topCat && topCat.pct > 35) {
      recs.push(
        `Pengeluaran ${topCat.category.name} menguasai ${Math.round(topCat.pct)}% pengeluaran bulan ini. Pertimbangkan membuat anggaran khusus.`
      );
    }
    if (expenseNow > incomeNow && incomeNow > 0) {
      recs.push("Pengeluaran melebihi pemasukan bulan ini. Evaluasi pengeluaran non-esensial.");
    }
    if (overBudget) {
      recs.push(
        `Anggaran ${overBudget.name} sudah terlampaui. Tahan pengeluaran kategori ini sisa bulan.`
      );
    }
    if (savingsRate !== null && savingsRate >= 20) {
      recs.push("Kebiasaan menabung Anda bagus! Pertahankan minimal 20% pemasukan.");
    }
    for (const r of urgentGoals.slice(0, 1)) {
      recs.push(
        `Target ${r.goal.name} baru ${Math.round(r.pct)}% dengan deadline dekat. Tambah setoran rutin.`
      );
    }
    if (recs.length === 0) {
      recs.push("Data bulan ini masih sedikit. Terus catat transaksi untuk insight lebih akurat.");
    }

    return {
      hasData: countInRange(thisMonth) > 0 || countInRange(lastMonth) > 0,
      incomeNow,
      expenseNow,
      incomeChange: changePct(incomeNow, incomePrev),
      expenseChange: changePct(expenseNow, expensePrev),
      net,
      topCat,
      increases,
      hasBudgets: budgets.length > 0,
      warnBudgets,
      savingsRate,
      recs: recs.slice(0, 4),
    };
  }, [transactions, categories, budgets, savingsGoals]);

  const rateMeta =
    insight.savingsRate !== null ? savingsRateMeta(insight.savingsRate) : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Insight Keuangan"
        description="Ringkasan otomatis berdasarkan data transaksi Anda."
      />

      {!insight.hasData ? (
        <div className="card-soft rounded-[20px]">
          <EmptyState
            icon={Sparkles}
            title="Belum ada data untuk dianalisis"
            description="Catat transaksi pada bulan ini atau bulan lalu untuk melihat insight keuangan otomatis."
            actionLabel="Tambah Transaksi"
            onAction={() => openTxModal({ type: "expense" })}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* ==== HERO: Kategori pengeluaran terbesar ==== */}
          <section
            className="card-soft rounded-[20px] p-5 lg:col-span-2"
            aria-label="Kategori pengeluaran terbesar"
          >
            <SectionHeader title="Kategori Pengeluaran Terbesar" />
            {insight.topCat ? (
              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                <CategoryIcon category={insight.topCat.category} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="text-base font-bold tracking-tight text-foreground">
                      {insight.topCat.category.name}
                    </p>
                    <p
                      className="text-xl font-extrabold tracking-tight"
                      style={{ color: insight.topCat.category.color }}
                    >
                      {formatIDR(insight.topCat.amount)}
                    </p>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {Math.round(insight.topCat.pct)}% dari total pengeluaran bulan ini
                  </p>
                  <ProgressBar
                    className="mt-3"
                    value={insight.topCat.pct}
                    color={insight.topCat.category.color}
                  />
                </div>
              </div>
            ) : (
              <p className="mt-3 text-[13px] text-muted-foreground">
                Belum ada pengeluaran tercatat bulan ini.
              </p>
            )}
          </section>

          {/* ==== Bulan ini vs bulan lalu ==== */}
          <section className="card-soft rounded-[20px] p-5" aria-label="Bulan ini vs bulan lalu">
            <SectionHeader title="Bulan Ini vs Bulan Lalu" />
            <div className="mt-4 grid grid-cols-2">
              <div className="pr-4">
                <p className="text-xs font-medium text-muted-foreground">Pemasukan</p>
                <p className="mt-1.5 truncate text-lg font-bold tracking-tight text-foreground">
                  {formatIDR(insight.incomeNow)}
                </p>
                <ChangeChip change={insight.incomeChange} positiveIsGood />
              </div>
              <div className="border-l border-border pl-4">
                <p className="text-xs font-medium text-muted-foreground">Pengeluaran</p>
                <p className="mt-1.5 truncate text-lg font-bold tracking-tight text-foreground">
                  {formatIDR(insight.expenseNow)}
                </p>
                <ChangeChip change={insight.expenseChange} positiveIsGood={false} />
              </div>
            </div>
            <div className="mt-4 border-t border-border pt-3">
              {insight.net >= 0 ? (
                <p className="text-[13px] font-semibold text-success">
                  Surplus {formatIDR(insight.net)} bulan ini
                </p>
              ) : (
                <p className="text-[13px] font-semibold text-danger">
                  Defisit {formatIDR(Math.abs(insight.net))} bulan ini
                </p>
              )}
            </div>
          </section>

          {/* ==== Kategori dengan kenaikan ==== */}
          <section className="card-soft rounded-[20px] p-5" aria-label="Kategori dengan kenaikan">
            <SectionHeader title="Kategori dengan Kenaikan" />
            {insight.increases.length === 0 ? (
              <p className="mt-4 text-[13px] text-muted-foreground">
                Tidak ada kategori dengan kenaikan pengeluaran dibanding bulan lalu.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {insight.increases.map((r) => (
                  <div key={r.categoryId} className="flex items-center gap-2.5">
                    <CategoryIcon
                      category={{ id: r.categoryId, name: r.name, type: "expense", icon: r.icon, color: r.color, isDefault: false }}
                      size="sm"
                    />
                    <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-foreground">
                      {r.name}
                    </p>
                    <span className="shrink-0 text-[13px] font-bold text-danger">
                      +{formatIDR(r.delta)}
                    </span>
                    <span className="shrink-0 rounded-full bg-danger/10 px-2 py-0.5 text-[11px] font-bold text-danger">
                      +{Math.round(r.pct)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ==== Status anggaran ==== */}
          <section className="card-soft rounded-[20px] p-5" aria-label="Status anggaran">
            <SectionHeader title="Status Anggaran" />
            {!insight.hasBudgets ? (
              <div className="mt-4 flex items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary">
                  <Target className="size-4 text-muted-foreground" strokeWidth={1.8} />
                </span>
                <p className="text-[13px] text-muted-foreground">Belum ada anggaran yang dibuat.</p>
              </div>
            ) : insight.warnBudgets.length === 0 ? (
              <div className="mt-4 flex items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-success/15">
                  <CircleCheck className="size-4 text-success" strokeWidth={1.8} />
                </span>
                <p className="text-[13px] font-medium text-foreground">Semua anggaran aman</p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {insight.warnBudgets.map((r) => {
                  const over = r.level === "over";
                  return (
                    <div
                      key={r.id}
                      className={cn(
                        "flex items-center gap-2.5 rounded-[12px] p-2.5",
                        over ? "bg-danger/10" : "bg-warning/10"
                      )}
                    >
                      <TriangleAlert
                        className={cn("size-4 shrink-0", over ? "text-danger" : "text-warning")}
                        strokeWidth={2}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-foreground">{r.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          terpakai {Math.round(r.pct)}% •{" "}
                          {r.remaining >= 0
                            ? `sisa ${formatIDR(r.remaining)}`
                            : `lewat ${formatIDR(Math.abs(r.remaining))}`}
                        </p>
                      </div>
                      <span className={cn("shrink-0 text-xs font-bold", over ? "text-danger" : "text-warning")}>
                        {Math.round(r.pct)}%
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* ==== Kesehatan keuangan ==== */}
          <section className="card-soft rounded-[20px] p-5" aria-label="Kesehatan keuangan">
            <SectionHeader title="Kesehatan Keuangan" />
            {insight.savingsRate === null || !rateMeta ? (
              <p className="mt-4 text-[13px] text-muted-foreground">
                Belum ada pemasukan tercatat bulan ini.
              </p>
            ) : (
              <>
                <div className="mt-4 flex items-end justify-between gap-3">
                  <p
                    className="text-[34px] font-extrabold leading-none tracking-tight"
                    style={{ color: rateMeta.color }}
                  >
                    {Math.round(insight.savingsRate)}%
                  </p>
                  <p className="pb-1 text-[11px] font-medium text-muted-foreground">tingkat tabungan</p>
                </div>
                <ProgressBar className="mt-4" value={insight.savingsRate} color={rateMeta.color} />
                <p className="mt-3 text-[13px] leading-relaxed text-foreground">{rateMeta.sentence}</p>
              </>
            )}
          </section>

          {/* ==== Rekomendasi ==== */}
          <section className="card-soft rounded-[20px] p-5" aria-label="Rekomendasi">
            <SectionHeader title="Rekomendasi" />
            <ul className="mt-4 space-y-3">
              {insight.recs.map((text, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-warning/15">
                    <Lightbulb className="size-3.5 text-warning" strokeWidth={2} />
                  </span>
                  <p className="text-[13px] leading-relaxed text-foreground">{text}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
