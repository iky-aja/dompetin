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
import { IconCircle } from "@/components/app/common/CategoryIcon";
import { useFinanceStore } from "@/lib/store";
import { goalProgress } from "@/lib/finance";
import { formatAmountInput, formatIDR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SavingsGoal } from "@/lib/types";

// ============================================================
// WithdrawModal — tarik dana dari target tabungan
// Form di-remount via `key` saat sumber berubah (pola React 19)
// ============================================================

interface WithdrawModalProps {
  goal: SavingsGoal | null;
  onClose: () => void;
}

export function WithdrawModal({ goal, onClose }: WithdrawModalProps) {
  return (
    <Dialog open={!!goal} onOpenChange={(o) => !o && onClose()}>
      <DialogContent aria-describedby={undefined} className="max-h-[85vh] overflow-y-auto rounded-[20px] p-6 thin-scroll sm:max-w-[440px]">
        {goal && (
          <WithdrawForm
            key={goal.id}
            goal={goal}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface WithdrawFormProps {
  goal: SavingsGoal;
  onClose: () => void;
}

function WithdrawForm({ goal, onClose }: WithdrawFormProps) {
  const wallets = useFinanceStore((s) => s.wallets);
  const withdrawGoal = useFinanceStore((s) => s.withdrawGoal);

  const [amount, setAmount] = useState("");
  const [amountNum, setAmountNum] = useState(0);
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? "");
  const [date, setDate] = useState(new Date().toISOString());
  const [errors, setErrors] = useState<Record<string, string>>({});

  const progress = goalProgress(goal);

  function submit() {
    const errs: Record<string, string> = {};
    if (amountNum <= 0) errs.amount = "Nominal harus lebih dari 0";
    else if (amountNum > progress.collected) errs.amount = "Melebihi dana yang terkumpul";
    if (!walletId) errs.walletId = "Pilih dompet tujuan";
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error("Periksa kembali form penarikan");
      return;
    }
    withdrawGoal(goal.id, amountNum, walletId, date);
    toast.success(`Penarikan ${formatIDR(amountNum)} dari "${goal.name}" berhasil`);
    onClose();
  }

  return (
    <div>
      <DialogTitle className="pr-8 text-lg font-bold">Tarik Dana</DialogTitle>
      <p className="mt-1 text-[13px] text-muted-foreground">
        Ambil sebagian atau seluruh dana dari target ini.
      </p>

      {/* Info target */}
      <div className="mt-4 flex items-center gap-2.5 rounded-[12px] bg-secondary p-3">
        <IconCircle icon={goal.icon} color={goal.color} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-foreground">{goal.name}</p>
          <p className="text-[11px] text-muted-foreground">
            Dana terkumpul {formatIDR(progress.collected)}
          </p>
        </div>
      </div>

      {/* Nominal */}
      <div className="mt-4">
        <Field
          label="Nominal penarikan"
          required
          error={errors.amount}
          hint={`Maksimal: ${formatIDR(progress.collected)}`}
        >
          <AmountInput
            value={amount}
            onChange={(v, n) => {
              setAmount(v);
              setAmountNum(n);
            }}
            error={!!errors.amount}
            size="md"
            autoFocus
          />
        </Field>
      </div>

      {/* Dompet tujuan */}
      <div className="mt-4">
        <Field label="Dompet tujuan" required error={errors.walletId} hint="Dana akan dikembalikan ke dompet ini">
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

      {/* Tanggal */}
      <div className="mt-4">
        <Field label="Tanggal" required>
          <DatePicker value={date} onChange={setDate} />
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
          Simpan
        </Button>
      </div>
    </div>
  );
}
