"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  BellOff,
  CheckCheck,
  EllipsisVertical,
  PiggyBank,
  Repeat,
  Target,
  Trash2,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/app/common/PageHeader";
import { EmptyState } from "@/components/app/common/EmptyState";
import { ConfirmDialog } from "@/components/app/common/ConfirmDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFinanceStore } from "@/lib/store";
import { timeAgo } from "@/lib/format";
import { softColor } from "@/lib/icons";
import { cn } from "@/lib/utils";
import type { AppNotification, NotificationType } from "@/lib/types";

// ============================================================
// PAGE: Notifikasi — filter pill, daftar notifikasi per tipe,
// tandai dibaca / hapus per baris & massal
// ============================================================

type FilterKey = "all" | "unread" | NotificationType;

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: "all", label: "Semua" },
  { key: "unread", label: "Belum dibaca" },
  { key: "budget", label: "Anggaran" },
  { key: "savings", label: "Tabungan" },
  { key: "recurring", label: "Berulang" },
  { key: "account", label: "Akun" },
];

const TYPE_STYLE: Record<NotificationType, { icon: LucideIcon; color: string }> = {
  budget: { icon: Target, color: "#E9AC49" },
  savings: { icon: PiggyBank, color: "#55B879" },
  recurring: { icon: Repeat, color: "#2589D8" },
  account: { icon: UserRound, color: "#9B6EDC" },
};

export default function NotificationsPage() {
  const notifications = useFinanceStore((s) => s.notifications);
  const markNotificationRead = useFinanceStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useFinanceStore((s) => s.markAllNotificationsRead);
  const deleteNotification = useFinanceStore((s) => s.deleteNotification);
  const clearNotifications = useFinanceStore((s) => s.clearNotifications);

  const [filter, setFilter] = useState<FilterKey>("all");
  const [confirmClear, setConfirmClear] = useState(false);

  const unread = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const filtered = useMemo(() => {
    if (filter === "all") return notifications;
    if (filter === "unread") return notifications.filter((n) => !n.read);
    return notifications.filter((n) => n.type === filter);
  }, [notifications, filter]);

  function handleMarkAll() {
    markAllNotificationsRead();
    toast.success("Semua notifikasi ditandai dibaca");
  }

  function handleClearAll() {
    clearNotifications();
    setConfirmClear(false);
    toast.success("Semua notifikasi dihapus");
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifikasi"
        description="Pemberitahuan anggaran, tabungan, transaksi berulang, dan akun."
        actions={
          <>
            <button
              type="button"
              onClick={handleMarkAll}
              disabled={unread === 0}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-foreground transition-colors hover:bg-secondary disabled:pointer-events-none disabled:opacity-40"
            >
              <CheckCheck className="size-4" />
              Tandai semua dibaca
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={notifications.length === 0}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-danger transition-colors hover:bg-danger/10 disabled:pointer-events-none disabled:opacity-40"
            >
              <Trash2 className="size-4" />
              Hapus semua
            </button>
          </>
        }
      />

      {/* ==== FILTER PILLS ==== */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter notifikasi">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            aria-pressed={filter === f.key}
            className={cn(
              "h-9 rounded-full border px-4 text-xs font-semibold transition-colors",
              filter === f.key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <p className="text-xs text-muted-foreground" aria-live="polite">
        {unread} belum dibaca dari {notifications.length} notifikasi
      </p>

      {/* ==== DAFTAR NOTIFIKASI ==== */}
      {filtered.length === 0 ? (
        <div className="card-soft rounded-[20px]">
          <EmptyState
            icon={BellOff}
            title="Tidak ada notifikasi"
            description={
              notifications.length === 0
                ? "Notifikasi anggaran, tabungan, dan transaksi berulang akan muncul di sini."
                : "Tidak ada notifikasi pada filter ini."
            }
            className="py-10"
          />
        </div>
      ) : (
        <div className="card-soft overflow-hidden rounded-[20px]">
          <div className="divide-y divide-border">
            {filtered.map((n) => (
              <NotificationRow
                key={n.id}
                notification={n}
                onRead={markNotificationRead}
                onDelete={(id) => {
                  deleteNotification(id);
                  toast.success("Notifikasi dihapus");
                }}
              />
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title="Hapus semua notifikasi?"
        description="Seluruh notifikasi akan dihapus permanen dari perangkat ini."
        confirmLabel="Hapus Semua"
        icon="delete"
        variant="danger"
        onConfirm={handleClearAll}
      />
    </div>
  );
}

// ---- Baris notifikasi (module-level) ----

function NotificationRow({
  notification,
  onRead,
  onDelete,
}: {
  notification: AppNotification;
  onRead: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const { icon: Ico, color } = TYPE_STYLE[notification.type];
  const isUnread = !notification.read;

  function handleActivate() {
    if (isUnread) onRead(notification.id);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleActivate}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleActivate();
        }
      }}
      aria-label={
        isUnread
          ? `Notifikasi belum dibaca: ${notification.title}. Tekan untuk tandai dibaca`
          : `Notifikasi: ${notification.title}`
      }
      className={cn(
        "flex cursor-pointer items-start gap-3 p-3.5 transition-colors sm:p-4",
        isUnread ? "bg-accent/30 hover:bg-accent/50" : "hover:bg-secondary/60"
      )}
    >
      <span
        className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: softColor(color) }}
        aria-hidden="true"
      >
        <Ico className="size-5" style={{ color }} strokeWidth={1.8} />
      </span>

      <div className="min-w-0 flex-1">
        <p className={cn("text-sm text-foreground", isUnread ? "font-bold" : "font-semibold")}>
          {notification.title}
        </p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{notification.message}</p>
        <p className="mt-1.5 text-[11px] font-medium text-muted-foreground">{timeAgo(notification.date)}</p>
      </div>

      <div className="flex shrink-0 items-center gap-1 pt-0.5">
        {isUnread && (
          <span className="size-2 rounded-full bg-primary" aria-hidden="true" title="Belum dibaca" />
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              onClick={(e) => e.stopPropagation()}
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label={`Menu notifikasi: ${notification.title}`}
            >
              <EllipsisVertical className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="rounded-[12px]">
            {isUnread && (
              <DropdownMenuItem onClick={() => onRead(notification.id)}>
                <CheckCheck className="size-4" />
                Tandai dibaca
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              onClick={() => onDelete(notification.id)}
              className="text-danger focus:bg-danger/10 focus:text-danger"
            >
              <Trash2 className="size-4" />
              Hapus
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
