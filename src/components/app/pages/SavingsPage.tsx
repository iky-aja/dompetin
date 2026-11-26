"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  HandCoins,
  History,
  MoreVertical,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
  Trophy,
} from "lucide-react";
import { differenceInDays } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageHeader, ProgressBar } from "@/components/app/common/PageHeader";
import { EmptyState } from "@/components/app/common/EmptyState";
import { IconCircle } from "@/components/app/common/CategoryIcon";
import { ConfirmDialog } from "@/components/app/common/ConfirmDialog";
import { GoalModal } from "./savings/GoalModal";
import { DepositModal } from "./savings/DepositModal";
import { WithdrawModal } from "./savings/WithdrawModal";
import { RiwayatModal } from "./savings/RiwayatModal";
import { useFinanceStore } from "@/lib/store";
import { goalProgress } from "@/lib/finance";
import { formatIDR, fmtDate, safeDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SavingsGoal } from "@/lib/types";

// ============================================================
// PAGE: Target Tabungan — rencana menabung & progres dana
// ============================================================

export default function SavingsPage() {
  const savingsGoals = useFinanceStore((s) => s.savingsGoals);
  const deleteGoal = useFinanceStore((s) => s.deleteGoal);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [depositFor, setDepositFor] = useState<SavingsGoal | null>(null);
  const [withdrawFor, setWithdrawFor] = useState<SavingsGoal | null>(null);
  const [historyFor, setHistoryFor] = useState<SavingsGoal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavingsGoal | null>(null);

  function openCreate() {
    setEditingGoal(null);
    setGoalModalOpen(true);
  }

  function openEdit(goal: SavingsGoal) {
    setEditingGoal(goal);
    setGoalModalOpen(true);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    deleteGoal(deleteTarget.id);
    setDeleteTarget(null);
    toast.success("Target tabungan berhasil dihapus");
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Target Tabungan"
        description="Wujudkan rencana finansial Anda langkah demi langkah."
        actions={
          <button
            onClick={openCreate}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="size-4" />
            Tambah Target
          </button>
        }
      />

      {savingsGoals.length === 0 ? (
        <div className="card-soft rounded-[20px]">
          <EmptyState
            icon={PiggyBank}
            title="Belum ada target tabungan"
            description="Buat target tabungan untuk mengatur prioritas keuangan Anda."
            actionLabel="Tambah Target"
            onAction={openCreate}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {savingsGoals.map((goal) => (
            <SavingsCard
              key={goal.id}
              goal={goal}
              onDeposit={() => setDepositFor(goal)}
              onWithdraw={() => setWithdrawFor(goal)}
              onEdit={() => openEdit(goal)}
              onHistory={() => setHistoryFor(goal)}
              onDelete={() => setDeleteTarget(goal)}
            />
          ))}
        </div>
      )}

      <GoalModal open={goalModalOpen} editing={editingGoal} onClose={() => setGoalModalOpen(false)} />
      <DepositModal goal={depositFor} onClose={() => setDepositFor(null)} />
      <WithdrawModal goal={withdrawFor} onClose={() => setWithdrawFor(null)} />
      <RiwayatModal goal={historyFor} onClose={() => setHistoryFor(null)} />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Hapus target ini?"
        description="Semua setoran & transaksi terkait target ini juga akan dihapus."
        confirmLabel="Hapus"
        onConfirm={confirmDelete}
      />
    </div>
  );
}

// ---- Sub komponen ----

interface SavingsCardProps {
  goal: SavingsGoal;
  onDeposit: () => void;
  onWithdraw: () => void;
  onEdit: () => void;
  onHistory: () => void;
  onDelete: () => void;
}

function SavingsCard({ goal, onDeposit, onWithdraw, onEdit, onHistory, onDelete }: SavingsCardProps) {
  const progress = goalProgress(goal);
  const reached = progress.pct >= 100;
  const daysLeft = differenceInDays(safeDate(goal.deadline), new Date());
  const urgent = !reached && daysLeft < 90;

  return (
    <div className="card-soft flex flex-col rounded-[20px] p-5">
      <div className="flex items-start justify-between">
        <IconCircle icon={goal.icon} color={goal.color} size="xl" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label={`Menu target ${goal.name}`}
            >
              <MoreVertical className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="rounded-[12px]">
            <DropdownMenuItem onClick={onEdit} className="gap-2 text-[13px] font-medium">
              <Pencil className="size-3.5" />
              Edit target
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onHistory} className="gap-2 text-[13px] font-medium">
              <History className="size-3.5" />
              Riwayat setoran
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

      <div className="mt-3 flex items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-base font-bold text-foreground">{goal.name}</p>
        {reached && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-semibold text-success">
            <Trophy className="size-3" strokeWidth={2.2} />
            Tercapai
          </span>
        )}
      </div>

      <div
        className={cn(
          "mt-1 flex items-center gap-1.5 text-xs",
          urgent ? "font-semibold text-warning" : "text-muted-foreground"
        )}
      >
        <CalendarDays className="size-3.5 shrink-0" />
        <span>Target: {fmtDate(goal.deadline)}</span>
      </div>

      <ProgressBar className="mt-3.5" value={progress.pct} color={goal.color} />

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-[13px] font-semibold text-foreground">
          {formatIDR(progress.collected)}
          <span className="font-medium text-muted-foreground"> / {formatIDR(goal.targetAmount)}</span>
        </p>
        <p className="shrink-0 text-sm font-bold text-foreground">{Math.round(progress.pct)}%</p>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Sisa: {formatIDR(progress.remaining)}</p>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          onClick={onDeposit}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-primary/10 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
        >
          <Plus className="size-3.5" />
          Tambah Dana
        </button>
        <button
          onClick={onWithdraw}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-card text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
        >
          <HandCoins className="size-3.5 text-muted-foreground" />
          Tarik Dana
        </button>
      </div>
    </div>
  );
}
