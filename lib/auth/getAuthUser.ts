import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import type { User } from "@prisma/client";
import { UnauthenticatedError } from "./errors";

// DESIGN NOTE ON APPROACH: this calls supabase.auth.getUser(), which sends
// the access token to Supabase's Auth server for verification on every
// call, rather than verifying the JWT signature locally. Supabase
// explicitly recommends getUser() over decoding/trusting the session
// cookie's contents directly (that would be supabase.auth.getSession()),
// because getSession() does not revalidate the token against the server —
// a stale or forged cookie could otherwise pass. The trade-off is a small
// network round-trip (typically 50-150ms) on every protected request.
// Logged as a future optimization (local JWKS verification, once
// Supabase's asymmetric per-project keys are fully available) in
// docs/FUTURE_ENHANCEMENTS.md rather than built now — premature for
// current traffic levels.

export { UnauthenticatedError };

// Verifies the caller's session and returns their application User row, or
// throws UnauthenticatedError. This is the single entry point every
// protected route and every permission helper builds on — there should
// never be a second, parallel way to establish "who is calling this."
// NOTE: not unit-tested directly — it requires a live Supabase session and
// database connection, which makes it an integration-test concern, not a
// unit-test one. The pure logic it depends on (role checks, permission
// checks, error mapping) is unit-tested in isolation instead; see
// tests/roles.test.ts, tests/permissions.test.ts, tests/errors.test.ts.
export async function getAuthUser(): Promise<User> {
  const supabase = createClient();

  const {
    data: { user: authUser },
    error,
  } = await supabase.auth.getUser();

  if (error || !authUser) {
    throw new UnauthenticatedError();
  }

  // authUser.id is the verified UUID from Supabase Auth — this is exactly
  // the id the Postgres trigger used to create the matching User row, so
  // this lookup is a direct primary-key hit, not a search.
  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
  });

  if (!user) {
    // A verified auth session exists but no matching User row does. This
    // should only happen if the Postgres trigger (Step 2) hasn't been
    // applied yet, or ran and failed silently — treat it as unauthenticated
    // rather than throwing a raw 500, since the caller genuinely has no
    // usable identity in our system yet.
    throw new UnauthenticatedError();
  }

  if (!user.isActive) {
    throw new UnauthenticatedError();
  }

  return user;
}

// Non-throwing variant for call sites that want to branch on
// authenticated-vs-not without a try/catch (e.g. rendering different UI).
export async function getAuthUserOrNull(): Promise<User | null> {
  try {
    return await getAuthUser();
  } catch {
    return null;
  }
}
