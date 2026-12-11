"use client";

import { motion } from "framer-motion";
import { Home, History, ChartColumn, UserRound, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/lib/store";
import type { ViewKey } from "@/lib/types";

// ============================================================
// BottomNav mobile — 5 item sesuai spesifikasi:
// Home, Riwayat, tombol tambah di tengah, Statistik, Profil
// ============================================================

const ITEMS: Array<{ key: ViewKey; label: string; icon: typeof Home }> = [
  { key: "dashboard", label: "Home", icon: Home },
  { key: "history", label: "Riwayat", icon: History },
  { key: "statistics", label: "Statistik", icon: ChartColumn },
  { key: "settings", label: "Profil", icon: UserRound },
];

export function BottomNav() {
  const view = useUiStore((s) => s.view);
  const setView = useUiStore((s) => s.setView);
  const openTxModal = useUiStore((s) => s.openTxModal);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Navigasi bawah"
    >
      <div className="mx-auto grid h-[62px] max-w-md grid-cols-5 items-center px-2">
        {ITEMS.slice(0, 2).map((item) => (
          <NavItemButton key={item.key} item={item} active={view === item.key} onClick={() => setView(item.key)} />
        ))}

        {/* Tombol tambah di tengah */}
        <div className="flex justify-center">
          <button
            onClick={() => openTxModal({ type: "expense" })}
            className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_6px_18px_rgba(37,137,216,0.35)] transition-transform active:scale-95"
            aria-label="Tambah transaksi"
          >
            <Plus className="size-6" strokeWidth={2.2} />
          </button>
        </div>

        {ITEMS.slice(2).map((item) => (
          <NavItemButton key={item.key} item={item} active={view === item.key} onClick={() => setView(item.key)} />
        ))}
      </div>
    </nav>
  );
}

function NavItemButton({
  item,
  active,
  onClick,
}: {
  item: { key: ViewKey; label: string; icon: typeof Home };
  active: boolean;
  onClick: () => void;
}) {
  const Icon = item.icon;
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative flex h-full flex-col items-center justify-center gap-0.5 px-1 transition-colors",
        active ? "text-primary" : "text-muted-foreground hover:text-foreground"
      )}
      aria-current={active ? "page" : undefined}
    >
      {active && (
        <motion.span
          layoutId="bottomnav-active-bar"
          transition={{ type: "spring", stiffness: 460, damping: 36 }}
          className="absolute top-0 h-[2.5px] w-7 rounded-b-full bg-primary"
          aria-hidden="true"
        />
      )}
      <Icon className="size-5" strokeWidth={active ? 2.1 : 1.7} />
      <span className={cn("text-[10px]", active ? "font-bold" : "font-medium")}>{item.label}</span>
    </button>
  );
}
