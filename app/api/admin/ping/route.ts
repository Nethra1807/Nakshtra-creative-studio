import { NextResponse } from "next/server";
import { withRole } from "@/lib/auth/rbac";

// ADMIN-only. Deliberately trivial — this route exists solely to prove the
// RBAC layer actually blocks non-admins (403) and allows admins (200), not
// to serve as real admin functionality. Real admin routes get built in
// Phase 4.
export const GET = withRole(["ADMIN"], async (_req, _ctx, user) => {
  return NextResponse.json({ ok: true, calledBy: user.id });
});
