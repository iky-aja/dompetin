"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// ============================================================
// PageHeader — judul halaman + aksi
// ============================================================

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <div className={cn("mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// ============================================================
// Field — label + error untuk form
// ============================================================

interface FieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function Field({ label, htmlFor, error, hint, required, children, className }: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-[13px] font-semibold text-foreground">
        {label}
        {required && <span className="ml-0.5 text-danger">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

// ============================================================
// ProgressBar — bar bulat tipis sesuai referensi
// ============================================================

interface ProgressBarProps {
  value: number; // 0 - 100+
  color?: string;
  className?: string;
  trackClassName?: string;
}

export function ProgressBar({ value, color, className, trackClassName }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(value, 100));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-secondary", trackClassName, className)}>
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${clamped}%`, backgroundColor: color ?? "var(--primary)" }}
      />
    </div>
  );
}

// ============================================================
// SectionCard — header "Judul" + tombol "Lihat semua"
// ============================================================

interface SectionHeaderProps {
  title: string;
  action?: ReactNode;
  className?: string;
}

export function SectionHeader({ title, action, className }: SectionHeaderProps) {
  return (
    <div className={cn("flex items-center justify-between", className)}>
      <h2 className="text-[15px] font-bold text-foreground sm:text-base">{title}</h2>
      {action}
    </div>
  );
}
