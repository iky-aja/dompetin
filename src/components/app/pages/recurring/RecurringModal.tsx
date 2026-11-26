"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AmountInput } from "@/components/app/common/AmountInput";
import { DatePicker } from "@/components/app/common/DatePicker";
import { Field } from "@/components/app/common/PageHeader";
import { useFinanceStore } from "@/lib/store";
import { formatAmountInput } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Frequency, Recurring } from "@/lib/types";

// ============================================================
// RecurringModal — tambah/edit jadwal transaksi berulang
// Form di-remount via `key` saat sumber berubah (pola React 19)
// ============================================================

export const FREQ_LABEL: Record<Frequency, string> = {
  daily: "Harian",
  weekly: "Mingguan",
  monthly: "Bulanan",
  yearly: "Tahunan",
};

const FREQ_OPTIONS: Frequency[] = ["daily", "weekly", "monthly", "yearly"];

interface RecurringModalProps {
  open: boolean;
  editing: Recurring | null;
  onClose: () => void;
}

export function RecurringModal({ open, editing, onClose }: RecurringModalProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent aria-describedby={undefined} className="max-h-[85vh] overflow-y-auto rounded-[20px] p-6 thin-scroll sm:max-w-[440px]">
        {open && (
          <RecurringForm
            key={editing?.id ?? "new"}
            editing={editing}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface RecurringFormProps {
  editing: Recurring | null;
  onClose: () => void;
}

function RecurringForm({ editing, onClose }: RecurringFormProps) {
  const categories = useFinanceStore((s) => s.categories);
  const wallets = useFinanceStore((s) => s.wallets);
  const addRecurring = useFinanceStore((s) => s.addRecurring);
  const updateRecurring = useFinanceStore((s) => s.updateRecurring);

  const [type, setType] = useState<"income" | "expense">(editing?.type ?? "expense");
  const [amount, setAmount] = useState(editing ? formatAmountInput(editing.amount) : "");
  const [amountNum, setAmountNum] = useState(editing?.amount ?? 0);
  const [description, setDescription] = useState(editing?.description ?? "");
  const [categoryId, setCategoryId] = useState(editing?.categoryId ?? "");
  const [walletId, setWalletId] = useState(editing?.walletId ?? wallets[0]?.id ?? "");
  const [frequency, setFrequency] = useState<Frequency>(editing?.frequency ?? "monthly");
  const [startDate, setStartDate] = useState(editing?.startDate ?? new Date().toISOString());
  // Saat membuat jadwal baru: default tanpa tanggal berakhir
  const [hasEndDate, setHasEndDate] = useState(editing ? !editing.endDate : true);
  const [endDate, setEndDate] = useState(editing?.endDate ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  function switchType(t: "income" | "expense") {
    setType(t);
    setCategoryId("");
    setErrors((e) => ({ ...e, categoryId: "" }));
  }

  function submit() {
    const errs: Record<string, string> = {};
    if (amountNum <= 0) errs.amount = "Nominal harus lebih dari 0";
    if (!description.trim()) errs.description = "Keterangan wajib diisi";
    if (!categoryId) errs.categoryId = "Pilih kategori";
    if (!walletId) errs.walletId = "Pilih dompet";
    if (!startDate) errs.startDate = "Pilih tanggal mulai";
    if (!hasEndDate) {
      if (!endDate) {
        errs.endDate = "Pilih tanggal berakhir";
      } else if (
        endDate.slice(0, 10) <= startDate.slice(0, 10)
      ) {
        errs.endDate = "Harus setelah tanggal mulai";
      }
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error("Periksa kembali form jadwal");
      return;
    }

    const payload = {
      type,
      amount: amountNum,
      description: description.trim(),
      categoryId,
      walletId,
      frequency,
      startDate,
      endDate: hasEndDate ? undefined : endDate,
      active: editing ? editing.active : true,
    };

    if (editing) {
      updateRecurring(editing.id, payload);
      toast.success("Jadwal berhasil diperbarui");
    } else {
      addRecurring(payload);
      toast.success("Jadwal berulang berhasil ditambahkan");
    }
    onClose();
  }

  return (
    <div>
      <DialogTitle className="pr-8 text-lg font-bold">
        {editing ? "Edit Jadwal" : "Tambah Jadwal"}
      </DialogTitle>
      <p className="mt-1 text-[13px] text-muted-foreground">
        {editing
          ? "Perbarui detail jadwal transaksi berulang."
          : "Buat transaksi otomatis yang berulang secara berkala."}
      </p>

      {/* Segmented tipe */}
      <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-[14px] bg-secondary p-1.5">
        <button
          type="button"
          onClick={() => switchType("expense")}
          className={cn(
            "h-10 rounded-[10px] text-sm font-semibold transition-all",
            type === "expense"
              ? "bg-card text-danger shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Pengeluaran
        </button>
        <button
          type="button"
          onClick={() => switchType("income")}
          className={cn(
            "h-10 rounded-[10px] text-sm font-semibold transition-all",
            type === "income"
              ? "bg-card text-success shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Pemasukan
        </button>
      </div>

      {/* Nominal */}
      <div className="mt-5">
        <Field label="Nominal" required error={errors.amount}>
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

      {/* Keterangan */}
      <div className="mt-4">
        <Field label="Keterangan" required error={errors.description}>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="cth: Gaji bulanan, Sewa kos"
            className={cn(
              "h-11 w-full rounded-[12px] border bg-card px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px]",
              errors.description
                ? "border-danger/70 focus:ring-danger/15"
                : "border-border focus:ring-primary/15"
            )}
          />
        </Field>
      </div>

      {/* Kategori & dompet */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Kategori" required error={errors.categoryId}>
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
            <option value="">Pilih kategori</option>
            {filteredCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Dompet" required error={errors.walletId}>
          <select
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            className={cn(
              "h-11 w-full rounded-[12px] border bg-card px-3 text-sm text-foreground outline-none transition-all focus:ring-[3px]",
              errors.walletId
                ? "border-danger/70 focus:ring-danger/15"
                : "border-border focus:ring-primary/15"
            )}
          >
            <option value="">Pilih dompet</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {/* Frekuensi & tanggal mulai */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Frekuensi" required>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as Frequency)}
            className="h-11 w-full rounded-[12px] border border-border bg-card px-3 text-sm text-foreground outline-none transition-all focus:ring-[3px] focus:ring-primary/15"
          >
            {FREQ_OPTIONS.map((f) => (
              <option key={f} value={f}>
                {FREQ_LABEL[f]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Tanggal mulai" required error={errors.startDate}>
          <DatePicker value={startDate} onChange={setStartDate} error={!!errors.startDate} />
        </Field>
      </div>

      {/* Tanggal berakhir */}
      <div className="mt-4">
        <Field label="Tanggal berakhir" error={errors.endDate} hint={hasEndDate ? "Jadwal berjalan tanpa batas waktu" : undefined}>
          <DatePicker
            value={hasEndDate ? undefined : endDate || undefined}
            onChange={(iso) => {
              setEndDate(iso);
              setHasEndDate(false);
            }}
            error={!!errors.endDate}
            placeholder={hasEndDate ? "Tanpa tanggal berakhir" : "Pilih tanggal berakhir"}
            className={cn(hasEndDate && "opacity-60")}
          />
          <label
            htmlFor="recurring-no-end"
            className="mt-2.5 flex w-fit cursor-pointer items-center gap-2.5"
          >
            <Checkbox
              id="recurring-no-end"
              checked={hasEndDate}
              onCheckedChange={(v) => {
                setHasEndDate(v === true);
                setErrors((e) => ({ ...e, endDate: "" }));
              }}
            />
            <span className="text-[13px] font-medium text-foreground">
              Tanpa tanggal berakhir
            </span>
          </label>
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
