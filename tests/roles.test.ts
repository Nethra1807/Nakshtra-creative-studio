import { describe, it, expect } from "vitest";
import { isAdmin, requireRole, RoleError } from "@/lib/auth/roles";
import type { User } from "@prisma/client";

// Fixture — a minimal User shape is enough since roles.ts only ever reads
// .role. Using `as User` rather than importing the real Prisma type at
// runtime (which would require a generated client) keeps this test file
// dependency-free, matching roles.ts itself.
function makeUser(role: "CLIENT" | "ADMIN"): User {
  return {
    id: "user_1",
    email: "test@example.com",
    fullName: "Test User",
    phone: null,
    role,
    timezone: "Asia/Kolkata",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as User;
}

describe("isAdmin", () => {
  it("returns true for an ADMIN user", () => {
    expect(isAdmin(makeUser("ADMIN"))).toBe(true);
  });

  it("returns false for a CLIENT user", () => {
    expect(isAdmin(makeUser("CLIENT"))).toBe(false);
  });
});

describe("requireRole", () => {
  it("does not throw when the user's role is in the allowed list", () => {
    expect(() => requireRole(makeUser("ADMIN"), ["ADMIN"])).not.toThrow();
  });

  it("does not throw when multiple roles are allowed and the user matches one", () => {
    expect(() =>
      requireRole(makeUser("CLIENT"), ["CLIENT", "ADMIN"])
    ).not.toThrow();
  });

  it("throws RoleError when the user's role is not in the allowed list", () => {
    expect(() => requireRole(makeUser("CLIENT"), ["ADMIN"])).toThrow(RoleError);
  });

  it("includes the allowed roles in the error message", () => {
    try {
      requireRole(makeUser("CLIENT"), ["ADMIN"]);
      expect.fail("expected requireRole to throw");
    } catch (err) {
      expect((err as Error).message).toContain("ADMIN");
    }
  });
});
