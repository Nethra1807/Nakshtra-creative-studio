import type { User, UserRole } from "@prisma/client";

// Pure, dependency-free role checks. Deliberately kept separate from
// rbac.ts's withRole (which needs getAuthUser, and therefore the database
// client) so these can be unit-tested with zero I/O and zero mocking —
// see tests/roles.test.ts.

export function requireRole(user: User, allowedRoles: UserRole[]): void {
  if (!allowedRoles.includes(user.role)) {
    throw new RoleError(
      `This action requires one of these roles: ${allowedRoles.join(", ")}`
    );
  }
}

export function isAdmin(user: User): boolean {
  return user.role === "ADMIN";
}

// Deliberately not named ForbiddenError here — that class lives in
// authorize.ts and is what route handlers actually catch and map to a 403.
// This one exists so roles.ts has zero imports from authorize.ts (which
// would reintroduce a dependency chain). rbac.ts re-throws this as the
// real ForbiddenError at the boundary where it matters.
export class RoleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RoleError";
  }
}
