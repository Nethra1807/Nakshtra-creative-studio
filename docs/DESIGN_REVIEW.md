# Design Review — Nakshatra Creative Studio Architecture

**Reviewer stance**: senior engineering design review. Findings are graded by severity:
- 🔴 **Critical** — must resolve before Phase 1 implementation starts, expensive to retrofit later
- 🟡 **Should-fix** — resolve before the phase that needs it ships, not blocking today
- ⚪ **Noted/accepted trade-off** — flagged honestly per the review request, decision already made or genuinely optional

---

## Architectural weaknesses

### 🔴 RLS policies contradict the actual data-access path
The architecture doc writes real RLS policies (Step 4) but earlier states Prisma connects via a direct/pooled connection from API routes — not the Supabase client SDK with an end-user JWT. **Those RLS policies will never execute.** A Postgres connection authenticated as the Prisma service role bypasses RLS entirely by default; `auth.uid()` inside a policy has no meaning on a connection that was never authenticated as that user.

This isn't a documentation nit — it's a false sense of security. Anyone reading the RLS section would reasonably assume those policies are load-bearing. They are decorative as currently architected.

**Resolution needed, pick one:**
- **(A) API-layer-only enforcement.** Drop the RLS policies entirely, or keep them only as inert defense-in-depth with an explicit comment that they aren't in the active path. Every authorization decision lives in Next.js API route code, full stop. Simpler, consistent with the current stack.
- **(B) Split the read path.** Public, non-sensitive reads (the `Service` catalog) go through the Supabase client SDK with the anon key, genuinely protected by RLS. Everything else stays on Prisma + API routes. More moving parts, marginal benefit given how little of your data is genuinely public.

Recommendation: **(A)**. You're a solo non-technical-turned-technical founder; one enforcement path you can reason about beats two paths where one silently doesn't work.

### 🔴 No defined sync between Supabase Auth and your `User` table
Supabase Auth manages its own `auth.users` table. Your schema's `User` table is a separate, application-owned profile table. **Nothing in the design specifies how a row appears in `User` when someone signs up.** Without this, signup is broken by construction — a user authenticates successfully but has no corresponding `User` row, and every FK relying on `User.id` (ClientProfile, Booking, Project) has nothing to point to.

**Fix**: a Postgres trigger on `auth.users` insert that creates the matching `public.User` row, or a Supabase Auth webhook hitting an internal API route that does the same. This needs to be designed now, not discovered when the first real signup fails.

### 🟡 `Inquiry` is becoming an overloaded hub entity
`Inquiry` can lead to a `Booking` (nullable FK), lead to a `Match` (marketplace, nullable), and convert into a `Project` — three different "next steps," no explicit state machine governing which can happen when, or in what order. Can an inquiry spawn a booking *and* independently convert to a project? Right now, yes, with no constraint preventing contradictory states.

**Fix**: not urgent to solve today, but before Phase 4 (admin dashboard) ships, `Inquiry.status` transitions need an explicit rule set documented (even just a comment block in code), not left to whatever the admin UI happens to allow.

### 🟡 Project fulfillment fork has no DB-level guarantee
`Project.assignedToUserId` (internal) vs `Project.creatorId`-via-`Match` (marketplace, Phase 8) are meant to be mutually exclusive, but nothing enforces that at the database level — only application code "remembers" not to set both. **Add a `CHECK` constraint** when Phase 8 lands: `CHECK (fulfillmentType = 'INTERNAL' AND creator_match_id IS NULL) OR (fulfillmentType = 'MARKETPLACE' AND assigned_to_user_id IS NULL)`. Cheap insurance against a bug silently corrupting fulfillment records.

---

## Missing entities

### 🔴 `User.timezone`
`AvailabilitySlot.startTime`/`endTime` are stored as plain `time` values — **9:00 to 17:00 in what timezone?** Without a timezone anchor per team member, there's no correct way to convert a recurring local-time slot into the UTC range the booking system and the exclusion constraint actually operate on. This is a genuine gap, not a nice-to-have: the booking system as designed cannot function correctly without it.

Add `User.timezone: text` (IANA zone, e.g. `Asia/Kolkata`), and compute UTC ranges at query time using it — don't precompute and store UTC availability, because DST transitions mean a fixed local time maps to a shifting UTC offset twice a year. Use a proper timezone library (`luxon` or the `Temporal` polyfill) for this conversion; hand-rolled offset math will be wrong twice a year, guaranteed.

### 🟡 `AuditLog` (minimal)
You're handling client money, project status, and pricing. There's currently no record of *who* changed a project's price or an inquiry's status, or *when*. Given the soft-delete philosophy already assumes an audit trail matters for business records, this is an inconsistency — you're preserving deleted rows but not tracking who edited live ones.

Doesn't need to be elaborate: `AuditLog(id, actorUserId, entityType, entityId, action, changes jsonb, createdAt)`, written to on every admin mutation of `Project`, `Inquiry`, and `Service`. Cheap to add now, painful to reconstruct retroactively once you actually need it (a client dispute, an unexplained price change).

### 🟡 No email delivery provider chosen
The entire flow — inquiry acknowledgment, booking confirmation, status change notifications — silently assumes emails get sent. No provider has been selected. This isn't a schema gap, but it's a real missing piece: Phase 3.5 (booking) is not actually functional without it — a booking confirmation that never arrives is a broken feature, not a "nice to have later." Recommend **Resend** (clean API, generous free tier, good Next.js integration) — needs to be decided before Phase 3.5, not during it.

---

## Security concerns

