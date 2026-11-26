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
import { Field } from "@/components/app/common/PageHeader";
import { IconByName, WALLET_ICON_KEYS, COLOR_PALETTE } from "@/lib/icons";
import { useFinanceStore } from "@/lib/store";
import { formatAmountInput } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Wallet, WalletType } from "@/lib/types";

// ============================================================
// WalletModal — tambah/edit dompet
// Form di-remount via `key` saat sumber berubah (pola React 19)
// ============================================================

const WALLET_TYPE_OPTIONS: Array<{ value: WalletType; label: string }> = [
  { value: "cash", label: "Tunai" },
  { value: "bank", label: "Bank" },
  { value: "ewallet", label: "E-Wallet" },
  { value: "other", label: "Lainnya" },
];

interface WalletModalProps {
  open: boolean;
  editing: Wallet | null;
  onClose: () => void;
}

export function WalletModal({ open, editing, onClose }: WalletModalProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent aria-describedby={undefined} className="gap-0 overflow-hidden rounded-[20px] p-0 sm:max-w-[440px]">
        {open && (
          <WalletForm
            key={editing?.id ?? "new"}
            editing={editing}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface WalletFormProps {
  editing: Wallet | null;
  onClose: () => void;
}

function WalletForm({ editing, onClose }: WalletFormProps) {
  const addWallet = useFinanceStore((s) => s.addWallet);
  const updateWallet = useFinanceStore((s) => s.updateWallet);

  const [name, setName] = useState(editing?.name ?? "");
  const [type, setType] = useState<WalletType>(editing?.type ?? "cash");
  const [initialBalance, setInitialBalance] = useState(
    editing ? formatAmountInput(editing.initialBalance) : ""
  );
  const [initialBalanceNum, setInitialBalanceNum] = useState(
    editing?.initialBalance ?? 0
  );
  const [icon, setIcon] = useState(editing?.icon ?? WALLET_ICON_KEYS[0]);
  const [color, setColor] = useState(editing?.color ?? COLOR_PALETTE[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Nama dompet wajib diisi";
    if (!editing && initialBalanceNum < 0)
      errs.initialBalance = "Saldo awal tidak boleh negatif";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function submit() {
    if (!validate()) {
      toast.error("Periksa kembali form dompet");
      return;
    }
    if (editing) {
      updateWallet(editing.id, { name: name.trim(), type, icon, color });
      toast.success(`Dompet "${name.trim()}" berhasil diperbarui`);
    } else {
      addWallet({
        name: name.trim(),
        type,
        icon,
        color,
        initialBalance: initialBalanceNum,
      });
      toast.success(`Dompet "${name.trim()}" berhasil ditambahkan`);
    }
    onClose();
  }

  return (
    <div className="thin-scroll max-h-[85vh] overflow-y-auto p-6">
      <DialogTitle className="pr-8 text-lg font-bold">
        {editing ? "Edit Dompet" : "Tambah Dompet"}
      </DialogTitle>
      <p className="mt-1 text-[13px] text-muted-foreground">
        {editing
          ? "Perbarui informasi dompet Anda."
          : "Tambahkan dompet untuk mulai mencatat transaksi."}
      </p>

      {/* Nama */}
      <div className="mt-5">
        <Field label="Nama dompet" required error={errors.name}>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="cth: BCA Tabungan"
            className={cn(
              "h-11 w-full rounded-[12px] border bg-card px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px]",
              errors.name
                ? "border-danger/70 focus:ring-danger/15"
                : "border-border focus:border-primary/60 focus:ring-primary/15"
            )}
          />
        </Field>
      </div>

      {/* Jenis */}
      <div className="mt-4">
        <Field label="Jenis dompet" required>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as WalletType)}
            className="h-11 w-full rounded-[12px] border border-border bg-card px-3 text-sm text-foreground outline-none transition-all focus:border-primary/60 focus:ring-[3px] focus:ring-primary/15"
          >
            {WALLET_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {/* Saldo awal */}
      <div className="mt-4">
        <Field
          label="Saldo awal"
          error={errors.initialBalance}
          hint={
            editing
              ? "Saldo awal tidak dapat diubah di sini. Saldo menyesuaikan otomatis dari transaksi."
              : "Uang yang tersedia saat dompet dibuat, boleh 0."
          }
        >
          <AmountInput
            value={initialBalance}
            onChange={(v, n) => {
              setInitialBalance(v);
              setInitialBalanceNum(n);
            }}
            error={!!errors.initialBalance}
            size="md"
            className={cn(editing && "pointer-events-none opacity-60")}
          />
        </Field>
      </div>

      {/* Ikon */}
      <div className="mt-4">
        <Field label="Ikon" required>
          <div className="grid grid-cols-6 gap-1.5 rounded-[12px] border border-border bg-card p-2">
            {WALLET_ICON_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setIcon(key)}
                aria-label={`Ikon ${key}`}
                aria-pressed={icon === key}
                className={cn(
                  "flex size-10 items-center justify-center rounded-[10px] transition-all",
                  icon === key
                    ? "bg-accent ring-1 ring-primary"
                    : "text-foreground hover:bg-secondary"
                )}
              >
                <IconByName name={key} className="size-5" />
              </button>
            ))}
          </div>
        </Field>
      </div>

      {/* Warna */}
      <div className="mt-4">
        <Field label="Warna" required>
          <div className="flex flex-wrap gap-2.5">
            {COLOR_PALETTE.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setColor(hex)}
                aria-label={`Warna ${hex}`}
                aria-pressed={color === hex}
                className={cn(
                  "size-8 rounded-full transition-all",
                  color === hex
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-card"
                    : "hover:scale-110"
                )}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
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
        <Button
          onClick={submit}
          className="h-11 flex-1 rounded-xl bg-primary text-sm font-semibold"
        >
          {editing ? "Simpan Perubahan" : "Simpan"}
        </Button>
      </div>
    </div>
  );
}
