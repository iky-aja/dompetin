"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AmountInput } from "@/components/app/common/AmountInput";
import { DatePicker } from "@/components/app/common/DatePicker";
import { Field } from "@/components/app/common/PageHeader";
import { IconByName, COLOR_PALETTE, ICON_KEYS, softColor } from "@/lib/icons";
import { useFinanceStore } from "@/lib/store";
import { formatAmountInput } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SavingsGoal } from "@/lib/types";

// ============================================================
// GoalModal — tambah/edit target tabungan
// Form di-remount via `key` saat sumber berubah (pola React 19)
// ============================================================

interface GoalModalProps {
  open: boolean;
  editing: SavingsGoal | null;
  onClose: () => void;
}

export function GoalModal({ open, editing, onClose }: GoalModalProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent aria-describedby={undefined} className="max-h-[85vh] overflow-y-auto rounded-[20px] p-6 thin-scroll sm:max-w-[440px]">
        {open && (
          <GoalForm
            key={editing?.id ?? "new"}
            editing={editing}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface GoalFormProps {
  editing: SavingsGoal | null;
  onClose: () => void;
}

function GoalForm({ editing, onClose }: GoalFormProps) {
  const addGoal = useFinanceStore((s) => s.addGoal);
  const updateGoal = useFinanceStore((s) => s.updateGoal);

  const [name, setName] = useState(editing?.name ?? "");
  const [targetAmount, setTargetAmount] = useState(editing ? formatAmountInput(editing.targetAmount) : "");
  const [targetNum, setTargetNum] = useState(editing?.targetAmount ?? 0);
  const [icon, setIcon] = useState(editing?.icon ?? "piggy-bank");
  const [color, setColor] = useState(editing?.color ?? COLOR_PALETTE[0]);
  const [deadline, setDeadline] = useState(editing?.deadline ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit() {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Nama target wajib diisi";
    if (targetNum <= 0) errs.targetAmount = "Nominal target harus lebih dari 0";
    if (!deadline) errs.deadline = "Pilih tanggal target";
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error("Periksa kembali form target tabungan");
      return;
    }
    const payload = {
      name: name.trim(),
      targetAmount: targetNum,
      icon,
      color,
      deadline,
    };
    if (editing) {
      updateGoal(editing.id, payload);
      toast.success("Target tabungan berhasil diperbarui");
    } else {
      addGoal(payload);
      toast.success(`Target "${payload.name}" berhasil dibuat`);
    }
    onClose();
  }

  return (
    <div>
      <DialogTitle className="pr-8 text-lg font-bold">
        {editing ? "Edit Target" : "Tambah Target"}
      </DialogTitle>
      <p className="mt-1 text-[13px] text-muted-foreground">
        {editing
          ? "Perbarui detail target tabungan Anda."
          : "Tentukan tujuan menabung dan target waktunya."}
      </p>

      {/* Nama target */}
      <div className="mt-5">
        <Field label="Nama target" required error={errors.name}>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="cth: Dana darurat, Laptop baru"
            className={cn(
              "h-11 w-full rounded-[12px] border bg-card px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px]",
              errors.name
                ? "border-danger/70 focus:ring-danger/15"
                : "border-border focus:ring-primary/15"
            )}
          />
        </Field>
      </div>

      {/* Nominal target */}
      <div className="mt-4">
        <Field label="Nominal target" required error={errors.targetAmount}>
          <AmountInput
            value={targetAmount}
            onChange={(v, n) => {
              setTargetAmount(v);
              setTargetNum(n);
            }}
            error={!!errors.targetAmount}
            size="md"
          />
        </Field>
      </div>

      {/* Ikon */}
      <div className="mt-4">
        <Field label="Ikon">
          <div className="thin-scroll grid max-h-[132px] grid-cols-6 gap-1.5 overflow-y-auto rounded-[12px] border border-border bg-card p-2">
            {ICON_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setIcon(key)}
                aria-label={`Ikon ${key}`}
                className={cn(
                  "flex size-9 items-center justify-center rounded-[10px] transition-all",
                  icon === key
                    ? "ring-2 ring-primary/50"
                    : "hover:bg-secondary"
                )}
                style={icon === key ? { backgroundColor: softColor(color) } : undefined}
              >
                <IconByName name={key} className="size-4 text-foreground" />
              </button>
            ))}
          </div>
        </Field>
      </div>

      {/* Warna */}
      <div className="mt-4">
        <Field label="Warna">
          <div className="flex flex-wrap items-center gap-2">
            {COLOR_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={`Warna ${c}`}
                className={cn(
                  "size-8 rounded-full transition-all",
                  color === c ? "ring-2 ring-foreground/60 ring-offset-2 ring-offset-background" : "hover:scale-110"
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </Field>
      </div>

      {/* Tanggal target */}
      <div className="mt-4">
        <Field label="Tanggal target" required error={errors.deadline}>
          <DatePicker
            value={deadline || undefined}
            onChange={setDeadline}
            error={!!errors.deadline}
            placeholder="Pilih batas waktu"
          />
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
