"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence } from "framer-motion";
import { Toaster } from "sonner";
import { AppShell } from "@/components/app/shell/AppShell";
import { AuthFlow } from "@/components/app/auth/AuthFlow";
import { BrandSplash, MotionProvider } from "@/components/app/common/MotionPrimitives";
import { useFinanceStore, useAuthStore } from "@/lib/store";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { initDatabaseSync } from "@/lib/supabase/service";

// ============================================================
// AppRoot — gerbang auth + preloader/splash + tema + toaster global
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
  const [authChecking, setAuthChecking] = useState(() => isSupabaseConfigured());

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const cleanupSync = initDatabaseSync();
    const supabase = createClient();

    // Failsafe agar splash screen tidak pernah macet bila jaringan lambat/mati
    const safetyTimer = setTimeout(() => {
      setAuthChecking(false);
    }, 4500);

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (session?.user) {
          useAuthStore.getState().setSession(session.user.email ?? null, session.user.id);
          useFinanceStore.getState().loadFromSupabase(session.user.id);
        }
      })
      .catch((err) => {
        console.error("[Auth] Gagal memeriksa sesi:", err);
      })
      .finally(() => {
        clearTimeout(safetyTimer);
        setAuthChecking(false);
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
      clearTimeout(safetyTimer);
      subscription.unsubscribe();
      cleanupSync();
    };
  }, []);

  // Tampilkan splash hanya selama SSR hydration atau verifikasi sesi awal (tanpa cache sesi)
  const showSplash = !hydrated || (authChecking && !sessionEmail);

  return (
    <MotionProvider>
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

      <AnimatePresence>
        {showSplash && (
          <BrandSplash
            key="brand-splash"
            statusText={
              !hydrated
                ? "Menyiapkan sistem keuangan..."
                : "Memeriksa sesi akun..."
            }
          />
        )}
      </AnimatePresence>

      {hydrated && !showSplash && (sessionEmail ? <AppShell /> : <AuthFlow />)}
    </MotionProvider>
  );
}
