"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/app/common/PageHeader";
import { IconByName, ICON_KEYS, COLOR_PALETTE } from "@/lib/icons";
import { useFinanceStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Category, CategoryType } from "@/lib/types";

// ============================================================
// CategoryModal — tambah/edit kategori
// Form di-remount via `key` saat sumber berubah (pola React 19)
// ============================================================

const DEFAULT_ICON: Record<CategoryType, string> = {
  expense: "utensils",
  income: "briefcase",
};

interface CategoryModalProps {
  open: boolean;
  editing: Category | null;
  defaultType: CategoryType;
  onClose: () => void;
}

export function CategoryModal({ open, editing, defaultType, onClose }: CategoryModalProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent aria-describedby={undefined} className="gap-0 overflow-hidden rounded-[20px] p-0 sm:max-w-[440px]">
        {open && (
          <CategoryForm
            key={`${editing?.id ?? "new"}-${defaultType}`}
            editing={editing}
            defaultType={defaultType}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface CategoryFormProps {
  editing: Category | null;
  defaultType: CategoryType;
  onClose: () => void;
}

function CategoryForm({ editing, defaultType, onClose }: CategoryFormProps) {
  const addCategory = useFinanceStore((s) => s.addCategory);
  const updateCategory = useFinanceStore((s) => s.updateCategory);

  const [name, setName] = useState(editing?.name ?? "");
  const [type, setType] = useState<CategoryType>(editing?.type ?? defaultType);
  const [icon, setIcon] = useState(editing?.icon ?? DEFAULT_ICON[defaultType]);
  const [color, setColor] = useState(editing?.color ?? COLOR_PALETTE[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Nama kategori wajib diisi";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function submit() {
    if (!validate()) {
      toast.error("Periksa kembali form kategori");
      return;
    }
    if (editing) {
      updateCategory(editing.id, { name: name.trim(), icon, color });
      toast.success(`Kategori "${name.trim()}" berhasil diperbarui`);
    } else {
      addCategory({ name: name.trim(), type, icon, color });
      toast.success(`Kategori "${name.trim()}" berhasil ditambahkan`);
    }
    onClose();
  }

  return (
    <div className="thin-scroll max-h-[85vh] overflow-y-auto p-6">
      <DialogTitle className="pr-8 text-lg font-bold">
        {editing ? "Edit Kategori" : "Tambah Kategori"}
      </DialogTitle>
      <p className="mt-1 text-[13px] text-muted-foreground">
        {editing
          ? "Perbarui nama, ikon, atau warna kategori."
          : "Buat kategori untuk mengelompokkan transaksi Anda."}
      </p>

      {/* Nama */}
      <div className="mt-5">
        <Field label="Nama kategori" required error={errors.name}>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="cth: Makan & Minum"
            className={cn(
              "h-11 w-full rounded-[12px] border bg-card px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px]",
              errors.name
                ? "border-danger/70 focus:ring-danger/15"
                : "border-border focus:border-primary/60 focus:ring-primary/15"
            )}
          />
        </Field>
      </div>

      {/* Tipe */}
      <div className="mt-4">
        <Field
          label="Tipe"
          hint={editing ? "Tipe kategori tidak dapat diubah saat mengedit." : undefined}
        >
          <div
            className={cn(
              "grid grid-cols-2 gap-1.5 rounded-[14px] bg-secondary p-1.5",
              editing && "pointer-events-none opacity-60"
            )}
          >
            <button
              type="button"
              onClick={() => setType("expense")}
              aria-pressed={type === "expense"}
              className={cn(
                "h-10 rounded-[10px] text-sm font-semibold transition-all",
                type === "expense"
                  ? "bg-card text-danger shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => setType("income")}
              aria-pressed={type === "income"}
              className={cn(
                "h-10 rounded-[10px] text-sm font-semibold transition-all",
                type === "income"
                  ? "bg-card text-success shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Pemasukan
            </button>
          </div>
        </Field>
      </div>

      {/* Ikon */}
      <div className="mt-4">
        <Field label="Ikon" required>
          <div className="thin-scroll grid max-h-40 grid-cols-6 gap-1.5 overflow-y-auto rounded-[12px] border border-border bg-card p-2">
            {ICON_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setIcon(key)}
                aria-label={`Ikon ${key}`}
                aria-pressed={icon === key}
                className={cn(
                  "flex size-10 items-center justify-center rounded-[10px] transition-all",
                  icon === key
                    ? "bg-accent ring-1 ring-primary"
                    : "text-foreground hover:bg-secondary"
                )}
              >
                <IconByName name={key} className="size-5" />
              </button>
            ))}
          </div>
        </Field>
      </div>

      {/* Warna */}
      <div className="mt-4">
        <Field label="Warna" required>
          <div className="flex flex-wrap gap-2.5">
            {COLOR_PALETTE.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setColor(hex)}
                aria-label={`Warna ${hex}`}
                aria-pressed={color === hex}
                className={cn(
                  "size-8 rounded-full transition-all",
                  color === hex
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-card"
                    : "hover:scale-110"
                )}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </Field>
      </div>

      {/* Aksi */}
      <div className="mt-6 flex gap-2.5">
        <Button
          variant="outline"
          onClick={onClose}
          className="h-11 flex-1 rounded-xl border-border bg-transparent text-sm font-semibold hover:bg-secondary"
        >
          Batal
        </Button>
        <Button
          onClick={submit}
          className="h-11 flex-1 rounded-xl bg-primary text-sm font-semibold"
        >
          {editing ? "Simpan Perubahan" : "Simpan"}
        </Button>
      </div>
    </div>
  );
}
