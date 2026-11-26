"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  Info,
  MoreVertical,
  Pencil,
  Repeat,
  Trash2,
  Wallet as WalletIcon,
} from "lucide-react";
import { isAfter } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/app/common/PageHeader";
import { EmptyState } from "@/components/app/common/EmptyState";
import { IconCircle } from "@/components/app/common/CategoryIcon";
import { ConfirmDialog } from "@/components/app/common/ConfirmDialog";
import { RecurringModal, FREQ_LABEL } from "./recurring/RecurringModal";
import { useFinanceStore } from "@/lib/store";
import { nextFrequencyDate } from "@/lib/finance";
import { formatIDR, fmtDate, safeDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Category, Frequency, Recurring } from "@/lib/types";

// ============================================================
// PAGE: Transaksi Berulang — jadwal otomatis pemasukan/pengeluaran
// ============================================================

type FilterKey = "all" | "active" | "inactive";

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: "all", label: "Semua" },
  { key: "active", label: "Aktif" },
  { key: "inactive", label: "Nonaktif" },
];

/** Tanggal kemunculan berikutnya: maju dari (lastProcessed ?? startDate) sampai lewat hari ini */
function computeNextOccurrence(rec: Recurring): Date | null {
  const today = new Date();
  let cursor = safeDate(rec.lastProcessed ?? rec.startDate);
  const end = rec.endDate ? safeDate(rec.endDate) : null;
  let guard = 0;
  while (!isAfter(cursor, today) && guard < 400) {
    cursor = nextFrequencyDate(cursor, rec.frequency);
    guard++;
  }
  if (end && isAfter(cursor, end)) return null;
  return cursor;
}

export default function RecurringPage() {
  const recurrings = useFinanceStore((s) => s.recurrings);
  const categories = useFinanceStore((s) => s.categories);
  const wallets = useFinanceStore((s) => s.wallets);
  const updateRecurring = useFinanceStore((s) => s.updateRecurring);
  const deleteRecurring = useFinanceStore((s) => s.deleteRecurring);

  const [filter, setFilter] = useState<FilterKey>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Recurring | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Recurring | null>(null);

  const counts = useMemo(
    () => ({
      all: recurrings.length,
      active: recurrings.filter((r) => r.active).length,
      inactive: recurrings.filter((r) => !r.active).length,
    }),
    [recurrings]
  );

  const filtered = useMemo(() => {
    if (filter === "active") return recurrings.filter((r) => r.active);
    if (filter === "inactive") return recurrings.filter((r) => !r.active);
    return recurrings;
  }, [filter, recurrings]);

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(rec: Recurring) {
    setEditing(rec);
    setModalOpen(true);
  }

  function handleToggle(rec: Recurring) {
    updateRecurring(rec.id, { active: !rec.active });
    toast.success(!rec.active ? "Jadwal diaktifkan" : "Jadwal dinonaktifkan");
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    deleteRecurring(deleteTarget.id);
    setDeleteTarget(null);
    toast.success("Jadwal berulang berhasil dihapus");
  }

  return (
    <div className="space-y-5">
      {/* Banner info simulasi lokal */}
      <div className="flex items-start gap-3 rounded-[14px] bg-accent p-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
          <Info className="size-4 text-accent-foreground" strokeWidth={2} />
        </span>
        <p className="text-[13px] leading-relaxed text-accent-foreground">
          Transaksi berulang diproses oleh simulasi lokal saat aplikasi dibuka — bukan oleh backend.
        </p>
      </div>

      <PageHeader
        title="Transaksi Berulang"
        description="Kelola pemasukan dan pengeluaran otomatis yang terjadi secara berkala."
        actions={
          <button
            onClick={openCreate}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Repeat className="size-4" />
            Tambah Jadwal
          </button>
        }
      />

      {/* Filter pills */}
      <div className="grid w-full max-w-[360px] grid-cols-3 gap-1.5 rounded-[14px] bg-secondary p-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              "h-10 rounded-[10px] px-2 text-[13px] font-semibold transition-all",
              filter === f.key
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {f.label}
            <span className="ml-1 text-[11px] font-medium">({counts[f.key]})</span>
          </button>
        ))}
      </div>

      {/* Daftar kartu jadwal */}
      {filtered.length === 0 ? (
        <div className="card-soft rounded-[20px]">
          <EmptyState
            icon={Repeat}
            title="Belum ada jadwal berulang"
            description={
              recurrings.length === 0
                ? "Buat jadwal agar transaksi rutin tercatat otomatis oleh simulasi lokal."
                : "Tidak ada jadwal pada filter ini."
            }
            actionLabel={recurrings.length === 0 ? "Tambah Jadwal" : undefined}
            onAction={recurrings.length === 0 ? openCreate : undefined}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((rec) => (
            <RecurringCard
              key={rec.id}
              rec={rec}
              category={categories.find((c) => c.id === rec.categoryId)}
              walletName={wallets.find((w) => w.id === rec.walletId)?.name ?? "Dompet"}
              onToggle={() => handleToggle(rec)}
              onEdit={() => openEdit(rec)}
              onDelete={() => setDeleteTarget(rec)}
            />
          ))}
        </div>
      )}

      <RecurringModal open={modalOpen} editing={editing} onClose={() => setModalOpen(false)} />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Hapus jadwal ini?"
        description="Transaksi yang sudah dibuat oleh jadwal ini tidak akan terhapus."
        confirmLabel="Hapus"
        onConfirm={confirmDelete}
      />
    </div>
  );
}

// ---- Sub komponen ----

interface RecurringCardProps {
  rec: Recurring;
  category: Category | undefined;
  walletName: string;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function RecurringCard({ rec, category, walletName, onToggle, onEdit, onDelete }: RecurringCardProps) {
  const next = computeNextOccurrence(rec);

  return (
    <div className={cn("card-soft rounded-[20px] p-4 sm:p-5", !rec.active && "opacity-70")}>
      <div className="flex items-start gap-3">
        <IconCircle
          icon={category?.icon ?? "repeat"}
          color={category?.color ?? "#7E8B99"}
          size="md"
        />
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="truncate text-sm font-bold text-foreground">{rec.description}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold",
                rec.type === "income" ? "bg-success/15 text-success" : "bg-danger/15 text-danger"
              )}
            >
              {rec.type === "income" ? "Pemasukan" : "Pengeluaran"}
            </span>
            <span className="inline-flex items-center rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
              {FREQ_LABEL[rec.frequency]}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2.5 pt-0.5">
          <p
            className={cn(
              "text-sm font-bold",
              rec.type === "income" ? "text-success" : "text-danger"
            )}
          >
            {rec.type === "income" ? "+" : "-"}
            {formatIDR(rec.amount)}
          </p>
          <Switch
            checked={rec.active}
            onCheckedChange={onToggle}
            aria-label={rec.active ? "Nonaktifkan jadwal" : "Aktifkan jadwal"}
          />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label={`Menu jadwal ${rec.description}`}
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

      <div className="mt-3.5 space-y-1.5 border-t border-border pt-3">
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <CalendarDays className="size-3.5 shrink-0" />
          <span>Mulai {fmtDate(rec.startDate)}</span>
          <span aria-hidden="true">•</span>
          {next ? (
            <span className={cn(rec.active && "font-semibold text-primary")}>
              Berikutnya: {fmtDate(next.toISOString())}
            </span>
          ) : (
            <span>Selesai</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <WalletIcon className="size-3.5 shrink-0" />
          <span className="truncate">{walletName}</span>
        </div>
      </div>
    </div>
  );
}
