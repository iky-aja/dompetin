"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Wallet as WalletLogo, Eye, EyeOff, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuthStore, useFinanceStore } from "@/lib/store";
import { authService } from "@/lib/supabase/service";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

// ============================================================
// Login — mock authentication dengan akun demo
// ============================================================

interface LoginFormProps {
  onSwitch: (view: "register" | "forgot") => void;
  onLoginSuccess: () => void;
}

export function LoginForm({ onSwitch, onLoginSuccess }: LoginFormProps) {
  const login = useAuthStore((s) => s.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!email.trim()) errs.email = "Email wajib diisi";
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) errs.email = "Format email tidak valid";
    if (!password) errs.password = "Password wajib diisi";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function syncFinanceUser(email: string) {
    const authUser = useAuthStore.getState().users.find((u) => u.email === email);
    if (!authUser) return;
    const fin = useFinanceStore.getState();
    if (!fin.user || fin.user.email !== authUser.email) {
      // Pengguna berbeda: muat data demo untuk akun demo, data kosong untuk akun lain
      if (authUser.email === "demo@dompetacu.id") {
        fin.seedDemoData();
        useFinanceStore.getState().setUser({
          name: authUser.name,
          email: authUser.email,
          avatarColor: "#2589D8",
        });
      } else {
        fin.clearAllData();
        useFinanceStore.getState().setUser({
          name: authUser.name,
          email: authUser.email,
          avatarColor: "#2589D8",
        });
        useFinanceStore.getState().pushNotification(
          "account",
          "Selamat datang di DOMPETACU",
          "Akun Anda berhasil dibuat. Mulai dengan menambahkan dompet dan transaksi pertama Anda."
        );
      }
    } else if (fin.user.name !== authUser.name) {
      fin.setUser({ ...fin.user, name: authUser.name });
    }
  }

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");
    if (!validate()) return;
    setLoading(true);

    // Mode akun demo lokal
    if (email.trim().toLowerCase() === "demo@dompetacu.id") {
      const err = login("demo@dompetacu.id", password);
      setLoading(false);
      if (err) {
        setError(err);
        return;
      }
      syncFinanceUser("demo@dompetacu.id");
      toast.success("Berhasil masuk dengan akun demo!");
      onLoginSuccess();
      return;
    }

    // Mode Supabase Auth
    if (isSupabaseConfigured()) {
      const { user, error: authErr } = await authService.signIn(email, password);
      setLoading(false);
      if (authErr || !user) {
        setError(authErr || "Gagal masuk.");
        return;
      }

      useAuthStore.getState().setSession(user.email ?? email, user.id);
      await useFinanceStore.getState().loadFromSupabase(user.id);
      toast.success("Berhasil masuk. Selamat datang kembali!");
      onLoginSuccess();
      return;
    }

    // Fallback lokal jika Supabase belum aktif
    setTimeout(() => {
      const err = login(email, password);
      setLoading(false);
      if (err) {
        setError(err);
        return;
      }
      syncFinanceUser(email.trim().toLowerCase());
      toast.success("Berhasil masuk. Selamat datang kembali!");
      onLoginSuccess();
    }, 450);
  }

  async function handleGoogleLogin() {
    setError("");
    setLoading(true);
    const { error: googleErr } = await authService.signInWithGoogle();
    if (googleErr) {
      setLoading(false);
      setError(googleErr);
      toast.error("Gagal login dengan Google: " + googleErr);
    }
  }

  function demoLogin() {
    setEmail("demo@dompetacu.id");
    setPassword("demo123");
    setError("");
    setLoading(true);
    setTimeout(() => {
      const err = login("demo@dompetacu.id", "demo123");
      setLoading(false);
      if (err) {
        setError(err);
        return;
      }
      syncFinanceUser("demo@dompetacu.id");
      toast.success("Berhasil masuk dengan akun demo!");
      onLoginSuccess();
    }, 450);
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {error && (
        <div className="rounded-[12px] border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] font-medium text-danger" role="alert">
          {error}
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="email" className="block text-[13px] font-semibold text-foreground">
          Email
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nama@email.com"
          autoComplete="email"
          className={cn(
            "h-11 w-full rounded-[12px] border bg-card px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px]",
            fieldErrors.email
              ? "border-danger/70 focus:ring-danger/15"
              : "border-border focus:ring-primary/15"
          )}
        />
        {fieldErrors.email && <p className="text-xs font-medium text-danger">{fieldErrors.email}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-[13px] font-semibold text-foreground">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan password"
            autoComplete="current-password"
            className={cn(
              "h-11 w-full rounded-[12px] border bg-card px-3.5 pr-11 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:ring-[3px]",
              fieldErrors.password
                ? "border-danger/70 focus:ring-danger/15"
                : "border-border focus:ring-primary/15"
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
        {fieldErrors.password && <p className="text-xs font-medium text-danger">{fieldErrors.password}</p>}
      </div>

      <div className="flex items-center justify-between">
        <label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium text-foreground">
          <Checkbox
            checked={remember}
            onCheckedChange={(v) => setRemember(v === true)}
            className="data-[state=checked]:border-primary data-[state=checked]:bg-primary"
          />
          Ingat saya
        </label>
        <button
          type="button"
          onClick={() => onSwitch("forgot")}
          className="text-[13px] font-semibold text-primary hover:underline"
        >
          Lupa password?
        </button>
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="h-11 w-full rounded-xl bg-primary text-sm font-semibold"
      >
        {loading ? "Memproses..." : "Masuk"}
        {!loading && <LogIn className="size-4" />}
      </Button>

      {/* Login dengan Google */}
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
        Masuk dengan Google
      </Button>

      {/* Akun demo */}
      <div className="rounded-[14px] border border-dashed border-primary/30 bg-accent/60 px-4 py-3.5">
        <p className="text-[13px] font-semibold text-foreground">Coba aplikasi sekarang</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Gunakan akun demo: <span className="font-semibold text-foreground">demo@dompetacu.id</span> /{" "}
          <span className="font-semibold text-foreground">demo123</span>
        </p>
        <Button
          type="button"
          onClick={demoLogin}
          variant="outline"
          className="mt-3 h-9 w-full rounded-[10px] border-primary/40 bg-card text-[13px] font-semibold text-primary hover:bg-accent"
        >
          Masuk sebagai Demo
        </Button>
      </div>

      <p className="pt-1 text-center text-[13px] text-muted-foreground">
        Belum punya akun?{" "}
        <button type="button" onClick={() => onSwitch("register")} className="font-semibold text-primary hover:underline">
          Daftar
        </button>
      </p>
    </form>
  );
}
