import { createBrowserClient } from "@supabase/ssr";

// Browser-side Supabase client. Used by client components (Phase 3+ — the
// public site's login/signup forms). API routes never use this; they use
// lib/supabase/server.ts instead, which can read the request's cookies.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
