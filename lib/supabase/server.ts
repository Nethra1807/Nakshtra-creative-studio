import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

// Server-side Supabase client for API routes and server components. Reads
// the session from request cookies and can refresh it, writing the
// refreshed tokens back to the response cookies.
//
// IMPORTANT: this client is built with the anon key, same as the browser
// client — it is NOT a privileged/service-role client. Row-level access
// still isn't enforced by RLS (see ARCHITECTURE.md — RLS intentionally
// unused), so this client is only ever used for one thing: verifying who
// the caller is via supabase.auth.getUser(). All actual data access goes
// through Prisma with our own authorization checks layered on top.
export function createClient() {
  const cookieStore = cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value, ...options });
          } catch {
            // Called from a Server Component where cookies can't be
            // written — safe to ignore, middleware.ts handles refresh.
          }
        },
        remove(name: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value: "", ...options });
          } catch {
            // Same as above — safe to ignore outside a Route Handler.
          }
        },
      },
    }
  );
}