### 🔴 Public endpoint rate limiting is unspecified, not just "recommended"
The doc says `Inquiry`/`Booking` creation should be "rate-limited" without naming a mechanism. In-memory rate limiting doesn't work on serverless (every invocation can be a cold instance with no shared memory) — you need an external store. **Concrete recommendation: Upstash Redis** (serverless-native, has a direct Vercel integration, free tier covers this easily) with a sliding-window limiter per IP and per email on both public-write endpoints. This needs to be a decided, named piece of infrastructure before Phase 3 ships, not a to-do left in prose.

### 🟡 No prospect-facing cancel/reschedule path
An anonymous prospect who books a call has no way to cancel or reschedule without emailing you directly — there's no login for them to manage the booking through. This is a real UX gap and, at scale, a support burden. Either accept this consciously for MVP (prospects email you, staff update `Booking.status` manually) or add a signed, single-use token in the confirmation email/link that lets them self-serve cancel. Flagging so it's a conscious choice, not an oversight discovered by an annoyed prospect.

### ⚪ Price-change authorization — verified correct, not a gap
Re-checked: `Project.priceInPaise` updates are scoped to Admin-only, with assigned team members limited to status/notes. This was already correctly designed in Step 4 — noting it here because a review should verify claims, not just repeat them.

---

## Performance bottlenecks

### 🟡 Availability computation is a multi-source join done live
`GET /api/availability/:userId?date=` merges weekly pattern + exceptions + existing bookings on every request. Fine at current scale; **needs explicit index support**: a btree index on `Booking.scheduledStart` (the GIST exclusion constraint prevents overlap but doesn't optimize range-read queries — you want both), and the date-range query should be bounded (e.g. reject requests for availability more than 60-90 days out) to keep the computation cheap regardless of how far into the future someone queries.

### ⚪ Admin dashboard cross-joins — already flagged, restated
Views like "today's bookings with linked inquiry and client" now span four tables. Already covered by the general N+1/`include`-scope guidance in the original doc; restating because the join surface is bigger than it was when that guidance was first written, three tables ago.

---

## Scalability issues

Nothing new at your current target scale (10k users). The one item worth a forward note: `AvailabilityException` grows roughly linearly with team size × time (one row per blocked day per person per year) — trivial volume for years, not worth engineering around now.

---

## Poor naming

### 🟡 `Booking.prospectName`/`prospectEmail` vs `Inquiry.name`/`email`
Same underlying concept — capturing contact info from someone without an account — named differently across two tables. Standardize on one convention. Recommendation: rename `Inquiry.name`/`email` to `Inquiry.contactName`/`contactEmail` to match, since "prospect" is the more precise word but "contact" reads more naturally as a field prefix across both.

### ⚪ Status field naming — verified consistent, not a problem
`Inquiry.status`, `Project.status`, `Booking.status`, `Match.status` all use the same plain `status` name. Checked this deliberately since it's a common inconsistency point — it's actually fine here because each is unambiguous in context and the pattern itself is consistent across tables. No change needed.

---

## Overengineering

### ⚪ The custom booking system, restated honestly
This was flagged before the decision was made and the decision stands, but the review explicitly asked me to identify overengineering, so it belongs here for the record: relative to a studio with zero booked calls so far, a fully custom scheduling engine with recurring availability, exception handling, and a GIST exclusion constraint is materially more system than the current validation stage calls for. This was a deliberate, informed trade-off you made after hearing the cost — not walking it back, just not pretending it wasn't a real trade-off when directly asked to review for overengineering.

### ⚪ `AvailabilitySlot` / `AvailabilityException` as two tables
A defensible alternative is one polymorphic table (a nullable `specificDate` column meaning "this row is an override, not a weekly pattern"). Two tables read more clearly and avoid nullable-field ambiguity; one table is marginally less schema surface. Neither is wrong — noting the alternative existed, not recommending a change.

---

## Underengineering

### 🔴 Role model too coarse for what's already being built
`User.role` is currently just `CLIENT` / `ADMIN` — but `Booking.assignedToUserId` and `Project.assignedToUserId` already assume "internal team members who take calls and do work" as a concept. As designed, the only way to represent that is making every team member a full `ADMIN`, which also grants them service pricing control, client data access, and everything else `ADMIN` implies. The day you hire a second person to take discovery calls or work projects, you're forced to either over-grant them admin rights or hack around a role enum that doesn't fit.

**Fix now, not later**: add `STAFF` to the role enum today, even with zero staff hired yet. Changing an enum value later means a migration touching every row; deciding the enum shape now costs nothing.

### 🟡 No duplicate-submission guard on `Inquiry`
Unlike `Booking` (protected incidentally by the GIST exclusion constraint — a double-submit for the same slot gets rejected as an overlap, which is a nice side benefit worth noting), `Inquiry` has no protection against a double form-submit creating two identical rows. Low stakes — it clutters the admin pipeline, doesn't corrupt anything — but cheap to add: client-side submit debounce plus a short-window (e.g. 5-minute) duplicate check on `email` + `message` hash before inserting.

---

## Summary — decisions needed before Phase 1 implementation

| # | Decision | Recommendation |
|---|---|---|
| 1 | RLS enforcement model | Drop to API-layer-only (option A) |
| 2 | Auth → User sync mechanism | Postgres trigger on `auth.users` insert |
| 3 | Add `User.timezone` | Yes, required for booking correctness |
| 4 | Add `STAFF` role | Yes, cheap now vs. expensive migration later |
| 5 | Rate limiting infrastructure | Upstash Redis, named and decided now |
| 6 | Email delivery provider | Resend |
| 7 | Add minimal `AuditLog` | Yes, given money/pricing/status changes involved |
| 8 | Standardize `Inquiry` field naming to `contactName`/`contactEmail` | Yes |
| 9 | Prospect self-service cancel/reschedule | Conscious call needed — accept the gap or add signed-link tokens |
