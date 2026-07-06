import { NextResponse } from "next/server";

export class UnauthenticatedError extends Error {
  constructor() {
    super("Not authenticated");
    this.name = "UnauthenticatedError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Not authorized to perform this action") {
    super(message);
    this.name = "ForbiddenError";
  }
}

// Converts the auth/authz error types into the correct HTTP response. Kept
// as one pure function so every route returns identically-shaped errors —
// a client should never have to guess whether a 401 vs 403 means "log in"
// or "you're logged in but not allowed." Deliberately has zero I/O
// dependencies so it's unit-testable without mocking the database or
// Supabase — see tests/errors.test.ts.
export function handleAuthError(err: unknown): NextResponse {
  if (err instanceof UnauthenticatedError) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  if (err instanceof ForbiddenError) {
    return NextResponse.json({ error: err.message }, { status: 403 });
  }
  // Unknown error — don't leak internals, but don't swallow it either.
  console.error("Unexpected error in protected route:", err);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
