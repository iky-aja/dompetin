"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Inbox,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
  Wallet as WalletIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageHeader } from "@/components/app/common/PageHeader";
import { EmptyState } from "@/components/app/common/EmptyState";
import { ConfirmDialog } from "@/components/app/common/ConfirmDialog";
import { IconCircle } from "@/components/app/common/CategoryIcon";
import { TransactionItem } from "@/components/app/transactions/TransactionItem";
import { WalletModal } from "@/components/app/pages/wallets/WalletModal";
import { useFinanceStore, useUiStore } from "@/lib/store";
import {
  walletBalance,
  totalBalance,
  thisMonthRange,
  dateInRange,
  type Range,
} from "@/lib/finance";
import { formatIDR } from "@/lib/format";
import type { Wallet, Transaction } from "@/lib/types";
import { cn } from "@/lib/utils";

// ============================================================
// PAGE: Dompet — kelola dompet, detail riwayat, transfer, hapus
// ============================================================

const WALLET_TYPE_LABEL: Record<Wallet["type"], string> = {
  cash: "Tunai",
  bank: "Bank",
  ewallet: "E-Wallet",
  other: "Lainnya",
};

/** Arus kas dompet dalam rentang: pemasukan vs pengeluaran */
function walletMonthFlow(
  transactions: Transaction[],
  walletId: string,
  range: Range
): { income: number; expense: number } {
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    if (!dateInRange(tx.date, range)) continue;
    if (tx.type === "income" && tx.walletId === walletId) income += tx.amount;
    else if (tx.type === "savings_withdraw" && tx.walletId === walletId) income += tx.amount;
    else if (tx.type === "transfer" && tx.toWalletId === walletId) income += tx.amount;
    else if (tx.type === "expense" && tx.walletId === walletId) expense += tx.amount;
    else if (tx.type === "savings_deposit" && tx.walletId === walletId) expense += tx.amount;
    else if (tx.type === "transfer" && tx.fromWalletId === walletId) expense += tx.amount;
  }
  return { income, expense };
}

