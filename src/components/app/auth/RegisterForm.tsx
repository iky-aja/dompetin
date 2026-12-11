"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuthStore, useFinanceStore } from "@/lib/store";
import { authService } from "@/lib/supabase/service";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

// ============================================================
// Register — pendaftaran akun mock
// ============================================================

interface RegisterFormProps {
  onSwitch: () => void;
  onRegisterSuccess: () => void;
}

export function RegisterForm({ onSwitch, onRegisterSuccess }: RegisterFormProps) {
  const register = useAuthStore((s) => s.register);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loadingMode, setLoadingMode] = useState<"credentials" | "google" | null>(null);
  const loading = loadingMode !== null;

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Nama lengkap wajib diisi";
    else if (name.trim().length < 3) errs.name = "Nama minimal 3 karakter";
    if (!email.trim()) errs.email = "Email wajib diisi";
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) errs.email = "Format email tidak valid";
    if (!password) errs.password = "Password wajib diisi";
    else if (password.length < 6) errs.password = "Password minimal 6 karakter";
    if (confirm !== password) errs.confirm = "Konfirmasi password tidak cocok";
    if (!agree) errs.agree = "Anda harus menyetujui Terms & Conditions";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setLoadingMode("credentials");

    if (isSupabaseConfigured()) {
      const { user, error: regErr, needsEmailConfirmation } = await authService.signUp(email, password, name);
      if (regErr || !user) {
        setLoadingMode(null);
        setErrors({ email: regErr || "Gagal mendaftar." });
        return;
      }

      if (needsEmailConfirmation) {
        setLoadingMode(null);
        toast.info("Pendaftaran berhasil! Silakan periksa email Anda untuk konfirmasi akun sebelum masuk.", {
          duration: 6000,
        });
        onSwitch();
        return;
      }

      useAuthStore.getState().setSession(user.email ?? email, user.id);
      await useFinanceStore.getState().loadFromSupabase(user.id);
      setLoadingMode(null);
      toast.success("Akun berhasil dibuat. Selamat datang di DOMPETACU!");
      onRegisterSuccess();
      return;
    }

    setTimeout(() => {
      const err = register(name, email, password);
      setLoadingMode(null);
      if (err) {
        setErrors({ email: err });
        return;
      }
      useFinanceStore.getState().clearAllData();
      useFinanceStore.getState().setUser({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        avatarColor: "#2589D8",
      });
      useFinanceStore.getState().pushNotification(
        "account",
        "Selamat datang di DOMPETACU",
        "Akun Anda berhasil dibuat. Mulai dengan menambahkan dompet dan transaksi pertama Anda."
      );
      toast.success("Akun berhasil dibuat. Selamat datang di DOMPETACU!");
      onRegisterSuccess();
    }, 500);
  }

  async function handleGoogleLogin() {
    setLoadingMode("google");
    const { error: googleErr } = await authService.signInWithGoogle();
    if (googleErr) {
      setLoadingMode(null);
      toast.error("Gagal daftar dengan Google: " + googleErr);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <label htmlFor="name" className="block text-[13px] font-semibold text-foreground">
          Nama lengkap
        </label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="cth: Andi Pratama"
          autoComplete="name"
          className={cn(
            "h-11 w-full rounded-[12px] border bg-card px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px]",
            errors.name ? "border-danger/70 focus:ring-danger/15" : "border-border focus:ring-primary/15"
          )}
        />
        {errors.name && <p className="text-xs font-medium text-danger">{errors.name}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="reg-email" className="block text-[13px] font-semibold text-foreground">
          Email
        </label>
        <input
          id="reg-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nama@email.com"
          autoComplete="email"
          className={cn(
            "h-11 w-full rounded-[12px] border bg-card px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px]",
            errors.email ? "border-danger/70 focus:ring-danger/15" : "border-border focus:ring-primary/15"
          )}
        />
        {errors.email && <p className="text-xs font-medium text-danger">{errors.email}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="reg-password" className="block text-[13px] font-semibold text-foreground">
          Password
        </label>
        <div className="relative">
          <input
            id="reg-password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
            autoComplete="new-password"
            className={cn(
              "h-11 w-full rounded-[12px] border bg-card px-3.5 pr-11 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px]",
              errors.password ? "border-danger/70 focus:ring-danger/15" : "border-border focus:ring-primary/15"
            )}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {errors.password && <p className="text-xs font-medium text-danger">{errors.password}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="reg-confirm" className="block text-[13px] font-semibold text-foreground">
          Konfirmasi password
        </label>
        <input
          id="reg-confirm"
          type={showPassword ? "text" : "password"}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Ulangi password"
          autoComplete="new-password"
          className={cn(
            "h-11 w-full rounded-[12px] border bg-card px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px]",
            errors.confirm ? "border-danger/70 focus:ring-danger/15" : "border-border focus:ring-primary/15"
          )}
        />
        {errors.confirm && <p className="text-xs font-medium text-danger">{errors.confirm}</p>}
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-2.5 text-[13px] font-medium text-foreground">
          <Checkbox
            checked={agree}
            onCheckedChange={(v) => setAgree(v === true)}
            className="mt-0.5 data-[state=checked]:border-primary data-[state=checked]:bg-primary"
          />
          <span>
            Saya menyetujui{" "}
            <span className="font-semibold text-primary">Terms &amp; Conditions</span> dan{" "}
            <span className="font-semibold text-primary">Privacy Policy</span> DOMPETACU.
          </span>
        </label>
        {errors.agree && <p className="mt-1 text-xs font-medium text-danger">{errors.agree}</p>}
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="h-11 w-full rounded-xl bg-primary text-sm font-semibold"
      >
        {loadingMode === "credentials" ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Mendaftarkan...
          </>
        ) : (
          <>
            Daftar
            <UserPlus className="size-4" />
          </>
        )}
      </Button>

      {/* Daftar dengan Google */}
      <div className="relative my-1">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">atau</span>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        disabled={loading}
        onClick={handleGoogleLogin}
        className="h-11 w-full rounded-xl border-border bg-card text-sm font-semibold text-foreground hover:bg-accent"
      >
        {loadingMode === "google" ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Menghubungkan ke Google...
          </>
        ) : (
          <>
            <svg className="mr-2 size-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            Daftar dengan Google
          </>
        )}
      </Button>

      <p className="pt-1 text-center text-[13px] text-muted-foreground">
        Sudah punya akun?{" "}
        <button type="button" onClick={onSwitch} className="font-semibold text-primary hover:underline">
          Masuk
        </button>
      </p>
    </form>
  );
}
