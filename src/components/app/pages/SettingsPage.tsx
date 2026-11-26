"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { useTheme } from "next-themes";
import {
  Database,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  FileUp,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { PageHeader, Field } from "@/components/app/common/PageHeader";
import { ConfirmDialog } from "@/components/app/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useFinanceStore, useAuthStore } from "@/lib/store";
import { authService } from "@/lib/supabase/service";
import { exportCSV, exportPDF, parseImportCSV } from "@/lib/exporters";
import { AVATAR_COLORS } from "@/lib/icons";
import { cn } from "@/lib/utils";
import type { AppSettings } from "@/lib/types";

// ============================================================
// PAGE: Pengaturan — profil, keamanan, tampilan, preferensi,
// dan kelola data (export/import/demo/reset)
// ============================================================

const THEME_OPTIONS: Array<{ value: AppSettings["theme"]; label: string; icon: LucideIcon }> = [
  { value: "light", label: "Terang", icon: Sun },
  { value: "dark", label: "Gelap", icon: Moon },
  { value: "system", label: "Sistem", icon: Monitor },
];

const DATE_FORMAT_OPTIONS: Array<{ value: AppSettings["dateFormat"]; label: string }> = [
  { value: "dd/MM/yyyy", label: "19/12/2025" },
  { value: "dd MMM yyyy", label: "19 Des 2025" },
  { value: "dd MMMM yyyy", label: "19 Desember 2025" },
];

type NotifKey = "notifBudget" | "notifSavings" | "notifRecurring";

const NOTIF_ROWS: Array<{ key: NotifKey; label: string; desc: string }> = [
  {
    key: "notifBudget",
    label: "Notifikasi anggaran",
    desc: "Peringatan saat anggaran hampir habis atau terlampaui",
  },
  {
    key: "notifSavings",
    label: "Notifikasi target tabungan",
    desc: "Pemberitahuan saat target tabungan tercapai",
  },
  {
    key: "notifRecurring",
    label: "Notifikasi transaksi berulang",
    desc: "Pemberitahuan saat transaksi berulang diproses otomatis",
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Pengaturan"
        description="Kelola profil, keamanan, tampilan, dan data aplikasi Anda."
      />
      <ProfileSection />
      <SecuritySection />
      <AppearanceSection />
      <PreferencesSection />
      <DataSection />
      <p className="pb-2 text-center text-[11px] text-muted-foreground">
        DOMPETACU v1.0 — Simulasi frontend. Data tersimpan di localStorage.
      </p>
    </div>
  );
}

// ---- Judul section dengan ikon ----

function SectionTitle({ icon: Ico, title }: { icon: LucideIcon; title: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex size-9 items-center justify-center rounded-full bg-secondary">
        <Ico className="size-4 text-foreground" strokeWidth={1.8} />
      </span>
      <h2 className="text-[15px] font-bold text-foreground sm:text-base">{title}</h2>
    </div>
  );
}

const inputClass =
  "h-11 w-full rounded-[12px] border border-border bg-card px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px] focus:ring-primary/15";

// ---- 1. PROFIL ----

function ProfileSection() {
  const user = useFinanceStore((s) => s.user);
  const updateUser = useFinanceStore((s) => s.updateUser);

  const [name, setName] = useState(user?.name ?? "");
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor ?? AVATAR_COLORS[0]);

  if (!user) return null;

  function saveProfile() {
    if (!user) return;
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Nama tidak boleh kosong");
      return;
    }
    updateUser({ name: trimmed, avatarColor });
    useAuthStore.setState((s) => ({
      users: s.users.map((u) => (u.email === user.email ? { ...u, name: trimmed } : u)),
    }));
    toast.success("Profil berhasil disimpan");
  }

  const initial = (trimmedName(name).charAt(0) || "A").toUpperCase();

  return (
    <section className="card-soft rounded-[20px] p-5 sm:p-6" aria-label="Profil">
      <SectionTitle icon={UserRound} title="Profil" />

      <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
        {/* Avatar preview */}
        <div className="flex flex-col items-center gap-3">
          <div
            className="flex size-16 items-center justify-center rounded-full"
            style={{ backgroundColor: avatarColor }}
            aria-hidden="true"
          >
            <span className="text-xl font-bold text-white">{initial}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Pilih warna avatar">
            {AVATAR_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setAvatarColor(c)}
                aria-label={`Pilih warna avatar ${c}`}
                aria-pressed={avatarColor === c}
                className={cn(
                  "size-7 rounded-full transition-all",
                  avatarColor === c
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-card"
                    : "hover:scale-110"
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {/* Form nama & email */}
        <div className="min-w-0 flex-1 space-y-4">
          <Field label="Nama" htmlFor="settings-name">
            <input
              id="settings-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama lengkap Anda"
              className={inputClass}
            />
          </Field>
          <Field label="Email" hint="Email tidak dapat diubah">
            <div className="flex h-11 items-center rounded-[12px] border border-border bg-secondary px-3.5 text-sm text-muted-foreground">
              {user.email}
            </div>
          </Field>
          <Button
            onClick={saveProfile}
            className="h-11 rounded-xl bg-primary px-6 text-sm font-semibold"
          >
            Simpan Profil
          </Button>
        </div>
      </div>
    </section>
  );
}

function trimmedName(v: string): string {
  return v.trim();
}

// ---- Input password dengan toggle lihat ----

function PasswordInput({
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoComplete: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={cn(inputClass, "pr-11")}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

// ---- 2. KEAMANAN ----

function SecuritySection() {
  const user = useFinanceStore((s) => s.user);
  const changePassword = useAuthStore((s) => s.changePassword);
  const logout = useAuthStore((s) => s.logout);

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [confirmLogout, setConfirmLogout] = useState(false);

  function submitPassword() {
    if (!user) return;
    if (next.length < 6) {
      toast.error("Password baru minimal 6 karakter");
      return;
    }
    if (next !== confirm) {
      toast.error("Konfirmasi password tidak cocok");
      return;
    }
    const err = changePassword(user.email, current, next);
    if (err) {
      toast.error(err);
      return;
    }
    setCurrent("");
    setNext("");
    setConfirm("");
    toast.success("Password berhasil diubah");
  }

  async function handleLogout() {
    setConfirmLogout(false);
    await authService.signOut();
    logout();
    toast.success("Berhasil keluar dari akun.");
  }

  return (
    <section className="card-soft rounded-[20px] p-5 sm:p-6" aria-label="Keamanan">
      <SectionTitle icon={ShieldCheck} title="Keamanan" />

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Password saat ini">
          <PasswordInput
            value={current}
            onChange={setCurrent}
            placeholder="Password sekarang"
            autoComplete="current-password"
          />
        </Field>
        <Field label="Password baru">
          <PasswordInput
            value={next}
            onChange={setNext}
            placeholder="Minimal 6 karakter"
            autoComplete="new-password"
          />
        </Field>
        <Field label="Konfirmasi password baru">
          <PasswordInput
            value={confirm}
            onChange={setConfirm}
            placeholder="Ulangi password baru"
            autoComplete="new-password"
          />
        </Field>
      </div>

      <div className="mt-5 flex flex-col gap-2.5 border-t border-border pt-5 sm:flex-row">
        <Button
          onClick={submitPassword}
          className="h-11 rounded-xl bg-primary px-6 text-sm font-semibold"
        >
          Ubah Password
        </Button>
        <Button
          variant="outline"
          onClick={() => setConfirmLogout(true)}
          className="h-11 rounded-xl border-danger/40 bg-transparent text-sm font-semibold text-danger hover:bg-danger/10 hover:text-danger"
        >
          <LogOut className="size-4" />
          Keluar dari Akun
        </Button>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        onOpenChange={setConfirmLogout}
        title="Keluar dari akun?"
        description="Anda akan keluar dari akun dan kembali ke halaman masuk."
        confirmLabel="Keluar"
        icon="logout"
        variant="danger"
        onConfirm={handleLogout}
      />
    </section>
  );
}

// ---- 3. TAMPILAN ----

function AppearanceSection() {
  const settings = useFinanceStore((s) => s.settings);
  const updateSettings = useFinanceStore((s) => s.updateSettings);
  const { setTheme } = useTheme();

  function applyTheme(value: AppSettings["theme"]) {
    updateSettings({ theme: value });
    setTheme(value);
  }

  return (
    <section className="card-soft rounded-[20px] p-5 sm:p-6" aria-label="Tampilan">
      <SectionTitle icon={Palette} title="Tampilan" />
      <p className="mt-4 text-[13px] font-semibold text-foreground">Tema aplikasi</p>
      <div className="mt-2.5 grid grid-cols-3 gap-2.5" role="group" aria-label="Pilih tema">
        {THEME_OPTIONS.map((opt) => {
          const active = settings.theme === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => applyTheme(opt.value)}
              aria-pressed={active}
              className={cn(
                "flex flex-col items-center gap-2 rounded-[14px] border p-4 transition-all",
                active
                  ? "border-primary bg-accent ring-1 ring-primary/40"
                  : "border-border bg-card hover:bg-secondary"
              )}
            >
              <opt.icon
                className={cn("size-5", active ? "text-primary" : "text-muted-foreground")}
                strokeWidth={1.8}
              />
              <span
                className={cn(
                  "text-[13px] font-semibold",
                  active ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

// ---- 4. PREFERENSI ----

function PreferencesSection() {
  const settings = useFinanceStore((s) => s.settings);
  const updateSettings = useFinanceStore((s) => s.updateSettings);

  function setNotif(key: NotifKey, value: boolean) {
    if (key === "notifBudget") updateSettings({ notifBudget: value });
    else if (key === "notifSavings") updateSettings({ notifSavings: value });
    else updateSettings({ notifRecurring: value });
  }

  return (
    <section className="card-soft rounded-[20px] p-5 sm:p-6" aria-label="Preferensi">
      <SectionTitle icon={Settings2} title="Preferensi" />

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Mata uang" hint="Mata uang default">
          <select disabled value="IDR" aria-label="Mata uang" className={cn(inputClass, "bg-secondary text-muted-foreground")}>
            <option value="IDR">IDR — Rupiah</option>
          </select>
        </Field>
        <Field label="Format tanggal">
          <select
            value={settings.dateFormat}
            onChange={(e) => updateSettings({ dateFormat: e.target.value as AppSettings["dateFormat"] })}
            aria-label="Format tanggal"
            className={inputClass}
          >
            {DATE_FORMAT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="mt-5 space-y-3">
        {NOTIF_ROWS.map((row) => (
          <div
            key={row.key}
            className="flex items-center justify-between gap-4 rounded-[14px] border border-border p-3.5 sm:px-4"
          >
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-foreground">{row.label}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{row.desc}</p>
            </div>
            <Switch
              checked={settings[row.key]}
              onCheckedChange={(v) => setNotif(row.key, v)}
              aria-label={row.label}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

// ---- 5. KELOLA DATA ----

function DataSection() {
  const transactions = useFinanceStore((s) => s.transactions);
  const categories = useFinanceStore((s) => s.categories);
  const wallets = useFinanceStore((s) => s.wallets);
  const settings = useFinanceStore((s) => s.settings);
  const user = useFinanceStore((s) => s.user);
  const addTransaction = useFinanceStore((s) => s.addTransaction);
  const seedDemoData = useFinanceStore((s) => s.seedDemoData);
  const clearAllData = useFinanceStore((s) => s.clearAllData);

  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmDemo, setConfirmDemo] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  function handleExportCSV() {
    exportCSV(transactions, categories, wallets);
    toast.success("File CSV berhasil diunduh");
  }

  async function handleExportPDF() {
    if (!user) return;
    try {
      await exportPDF(transactions, categories, wallets, settings, user.name);
      toast.success("Laporan PDF berhasil diunduh");
    } catch {
      toast.error("Gagal membuat laporan PDF");
    }
  }

  function handleImportFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseImportCSV(String(reader.result ?? ""), categories, wallets);
      if (result.error || !result.txs) {
        toast.error(result.error ?? "Gagal membaca file CSV.");
        return;
      }
      for (const tx of result.txs) {
        addTransaction({ ...tx });
      }
      toast.success(`${result.count} transaksi diimpor`);
    };
    reader.onerror = () => {
      toast.error("Gagal membaca file CSV.");
    };
    reader.readAsText(file);
  }

  function handleSeedDemo() {
    seedDemoData();
    setConfirmDemo(false);
    toast.success("Data demo berhasil dimuat");
  }

  function handleClearAll() {
    clearAllData();
    setConfirmClear(false);
    toast.warning("Semua data telah dihapus");
  }

  return (
    <section className="card-soft rounded-[20px] p-5 sm:p-6" aria-label="Kelola data">
      <SectionTitle icon={Database} title="Kelola Data" />

      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <Button
          variant="outline"
          onClick={handleExportCSV}
          className="h-11 rounded-xl border-border bg-transparent text-[13px] font-semibold hover:bg-secondary"
        >
          <FileDown className="size-4" />
          Export CSV
        </Button>
        <Button
          variant="outline"
          onClick={handleExportPDF}
          className="h-11 rounded-xl border-border bg-transparent text-[13px] font-semibold hover:bg-secondary"
        >
          <FileText className="size-4" />
          Export PDF
        </Button>
        <Button
          variant="outline"
          onClick={() => fileRef.current?.click()}
          className="h-11 rounded-xl border-border bg-transparent text-[13px] font-semibold hover:bg-secondary"
        >
          <FileUp className="size-4" />
          Import CSV
        </Button>
        <Button
          variant="outline"
          onClick={() => setConfirmDemo(true)}
          className="h-11 rounded-xl border-border bg-transparent text-[13px] font-semibold hover:bg-secondary"
        >
          <Sparkles className="size-4" />
          Muat Data Demo
        </Button>
        <Button
          variant="outline"
          onClick={() => setConfirmClear(true)}
          className="h-11 rounded-xl border-danger/40 bg-transparent text-[13px] font-semibold text-danger hover:bg-danger/10 hover:text-danger"
        >
          <Trash2 className="size-4" />
          Hapus Semua Data
        </Button>

        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          className="hidden"
          aria-label="Pilih file CSV untuk diimpor"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleImportFile(f);
            e.target.value = "";
          }}
        />
      </div>

      <ConfirmDialog
        open={confirmDemo}
        onOpenChange={setConfirmDemo}
        title="Muat ulang data demo?"
        description="Seluruh data saat ini akan diganti dengan data demo."
        confirmLabel="Muat Data Demo"
        icon="success"
        variant="primary"
        onConfirm={handleSeedDemo}
      />
      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title="Hapus seluruh data?"
        description="Semua dompet, transaksi, anggaran, dan target akan dihapus permanen. Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Hapus Semua"
        icon="delete"
        variant="danger"
        onConfirm={handleClearAll}
      />
    </section>
  );
}