export default function WalletsPage() {
  const wallets = useFinanceStore((s) => s.wallets);
  const transactions = useFinanceStore((s) => s.transactions);
  const deleteWallet = useFinanceStore((s) => s.deleteWallet);
  const openTransferModal = useUiStore((s) => s.openTransferModal);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [detailWallet, setDetailWallet] = useState<Wallet | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Wallet | null>(null);

  const total = useMemo(
    () => totalBalance(wallets, transactions),
    [wallets, transactions]
  );

  function openAddModal() {
    setEditingWallet(null);
    setModalOpen(true);
  }

  function openEditModal(w: Wallet) {
    setEditingWallet(w);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingWallet(null);
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    deleteWallet(target.id);
    setDeleteTarget(null);
    if (detailWallet?.id === target.id) setDetailWallet(null);
    toast.success(`Dompet "${target.name}" berhasil dihapus`);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dompet"
        description="Kelola semua dompet Anda dan pantau saldo dalam satu tempat."
        actions={
          <Button
            onClick={openAddModal}
            className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold"
          >
            <Plus className="size-4" />
            Tambah Dompet
          </Button>
        }
      />

      {/* Ringkasan total saldo */}
      {wallets.length > 0 && (
        <section className="card-soft rounded-[20px] p-4 sm:p-5" aria-label="Total saldo dompet">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <WalletIcon className="size-5 text-primary" strokeWidth={1.8} />
              </span>
              <div>
                <p className="text-[13px] font-medium text-muted-foreground">Total Saldo</p>
                <p className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                  {formatIDR(total)}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[13px] font-semibold text-foreground">{wallets.length}</p>
              <p className="text-[11px] text-muted-foreground">dompet aktif</p>
            </div>
          </div>
        </section>
      )}

      {/* Grid dompet */}
      {wallets.length === 0 ? (
        <div className="card-soft rounded-[20px]">
          <EmptyState
            icon={WalletIcon}
            title="Belum ada dompet"
            description="Buat dompet pertama Anda untuk mulai mencatat pemasukan dan pengeluaran."
            actionLabel="Tambah Dompet"
            onAction={openAddModal}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {wallets.map((w) => (
            <WalletCard
              key={w.id}
              wallet={w}
              balance={walletBalance(w, transactions)}
              onOpenDetail={() => setDetailWallet(w)}
              onEdit={() => openEditModal(w)}
              onTransfer={() => openTransferModal()}
              onDelete={() => setDeleteTarget(w)}
            />
          ))}
        </div>
      )}

      {/* Modal tambah/edit dompet */}
      <WalletModal open={modalOpen} editing={editingWallet} onClose={closeModal} />

      {/* Dialog detail dompet */}
      <Dialog open={!!detailWallet} onOpenChange={(o) => !o && setDetailWallet(null)}>
        <DialogContent className="gap-0 overflow-hidden rounded-[20px] p-0 sm:max-w-[520px]">
          {detailWallet && (
            <WalletDetailContent key={detailWallet.id} wallet={detailWallet} />
          )}
        </DialogContent>
      </Dialog>

      {/* Konfirmasi hapus dompet */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Hapus dompet "${deleteTarget?.name ?? ""}"?`}
        description="Semua transaksi pada dompet ini juga akan dihapus."
        confirmLabel="Hapus"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

// ---- Kartu dompet ----

interface WalletCardProps {
  wallet: Wallet;
  balance: number;
  onOpenDetail: () => void;
  onEdit: () => void;
  onTransfer: () => void;
  onDelete: () => void;
}

function WalletCard({ wallet, balance, onOpenDetail, onEdit, onTransfer, onDelete }: WalletCardProps) {
  return (
    <article className="card-soft card-hover relative rounded-[20px] p-4 sm:p-5">
      {/* Menu aksi (di luar area klik kartu) */}
      <div className="absolute right-3 top-3 z-10">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label={`Menu dompet ${wallet.name}`}
            >
              <MoreVertical className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44 rounded-[12px]">
            <DropdownMenuItem onClick={onEdit} className="gap-2 text-[13px]">
              <Pencil className="size-4 text-muted-foreground" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onTransfer} className="gap-2 text-[13px]">
              <ArrowLeftRight className="size-4 text-muted-foreground" />
              Transfer
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={onDelete}
              className="gap-2 text-[13px] text-danger focus:bg-danger/10 focus:text-danger"
            >
              <Trash2 className="size-4" />
              Hapus
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Badan kartu bisa diklik untuk detail */}
      <button
        type="button"
        onClick={onOpenDetail}
        className="flex w-full items-start gap-3 pr-10 text-left"
        aria-label={`Lihat detail dompet ${wallet.name}`}
      >
        <IconCircle icon={wallet.icon} color={wallet.color} size="lg" />
        <span className="min-w-0 flex-1 pt-0.5">
          <span className="block truncate text-[15px] font-bold text-foreground">
            {wallet.name}
          </span>
          <Badge
            variant="secondary"
            className="mt-1.5 h-5 rounded-full px-2 text-[10px] font-semibold"
          >
            {WALLET_TYPE_LABEL[wallet.type]}
          </Badge>
        </span>
      </button>

      <div className="mt-4 border-t border-border pt-3.5">
        <p className="text-[11px] font-medium text-muted-foreground">Saldo saat ini</p>
        <p
          className={cn(
            "mt-0.5 text-xl font-extrabold tracking-tight sm:text-2xl",
            balance < 0 ? "text-danger" : "text-foreground"
          )}
        >
          {formatIDR(balance)}
        </p>
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          Saldo awal: {formatIDR(wallet.initialBalance)}
        </p>
      </div>
    </article>
  );
}

// ---- Konten dialog detail dompet ----

interface WalletDetailContentProps {
  wallet: Wallet;
}

function WalletDetailContent({ wallet }: WalletDetailContentProps) {
  const transactions = useFinanceStore((s) => s.transactions);

  const history = useMemo(
    () =>
      transactions
        .filter(
          (t) =>
            t.walletId === wallet.id ||
            t.fromWalletId === wallet.id ||
            t.toWalletId === wallet.id
        )
        .sort((a, b) => (a.date < b.date ? 1 : -1)),
    [transactions, wallet.id]
  );

  const monthFlow = useMemo(
    () => walletMonthFlow(transactions, wallet.id, thisMonthRange()),
    [transactions, wallet.id]
  );

  const balance = useMemo(
    () => walletBalance(wallet, transactions),
    [wallet, transactions]
  );

  return (
    <div className="thin-scroll max-h-[85vh] overflow-y-auto p-6">
      {/* Header info dompet */}
      <div className="flex items-start gap-3 pr-8">
        <IconCircle icon={wallet.icon} color={wallet.color} size="lg" />
        <div className="min-w-0">
          <DialogTitle className="truncate text-lg font-bold">{wallet.name}</DialogTitle>
          <DialogDescription className="mt-1 text-[13px]">
            {WALLET_TYPE_LABEL[wallet.type]} • Saldo awal {formatIDR(wallet.initialBalance)}
          </DialogDescription>
        </div>
      </div>

      {/* Saldo saat ini */}
      <div className="mt-5 rounded-[16px] bg-secondary p-4">
        <p className="text-[12px] font-medium text-muted-foreground">Saldo saat ini</p>
        <p
          className={cn(
            "mt-1 text-2xl font-extrabold tracking-tight",
            balance < 0 ? "text-danger" : "text-foreground"
          )}
        >
          {formatIDR(balance)}
        </p>
      </div>

      {/* Mutasi bulan ini */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-[16px] border border-border p-3.5">
          <div className="flex items-center gap-1.5">
            <ArrowDownLeft className="size-3.5 text-success" strokeWidth={2.2} />
            <p className="text-[11px] font-semibold text-muted-foreground">Pemasukan bulan ini</p>
          </div>
          <p className="mt-1.5 text-sm font-bold text-success">{formatIDR(monthFlow.income)}</p>
        </div>
        <div className="rounded-[16px] border border-border p-3.5">
          <div className="flex items-center gap-1.5">
            <ArrowUpRight className="size-3.5 text-danger" strokeWidth={2.2} />
            <p className="text-[11px] font-semibold text-muted-foreground">Pengeluaran bulan ini</p>
          </div>
          <p className="mt-1.5 text-sm font-bold text-danger">{formatIDR(monthFlow.expense)}</p>
        </div>
      </div>

      {/* Riwayat transaksi */}
      <h3 className="mt-6 text-[15px] font-bold text-foreground">Riwayat Transaksi Dompet</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {history.length} transaksi tercatat
      </p>
      <div className="thin-scroll mt-3 max-h-80 space-y-2.5 overflow-y-auto pr-1">
        {history.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="Belum ada transaksi"
            description="Transaksi yang menggunakan dompet ini akan tampil di sini."
            className="py-8"
          />
        ) : (
          history.map((tx) => <TransactionItem key={tx.id} tx={tx} showDate />)
        )}
      </div>
    </div>
  );
}
