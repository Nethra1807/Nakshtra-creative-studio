import { NextRequest, NextResponse } from "next/server";
import type { User } from "@prisma/client";
import { getAuthUser } from "./getAuthUser";
import { ForbiddenError, UnauthenticatedError, handleAuthError } from "./errors";

// Re-exported so existing call sites (and rbac.ts) have one stable import
// path. Actual definitions live in errors.ts, kept dependency-free so
// they're independently unit-testable.
export { ForbiddenError, UnauthenticatedError, handleAuthError };

type RouteHandler = (
  req: NextRequest,
  ctx: { params: Record<string, string> },
  user: User
) => Promise<NextResponse>;

// Wraps a Route Handler so it only runs for an authenticated caller. The
// verified User row is passed as the third argument — handlers never call
// getAuthUser() themselves, so there is exactly one code path that
// establishes identity (see getAuthUser.ts's design note).
//
// Usage:
//   export const GET = withAuth(async (req, ctx, user) => {
//     return NextResponse.json({ user });
//   });
export function withAuth(handler: RouteHandler) {
  return async (req: NextRequest, ctx: { params: Record<string, string> }) => {
    try {
      const user = await getAuthUser();
      return await handler(req, ctx, user);
    } catch (err) {
      return handleAuthError(err);
    }
  };
}
