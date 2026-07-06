import { describe, it, expect } from "vitest";
import type { User } from "@prisma/client";
import {
  canAccessClientProfile,
  canAccessProject,
  canUpdateProjectPrice,
  canAccessBooking,
  canManageService,
  canReadInquiry,
  canUpdateInquiry,
  canReadAuditLog,
  isSelf,
} from "@/lib/auth/permissions";

function makeUser(id: string, role: "CLIENT" | "ADMIN"): User {
  return {
    id,
    email: `${id}@example.com`,
    fullName: "Test User",
    phone: null,
    role,
    timezone: "Asia/Kolkata",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as User;
}

const admin = makeUser("admin_1", "ADMIN");
const clientOwner = makeUser("client_1", "CLIENT");
const otherClient = makeUser("client_2", "CLIENT");
const staffAsAdmin = makeUser("staff_1", "ADMIN"); // recall: no STAFF role exists (v1.0 decision)

describe("isSelf", () => {
  it("is true when the ids match", () => {
    expect(isSelf(clientOwner, "client_1")).toBe(true);
  });
  it("is false when they don't", () => {
    expect(isSelf(clientOwner, "client_2")).toBe(false);
  });
});

describe("canAccessClientProfile", () => {
  const profile = { userId: "client_1" };

  it("allows the owning user", () => {
    expect(canAccessClientProfile(clientOwner, profile)).toBe(true);
  });
  it("allows admin", () => {
    expect(canAccessClientProfile(admin, profile)).toBe(true);
  });
  it("denies a different client", () => {
    expect(canAccessClientProfile(otherClient, profile)).toBe(false);
  });
});

describe("canAccessProject", () => {
  const project = {
    assignedToUserId: "staff_1",
    client: { userId: "client_1" },
  };

  it("allows admin regardless of assignment or ownership", () => {
    expect(canAccessProject(admin, project)).toBe(true);
  });
  it("allows the assigned team member", () => {
    expect(canAccessProject(staffAsAdmin, project)).toBe(true);
  });
  it("allows the owning client", () => {
    expect(canAccessProject(clientOwner, project)).toBe(true);
  });
  it("denies an unrelated client", () => {
    expect(canAccessProject(otherClient, project)).toBe(false);
  });
  it("denies an unrelated client even if assignedToUserId is null (unassigned project)", () => {
    expect(
      canAccessProject(otherClient, { ...project, assignedToUserId: null })
    ).toBe(false);
  });
});

describe("canUpdateProjectPrice", () => {
  it("allows only admin — assigned team members cannot change price", () => {
    expect(canUpdateProjectPrice(admin)).toBe(true);
    expect(canUpdateProjectPrice(clientOwner)).toBe(false);
  });
});

describe("canAccessBooking", () => {
  const booking = { assignedToUserId: "staff_1" };

  it("allows admin", () => {
    expect(canAccessBooking(admin, booking)).toBe(true);
  });
  it("allows the assigned team member", () => {
    expect(canAccessBooking(staffAsAdmin, booking)).toBe(true);
  });
  it("denies a client — bookings have no client-facing self-access case", () => {
    expect(canAccessBooking(clientOwner, booking)).toBe(false);
  });
});

describe("canManageService / canUpdateInquiry / canReadAuditLog — admin-only gates", () => {
  it("all allow admin and deny a client", () => {
    for (const fn of [canManageService, canUpdateInquiry, canReadAuditLog]) {
      expect(fn(admin)).toBe(true);
      expect(fn(clientOwner)).toBe(false);
    }
  });
});

describe("canReadInquiry", () => {
  it("allows admin regardless of link", () => {
    expect(canReadInquiry(admin, { client: null })).toBe(true);
  });
  it("allows the linked client", () => {
    expect(
      canReadInquiry(clientOwner, { client: { userId: "client_1" } })
    ).toBe(true);
  });
  it("denies an unrelated client", () => {
    expect(
      canReadInquiry(otherClient, { client: { userId: "client_1" } })
    ).toBe(false);
  });
  it("denies any non-admin when the inquiry has no linked client (anonymous)", () => {
    expect(canReadInquiry(clientOwner, { client: null })).toBe(false);
  });
});
