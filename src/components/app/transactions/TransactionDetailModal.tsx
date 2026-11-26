"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Pencil, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/app/common/ConfirmDialog";
import { useFinanceStore, useUiStore, useTxById } from "@/lib/store";
import { formatIDR, fmtDateTime } from "@/lib/format";
import { TX_LABEL } from "@/lib/finance";
import type { Transaction } from "@/lib/types";
import { cn } from "@/lib/utils";

// ============================================================
// TransactionDetailModal — detail transaksi + aksi edit/hapus
// ============================================================

export function TransactionDetailModal() {
  const { txDetail, closeTxDetail } = useUiStore();
  const open = txDetail.open;
  const tx = useTxById(txDetail.txId);
  const categories = useFinanceStore((s) => s.categories);
  const wallets = useFinanceStore((s) => s.wallets);
  const goals = useFinanceStore((s) => s.savingsGoals);
  const deleteTransaction = useFinanceStore((s) => s.deleteTransaction);
  const openTxModal = useUiStore((s) => s.openTxModal);
  const openTransferModal = useUiStore((s) => s.openTransferModal);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const rows = useMemo(() => {
    if (!tx) return [];
  const category = tx ? categories.find((c) => c.id === tx.categoryId) : undefined;
  const goal = tx && tx.goalId ? goals.find((g) => g.id === tx.goalId) : undefined;
  const from = tx ? wallets.find((w) => w.id === tx.fromWalletId) : undefined;
  const to = tx ? wallets.find((w) => w.id === tx.toWalletId) : undefined;
  const wallet = tx ? wallets.find((w) => w.id === tx.walletId) : undefined;
  const out: Array<{ label: string; value: string }> = tx
    ? [
        { label: "Tipe", value: TX_LABEL[tx.type] },
        { label: "Tanggal", value: fmtDateTime(tx.date) },
      ]
    : [];
  if (tx && tx.type === "transfer") {
    if (from) out.push({ label: "Dari dompet", value: from.name });
    if (to) out.push({ label: "Ke dompet", value: to.name });
  } else if (tx) {
    if (category) out.push({ label: "Kategori", value: category.name });
    if (wallet) out.push({ label: "Dompet", value: wallet.name });
  }
  if (goal) out.push({ label: "Target tabungan", value: goal.name });
  if (tx?.note) out.push({ label: "Catatan", value: tx.note });
  return out;
  }, [tx, categories, wallets, goals]);

  if (!tx) {
    return (
      <Dialog open={open} onOpenChange={(o) => !o && closeTxDetail()}>
        <DialogContent aria-describedby={undefined} className="rounded-[20px] p-6 sm:max-w-[420px]">
          <DialogTitle className="text-lg font-bold">Transaksi tidak ditemukan</DialogTitle>
          <p className="mt-2 text-[13px] text-muted-foreground">
            Transaksi mungkin telah dihapus.
          </p>
        </DialogContent>
      </Dialog>
    );
  }

  const currentTx: Transaction = tx;
  const signed =
    currentTx.type === "income" || currentTx.type === "savings_withdraw"
      ? "+"
      : currentTx.type === "expense" || currentTx.type === "savings_deposit"
        ? "-"
        : "";
  const amountColor =
    currentTx.type === "income" || currentTx.type === "savings_withdraw"
      ? "text-success"
      : currentTx.type === "expense" || currentTx.type === "savings_deposit"
        ? "text-danger"
        : "text-foreground";

  function handleEdit() {
    closeTxDetail();
    if (currentTx.type === "transfer") {
      openTransferModal({ editing: currentTx });
    } else if (currentTx.type === "income" || currentTx.type === "expense") {
      openTxModal({ editing: currentTx });
    } else {
      toast.info("Transaksi tabungan dikelola dari halaman Target Tabungan");
    }
  }

  function handleDelete() {
    deleteTransaction(currentTx.id);
    setConfirmDelete(false);
    closeTxDetail();
    toast.success("Transaksi berhasil dihapus");
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && closeTxDetail()}>
        <DialogContent aria-describedby={undefined} className="rounded-[20px] p-6 sm:max-w-[420px]">
          <div className="flex flex-col items-center pt-1 text-center">
            <DialogTitle className="text-[15px] font-semibold text-muted-foreground">
              Detail Transaksi
            </DialogTitle>
            <p className={cn("mt-3 text-3xl font-bold tracking-tight", amountColor)}>
              {signed}
              {formatIDR(tx.amount)}
            </p>
            <p className="mt-1.5 text-sm font-semibold text-foreground">{tx.description}</p>
          </div>

          <div className="mt-5 space-y-1 rounded-[14px] border border-border bg-secondary/50 p-4">
            {rows.map((r) => (
              <div key={r.label} className="flex items-start justify-between gap-4 py-1.5">
                <span className="text-xs text-muted-foreground">{r.label}</span>
                <span className="max-w-[60%] text-right text-xs font-semibold text-foreground">
                  {r.value}
                </span>
              </div>
            ))}
          </div>

          {tx.attachment && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold text-foreground">Lampiran struk</p>
              { }
              <img
                src={tx.attachment}
                alt="Lampiran struk"
                className="max-h-48 w-full rounded-[12px] border border-border object-cover"
              />
            </div>
          )}

          <div className="mt-6 flex gap-2.5">
            <Button
              variant="outline"
              onClick={handleEdit}
              className="h-11 flex-1 rounded-xl border-border bg-transparent text-sm font-semibold hover:bg-secondary"
            >
              <Pencil className="size-4" />
              Edit
            </Button>
            <Button
              onClick={() => setConfirmDelete(true)}
              className="h-11 flex-1 rounded-xl bg-danger/10 text-sm font-semibold text-danger hover:bg-danger/20"
            >
              <Trash2 className="size-4" />
              Hapus
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Hapus transaksi ini?"
        description="Transaksi akan dihapus permanen dan saldo dompet akan disesuaikan."
        confirmLabel="Hapus"
        onConfirm={handleDelete}
      />
    </>
  );
}
