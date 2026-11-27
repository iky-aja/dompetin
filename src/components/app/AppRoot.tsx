"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Toaster } from "sonner";
import { Wallet as WalletLogo } from "lucide-react";
import { AppShell } from "@/components/app/shell/AppShell";
import { AuthFlow } from "@/components/app/auth/AuthFlow";
import { useFinanceStore, useAuthStore } from "@/lib/store";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { initDatabaseSync } from "@/lib/supabase/service";

// ============================================================
// AppRoot — gerbang auth + tema + toaster global
// ============================================================

const emptySubscribe = () => () => {};

function useStoreHydrated(): boolean {
  return useSyncExternalStore( 
    emptySubscribe,
    () => true,
    () => false
  );
}

export default function AppRoot() {
  const hydrated = useStoreHydrated();
  const sessionEmail = useAuthStore((s) => s.sessionEmail);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const cleanupSync = initDatabaseSync();
    const supabase = createClient();

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        useAuthStore.getState().setSession(session.user.email ?? null, session.user.id);
        useFinanceStore.getState().loadFromSupabase(session.user.id);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        useAuthStore.getState().setSession(session.user.email ?? null, session.user.id);
        await useFinanceStore.getState().loadFromSupabase(session.user.id);
      } else if (event === "SIGNED_OUT") {
        useAuthStore.getState().logout();
      }
    });

    return () => {
      subscription.unsubscribe();
      cleanupSync();
    };
  }, []);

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
    <>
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
    </>
  );
}
