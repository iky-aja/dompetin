// ============================================================
// DOMPETACU — Supabase Server Client
// Digunakan pada Server Components, Server Actions, & Route Handlers
// ============================================================

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Membuat instance client Supabase untuk server context.
 * Membaca & menyelaraskan session cookie dengan Next.js App Router.
 */
export async function createClient() {
  const cookieStore = await cookies();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  return createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Method setAll dipanggil dari Server Component (bukan Action/Route Handler).
            // Bisa diabaikan jika middleware sudah memperbarui user session.
          }
        },
      },
    }
  ) as any;
}
