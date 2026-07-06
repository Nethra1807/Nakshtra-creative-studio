import { NextResponse } from "next/server";
import { withAuth } from "@/lib/auth/authorize";

// Any authenticated user (CLIENT or ADMIN) can call this — it only ever
// returns the caller's own row, never anyone else's. This route exists to
// prove the JWT verification + authorization middleware chain works end to
// end; it is not a user-management feature.
export const GET = withAuth(async (_req, _ctx, user) => {
  return NextResponse.json({
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    timezone: user.timezone,
  });
});
