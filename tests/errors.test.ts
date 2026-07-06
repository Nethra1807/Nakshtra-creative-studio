import { describe, it, expect } from "vitest";
import {
  UnauthenticatedError,
  ForbiddenError,
  handleAuthError,
} from "@/lib/auth/errors";

describe("handleAuthError", () => {
  it("maps UnauthenticatedError to a 401 response", async () => {
    const res = handleAuthError(new UnauthenticatedError());
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("Not authenticated");
  });

  it("maps ForbiddenError to a 403 response", async () => {
    const res = handleAuthError(new ForbiddenError("Admins only"));
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toBe("Admins only");
  });

  it("uses the default ForbiddenError message when none is given", async () => {
    const res = handleAuthError(new ForbiddenError());
    const body = await res.json();
    expect(body.error).toBe("Not authorized to perform this action");
  });

  it("maps an unrecognized error to a 500 without leaking its details", async () => {
    const res = handleAuthError(new Error("some internal database secret"));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("Internal server error");
    expect(JSON.stringify(body)).not.toContain("database secret");
  });
});
