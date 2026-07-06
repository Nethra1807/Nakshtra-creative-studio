# HANDOVER — Nakshatra Creative Studio

**This document is the starting point for any new developer or new AI
conversation picking up this project. Read this before reading anything
else — it summarizes and cross-references every other doc so you don't
need the full conversation history to continue development correctly.**

---

# Project Overview

**Nakshatra Creative Studio** is an independent creative design studio,
founded and run by one designer — not an agency, and never presented as
one. "Nakshatra" is Sanskrit for a fixed star, historically used for
navigation and timekeeping; the studio is named after that idea
deliberately (see Brand Voice, below).

**Long-term vision**: a solo-founder creative studio offering design
services (branding, UI/UX, web, social, etc.), a portfolio of real work,
and downloadable digital resources — eventually managed entirely through
a custom admin dashboard the founder operates alone, without needing to
touch code.

**Brand philosophy**: premium, timeless, elegant, thoughtful, calm,
authentic, design-first, personal without reading like a diary, minimal
yet warm. Never inflated — no fake clients, testimonials, awards,
statistics, or years of experience. Everything shown must be truthful.

**Design philosophy**: elegant and minimal, confident rather than loud,
premium through typography/spacing/composition rather than decoration.
The constellation motif is used sparingly and only where it strengthens
the story — not as recurring decoration.

---

# Current Project Status

- **Current phase**: Phase 3 (Public Website) — **COMPLETE**
- **Version**: Release Candidate 1 (RC1)
- **Progress**: Phases 1 (Database), 2 (Authentication), and 3 (Public
  Website) are complete and verified. Phase 3.5 (Booking), 4 (Admin
  Dashboard/CMS), 5 (Client Dashboard), 6 (Payments), and 8 (Marketplace)
  are designed at varying levels of detail but **not implemented**.

---

# Technology Stack

- **Framework**: Next.js 14 (App Router), TypeScript
- **Database**: PostgreSQL via Supabase, accessed through **Prisma ORM**
  (direct/pooled connection from API routes — not the Supabase client SDK
  for data access)
- **Authentication**: Supabase Auth, synced to the app's own `User` table
  via a Postgres trigger (`prisma/sql/001_auth_trigger.sql`)
- **Storage**: Supabase Storage (planned for Phase 4 image/file uploads —
  not wired up yet, no files exist to store)
- **Styling**: Tailwind CSS, custom design tokens in `tailwind.config.ts`
- **Fonts**: Fraunces (display), Inter (body), JetBrains Mono (labels) —
  via `next/font/google`
- **Testing**: Vitest (29 unit tests, all passing — pure-logic tests only;
  see Known Limitations)
- **Tooling**: Prettier with `prettier-plugin-tailwindcss` for automatic
  class-order consistency
- **Rate limiting**: Upstash Redis — **planned, not wired up yet**
- **Email**: Resend — **planned, not wired up yet**

---

# Folder Structure

```
app/                    Next.js App Router
  api/                  API routes (auth/me, admin/ping, inquiries)
  layout.tsx            Root layout, fonts, metadata
  page.tsx              The single homepage, composes every section
  globals.css           Tailwind directives + base accessibility styles

components/
  marketing/            Public-site sections and their sub-components
                         (Hero, WhyNakshatra, Services, Portfolio,
                         Process, Testimonials, Contact, Footer, Navbar,
                         Logo) plus shared marketing-specific primitives
                         (SectionIntro.tsx exports Eyebrow +
                         SectionHeading, SectionDivider, navLinks.ts)
  ui/                   Generic, context-free primitives usable anywhere
                         (Container, Button, SubmitButton, GoldDot,
                         buttonStyles.ts)

lib/
  auth/                 Authorization system: getAuthUser (JWT
                         verification), authorize.ts (withAuth wrapper),
                         rbac.ts (withRole wrapper), roles.ts (pure role
                         logic, unit-tested), errors.ts (pure error
                         types + HTTP mapping, unit-tested),
                         permissions.ts (per-entity access rules)
  supabase/             Supabase client factories (client.ts for
                         browser, server.ts for API routes/server
                         components)
  prisma.ts             Prisma client singleton

prisma/
  schema.prisma         The full database schema (see Database, below)
  sql/001_auth_trigger.sql   Manually-applied trigger syncing Supabase
                         Auth signups to the User table
  MIGRATION_NOTES.md    How to add the Booking double-booking-prevention
                         constraint (a raw SQL step Prisma can't express)

tests/                  Vitest unit tests for pure auth logic

docs/                   All architecture and process documentation —
                         see "Important Files" section below for what
                         each one is for

middleware.ts           Refreshes Supabase session cookies on every
                         request (does not itself enforce authentication)
```

