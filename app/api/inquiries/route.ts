import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

// Public, unauthenticated by design — matches the access model in
// ARCHITECTURE.md Step 4: "Inquiry: Public (unauthenticated form
// submission, rate-limited)". Rate limiting itself (Upstash) is still
// "planned, not wired yet" per the README — the honeypot check below is
// a zero-infrastructure interim stopgap, not a substitute for it.
const createInquirySchema = z.object({
  contactName: z.string().min(2).max(100),
  contactEmail: z.string().email(),
  message: z.string().min(20).max(3000),
  // Honeypot — a field real users never see (hidden in ContactForm.tsx).
  // Checked here, server-side, because a bot can trivially skip the
  // browser's JavaScript entirely and POST directly to this endpoint —
  // a client-only check would be pure theater against that.
  company: z.string().max(200).optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createInquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 422 },
    );
  }

  // Honeypot triggered — respond as if it succeeded (don't tip off the
  // bot that it was caught) without actually writing a row.
  if (parsed.data.company) {
    return NextResponse.json({ inquiry: { id: "ok" } }, { status: 201 });
  }

  const inquiry = await prisma.inquiry.create({
    data: {
      contactName: parsed.data.contactName,
      contactEmail: parsed.data.contactEmail,
      message: parsed.data.message,
    },
  });

  return NextResponse.json({ inquiry: { id: inquiry.id } }, { status: 201 });
}
