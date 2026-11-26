"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ArrowRight, ArrowLeftRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AmountInput } from "@/components/app/common/AmountInput";
import { DatePicker } from "@/components/app/common/DatePicker";
import { Field } from "@/components/app/common/PageHeader";
import { useFinanceStore, useUiStore } from "@/lib/store";
import { formatIDR, formatAmountInput } from "@/lib/format";
import { walletBalance } from "@/lib/finance";
import type { Transaction, Wallet } from "@/lib/types";
import { cn } from "@/lib/utils";

// ============================================================
// TransferModal — transfer antar dompet dengan validasi saldo
// ============================================================

export function TransferModal() {
  const transferModal = useUiStore((s) => s.transferModal);
  const closeTransferModal = useUiStore((s) => s.closeTransferModal);

  return (
    <Dialog open={transferModal.open} onOpenChange={(o) => !o && closeTransferModal()}>
      <DialogContent aria-describedby={undefined} className="rounded-[20px] p-6 sm:max-w-[440px]">
        {transferModal.open && (
          <TransferForm
            key={transferModal.editing?.id ?? "new"}
            editing={transferModal.editing}
            onClose={closeTransferModal}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface TransferFormProps {
  editing: Transaction | null;
  onClose: () => void;
}

function TransferForm({ editing, onClose }: TransferFormProps) {
  const wallets = useFinanceStore((s) => s.wallets);
  const transactions = useFinanceStore((s) => s.transactions);
  const transfer = useFinanceStore((s) => s.transfer);
  const updateTransaction = useFinanceStore((s) => s.updateTransaction);

  const [fromId, setFromId] = useState(editing?.fromWalletId ?? wallets[0]?.id ?? "");
  const [toId, setToId] = useState(editing?.toWalletId ?? wallets[1]?.id ?? "");
  const [amount, setAmount] = useState(editing ? formatAmountInput(editing.amount) : "");
  const [amountNum, setAmountNum] = useState(editing?.amount ?? 0);
  const [note, setNote] = useState(editing?.note ?? editing?.description ?? "");
  const [date, setDate] = useState<string>(editing?.date ?? new Date().toISOString());
  const [errors, setErrors] = useState<Record<string, string>>({});

  const from = wallets.find((w) => w.id === fromId);
  const fromBalance = from ? walletBalance(from, transactions) : 0;

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!fromId) errs.from = "Pilih dompet asal";
    if (!toId) errs.to = "Pilih dompet tujuan";
    if (fromId && toId && fromId === toId) errs.to = "Dompet tujuan harus berbeda";
    if (amountNum <= 0) errs.amount = "Nominal harus lebih dari 0";
    if (fromId && amountNum > fromBalance) {
      errs.amount = `Saldo ${from?.name} tidak cukup (${formatIDR(fromBalance)})`;
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function submit() {
    if (!validate()) {
      toast.error("Periksa kembali data transfer");
      return;
    }
    if (editing) {
      updateTransaction(editing.id, {
        amount: amountNum,
        fromWalletId: fromId,
        toWalletId: toId,
        walletId: fromId,
        date,
        description: note.trim() || "Transfer antar dompet",
        note: note.trim() || undefined,
      });
      toast.success("Transfer berhasil diperbarui");
    } else {
      transfer(fromId, toId, amountNum, date, note.trim() || undefined);
      toast.success(`Transfer ${formatIDR(amountNum)} berhasil`);
    }
    onClose();
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-full bg-purple-500/10">
          <ArrowLeftRight className="size-5 text-purple-500" strokeWidth={1.8} />
        </div>
        <div>
          <DialogTitle className="text-lg font-bold">
            {editing ? "Edit Transfer" : "Transfer Antar Dompet"}
          </DialogTitle>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Pindahkan dana antar dompet Anda.
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <Field label="Dari dompet" required error={errors.from}>
          <WalletSelect
            value={fromId}
            onChange={setFromId}
            wallets={wallets.filter((w) => w.id !== toId)}
            transactions={transactions}
            error={!!errors.from}
            placeholder="Pilih dompet asal"
          />
        </Field>

        <div className="flex justify-center">
          <div className="flex size-9 items-center justify-center rounded-full bg-secondary">
            <ArrowRight className="size-4 text-muted-foreground" />
          </div>
        </div>

        <Field label="Ke dompet" required error={errors.to}>
          <WalletSelect
            value={toId}
            onChange={setToId}
            wallets={wallets.filter((w) => w.id !== fromId)}
            transactions={transactions}
            error={!!errors.to}
            placeholder="Pilih dompet tujuan"
          />
        </Field>

        <Field
          label="Nominal"
          required
          error={errors.amount}
          hint={from && !errors.amount ? `Saldo tersedia: ${formatIDR(fromBalance)}` : undefined}
        >
          <AmountInput
            value={amount}
            onChange={(v, n) => {
              setAmount(v);
              setAmountNum(n);
            }}
            error={!!errors.amount}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Tanggal" required>
            <DatePicker value={date} onChange={setDate} />
          </Field>
          <Field label="Catatan" hint="Opsional">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="cth: Top up mingguan"
              className="h-11 w-full rounded-[12px] border border-border bg-card px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px] focus:ring-primary/15"
            />
          </Field>
        </div>
      </div>

      <div className="mt-6 flex gap-2.5">
        <Button
          variant="outline"
          onClick={onClose}
          className="h-11 flex-1 rounded-xl border-border bg-transparent text-sm font-semibold hover:bg-secondary"
        >
          Batal
        </Button>
        <Button onClick={submit} className="h-11 flex-1 rounded-xl bg-primary text-sm font-semibold">
          {editing ? "Simpan Perubahan" : "Transfer"}
        </Button>
      </div>
    </div>
  );
}

function WalletSelect({
  value,
  onChange,
  wallets,
  transactions,
  error,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  wallets: Wallet[];
  transactions: Transaction[];
  error?: boolean;
  placeholder?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "h-11 w-full appearance-none rounded-[12px] border bg-card px-3.5 text-sm text-foreground outline-none transition-all focus:ring-[3px]",
        error ? "border-danger/70 focus:ring-danger/15" : "border-border focus:ring-primary/15"
      )}
    >
      <option value="">{placeholder ?? "Pilih dompet"}</option>
      {wallets.map((w) => {
        const balance = walletBalance(w, transactions);
        return (
          <option key={w.id} value={w.id}>
            {w.name} — {formatIDR(balance)}
          </option>
        );
      })}
    </select>
  );
}
