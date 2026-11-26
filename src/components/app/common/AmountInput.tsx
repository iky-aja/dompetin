"use client";

import { cn } from "@/lib/utils";
import { formatAmountInput, parseAmount } from "@/lib/format";

// ============================================================
// AmountInput — nominal dengan pemisah ribuan otomatis
// ============================================================

interface AmountInputProps {
  value: string;
  onChange: (raw: string, numeric: number) => void;
  placeholder?: string;
  error?: boolean;
  autoFocus?: boolean;
  size?: "md" | "lg";
  id?: string;
  className?: string;
}

export function AmountInput({
  value,
  onChange,
  placeholder = "0",
  error,
  autoFocus,
  size = "lg",
  id,
  className,
}: AmountInputProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-[12px] border bg-card px-4 transition-all focus-within:ring-[3px]",
        size === "lg" ? "h-14" : "h-11",
        error
          ? "border-danger/70 focus-within:border-danger focus-within:ring-danger/15"
          : "border-border focus-within:border-primary/60 focus-within:ring-primary/15",
        className
      )}
    >
      <span className={cn("font-semibold text-muted-foreground", size === "lg" ? "text-lg" : "text-sm")}>
        Rp
      </span>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => {
          const raw = e.target.value;
          const numeric = parseAmount(raw);
          onChange(formatAmountInput(numeric), numeric);
        }}
        placeholder={placeholder}
        aria-label="Nominal"
        className={cn(
          "w-full bg-transparent font-bold tracking-tight text-foreground outline-none placeholder:font-semibold placeholder:text-muted-foreground/50",
          size === "lg" ? "text-2xl" : "text-base"
        )}
      />
    </div>
  );
}
