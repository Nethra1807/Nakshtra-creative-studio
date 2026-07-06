# Future Enhancements

Architecture v1.0 is frozen. Items below are recorded for future
consideration and require an explicit request before implementation —
nothing here is scheduled or implied by its presence in this list.

## Identified from the Project Vision document

### Category management conflicts with the current enum design — RESOLVED
- **Identified**: vision document states categories should be
  "manageable through the future Admin Dashboard rather than requiring
  schema changes."
- **Resolution**: dedicated `Category` table, admin-manageable, real FK
  from `Service`/`PortfolioProject`/`Product` — see ARCHITECTURE.md
  Addendum 6. Confirmed zero impact on Phase 3 code.

### Content lifecycle needs a real status, not a boolean
- **Identified**: vision document specifies Draft → Preview → Published
  → Updated → Archived as the lifecycle every content type should
  support.
- **The gap**: `isPublished: boolean` (current design) can't represent
  "Archived" as distinct from "never published." A `status` enum
  (`DRAFT | PUBLISHED | ARCHIVED`) fits better — not built now, Phase 4
  scope.

## Identified during architecture extension request (Unified CMS)

### Content Type Registry — the concrete Phase 4 plan
- **Identified**: request to unify the future admin dashboard's content
  creation into a single "+ Create Content" flow rather than separate
  CRUD areas per type.
- **Revision**: originally designed around one generic `Content` table
  (`contentType` + `data: jsonb`). Reverted per an explicit follow-up
  correction — `Service`, `PortfolioProject`, and `Product` stay as
  three separate, strongly-typed tables (see ARCHITECTURE.md Addendum
  5). The registry abstraction itself survived the reversion unchanged;
  only its `storage` shape simplified (one adapter kind instead of two).
- **The decision, current state**: unification happens entirely at the
  application layer — one Content Type Registry (label + Zod schema +
  dedicated-table adapter per type) drives a single dashboard UI across
  all three tables. No generic table, no `contentType` string field.
- **Why this matters for future types**: a genuinely new type (Course,
  Event, anything not yet named) gets its own dedicated table (a real
  migration) plus one registry entry — slightly more work per new type
  than the reverted generic-table approach, traded deliberately for
  real type safety and clean future relations (e.g. `Product` to a
  future `Order` table).
- **Still open**: whether any future type ends up needing structure
  complex enough (e.g. a Course's modules/lessons) to warrant its own
  additional related tables, not just one dedicated table — a question
  for when that type is actually being built, not now.

## Identified during architecture extension request (Content Management)

### Digital Resources information architecture — RESOLVED
- **Identified**: Content Management design addendum (ARCHITECTURE.md
  Addendum 3), requested ahead of Phase 3's Portfolio section.
- **Resolution**: staged hybrid IA — Resources gets a dedicated route
  (`/resources`) as one of the first two dedicated pages (alongside
  Work), once there's real content to justify it. See ARCHITECTURE.md
  Addendum 7. No homepage section required for Resources in the
  meantime.
- **Also resolved**: `Media.role` (`GALLERY | PREVIEW`) question from
  Addendum 3 remains genuinely open — unrelated to the IA question,
  still worth a look before Phase 4 build.

## Identified during Phase 2 (Authentication) implementation

### Local JWT/JWKS verification instead of getUser() network round-trip
- **Identified**: Phase 2 implementation, `lib/auth/getAuthUser.ts`.
- **Why deferred**: `getAuthUser()` currently calls `supabase.auth.getUser()`,
  which verifies the token against Supabase's Auth server on every
  protected request (~50-150ms). Verifying the JWT signature locally
  against Supabase's public keys (JWKS) would avoid that round-trip, but
  Supabase's asymmetric per-project signing keys were still rolling out at
  implementation time — using the server-verified approach is the current
  recommended path and avoids a stale/incorrect local-verification
  implementation.
- **Trigger to revisit**: response latency on protected routes becomes a
  measured problem, or Supabase's JWKS-based local verification is fully
  generally available and documented as the standard approach.

## Carried over from design review (accepted risks, not bugs)

- **`STAFF` role.** `User.role` is `CLIENT | ADMIN` only, by conscious
  decision. Any internal team member taking bookings or working projects
  needs full `ADMIN` rights until this is revisited. Recommended trigger to
  revisit: the first non-founder hire.
- **`currency` column on `Service`/`Project`.** Currently `INR`-default,
  no explicit currency handling for non-INR clients. Low-risk, additive
  migration if/when needed — not a blocker.

## Deferred by roadmap (already documented in ARCHITECTURE.md)

- Marketplace layer (`CreatorProfile`, `Package`, `Match`,
  `Project.fulfillmentType`) — Phase 8.
- File uploads, invoicing automation, real payment/escrow integration,
  notifications, blog, CRM depth, analytics, granular RBAC beyond
  `CLIENT`/`ADMIN` — each gets its own design pass when there's real usage
  data to design against.

## Log format for new entries

When a future improvement is identified during implementation, add it here
as:

```
### <short title>
- **Identified**: <date / context>
- **Why deferred**: <reasoning>
- **Trigger to revisit**: <what condition would make this worth doing>
```

Do not modify the frozen architecture to accommodate items on this list
without an explicit go-ahead.
