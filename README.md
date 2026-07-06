# Nakshatra Creative Studio

**Architecture v1.0 — frozen.** Full design in `docs/ARCHITECTURE.md`,
review findings in `docs/DESIGN_REVIEW.md`, deferred items in
`docs/FUTURE_ENHANCEMENTS.md`. Agency MVP: clients submit inquiries, book
discovery calls, and get matched to internal team members for fixed-price
service engagements. Marketplace layer is Phase 8, not in this schema yet.

## Stack

- **Next.js 14** (App Router, TypeScript) — frontend + API routes
- **Prisma + PostgreSQL** (via Supabase) — data layer, 9 tables (see schema)
- **Zod** — runtime input validation on every API route
- Auth: Supabase Auth (Phase 2 — not wired yet)
- Rate limiting: Upstash Redis (planned, not wired yet)
- Email: Resend (planned, not wired yet)
- Payments: not wired yet (payment links, no escrow — see architecture doc)

## Local setup

1. **Install dependencies**
   ```
   npm install
   ```

2. **Create a Supabase project** (free tier is fine to start):
   https://supabase.com/dashboard → New Project

3. **Get your connection strings**: Project Settings → Database →
   Connection string. You need two:
   - The **pooled** connection (has `pgbouncer=true`) → `DATABASE_URL`
   - The **direct** connection → `DIRECT_URL`

4. **Copy env file and fill it in**
   ```
   cp .env.example .env
   ```

5. **Generate and apply the migration** — read `prisma/MIGRATION_NOTES.md`
   first. The Booking table needs a raw-SQL exclusion constraint added by
   hand to the generated migration before applying it; skipping this
   removes the database-level double-booking guarantee.

6. **Run the dev server**
   ```
   npm run dev
   ```
   Visit http://localhost:3000

7. **Inspect your data visually**:
   ```
   npx prisma studio
   ```
   Opens a GUI at http://localhost:5555 where you can view/edit rows directly.

## What's actually built right now (Phase 1 — Database, Phase 2 — Authentication, Phase 3 — Public Website, in progress)

**Phase 1 — Database**
- Full data model (`prisma/schema.prisma`): `User`, `ClientProfile`,
  `Service`, `Inquiry`, `Project`, `Booking`, `AvailabilitySlot`,
  `AvailabilityException`, `AuditLog`
- Migration procedure documented for the Booking exclusion constraint

**Phase 2 — Authentication**, built in this order:
1. **Supabase Auth** — client setup in `lib/supabase/client.ts` (browser)
   and `lib/supabase/server.ts` (API routes/server components)
2. **Postgres trigger** — `prisma/sql/001_auth_trigger.sql` creates a
   matching `User` row on every signup. Apply manually via the Supabase
   SQL Editor — **not** run by `prisma migrate`, since `auth.users` lives
   outside Prisma's schema.
3. **JWT verification** — `lib/auth/getAuthUser.ts`, the single entry point
   for "who is calling this," verified against Supabase's Auth server
4. **Authorization middleware** — `lib/auth/authorize.ts` (`withAuth`) and
   root `middleware.ts` (session cookie refresh)
5. **RBAC** — `lib/auth/roles.ts` (pure role checks) + `lib/auth/rbac.ts`
   (`withRole` route wrapper)
6. **Protected routes** — `GET /api/auth/me` (any authenticated user),
   `GET /api/admin/ping` (ADMIN only) — minimal, exist to prove the chain
   works, not product features
7. **Permission helpers** — `lib/auth/permissions.ts`, one function per
   table's access rule from `ARCHITECTURE.md` Step 4, ready for the real
   CRUD routes in later phases
8. **Tests** — `tests/roles.test.ts`, `tests/permissions.test.ts`,
   `tests/errors.test.ts` — 29 tests, run with `npm test`

#**Phase 3 — Public Website — COMPLETE (Release Candidate 1)**, built section by section:
1. **Navbar** ✅ — `components/marketing/Navbar.tsx`, sticky, responsive
   with a mobile menu, anchor-links to each section on the single-page
   homepage. Logo/signature constellation mark in
   `components/marketing/Logo.tsx`.
2. **Hero** ✅ — `components/marketing/Hero.tsx`
3. **Why Nakshatra** ✅ — `components/marketing/WhyNakshatra.tsx`
4. **Services** ✅ — `components/marketing/Services.tsx` (static content;
   will read from the real `Service` table once Phase 4 ships)
5. **Portfolio** ✅ — `components/marketing/Portfolio.tsx` (genuinely
   empty — no fictional work; real entries and the real data fetch land
   in Phase 4)
6. **Process** ✅ — `components/marketing/Process.tsx`
7. **Testimonials** ✅ — `components/marketing/Testimonials.tsx`
   (genuinely empty, same honesty standard as Portfolio)
8. **Contact** ✅ — `components/marketing/Contact.tsx` +
   `components/marketing/ContactForm.tsx`, POSTs to the real
   `/api/inquiries` route, writes to the `Inquiry` table
9. **Footer** ✅ — `components/marketing/Footer.tsx`

**Design system** (Tailwind config, `tailwind.config.ts`): palette —
`ink` `#14162B`, `paper` `#FBF8F2`, `gold` `#C89B4A`, `teal` `#1F4B46`,
`warm-gray` `#8A8473`, `danger` `#A6483A` (form validation errors). Type —
Fraunces (display), Inter (body), JetBrains Mono (labels), loaded via
`next/font/google` in `app/layout.tsx`. Shared primitives in
`components/ui/`: `Container`, `Button`, `SubmitButton`, `GoldDot`.
Section-pattern primitives in `components/marketing/`: `Eyebrow`,
`SectionHeading`, `SectionDivider`.

## Setting up Phase 2 on your machine

After completing Phase 1 setup (migration applied):

1. Get your Supabase Auth keys: Project Settings → API → copy the
   **Project URL** and **anon public** key into `.env` as
   `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`
2. Apply the Postgres trigger: Supabase Dashboard → SQL Editor → paste the
   contents of `prisma/sql/001_auth_trigger.sql` → Run
3. Install the new dependencies: `npm install`
4. Run the test suite: `npm test` — should show 29 passing
5. Test it live: sign up a user via Supabase Auth (Dashboard → Authentication
   → Add user, for a quick manual test before a real signup form exists),
   then hit `GET /api/auth/me` with that session's cookie — should return
   the user's profile. Manually set a user's `role` to `ADMIN` in
   `prisma studio` and confirm `GET /api/admin/ping` returns `200` for them
   and `403` for a `CLIENT`.

## What's explicitly NOT built yet, per the approved roadmap

1. **Phase 3.5 — Booking system.** Availability management UI, public
   slot picker, booking creation flow.
2. **Phase 4 — Admin dashboard**, including the unified Content
   Management System (`Service`/`PortfolioProject`/`Product` as strong
   domain models, unified only at the application layer — see
   `docs/ARCHITECTURE.md` Addendum 5) and the `Category` table (Addendum
   6). This is what Portfolio/Services/Testimonials are already shaped
   to plug into without a rewrite.
3. **Phase 5 — Client dashboard.**
4. **Phase 6 — Payments** (payment links, no escrow).
5. **Phase 8 — Marketplace layer** (deferred, additive).

## Deploying (when ready)

Push this to a GitHub repo, then import it on https://vercel.com — it
auto-detects Next.js. Add `DATABASE_URL` and `DIRECT_URL` as environment
variables in the Vercel project settings (same values as your local `.env`).

