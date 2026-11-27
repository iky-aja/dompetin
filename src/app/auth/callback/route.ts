// ============================================================
// DOMPETACU — Supabase Auth Callback Route Handler
// Menangani penukaran code PKCE OAuth (Google) menjadi session cookie
// ============================================================

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${origin}${next}`);
      }
      console.error("[Auth Callback] Exchange code error:", error.message);
    } catch (err) {
      console.error("[Auth Callback] Unexpected error:", err);
    }
  }

  // Fallback redirect jika terjadi kegagalan kode
  return NextResponse.redirect(`${origin}/?error=auth-code-error`);
}
