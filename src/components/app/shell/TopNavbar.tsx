"use client";

import { Menu, Wallet as WalletLogo } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { NotificationBell, AvatarDropdown } from "@/components/app/notifications/NotificationDropdown";
import { SidebarContent } from "./Sidebar";
import { greeting, greetingName, fmtDateLong } from "@/lib/format";
import { useFinanceStore } from "@/lib/store";
import { NAV_TITLE } from "./nav-config";
import { useUiStore } from "@/lib/store";

// ============================================================
// TopNavbar — sapaan (desktop) / logo (mobile) + notif + avatar
// ============================================================

export function TopNavbar() {
  const user = useFinanceStore((s) => s.user);
  const view = useUiStore((s) => s.view);
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const setSidebarOpen = useUiStore((s) => s.setSidebarOpen);

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1240px] items-center justify-between gap-3 px-4 md:px-8">
        {/* Kiri */}
        <div className="flex min-w-0 items-center gap-3">
          {/* Hamburger mobile/tablet */}
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetTrigger asChild>
              <button
                className="flex size-10 items-center justify-center rounded-full border border-border bg-card transition-colors hover:bg-secondary lg:hidden"
                aria-label="Buka menu navigasi"
              >
                <Menu className="size-5" strokeWidth={1.8} />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[280px] border-border bg-sidebar p-0">
              <SheetTitle className="sr-only">Menu Navigasi</SheetTitle>
              <SidebarContent onNavigate={() => setSidebarOpen(false)} />
            </SheetContent>
          </Sheet>

          {/* Logo mobile */}
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex size-9 items-center justify-center rounded-[10px] bg-primary">
              <WalletLogo className="size-4 text-primary-foreground" strokeWidth={2} />
            </div>
            <span className="text-sm font-extrabold tracking-tight text-foreground">DOMPETACU</span>
          </div>

          {/* Sapaan desktop */}
          <div className="hidden min-w-0 lg:block">
            <p className="truncate text-[15px] font-bold text-foreground">
              {greeting()}, {user ? greetingName(user.name) : "Pengguna"}
            </p>
            <p className="text-xs text-muted-foreground">{fmtDateLong(new Date().toISOString())}</p>
          </div>
        </div>

        {/* Kanan */}
        <div className="flex items-center gap-2.5">
          <p className="hidden text-[13px] font-semibold text-muted-foreground xl:block">
            {NAV_TITLE[view]}
          </p>
          <NotificationBell />
          <AvatarDropdown />
        </div>
      </div>
    </header>
  );
}
