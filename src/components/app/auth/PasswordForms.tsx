"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CircleCheck, KeyRound, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store";
import { authService } from "@/lib/supabase/service";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

// ============================================================
// ForgotPassword + ResetPassword — simulasi reset password
// ============================================================

interface ForgotPasswordFormProps {
  onSwitch: () => void;
  onSent: (email: string) => void;
}

export function ForgotPasswordForm({ onSwitch, onSent }: ForgotPasswordFormProps) {
  const requestPasswordReset = useAuthStore((s) => s.requestPasswordReset);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim()) {
      setFieldError("Email wajib diisi");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setFieldError("Format email tidak valid");
      return;
    }
    setFieldError("");
    setLoading(true);

    if (isSupabaseConfigured()) {
      const { error: resetErr } = await authService.resetPassword(email);
      setLoading(false);
      if (resetErr) {
        setError(resetErr);
        return;
      }
      toast.success("Petunjuk reset password telah dikirim ke email Anda!");
      onSent(email.trim().toLowerCase());
      return;
    }

    setTimeout(() => {
      const err = requestPasswordReset(email);
      setLoading(false);
      if (err) {
        setError(err);
        return;
      }
      toast.success("Link reset password telah dikirim (simulasi)");
      onSent(email.trim().toLowerCase());
    }, 500);
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {error && (
        <div className="rounded-[12px] border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] font-medium text-danger" role="alert">
          {error}
        </div>
      )}
      <div className="space-y-1.5">
        <label htmlFor="forgot-email" className="block text-[13px] font-semibold text-foreground">
          Email terdaftar
        </label>
        <input
          id="forgot-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nama@email.com"
          autoComplete="email"
          className={cn(
            "h-11 w-full rounded-[12px] border bg-card px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px]",
            fieldError ? "border-danger/70 focus:ring-danger/15" : "border-border focus:ring-primary/15"
          )}
        />
        {fieldError && <p className="text-xs font-medium text-danger">{fieldError}</p>}
        <p className="text-xs leading-relaxed text-muted-foreground">
          Kami akan mengirim link untuk mengatur password baru ke email Anda.
        </p>
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="h-11 w-full rounded-xl bg-primary text-sm font-semibold"
      >
        {loading ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Mengirim...
          </>
        ) : (
          <>
            Kirim Link Reset
            <Mail className="size-4" />
          </>
        )}
      </Button>

      <p className="pt-1 text-center text-[13px] text-muted-foreground">
        Ingat password?{" "}
        <button type="button" onClick={onSwitch} className="font-semibold text-primary hover:underline">
          Kembali ke Login
        </button>
      </p>
    </form>
  );
}

interface ResetPasswordFormProps {
  email: string;
  onSwitch: () => void;
  onResetSuccess: () => void;
}

export function ForgotSuccess({ email, onReset }: { email: string; onReset: () => void }) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-success/15">
        <CircleCheck className="size-8 text-success" strokeWidth={1.8} />
      </div>
      <h2 className="text-lg font-bold text-foreground">Email Terkirim</h2>
      <p className="mt-2 max-w-[300px] text-[13px] leading-relaxed text-muted-foreground">
        Link reset password telah dikirim ke <span className="font-semibold text-foreground">{email}</span>.
        Periksa kotak masuk Anda. (Ini adalah simulasi — tidak ada email sungguhan yang dikirim.)
      </p>
      <Button onClick={onReset} className="mt-6 h-11 w-full rounded-xl bg-primary text-sm font-semibold">
        <KeyRound className="size-4" />
        Atur Password Baru
      </Button>
    </div>
  );
}

export function ResetPasswordForm({ email, onSwitch, onResetSuccess }: ResetPasswordFormProps) {
  const resetPassword = useAuthStore((s) => s.resetPassword);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!password) errs.password = "Password baru wajib diisi";
    else if (password.length < 6) errs.password = "Password minimal 6 karakter";
    if (confirm !== password) errs.confirm = "Konfirmasi password tidak cocok";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setLoading(true);

    if (isSupabaseConfigured()) {
      const { error: updateErr } = await authService.updatePassword(password);
      setLoading(false);
      if (updateErr) {
        toast.error("Gagal mengubah password: " + updateErr);
        return;
      }
      toast.success("Password berhasil diubah. Silakan login dengan password baru.");
      onResetSuccess();
      return;
    }

    setTimeout(() => {
      const err = resetPassword(password);
      setLoading(false);
      if (err) {
        toast.error(err);
        return;
      }
      toast.success("Password berhasil diubah. Silakan login kembali.");
      onResetSuccess();
    }, 500);
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <p className="rounded-[12px] bg-secondary px-4 py-3 text-[13px] text-muted-foreground">
        Mengatur password baru untuk <span className="font-semibold text-foreground">{email}</span>
      </p>
      <div className="space-y-1.5">
        <label htmlFor="new-password" className="block text-[13px] font-semibold text-foreground">
          Password baru
        </label>
        <input
          id="new-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimal 6 karakter"
          autoComplete="new-password"
          className={cn(
            "h-11 w-full rounded-[12px] border bg-card px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px]",
            errors.password ? "border-danger/70 focus:ring-danger/15" : "border-border focus:ring-primary/15"
          )}
        />
        {errors.password && <p className="text-xs font-medium text-danger">{errors.password}</p>}
      </div>
      <div className="space-y-1.5">
        <label htmlFor="confirm-new-password" className="block text-[13px] font-semibold text-foreground">
          Konfirmasi password baru
        </label>
        <input
          id="confirm-new-password"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Ulangi password baru"
          autoComplete="new-password"
          className={cn(
            "h-11 w-full rounded-[12px] border bg-card px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px]",
            errors.confirm ? "border-danger/70 focus:ring-danger/15" : "border-border focus:ring-primary/15"
          )}
        />
        {errors.confirm && <p className="text-xs font-medium text-danger">{errors.confirm}</p>}
      </div>
      <Button
        type="submit"
        disabled={loading}
        className="h-11 w-full rounded-xl bg-primary text-sm font-semibold"
      >
        {loading ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Menyimpan...
          </>
        ) : (
          "Simpan Password Baru"
        )}
      </Button>
      <p className="pt-1 text-center text-[13px] text-muted-foreground">
        <button type="button" onClick={onSwitch} className="font-semibold text-primary hover:underline">
          Kembali ke Login
        </button>
      </p>
    </form>
  );
}