---

# Architecture Summary

The full reasoning lives in `docs/ARCHITECTURE.md` (8 core steps plus 7
addenda). The load-bearing decisions, summarized:

1. **Agency model, not marketplace.** The project pivoted early from a
   multi-creator marketplace to a single-studio model. `Match` and
   multi-creator `CreatorProfile` were deleted, not just renamed.
2. **No Row-Level Security.** All authorization happens in Next.js API
   route code. RLS was considered and explicitly rejected — the Prisma
   connection doesn't authenticate as the end user, so RLS policies would
   never actually execute. One enforcement path, not two.
3. **Auth → User sync via Postgres trigger**, not an application
   webhook — survives app-layer bugs and outages since it runs inside
   the database transaction itself.
4. **Strong domain models, not a generic content table.** `Service`,
   `PortfolioProject`, and `Product` are three separate, real tables —
   *not* collapsed into one generic `Content` table with a JSON payload.
   This was tried (Addendum 4), then explicitly reverted (Addendum 5)
   in favor of real type safety and clean future relations (e.g.
   `Product` to a future `Order` table). Unification for the future
   admin dashboard happens **only at the application layer**, via a
   planned **Content Type Registry** (see Future Dashboard Vision).
5. **Categories are a real table, not an enum.** `Category` (Addendum 6)
   is admin-manageable without a schema change — a Postgres enum would
   require a migration per new category, defeating that goal.
6. **Money is always integer paise**, never float, everywhere in the
   schema.
7. **No physical products, ever.** `Product` represents downloadable
   digital resources only — `productType`/`isOneOfOne` and all
   shipping/inventory/fulfillment assumptions were explicitly removed.
8. **Staged, hybrid information architecture.** The public site is a
   single scrolling homepage today. Future evolution (Addendum 7): Work
   and Resources get dedicated routes first (fastest-growing), Services
   and About later, Contact stays a homepage section. Not built yet.

---

# Database

**Currently migrated and live** (Phase 1, frozen):
`User`, `ClientProfile`, `Service`, `Inquiry`, `Project`, `Booking`,
`AvailabilitySlot`, `AvailabilityException`, `AuditLog`.

Key points:
- `User.id` is a UUID matching Supabase Auth's `auth.users.id` exactly
  (not an independently generated cuid) — this is what lets a verified
  JWT map directly to a `User` row.
- `User.role` is `CLIENT | ADMIN` only. A `STAFF` role was proposed and
  explicitly declined — recorded as an accepted risk to revisit before
  the first non-founder hire.
- `Booking` has a database-level `EXCLUDE` constraint (via `btree_gist`,
  see `prisma/MIGRATION_NOTES.md`) making double-booking impossible, not
  just unlikely — this can't be expressed in Prisma's schema language and
  must be added as raw SQL after the initial migration.
- Soft-delete (`deletedAt`) on business records that must never
  disappear (`ClientProfile`, `Project`); `isActive`/`isPublished`-style
  flags elsewhere.

**Designed but NOT migrated — Phase 4 scope** (see `ARCHITECTURE.md`
Addenda 3, 5, 6):
- `PortfolioProject` — `title`, `slug`, `description`, `categoryId` (FK
  to the new `Category` table), `projectType` (`PERSONAL | CONCEPT |
  BRANDING_EXPLORATION | UI_UX_CASE_STUDY | CLIENT_WORK`), `isFeatured`,
  `isPublished`, `publishedAt`, `displayOrder`.
