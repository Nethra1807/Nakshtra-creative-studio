import type { User, ClientProfile, Project, Booking } from "@prisma/client";
import { isAdmin } from "./roles";

// Pure, dependency-free permission checks — each one encodes exactly the
// access rule from ARCHITECTURE.md Step 4's per-table access model. Route
// handlers in later phases call these instead of re-deriving access logic
// inline, so the rules live in one place and are unit-testable in
// isolation (see tests/permissions.test.ts).
//
// Convention: every function takes the acting `user` first, then the
// entity being acted on, and returns a plain boolean — never throws. Route
// handlers decide what to do with a `false` (typically: throw
// ForbiddenError from lib/auth/authorize.ts).

export function isSelf(user: User, targetUserId: string): boolean {
  return user.id === targetUserId;
}

// ClientProfile: self (own) + Admin (any) — read or update.
export function canAccessClientProfile(
  user: User,
  profile: Pick<ClientProfile, "userId">
): boolean {
  return isAdmin(user) || isSelf(user, profile.userId);
}

// Project: owner client (read-only) + assigned team member + Admin (all).
// Note: this does not distinguish read vs write — call sites that need the
// stricter write rule (assigned team member can only touch status/notes,
// not price) enforce that field-level restriction themselves, since it's
// about which fields changed, not whether access is allowed at all.
export function canAccessProject(
  user: User,
  project: Pick<Project, "assignedToUserId"> & { client: Pick<ClientProfile, "userId"> }
): boolean {
  if (isAdmin(user)) return true;
  if (project.assignedToUserId === user.id) return true;
  return isSelf(user, project.client.userId);
}

// Only Admin may change a Project's price — assigned team members are
// limited to status/notes per the architecture doc's access model. This is
// checked separately from canAccessProject because it's a field-level
// rule, not an all-or-nothing access decision.
export function canUpdateProjectPrice(user: User): boolean {
  return isAdmin(user);
}

// Booking: assigned team member + Admin. Prospects who booked anonymously
// have no account in this system (see ARCHITECTURE.md's noted gap on
// prospect self-service), so there is no "self" case here the way there is
// for ClientProfile/Project.
export function canAccessBooking(
  user: User,
  booking: Pick<Booking, "assignedToUserId">
): boolean {
  return isAdmin(user) || booking.assignedToUserId === user.id;
}

// Service: public reads need no permission check at all (enforced by
// simply not requiring auth on that route). Only mutation requires Admin.
export function canManageService(user: User): boolean {
  return isAdmin(user);
}

// Inquiry: any authenticated user can read only inquiries linked to their
// own ClientProfile; Admin reads all. Status updates are Admin-only.
export function canReadInquiry(
  user: User,
  inquiry: { client: Pick<ClientProfile, "userId"> | null }
): boolean {
  if (isAdmin(user)) return true;
  if (!inquiry.client) return false; // unlinked/anonymous inquiry — Admin only
  return isSelf(user, inquiry.client.userId);
}

export function canUpdateInquiry(user: User): boolean {
  return isAdmin(user);
}

// AuditLog: Admin-only, read-only, full stop — no self-access case exists
// because these are internal operational records, not user-facing data.
export function canReadAuditLog(user: User): boolean {
  return isAdmin(user);
}
