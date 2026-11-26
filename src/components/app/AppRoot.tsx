"use client";

import { useSyncExternalStore } from "react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { Wallet as WalletLogo } from "lucide-react";
import { AppShell } from "@/components/app/shell/AppShell";
import { AuthFlow } from "@/components/app/auth/AuthFlow";
import { useFinanceStore, useAuthStore } from "@/lib/store";

// ============================================================
// AppRoot — gerbang auth + tema + toaster global
// Hydration dideteksi via useSyncExternalStore (tanpa setState
// di effect) agar splash tidak berkedip saat reload.
// ============================================================

const noopSubscribe = () => () => {};

function useStoreHydrated(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const unsub1 = useFinanceStore.persist.onFinishHydration(cb);
      const unsub2 = useAuthStore.persist.onFinishHydration(cb);
      return () => {
        unsub1();
        unsub2();
      };
    },
    () => useFinanceStore.persist.hasHydrated() && useAuthStore.persist.hasHydrated(),
    () => false
  );
}

export default function AppRoot() {
  const hydrated = useStoreHydrated();
  const sessionEmail = useAuthStore((s) => s.sessionEmail);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="flex size-14 animate-pulse items-center justify-center rounded-[16px] bg-primary">
            <WalletLogo className="size-7 text-primary-foreground" strokeWidth={2} />
          </div>
          <p className="text-sm font-bold tracking-tight text-foreground">DOMPETACU</p>
        </div>
      </div>
    );
  }

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
      <Toaster
        position="top-center"
        gap={8}
        toastOptions={{
          classNames: {
            toast: "!rounded-[14px] !border !border-border !bg-card !text-foreground !shadow-lg !text-[13px] !font-medium",
            description: "!text-muted-foreground",
          },
        }}
      />
      {sessionEmail ? <AppShell /> : <AuthFlow />}
    </ThemeProvider>
  );
}
