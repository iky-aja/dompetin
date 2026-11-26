"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  MoreVertical,
  Pencil,
  Plus,
  Target,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageHeader, ProgressBar } from "@/components/app/common/PageHeader";
import { EmptyState } from "@/components/app/common/EmptyState";
import { CategoryIcon } from "@/components/app/common/CategoryIcon";
import { ConfirmDialog } from "@/components/app/common/ConfirmDialog";
import { BudgetModal } from "./budget/BudgetModal";
import { useFinanceStore } from "@/lib/store";
import { budgetLevel, budgetSpent, type BudgetLevel } from "@/lib/finance";
import { formatIDR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Budget, Category } from "@/lib/types";

// ============================================================
// PAGE: Anggaran — batas pengeluaran bulanan per kategori
// ============================================================

const LEVEL_COLOR: Record<BudgetLevel, string> = {
  safe: "#55B879",
  warn: "#E9AC49",
  over: "#E56C6C",
};

interface BudgetRow {
  budget: Budget;
  category: Category | undefined;
  spent: number;
  level: BudgetLevel;
  pct: number;
  remaining: number;
}

export default function BudgetPage() {
  const budgets = useFinanceStore((s) => s.budgets);
  const categories = useFinanceStore((s) => s.categories);
  const transactions = useFinanceStore((s) => s.transactions);
  const deleteBudget = useFinanceStore((s) => s.deleteBudget);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Budget | null>(null);

  const rows = useMemo<BudgetRow[]>(
    () =>
      budgets
        .map((b) => {
          const spent = budgetSpent(transactions, b);
          return {
            budget: b,
            category: categories.find((c) => c.id === b.categoryId),
            spent,
            ...budgetLevel(spent, b.amount),
          };
        })
        .sort((a, b) => b.pct - a.pct),
    [budgets, categories, transactions]
  );

  const totals = useMemo(() => {
    const limit = budgets.reduce((s, b) => s + b.amount, 0);
    const spent = rows.reduce((s, r) => s + r.spent, 0);
    return { limit, spent, remaining: limit - spent };
  }, [budgets, rows]);

  const attention = rows.filter((r) => r.level !== "safe");
  const overCount = rows.filter((r) => r.level === "over").length;
  const warnCount = rows.filter((r) => r.level === "warn").length;

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(budget: Budget) {
    setEditing(budget);
    setModalOpen(true);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    deleteBudget(deleteTarget.id);
    setDeleteTarget(null);
    toast.success("Anggaran berhasil dihapus");
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Anggaran"
        description="Atur batas pengeluaran bulanan per kategori."
        actions={
          <button
            onClick={openCreate}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="size-4" />
            Buat Anggaran
          </button>
        }
      />

      {budgets.length === 0 ? (
        <div className="card-soft rounded-[20px]">
          <EmptyState
            icon={Target}
            title="Belum ada anggaran"
            description="Buat anggaran untuk mengontrol pengeluaran bulanan Anda per kategori."
            actionLabel="Buat Anggaran"
            onAction={openCreate}
          />
        </div>
      ) : (
        <>
          {/* Banner peringatan */}
          {attention.length > 0 && (
            <div className="flex items-start gap-3 rounded-[14px] bg-warning/10 p-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-warning/20">
                <TriangleAlert className="size-4 text-warning" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-foreground">
                  {attention.length} anggaran perlu perhatian Anda
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {[
                    overCount > 0 ? `${overCount} terlampaui` : null,
                    warnCount > 0 ? `${warnCount} hampir habis` : null,
                  ]
                    .filter(Boolean)
                    .join(" • ")}
                </p>
              </div>
            </div>
          )}

          {/* Ringkasan total */}
          <div className="card-soft grid grid-cols-3 divide-x divide-border rounded-[20px] py-4">
            <SummaryBlock label="Total Batas" value={formatIDR(totals.limit)} />
            <SummaryBlock label="Terpakai" value={formatIDR(totals.spent)} />
            <SummaryBlock
              label="Sisa"
              value={formatIDR(totals.remaining)}
              tone={totals.remaining < 0 ? "danger" : "default"}
            />
          </div>

          {/* Grid kartu anggaran */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((row) => (
              <BudgetCard
                key={row.budget.id}
                row={row}
                onEdit={() => openEdit(row.budget)}
                onDelete={() => setDeleteTarget(row.budget)}
              />
            ))}
          </div>
        </>
      )}

      <BudgetModal open={modalOpen} editing={editing} onClose={() => setModalOpen(false)} />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Hapus anggaran ini?"
        description="Riwayat transaksi tidak terpengaruh."
        confirmLabel="Hapus"
        onConfirm={confirmDelete}
      />
    </div>
  );
}

// ---- Sub komponen ----

function SummaryBlock({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "danger";
}) {
  return (
    <div className="min-w-0 px-3 text-center">
      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 truncate text-[13px] font-bold tracking-tight sm:text-sm",
          tone === "danger" ? "text-danger" : "text-foreground"
        )}
      >
        {value}
      </p>
    </div>
  );
}

function BudgetCard({
  row,
  onEdit,
  onDelete,
}: {
  row: BudgetRow;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const color = LEVEL_COLOR[row.level];
  return (
    <div className="card-soft rounded-[20px] p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <CategoryIcon category={row.category} size="md" />
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="truncate text-sm font-bold text-foreground">
            {row.category?.name ?? "Kategori"}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {formatIDR(row.spent)} dari {formatIDR(row.budget.amount)}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label={`Menu anggaran ${row.category?.name ?? ""}`}
            >
              <MoreVertical className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="rounded-[12px]">
            <DropdownMenuItem onClick={onEdit} className="gap-2 text-[13px] font-medium">
              <Pencil className="size-3.5" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onClick={onDelete}
              className="gap-2 text-[13px] font-medium"
            >
              <Trash2 className="size-3.5" />
              Hapus
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ProgressBar className="mt-3.5" value={row.pct} color={color} />

      <div className="mt-2.5 flex items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-xs font-semibold" style={{ color }}>
          {row.remaining >= 0
            ? `Sisa ${formatIDR(row.remaining)}`
            : `Lewat ${formatIDR(Math.abs(row.remaining))}`}
        </p>
        {row.level === "warn" && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-semibold text-warning">
            <TriangleAlert className="size-3" strokeWidth={2.2} />
            Hampir habis
          </span>
        )}
        {row.level === "over" && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-danger/15 px-2 py-0.5 text-[10px] font-semibold text-danger">
            <TriangleAlert className="size-3" strokeWidth={2.2} />
            Terlampaui
          </span>
        )}
        <p className="shrink-0 text-sm font-bold" style={{ color }}>
          {Math.round(row.pct)}%
        </p>
      </div>
    </div>
  );
}
