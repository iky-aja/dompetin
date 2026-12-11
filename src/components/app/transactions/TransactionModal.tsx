"use client";

import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Loader2, Upload, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AmountInput } from "@/components/app/common/AmountInput";
import { DatePicker } from "@/components/app/common/DatePicker";
import { Field } from "@/components/app/common/PageHeader";
import { ConfirmDialog } from "@/components/app/common/ConfirmDialog";
import { CategoryIcon } from "@/components/app/common/CategoryIcon";
import { useFinanceStore, useUiStore, useAuthStore } from "@/lib/store";
import { dbService } from "@/lib/supabase/service";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { formatIDR, formatAmountInput } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Transaction } from "@/lib/types";

// ============================================================
// TransactionModal — tambah/edit transaksi (referensi gambar 2)
// Form di-remount via `key` saat sumber berubah (pola React 19)
// ============================================================

const MAX_ATTACHMENT_BYTES = 400 * 1024;

export function TransactionModal() {
  const txModal = useUiStore((s) => s.txModal);
  const closeTxModal = useUiStore((s) => s.closeTxModal);

  return (
    <Dialog open={txModal.open} onOpenChange={(o) => !o && closeTxModal()}>
      <DialogContent aria-describedby={undefined} className="gap-0 overflow-hidden rounded-[20px] p-0 sm:max-w-[480px]">
        {txModal.open && (
          <TransactionForm
            key={`${txModal.editing?.id ?? "new"}-${txModal.type}`}
            editing={txModal.editing}
            defaultType={txModal.type}
            onClose={closeTxModal}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface TransactionFormProps {
  editing: Transaction | null;
  defaultType: "income" | "expense";
  onClose: () => void;
}

function TransactionForm({ editing, defaultType, onClose }: TransactionFormProps) {
  const wallets = useFinanceStore((s) => s.wallets);
  const categories = useFinanceStore((s) => s.categories);
  const addTransaction = useFinanceStore((s) => s.addTransaction);
  const updateTransaction = useFinanceStore((s) => s.updateTransaction);
  const deleteTransaction = useFinanceStore((s) => s.deleteTransaction);

  const [type, setType] = useState<"income" | "expense">(editing ? (editing.type === "income" ? "income" : "expense") : defaultType);
  const [amount, setAmount] = useState(editing ? formatAmountInput(editing.amount) : "");
  const [amountNum, setAmountNum] = useState(editing?.amount ?? 0);
  const [description, setDescription] = useState(editing?.description ?? "");
  const [categoryId, setCategoryId] = useState(editing?.categoryId ?? "");
  const [walletId, setWalletId] = useState(editing?.walletId ?? wallets[0]?.id ?? "");
  const [date, setDate] = useState<string>(editing?.date ?? new Date().toISOString());
  const [note, setNote] = useState(editing?.note ?? "");
  const [attachment, setAttachment] = useState<string | undefined>(editing?.attachment);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  function switchType(t: "income" | "expense") {
    setType(t);
    setCategoryId("");
    setErrors((e) => ({ ...e, categoryId: "" }));
  }

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (amountNum <= 0) errs.amount = "Nominal harus lebih dari 0";
    if (!description.trim()) errs.description = "Keterangan wajib diisi";
    if (!categoryId) errs.categoryId = "Pilih kategori";
    if (!walletId) errs.walletId = "Pilih dompet";
    if (!date) errs.date = "Pilih tanggal";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
      toast.error("File harus berupa gambar (JPG/PNG/WEBP) atau PDF");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran file maksimal 5MB");
      return;
    }

    const userId = useAuthStore.getState().userId;
    if (userId && isSupabaseConfigured()) {
      setUploadingReceipt(true);
      toast.loading("Mengunggah struk ke Supabase Storage...", { id: "upload-receipt" });
      try {
        const { url, error } = await dbService.uploadReceipt(file, userId);
        if (error || !url) {
          toast.error("Gagal mengunggah struk: " + (error || "Unknown error"), { id: "upload-receipt" });
          return;
        }
        setAttachment(url);
        toast.success("Struk berhasil diunggah!", { id: "upload-receipt" });
      } finally {
        setUploadingReceipt(false);
      }
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        setAttachment(reader.result as string);
        toast.success("Struk dilampirkan");
      };
      reader.readAsDataURL(file);
    }
  }

  function submit() {
    if (!validate()) {
      toast.error("Periksa kembali form transaksi");
      return;
    }
    const payload = {
      type,
      amount: amountNum,
      description: description.trim(),
      categoryId,
      walletId,
      date,
      note: note.trim() || undefined,
      attachment,
    };
    if (editing) {
      updateTransaction(editing.id, payload);
      toast.success("Transaksi berhasil diperbarui");
    } else {
      addTransaction(payload);
      toast.success(
        `${type === "income" ? "Pemasukan" : "Pengeluaran"} ${formatIDR(amountNum)} berhasil dicatat`
      );
    }
    onClose();
  }

  function handleDelete() {
    if (!editing) return;
    deleteTransaction(editing.id);
    setConfirmDelete(false);
    onClose();
    toast.success("Transaksi berhasil dihapus");
  }

  return (
    <div className="max-h-[85vh] overflow-y-auto thin-scroll p-6">
      <DialogTitle className="pr-8 text-lg font-bold">
        {editing ? "Edit Transaksi" : "Tambah Transaksi"}
      </DialogTitle>
      <p className="mt-1 text-[13px] text-muted-foreground">
        {editing
          ? "Perbarui detail transaksi Anda."
          : "Catat pemasukan atau pengeluaran Anda."}
      </p>

      {/* Segmented tipe */}
      <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-[14px] bg-secondary p-1.5">
        <button
          type="button"
          onClick={() => switchType("expense")}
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
          onClick={() => switchType("income")}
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

      {/* Nominal */}
      <div className="mt-5">
        <Field label="Nominal" required error={errors.amount}>
          <AmountInput
            value={amount}
            onChange={(v, n) => {
              setAmount(v);
              setAmountNum(n);
            }}
            error={!!errors.amount}
          />
        </Field>
      </div>

      {/* Kategori */}
      <div className="mt-4">
        <Field label="Kategori" required error={errors.categoryId}>
          <div className="thin-scroll grid max-h-[150px] grid-cols-4 gap-1.5 overflow-y-auto rounded-[12px] border border-border bg-card p-2 sm:grid-cols-4">
            {filteredCategories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryId(c.id)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-[10px] px-1 py-2 transition-all",
                  categoryId === c.id
                    ? "bg-accent ring-1 ring-primary/40"
                    : "hover:bg-secondary"
                )}
              >
                <CategoryIcon category={c} size="sm" />
                <span className="line-clamp-1 text-[10px] font-medium leading-tight text-foreground">
                  {c.name}
                </span>
              </button>
            ))}
            {filteredCategories.length === 0 && (
              <p className="col-span-4 py-4 text-center text-xs text-muted-foreground">
                Belum ada kategori. Tambahkan di menu Kategori.
              </p>
            )}
          </div>
        </Field>
      </div>

      {/* Dompet & tanggal */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Dompet" required error={errors.walletId}>
          <select
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            className={cn(
              "h-11 w-full rounded-[12px] border bg-card px-3 text-sm text-foreground outline-none transition-all focus:ring-[3px]",
              errors.walletId
                ? "border-danger/70 focus:ring-danger/15"
                : "border-border focus:ring-primary/15"
            )}
          >
            <option value="">Pilih dompet</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Tanggal" required error={errors.date}>
          <DatePicker value={date} onChange={setDate} error={!!errors.date} />
        </Field>
      </div>

      {/* Keterangan */}
      <div className="mt-4">
        <Field label="Keterangan" required error={errors.description}>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="cth: Makan siang"
            className={cn(
              "h-11 w-full rounded-[12px] border bg-card px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px]",
              errors.description
                ? "border-danger/70 focus:ring-danger/15"
                : "border-border focus:ring-primary/15"
            )}
          />
        </Field>
      </div>

      {/* Catatan */}
      <div className="mt-4">
        <Field label="Catatan" hint="Opsional">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Tambahkan catatan..."
            rows={2}
            className="w-full resize-none rounded-[12px] border border-border bg-card px-3.5 py-2.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px] focus:ring-primary/15"
          />
        </Field>
      </div>

      {/* Lampiran */}
      <div className="mt-4">
        <Field label="Lampiran struk" hint="JPG/PNG, maks 400KB — opsional">
          {attachment ? (
            <div className="relative overflow-hidden rounded-[12px] border border-border">
              <img src={attachment} alt="Lampiran struk" className="h-32 w-full object-cover" />
              <button
                type="button"
                onClick={() => setAttachment(undefined)}
                className="absolute right-2 top-2 rounded-full bg-card p-1.5 shadow-sm transition-colors hover:bg-secondary"
                aria-label="Hapus lampiran"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={uploadingReceipt}
              onClick={() => fileRef.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-1.5 rounded-[12px] border border-dashed border-border bg-card py-5 transition-colors hover:border-primary/40 hover:bg-accent/40 disabled:cursor-wait disabled:opacity-70"
            >
              {uploadingReceipt ? (
                <>
                  <Loader2 className="size-5 animate-spin text-primary" strokeWidth={1.8} />
                  <span className="text-[13px] font-medium text-foreground">
                    Mengunggah struk...
                  </span>
                </>
              ) : (
                <>
                  <Upload className="size-5 text-muted-foreground" strokeWidth={1.6} />
                  <span className="text-[13px] font-medium text-foreground">
                    Klik untuk unggah foto struk
                  </span>
                  <span className="text-[11px] text-muted-foreground">JPG atau PNG, maks 400KB</span>
                </>
              )}
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = "";
            }}
          />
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
        <Button onClick={submit} className="h-11 flex-1 rounded-xl bg-primary text-sm font-semibold">
          {editing ? "Simpan Perubahan" : "Simpan"}
        </Button>
      </div>
      {editing && (
        <Button
          variant="ghost"
          onClick={() => setConfirmDelete(true)}
          className="mt-2 h-10 w-full rounded-xl text-sm font-semibold text-danger hover:bg-danger/10 hover:text-danger"
        >
          Hapus Transaksi
        </Button>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Hapus transaksi ini?"
        description="Transaksi akan dihapus permanen dan saldo dompet akan disesuaikan."
        confirmLabel="Hapus"
        onConfirm={handleDelete}
      />
    </div>
  );
}
