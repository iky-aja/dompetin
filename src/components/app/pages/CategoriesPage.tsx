"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/common/PageHeader";
import { EmptyState } from "@/components/app/common/EmptyState";
import { ConfirmDialog } from "@/components/app/common/ConfirmDialog";
import { IconCircle } from "@/components/app/common/CategoryIcon";
import { CategoryModal } from "@/components/app/pages/categories/CategoryModal";
import { useFinanceStore } from "@/lib/store";
import type { Category, CategoryType } from "@/lib/types";
import { cn } from "@/lib/utils";

// ============================================================
// PAGE: Kategori — tab Pengeluaran/Pemasukan, kartu kategori,
// tambah/edit/hapus (dengan validasi pemakaian dari store)
// ============================================================

export default function CategoriesPage() {
  const categories = useFinanceStore((s) => s.categories);
  const transactions = useFinanceStore((s) => s.transactions);
  const deleteCategory = useFinanceStore((s) => s.deleteCategory);

  const [tab, setTab] = useState<CategoryType>("expense");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [modalType, setModalType] = useState<CategoryType>("expense");
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  /** Jumlah transaksi per kategori */
  const usageCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of transactions) {
      if (t.categoryId) map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + 1);
    }
    return map;
  }, [transactions]);

  const filtered = useMemo(
    () => categories.filter((c) => c.type === tab),
    [categories, tab]
  );

  function openAddModal(type: CategoryType) {
    setEditingCategory(null);
    setModalType(type);
    setModalOpen(true);
  }

  function openEditModal(c: Category) {
    setEditingCategory(c);
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingCategory(null);
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const error = deleteCategory(target.id);
    setDeleteTarget(null);
    if (error) {
      toast.error(error);
    } else {
      toast.success(`Kategori "${target.name}" berhasil dihapus`);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kategori"
        description="Atur kategori pengeluaran dan pemasukan sesuai kebutuhan Anda."
        actions={
          <Button
            onClick={() => openAddModal(tab)}
            className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold"
          >
            <Plus className="size-4" />
            Tambah Kategori
          </Button>
        }
      />

      {/* Tab tipe kategori */}
      <div
        className="grid w-full max-w-md grid-cols-2 gap-1.5 rounded-[14px] bg-secondary p-1.5"
        role="tablist"
        aria-label="Tipe kategori"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "expense"}
          onClick={() => setTab("expense")}
          className={cn(
            "h-10 rounded-[10px] text-sm font-semibold transition-all",
            tab === "expense"
              ? "bg-card text-danger shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Pengeluaran
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "income"}
          onClick={() => setTab("income")}
          className={cn(
            "h-10 rounded-[10px] text-sm font-semibold transition-all",
            tab === "income"
              ? "bg-card text-success shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Pemasukan
        </button>
      </div>

      {/* Grid kategori */}
      {filtered.length === 0 ? (
        <div className="card-soft rounded-[20px]">
          <EmptyState
            icon={Tag}
            title={
              tab === "expense"
                ? "Belum ada kategori pengeluaran"
                : "Belum ada kategori pemasukan"
            }
            description={
              tab === "expense"
                ? "Buat kategori untuk mengelompokkan pengeluaran Anda."
                : "Buat kategori untuk mengelompokkan pemasukan Anda."
            }
            actionLabel="Tambah Kategori"
            onAction={() => openAddModal(tab)}
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {filtered.map((c) => (
            <CategoryCard
              key={c.id}
              category={c}
              txCount={usageCount.get(c.id) ?? 0}
              onEdit={() => openEditModal(c)}
              onDelete={() => setDeleteTarget(c)}
            />
          ))}
        </div>
      )}

      {/* Modal tambah/edit kategori */}
      <CategoryModal
        open={modalOpen}
        editing={editingCategory}
        defaultType={modalType}
        onClose={closeModal}
      />

      {/* Konfirmasi hapus kategori */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Hapus kategori "${deleteTarget?.name ?? ""}"?`}
        description="Kategori yang masih digunakan transaksi atau anggaran tidak dapat dihapus."
        confirmLabel="Hapus"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

// ---- Kartu kategori ----

interface CategoryCardProps {
  category: Category;
  txCount: number;
  onEdit: () => void;
  onDelete: () => void;
}

function CategoryCard({ category, txCount, onEdit, onDelete }: CategoryCardProps) {
  return (
    <article className="card-soft card-hover rounded-[20px] p-4">
      <div className="flex items-start justify-between gap-2">
        <IconCircle icon={category.icon} color={category.color} size="md" />
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            aria-label={`Edit kategori ${category.name}`}
          >
            <Pencil className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-danger/10 hover:text-danger"
            aria-label={`Hapus kategori ${category.name}`}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>

      <p className="mt-3 truncate text-sm font-bold text-foreground" title={category.name}>
        {category.name}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Badge
          variant="secondary"
          className="h-5 rounded-full px-2 text-[10px] font-semibold"
        >
          {category.isDefault ? "Bawaan" : "Kustom"}
        </Badge>
        <span className="text-[11px] font-medium text-muted-foreground">
          {txCount} transaksi
        </span>
      </div>
    </article>
  );
}