- `Product` (branded internally as "Digital Resource") — `title`,
  `slug`, `description`, `categoryId`, `priceInPaise`, `coverImage`,
  `downloadFile`, `tags: String[]`, `isFeatured`, `isPublished`.
- `Media` — `url`, `altText`, `sortOrder`, `role` (`GALLERY | PREVIEW` —
  flagged as possibly redundant for digital-only content, unresolved),
  with exactly one of `portfolioProjectId`/`productId` set per row
  (mutual exclusivity enforced at the app layer now, a `CHECK`
  constraint when built).
- `Category` — `name`, `slug`, `displayOrder`. Admin-manageable table
  replacing what was originally a `ServiceCategory` enum.

---

# Authentication

Full detail in `ARCHITECTURE.md` Step 4 and the Phase 2 implementation.
Flow:

1. User signs up/logs in via **Supabase Auth**.
2. A **Postgres trigger** (`001_auth_trigger.sql`) fires on `auth.users`
   insert, creating a matching `public.User` row with the same `id`.
3. On each protected request, `lib/auth/getAuthUser.ts` calls
   `supabase.auth.getUser()` — verified against Supabase's Auth server on
   every call (not just decoding a local cookie) — then looks up the
   matching `User` row by that verified id.
4. `lib/auth/authorize.ts` (`withAuth`) and `lib/auth/rbac.ts`
   (`withRole`) wrap API route handlers, converting auth/authz failures
   into correct `401`/`403` responses via `lib/auth/errors.ts`.
5. `lib/auth/permissions.ts` has one function per entity's access rule
   (who can read/write a `Project`, a `Booking`, etc.) — ready for the
   real CRUD routes Phase 4 will build.
6. `middleware.ts` refreshes the session cookie on every request — it
   does not itself enforce authentication.

Two protected routes exist today purely to prove the chain works:
`GET /api/auth/me` (any authenticated user) and `GET /api/admin/ping`
(`ADMIN` only).

---

# Brand Voice

Full detail in `docs/BRAND_VOICE.md`. The load-bearing rules:

- **Neutral studio language by default.** First-person ("I") only where
  it adds real, specific authenticity — the test: is this describing
  something only one person specifically did (use "I"), or a general
  statement about how the studio works (stay neutral)? Exactly one "I"
  exists on the whole site: "I named the studio after that idea on
  purpose."
- **Never imply**: a large team, multiple departments, decades of
  experience, a specific client count, awards, or generic agency
  language ("full-service," "end-to-end solutions").
