"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuthStore, useFinanceStore } from "@/lib/store";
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
  const [loading, setLoading] = useState(false);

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

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setTimeout(() => {
      const err = register(name, email, password);
      setLoading(false);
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
        {loading ? "Mendaftarkan..." : "Daftar"}
        {!loading && <UserPlus className="size-4" />}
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
