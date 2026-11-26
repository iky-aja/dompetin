"use client";

import { useState } from "react";
import { Bell, Target, Repeat, UserRound, CheckCheck, LogOut } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ConfirmDialog } from "@/components/app/common/ConfirmDialog";
import { useFinanceStore, useAuthStore, useUiStore } from "@/lib/store";
import { timeAgo } from "@/lib/format";
import type { NotificationType } from "@/lib/types";
import { cn } from "@/lib/utils";

// ============================================================
// NotificationDropdown — bel notifikasi di navbar
// ============================================================

const TYPE_STYLE: Record<NotificationType, { bg: string; color: string }> = {
  budget: { bg: "#E9AC491F", color: "#E9AC49" },
  recurring: { bg: "#2589D81F", color: "#2589D8" },
  savings: { bg: "#55B8791F", color: "#55B879" },
  account: { bg: "#9B6EDC1F", color: "#9B6EDC" },
};

export function NotificationBell() {
  const notifications = useFinanceStore((s) => s.notifications);
  const markRead = useFinanceStore((s) => s.markNotificationRead);
  const setView = useUiStore((s) => s.setView);
  const unread = notifications.filter((n) => !n.read).length;
  const recent = notifications.slice(0, 5);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className="relative flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-secondary"
          aria-label={`Notifikasi${unread > 0 ? `, ${unread} belum dibaca` : ""}`}
        >
          <Bell className="size-[18px]" strokeWidth={1.8} />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ring-2 ring-background">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[340px] rounded-[16px] border-border p-0 shadow-lg">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-bold text-foreground">Notifikasi</p>
          {unread > 0 && (
            <span className="rounded-full bg-danger/10 px-2 py-0.5 text-[10px] font-bold text-danger">
              {unread} baru
            </span>
          )}
        </div>
        <div className="thin-scroll max-h-[320px] overflow-y-auto p-1.5">
          {recent.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-muted-foreground">
              Belum ada notifikasi
            </p>
          ) : (
            recent.map((n) => {
              const style = TYPE_STYLE[n.type];
              const Ico =
                n.type === "budget"
                  ? Target
                  : n.type === "recurring"
                    ? Repeat
                    : n.type === "savings"
                      ? CheckCheck
                      : UserRound;
              return (
                <button
                  key={n.id}
                  onClick={() => {
                    markRead(n.id);
                    setView("notifications");
                  }}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-[12px] p-3 text-left transition-colors hover:bg-secondary",
                    !n.read && "bg-accent/60"
                  )}
                >
                  <span
                    className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: style.bg }}
                  >
                    <Ico className="size-4" style={{ color: style.color }} strokeWidth={1.8} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-foreground">
                      {n.title}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted-foreground">
                      {n.message}
                    </span>
                    <span className="mt-1 block text-[10px] font-medium text-muted-foreground/80">
                      {timeAgo(n.date)}
                    </span>
                  </span>
                  {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}
                </button>
              );
            })
          )}
        </div>
        <div className="border-t border-border p-2">
          <button
            onClick={() => setView("notifications")}
            className="w-full rounded-[10px] py-2.5 text-center text-[13px] font-semibold text-primary transition-colors hover:bg-accent"
          >
            Lihat semua notifikasi
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ============================================================
// AvatarDropdown — avatar pengguna + menu profil
// ============================================================

export function AvatarDropdown() {
  const user = useFinanceStore((s) => s.user);
  const setView = useUiStore((s) => s.setView);
  const logout = useAuthStore((s) => s.logout);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!user) return null;
  const initial = user.name.trim().charAt(0).toUpperCase() || "U";

  return (
    <>
      <Popover>
        <PopoverTrigger asChild>
          <button
            className="flex size-10 items-center justify-center rounded-full text-sm font-bold text-white transition-transform hover:scale-105"
            style={{ backgroundColor: user.avatarColor }}
            aria-label="Menu profil"
          >
            {initial}
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" sideOffset={8} className="w-[240px] rounded-[16px] border-border p-2 shadow-lg">
          <div className="border-b border-border px-3 pb-3 pt-2">
            <p className="truncate text-sm font-bold text-foreground">{user.name}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
          <div className="pt-1.5">
            <button
              onClick={() => setView("settings")}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              <UserRound className="size-4 text-muted-foreground" />
              Profil & Pengaturan
            </button>
            <button
              onClick={() => setConfirmOpen(true)}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-semibold text-danger transition-colors hover:bg-danger/10"
            >
              <LogOut className="size-4" />
              Keluar
            </button>
          </div>
        </PopoverContent>
      </Popover>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Keluar dari akun?"
        description="Anda perlu login kembali untuk mengakses aplikasi."
        confirmLabel="Keluar"
        icon="logout"
        onConfirm={() => {
          logout();
          setConfirmOpen(false);
        }}
      />
    </>
  );
}
