"use client";

import type { ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";

// ============================================================
// MotionPrimitives — sistem animasi, preloader, & skeleton
// Menggunakan Framer Motion dengan dukungan penuh prefers-reduced-motion
// ============================================================

export const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

// ---- 1. Brand Splash / Preloader (Opening Screen) ----

interface BrandSplashProps {
  statusText?: string;
}

export function BrandSplash({
  statusText = "Menyiapkan sistem keuangan...",
}: BrandSplashProps) {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.015 }}
      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
      className="fixed inset-0 z-50 flex min-h-screen w-full items-center justify-center overflow-hidden bg-background px-4"
      role="status"
      aria-live="polite"
      aria-label="Memuat DOMPETACU"
    >
      {/* Ambient radial glow */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="size-80 rounded-full bg-primary/10 blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: EASE_OUT_EXPO }}
        className="relative z-10 flex flex-col items-center text-center"
      >
        {/* Logo Icon with subtle ambient ring */}
        <div className="relative mb-4 flex items-center justify-center">
          <div className="animate-pulse absolute -inset-2.5 rounded-[26px] bg-primary/15 blur-lg" />
          <div className="animate-logo-breathe relative flex size-20 items-center justify-center rounded-2xl border border-primary/20 bg-card p-3.5 shadow-[0_12px_32px_rgba(37,137,216,0.12)]">
            <img
              src="/logo.svg"
              alt="DOMPETACU"
              className="size-full object-contain"
            />
          </div>
        </div>

        {/* Brand Typography */}
        <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
          DOMPETACU
        </h1>
        <p className="mt-1 text-[10px] font-bold tracking-[0.25em] text-primary uppercase">
          Manage Your Finance
        </p>

        {/* Honest indeterminate progress indicator (tanpa persentase palsu) */}
        <div className="mt-6 flex flex-col items-center gap-2.5">
          <div className="h-1 w-36 overflow-hidden rounded-full bg-secondary">
            <div className="animate-shimmer h-full w-2/3 rounded-full bg-gradient-to-r from-blue-400 via-primary to-blue-500" />
          </div>
          <span className="text-[11px] font-medium text-muted-foreground/85">
            {statusText}
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ---- 2. Top Non-Blocking Page Sync Indicator ----

export function TopSyncIndicator({ active }: { active: boolean }) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] overflow-hidden bg-primary/15"
          aria-hidden="true"
        >
          <div className="animate-shimmer h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-primary to-transparent" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---- 3. Page Transition (Switch antar menu tanpa delay) ----

export function PageTransition({
  viewKey,
  children,
}: {
  viewKey: string;
  children: ReactNode;
}) {
  return (
    <motion.div
      key={viewKey}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
    >
      {children}
    </motion.div>
  );
}

// ---- 4. Staggered Intro Reveal untuk Dashboard & Grid ----

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.01,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.24,
      ease: EASE_OUT_EXPO,
    },
  },
};

export function StaggerContainer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div variants={itemVariants} className={className}>
      {children}
    </motion.div>
  );
}

// ---- 5. Structural Skeletons (mengikuti layout konten sebenarnya) ----

export function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Memuat ringkasan dashboard">
      {/* Mobile greeting skeleton */}
      <div className="space-y-1.5 lg:hidden">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-3.5 w-36" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Kolom kiri */}
        <div className="space-y-5 lg:col-span-2">
          {/* Balance Card Skeleton */}
          <div className="card-soft rounded-[24px] p-5 sm:p-6">
            <div className="flex flex-col items-center">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="mt-2.5 h-10 w-56 rounded-xl sm:h-11 sm:w-64" />
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex flex-col items-center gap-2 py-1">
                  <Skeleton className="size-12 rounded-full" />
                  <Skeleton className="h-3 w-16" />
                </div>
              ))}
            </div>

            <div className="mt-6 grid grid-cols-2 border-t border-border pt-5">
              <div className="space-y-2 pr-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
              <div className="space-y-2 border-l border-border pl-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          </div>

          {/* Recent Transactions Skeleton */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-7 w-24 rounded-full" />
            </div>
            <div className="space-y-2.5">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-[16px] border border-border bg-card p-3 sm:p-3.5"
                >
                  <Skeleton className="size-10 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                  <div className="space-y-1.5 text-right">
                    <Skeleton className="ml-auto h-4 w-24" />
                    <Skeleton className="ml-auto h-3 w-14" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Kolom kanan */}
        <div className="space-y-5">
          {/* Shortcuts Skeleton */}
          <div className="card-soft rounded-[20px] p-4">
            <div className="grid grid-cols-4 gap-2 lg:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex flex-col items-center gap-2 py-3">
                  <Skeleton className="size-11 rounded-full" />
                  <Skeleton className="h-3 w-12" />
                </div>
              ))}
            </div>
          </div>

          {/* Wallets Summary Skeleton */}
          <div className="card-soft rounded-[20px] p-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-7 w-16 rounded-full" />
            </div>
            <div className="mt-3 space-y-2.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3 p-2">
                  <Skeleton className="size-8 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3 w-14" />
                  </div>
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
          </div>

          {/* Budget Overview Skeleton */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-7 w-24 rounded-full" />
            </div>
            <div className="card-soft space-y-4 rounded-[20px] p-4">
              {[0, 1].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <Skeleton className="size-8 shrink-0 rounded-full" />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-28" />
                      <Skeleton className="h-3 w-36" />
                    </div>
                    <Skeleton className="h-3.5 w-8" />
                  </div>
                  <Skeleton className="h-2 w-full rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PageContentSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Memuat halaman">
      {/* Header Skeleton */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-10 w-36 rounded-xl" />
      </div>

      {/* Summary Strip Skeleton */}
      <div className="card-soft grid grid-cols-1 gap-4 rounded-[20px] p-5 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-6 w-32" />
          </div>
        ))}
      </div>

      {/* List / Grid Items Skeleton */}
      <div className="space-y-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="flex items-center gap-3 rounded-[16px] border border-border bg-card p-3.5"
          >
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
