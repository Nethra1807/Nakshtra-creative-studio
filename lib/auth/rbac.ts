import { NextRequest, NextResponse } from "next/server";
import type { User, UserRole } from "@prisma/client";
import { getAuthUser } from "./getAuthUser";
import { ForbiddenError, handleAuthError } from "./errors";
import { requireRole as requireRolePure, isAdmin, RoleError } from "./roles";

// Re-exported for convenience so call sites only need one import path for
// role-related utilities. The actual logic lives in roles.ts, kept
// dependency-free so it's independently unit-testable — see its comments.
export { isAdmin };

export function requireRole(user: User, allowedRoles: UserRole[]): void {
  try {
    requireRolePure(user, allowedRoles);
  } catch (err) {
    if (err instanceof RoleError) {
      throw new ForbiddenError(err.message);
    }
    throw err;
  }
}

type RoleRouteHandler = (
  req: NextRequest,
  ctx: { params: Record<string, string> },
  user: User
) => Promise<NextResponse>;

// Wraps a Route Handler so it only runs for an authenticated caller whose
// role is in allowedRoles. Composes on top of the plain auth check —
// authentication is verified first (a 401 always takes priority over a
// 403, since "who are you" is a prerequisite for "are you allowed").
//
// Usage:
//   export const GET = withRole(['ADMIN'], async (req, ctx, user) => {
//     return NextResponse.json({ ok: true });
//   });
export function withRole(allowedRoles: UserRole[], handler: RoleRouteHandler) {
  return async (req: NextRequest, ctx: { params: Record<string, string> }) => {
    try {
      const user = await getAuthUser();
      requireRole(user, allowedRoles);
      return await handler(req, ctx, user);
    } catch (err) {
      return handleAuthError(err);
    }
  };
}
