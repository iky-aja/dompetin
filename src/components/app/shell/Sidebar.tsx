"use client";

import { Wallet as WalletLogo } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_SECTIONS } from "./nav-config";
import { useFinanceStore, useUiStore } from "@/lib/store";
import type { ViewKey } from "@/lib/types";

// ============================================================
// Sidebar desktop — sesuai referensi: bersih, putih, aksen biru
// ============================================================

interface SidebarContentProps {
  onNavigate?: () => void;
}

export function SidebarContent({ onNavigate }: SidebarContentProps) {
  const view = useUiStore((s) => s.view);
  const setView = useUiStore((s) => s.setView);
  const unread = useFinanceStore(
    (s) => s.notifications.filter((n) => !n.read).length
  );

  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 pb-5 pt-6">
        <div className="flex size-10 items-center justify-center rounded-[12px] bg-primary">
          <WalletLogo className="size-5 text-primary-foreground" strokeWidth={2} />
        </div>
        <div>
          <p className="text-[15px] font-extrabold tracking-tight text-foreground">DOMPETACU</p>
          <p className="text-[10px] font-medium text-muted-foreground">Keuangan Pribadi</p>
        </div>
      </div>

      {/* Menu */}
      <nav className="thin-scroll flex-1 overflow-y-auto px-3 pb-4" aria-label="Navigasi utama">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="mb-4">
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = view === item.key;
                return (
                  <li key={item.key}>
                    <button
                      onClick={() => {
                        setView(item.key as ViewKey);
                        onNavigate?.();
                      }}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13px] font-semibold transition-all",
                        active
                          ? "bg-accent text-accent-foreground"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                      )}
                    >
                      <item.icon
                        className={cn("size-[18px] shrink-0", active ? "" : "text-muted-foreground group-hover:text-foreground")}
                        strokeWidth={active ? 2.1 : 1.8}
                      />
                      <span className="flex-1 text-left">{item.label}</span>
                      {item.key === "notifications" && unread > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[10px] font-bold text-white">
                          {unread > 9 ? "9+" : unread}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-border px-5 py-3">
        <p className="text-[10px] text-muted-foreground">DOMPETACU v1.0 — Simulasi Frontend</p>
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] border-r border-border bg-sidebar lg:block">
      <SidebarContent />
    </aside>
  );
}
