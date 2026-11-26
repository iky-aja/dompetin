"use client";

import { useState } from "react";
import { Wallet as WalletLogo } from "lucide-react";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";
import { ForgotPasswordForm, ForgotSuccess, ResetPasswordForm } from "./PasswordForms";

// ============================================================
// AuthFlow — gerbang halaman autentikasi (login/register/forgot)
// ============================================================

type AuthView = "login" | "register" | "forgot" | "forgot-success" | "reset";

const COPY: Record<AuthView, { title: string; subtitle: string }> = {
  login: { title: "Selamat Datang Kembali", subtitle: "Masuk untuk mengelola keuangan Anda" },
  register: { title: "Buat Akun Baru", subtitle: "Mulai catat dan kelola keuangan pribadi" },
  forgot: { title: "Lupa Password", subtitle: "Masukkan email untuk reset password" },
  "forgot-success": { title: "Periksa Email Anda", subtitle: "Ikuti instruksi di email" },
  reset: { title: "Password Baru", subtitle: "Buat password baru yang kuat" },
};

export function AuthFlow() {
  const [view, setView] = useState<AuthView>("login");
  const [resetEmail, setResetEmail] = useState("");

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-[440px]">
        {/* Logo */}
        <div className="mb-6 flex items-center justify-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-[14px] bg-primary shadow-[0_6px_18px_rgba(37,137,216,0.3)]">
            <WalletLogo className="size-6 text-primary-foreground" strokeWidth={2} />
          </div>
          <span className="text-2xl font-extrabold tracking-tight text-foreground">DOMPETACU</span>
        </div>

        {/* Kartu form */}
        <div className="card-soft rounded-[24px] p-6 sm:p-8">
          {view !== "forgot-success" && (
            <div className="mb-6">
              <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">{COPY[view].title}</h1>
              <p className="mt-1 text-[13px] text-muted-foreground">{COPY[view].subtitle}</p>
            </div>
          )}

          {view === "login" && (
            <LoginForm onSwitch={setView} onLoginSuccess={() => {}} />
          )}
          {view === "register" && (
            <RegisterForm onSwitch={() => setView("login")} onRegisterSuccess={() => {}} />
          )}
          {view === "forgot" && (
            <ForgotPasswordForm
              onSwitch={() => setView("login")}
              onSent={(email) => {
                setResetEmail(email);
                setView("forgot-success");
              }}
            />
          )}
          {view === "forgot-success" && (
            <ForgotSuccess email={resetEmail} onReset={() => setView("reset")} />
          )}
          {view === "reset" && (
            <ResetPasswordForm
              email={resetEmail}
              onSwitch={() => setView("login")}
              onResetSuccess={() => setView("login")}
            />
          )}
        </div>

        <p className="mt-5 text-center text-xs text-muted-foreground">
          DOMPETACU — simulasi frontend. Data tersimpan di localStorage peramban Anda.
        </p>
      </div>
    </div>
  );
}
