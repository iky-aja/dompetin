"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_OUT_EXPO } from "@/components/app/common/MotionPrimitives";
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
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
          className="mb-6 flex items-center justify-center"
        >
          <img
            src="/logo_utama.svg"
            alt="DOMPETACU"
            className="h-12 w-auto object-contain sm:h-14"
          />
        </motion.div>

        {/* Kartu form */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.04, ease: EASE_OUT_EXPO }}
          className="card-soft overflow-hidden rounded-[24px] p-6 sm:p-8"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            >
              {view !== "forgot-success" && (
                <div className="mb-6">
                  <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                    {COPY[view].title}
                  </h1>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    {COPY[view].subtitle}
                  </p>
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
            </motion.div>
          </AnimatePresence>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.28, delay: 0.1, ease: EASE_OUT_EXPO }}
          className="mt-5 text-center text-xs text-muted-foreground"
        >
          DOMPETACU — Kelola dan catat keuangan pribadi Anda dengan aman dan rapi.
        </motion.p>
      </div>
    </div>
  );
}
