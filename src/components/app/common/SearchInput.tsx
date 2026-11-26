"use client";

import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

// ============================================================
// SearchInput — input pencarian dengan ikon & tombol clear
// ============================================================

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchInput({ value, onChange, placeholder = "Cari transaksi...", className }: SearchInputProps) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Pencarian"
        className="h-11 w-full rounded-[12px] border border-border bg-card pl-10 pr-9 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-primary/60 focus:ring-[3px] focus:ring-primary/15"
      />
      {value && (
        <button
          onClick={() => onChange("")}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          aria-label="Bersihkan pencarian"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
