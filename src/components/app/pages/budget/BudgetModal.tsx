"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AmountInput } from "@/components/app/common/AmountInput";
import { Field } from "@/components/app/common/PageHeader";
import { useFinanceStore } from "@/lib/store";
import { formatIDR, formatAmountInput } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Budget } from "@/lib/types";

// ============================================================
// BudgetModal — tambah/edit anggaran
// Form di-remount via `key` saat sumber berubah (pola React 19)
// ============================================================

interface BudgetModalProps {
  open: boolean;
  editing: Budget | null;
  onClose: () => void;
}

export function BudgetModal({ open, editing, onClose }: BudgetModalProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent aria-describedby={undefined} className="max-h-[85vh] overflow-y-auto rounded-[20px] p-6 thin-scroll sm:max-w-[440px]">
        {open && (
          <BudgetForm
            key={editing?.id ?? "new"}
            editing={editing}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface BudgetFormProps {
  editing: Budget | null;
  onClose: () => void;
}

function BudgetForm({ editing, onClose }: BudgetFormProps) {
  const categories = useFinanceStore((s) => s.categories);
  const budgets = useFinanceStore((s) => s.budgets);
  const addBudget = useFinanceStore((s) => s.addBudget);
  const updateBudget = useFinanceStore((s) => s.updateBudget);

  const [categoryId, setCategoryId] = useState(editing?.categoryId ?? "");
  const [amount, setAmount] = useState(editing ? formatAmountInput(editing.amount) : "");
  const [amountNum, setAmountNum] = useState(editing?.amount ?? 0);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Kategori pengeluaran yang belum dipakai anggaran lain
  const availableCategories = useMemo(() => {
    return categories.filter((c) => {
      if (c.type !== "expense") return false;
      if (editing && c.id === editing.categoryId) return true;
      return !budgets.some((b) => b.categoryId === c.id);
    });
  }, [categories, budgets, editing]);

  function submit() {
    const errs: Record<string, string> = {};
    if (!categoryId) errs.categoryId = "Pilih kategori";
    if (amountNum <= 0) errs.amount = "Nominal harus lebih dari 0";
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error("Periksa kembali form anggaran");
      return;
    }
    if (editing) {
      updateBudget(editing.id, { categoryId, amount: amountNum });
      toast.success("Anggaran berhasil diperbarui");
    } else {
      addBudget(categoryId, amountNum);
      toast.success(`Anggaran ${formatIDR(amountNum)} berhasil dibuat`);
    }
    onClose();
  }

  return (
    <div>
      <DialogTitle className="pr-8 text-lg font-bold">
        {editing ? "Edit Anggaran" : "Buat Anggaran"}
      </DialogTitle>
      <p className="mt-1 text-[13px] text-muted-foreground">
        {editing
          ? "Perbarui batas pengeluaran bulanan kategori ini."
          : "Tetapkan batas pengeluaran bulanan per kategori."}
      </p>

      {/* Kategori */}
      <div className="mt-5">
        <Field label="Kategori" required error={errors.categoryId} hint="Bulanan, direset setiap awal bulan">
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className={cn(
              "h-11 w-full rounded-[12px] border bg-card px-3 text-sm text-foreground outline-none transition-all focus:ring-[3px]",
              errors.categoryId
                ? "border-danger/70 focus:ring-danger/15"
                : "border-border focus:ring-primary/15"
            )}
          >
            <option value="">Pilih kategori pengeluaran</option>
            {availableCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {/* Nominal anggaran */}
      <div className="mt-4">
        <Field label="Nominal anggaran" required error={errors.amount}>
          <AmountInput
            value={amount}
            onChange={(v, n) => {
              setAmount(v);
              setAmountNum(n);
            }}
            error={!!errors.amount}
            size="md"
          />
        </Field>
      </div>

      {/* Periode */}
      <div className="mt-4">
        <Field label="Periode">
          <select
            disabled
            value="monthly"
            className="h-11 w-full cursor-not-allowed rounded-[12px] border border-border bg-secondary px-3 text-sm font-medium text-muted-foreground outline-none"
          >
            <option value="monthly">Bulanan</option>
          </select>
        </Field>
      </div>

      {/* Aksi */}
      <div className="mt-6 flex gap-2.5">
        <Button
          variant="outline"
          onClick={onClose}
          className="h-11 flex-1 rounded-xl border-border bg-transparent text-sm font-semibold hover:bg-secondary"
        >
          Batal
        </Button>
        <Button onClick={submit} className="h-11 flex-1 rounded-xl bg-primary text-sm font-semibold">
          {editing ? "Simpan Perubahan" : "Simpan"}
        </Button>
      </div>
    </div>
  );
}
