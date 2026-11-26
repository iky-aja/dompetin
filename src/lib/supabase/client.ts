// ============================================================
// DOMPETACU — Supabase Browser Client
// Digunakan pada komponen client ("use client")
// ============================================================

import { createBrowserClient } from "@supabase/ssr";

/**
 * Membuat instance client Supabase untuk browser.
 * Aman digunakan di frontend karena hanya menggunakan Anon Key yang diproteksi RLS.
 */
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  return createBrowserClient(supabaseUrl, supabaseAnonKey) as any;
}

/**
 * Memeriksa apakah environment variable Supabase sudah diatur dengan benar.
 */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
    key &&
    url !== "https://your-project-id.supabase.co" &&
    key !== "your-anon-key-here" &&
    url.startsWith("http")
  );
}
