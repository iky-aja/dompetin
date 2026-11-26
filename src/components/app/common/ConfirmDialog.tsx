"use client";

import type { ReactNode } from "react";
import { Trash2, LogOut, TriangleAlert, Info, CircleCheck, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ============================================================
// ConfirmDialog — mengikuti referensi gambar 2:
// ikon di atas, judul center, deskripsi, Cancel + tombol warna
// ============================================================

type ConfirmIcon = "delete" | "logout" | "warning" | "info" | "success";
type ConfirmVariant = "danger" | "primary" | "warning";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
  icon?: ConfirmIcon;
  onConfirm: () => void;
  children?: ReactNode;
  processing?: boolean;
}

const ICON_MAP = {
  delete: Trash2,
  logout: LogOut,
  warning: TriangleAlert,
  info: Info,
  success: CircleCheck,
};

const VARIANT_STYLE: Record<ConfirmVariant, { bg: string; color: string; btn: string }> = {
  danger: { bg: "#E56C6C1F", color: "#E56C6C", btn: "bg-danger text-white hover:bg-danger/90" },
  warning: { bg: "#E9AC491F", color: "#E9AC49", btn: "bg-warning text-white hover:bg-warning/90" },
  primary: { bg: "#2589D81F", color: "#2589D8", btn: "bg-primary text-primary-foreground hover:bg-primary/90" },
};

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Hapus",
  cancelLabel = "Batal",
  variant = "danger",
  icon = "delete",
  onConfirm,
  children,
  processing,
}: ConfirmDialogProps) {
  const style = VARIANT_STYLE[variant];
  const Ico = ICON_MAP[icon];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[400px] rounded-[20px] p-6 sm:p-7">
        <button
          onClick={() => onOpenChange(false)}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          aria-label="Tutup"
        >
          <X className="size-4" />
        </button>
        <div className="flex flex-col items-center pt-2 text-center">
          <div
            className="mb-4 flex size-14 items-center justify-center rounded-full"
            style={{ backgroundColor: style.bg }}
          >
            <Ico className="size-6" style={{ color: style.color }} strokeWidth={1.8} />
          </div>
          <DialogTitle className="text-base font-semibold text-foreground">{title}</DialogTitle>
          {description && (
            <DialogDescription className="mt-2 text-[13px] leading-relaxed">
              {description}
            </DialogDescription>
          )}
          {children && <div className="mt-4 w-full text-left">{children}</div>}
        </div>
        <div className={cn("mt-6 flex gap-2.5")}>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-10 flex-1 rounded-xl border-border bg-transparent text-[13px] font-semibold hover:bg-secondary"
          >
            {cancelLabel}
          </Button>
          <Button
            onClick={() => {
              onConfirm();
            }}
            disabled={processing}
            className={cn("h-10 flex-1 rounded-xl text-[13px] font-semibold", style.btn)}
          >
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