- **The constellation/star metaphor appears exactly twice**: poetically
  in Hero ("scattered points... shaped"), literally in Why Nakshatra
  (the name's actual meaning). Never repeated after that — it did its
  narrative job and would become decoration if reused.
- **Truthful content only.** Portfolio and Testimonials ship genuinely
  empty, with honest empty-state copy, rather than any invented content.

---

# Design System

**Colors**: `ink` `#14162B`, `paper` `#FBF8F2`, `gold` `#C89B4A`, `teal`
`#1F4B46`, `warm-gray` `#8A8473`, `danger` `#A6483A` (form errors only).
Every text-color-on-background combination in use was contrast-checked
against WCAG AA before shipping, not after — two real failures were
caught this way during development (a warm-gray label at ~3.3:1, a
full-strength gold label at ~2.4:1) and corrected to `ink/60`-based
alternatives.

**Typography**: Fraunces (display headings), Inter (body text),
JetBrains Mono (small uppercase labels/eyebrows). Consistent scale: `h1`
(Hero only) → `h2` (every section heading, via the shared
`SectionHeading` component) → `h3` (card/item titles).

**Spacing**: every content section uses `py-24 lg:py-32`; Hero is
deliberately larger (`py-20 sm:py-28 lg:py-36`) as the page's first
impression; Footer is deliberately smaller (`py-16 lg:py-20`) as a
closing element, not a content section.

**Components**: see "Components" section below.

**Animation philosophy**: minimal, and only where it earns its place.
Hero has the only entrance animation (a CSS-only fade-up, zero
JavaScript) — deliberately not replicated below the fold, since that
would require scroll-triggered JS that was avoided everywhere else on
principle. Hover interactions are CSS-only (`:hover`/`group-hover`)
throughout. All motion respects `prefers-reduced-motion` via a single
global rule in `globals.css`.

---

# Implemented Features (Phase 3)

The full public single-page homepage, in order:
**Navbar** → **Hero** → **Why Nakshatra** → **Services** → **Portfolio**
→ **Process** → **Testimonials** → **Contact** → **Footer**.

- Sticky, responsive Navbar with a keyboard-accessible mobile menu
- Hero with the site's signature constellation-mark treatment
- Why Nakshatra explaining the studio's name and philosophy
- Six services presented without generic icon-grid clichés
- Portfolio and Testimonials: genuinely empty, honest, fully data-driven
  (render correctly for 0 or any N future entries, no layout assumptions)
- A real, working Contact form — POSTs to `/api/inquiries`, writes to the
  live `Inquiry` table, with a server-side-checked honeypot as an interim
  spam mitigation (real rate limiting is a documented, not-yet-built gap)
- Footer with a deliberate dark-background close

---

# Components

**`components/ui/`** (generic, no marketing-specific assumptions):
`Container`, `Button` (anchor-based, for navigation CTAs), `SubmitButton`
(real `<button>`, for form submission — deliberately separate from
`Button`), `GoldDot` (the small decorative marker), `buttonStyles.ts`
(shared visual styles both button components draw from).

**`components/marketing/`**: `Navbar`, `Logo` (exports `ConstellationMark`
separately, reused as Hero's background watermark), `Hero`,
`WhyNakshatra`, `SectionDivider`, `Services`, `ServiceCard`, `Portfolio`,
`PortfolioCard`, `Process`, `ProcessStep`, `Testimonials`,
`TestimonialCard`, `Contact`, `ContactForm`, `Footer`, `SectionIntro`
(exports `Eyebrow` and `SectionHeading`, both used by every section),
`navLinks.ts` (shared between Navbar and Footer).

Only **2 of 17** component files are client components (`Navbar`,
`ContactForm`) — everything else is a Server Component, verified by
checking for the `"use client"` directive directly, not assumed.

---

# APIs

| Endpoint | Method | Auth | Purpose |
|---|---|---|---|
| `/api/auth/me` | GET | Any authenticated user | Returns the caller's own profile — proves JWT verification works |
| `/api/admin/ping` | GET | `ADMIN` only | Returns `{ok:true}` — proves RBAC works |
| `/api/inquiries` | POST | Public (unauthenticated) | Creates a real `Inquiry` row from the Contact form; server-side honeypot check; Zod-validated |

No `GET /api/inquiries`, no `Service`/`Portfolio`/`Product` CRUD endpoints
exist yet — those are Phase 4 (admin dashboard) scope.

---

# Future Dashboard Vision

Full detail in `docs/PROJECT_VISION.md` and `ARCHITECTURE.md` Addenda
4–6. Not implemented — design only.

**Create Content workflow** (consistent across every content type):
Create → Choose Type → Fill Details → Upload Images/Files → Preview →
Save Draft → Publish → Edit → Archive.

**Content lifecycle**: Draft → Preview → Published → Updated → Archived.
Current schema design uses booleans (`isPublished`) which can't represent
"Archived" as distinct from "never published" — a real `status` enum is
the documented, not-yet-built fix.

**Content Type Registry**: an application-layer abstraction (not a
database table) mapping each content type — `Service`, `PortfolioProject`,
`Product`, and any future type — to a label, a Zod validation schema, and
a storage adapter. This is what lets "+ Create Content" be one unified
dashboard experience across genuinely separate, strongly-typed database
tables, and what lets a future type (Blog Post, Course, Event, anything
not yet named) be added as one registry entry rather than a dashboard
redesign.

**Future CMS philosophy**: strong domain models over generic
abstractions, one consistent workflow regardless of content type, admin
experience designed to feel calm and enjoyable — not merely functional —
for a solo creator managing their own content without touching code.

---

# Phase 4 Roadmap

Per `ARCHITECTURE.md`'s roadmap and addenda:
- Admin dashboard: inquiry pipeline, service catalog management, project
  management
- Unified Content Management System: `PortfolioProject`/`Product`/
  `Category` tables migrated for real, Content Type Registry built, admin
  CRUD for all three content types through one consistent UI
- Multi-image upload via Supabase Storage (two buckets: public for
  marketing images, private for gated digital-resource downloads)
- Public API endpoints: `GET /api/portfolio`, `GET /api/products`,
  filtered to `isPublished = true`, matching the existing
  `GET /api/services` pattern

Also still pending, later phases: Phase 3.5 (booking system with a
database-level double-booking guarantee already designed), Phase 5
(client dashboard), Phase 6 (payments — payment links first, no escrow),
Phase 8 (marketplace layer, deliberately deferred and additive).

---

# Known Limitations

1. **Prisma Client isn't generated in some sandboxed dev environments** —
   `import type { User } from "@prisma/client"` fails to resolve until
   `npx prisma generate` is run somewhere with real network access to
   Prisma's binary host. This is environment-specific, not a code bug —
   confirmed repeatedly by full `next build` success up to that exact
   step.
2. **Rate limiting is not wired up.** Upstash Redis was decided on and is
   documented as the plan; `/api/inquiries` currently relies only on a
   server-side-checked honeypot as an interim measure.
3. **Email delivery is not wired up.** Resend was decided on; no
   confirmation emails currently send anywhere.
4. **`getAuthUser()` has no unit tests** — it requires a live Supabase
   session and database connection, making it an integration-test
   concern. Everything it depends on (role logic, permission logic, error
   mapping) is unit-tested in isolation (29 passing tests).
5. **`User.role` has no `STAFF` tier** — a conscious, recorded decision.
   Any future non-founder hire needs full `ADMIN` rights until this is
   revisited.
6. **`Media.role` (`GALLERY | PREVIEW`)** may be a distinction without a
   real difference for digital-only products — flagged, not resolved.
7. **Portfolio and Testimonials are genuinely empty** — by design, not by
   omission. No fictional content was ever written to fill the space.

---

# Future Enhancements

Full list, with reasoning and trigger conditions, in
`docs/FUTURE_ENHANCEMENTS.md`. Summary: local JWT/JWKS verification
(currently server-verified via Supabase, a small latency trade-off),
`STAFF` role, `currency` column, the Digital Resources IA question
(resolved — see Addendum 7), Content Type Registry details, `status` enum
for content lifecycle, `Media.role` question.

---

# Development Principles

Followed consistently throughout, restated here as the standard for
whoever continues this project:

- Simplicity over cleverness; correctness over visual tricks
- Honest content over placeholders — never fabricate what doesn't exist
- Accessibility checked deliberately (contrast calculated, not assumed),
  not treated as decoration
- Strong domain models over unnecessary generic abstractions (see
  Addendum 5's reversal)
- Reusable components over duplication — but only extracted when
  duplication is real and the abstraction cost is low; not speculative
- Every claim about "this compiles" or "this is accessible" verified by
  actually running the build/tests/contrast math, not asserted
- Frozen architecture is only ever extended on explicit request, and
  every extension is documented as an addendum, never a silent edit history

---

# Important Files

- **`ARCHITECTURE.md`** — the full technical design: 8 core steps plus 7
  addenda documenting every approved change since. The primary technical
  reference.
- **`DESIGN_REVIEW.md`** — a formal senior-engineer-style review of the
  original architecture, with graded findings (Critical/Should-fix/Noted)
  and their resolutions. Explains *why* certain decisions were made, not
  just what they are.
- **`FUTURE_ENHANCEMENTS.md`** — every deferred idea, with the reasoning
  for deferring it and the condition that should trigger revisiting it.
  Check here before assuming something was simply forgotten.
- **`BRAND_VOICE.md`** — the copywriting rulebook: pronoun rules, banned
  implications, the metaphor-frequency rule, with worked examples from
  actual site copy.
- **`PROJECT_VISION.md`** — the long-term guiding vision document,
  reconciled against the technical architecture where the two intersect.
- **`README.md`** — practical setup instructions: environment variables,
  running migrations, starting the dev server, running tests.
- **`HANDOVER.md`** (this file) — the single entry point tying all of the
  above together for anyone starting fresh.
