# Nakshatra Creative Studio — System Architecture

**Status**: Design phase. No code, migrations, or API implementation yet.
**Supersedes**: the earlier marketplace-model schema (`Match`, multi-creator `CreatorProfile` matching). This document reflects a pivot to a single-agency model — see note in Step 1.

---

## Step 1 — Functional Analysis

### The pivot, stated plainly

The original build treated Nakshatra as a **marketplace**: many independent creators, a client matched to one of them, commission-based revenue, a `Match` entity mediating proposal → acceptance → delivery between two external parties.

This brief describes a **single agency**: one company, a fixed service catalog, internal team members doing the work, clients booking directly. There is no matching between competing external creators. This is a different shape, not a relabeling — `Match` is deleted, not renamed.

If you actually want a marketplace layer bolted on later (e.g. subcontracting overflow work to freelancers), that's a legitimate future phase, but it does not belong in this MVP and would be added as a distinct module, not folded into `Project`.

### What data the application needs to store (MVP)

1. **Who the users are** — clients who submit inquiries and own projects; a small number of internal admins/team members who run the studio.
2. **What services are offered** — a catalog: Branding, Logo Design, UI/UX, Website Design, Landing Pages, Social Media Design, Canva Templates, Digital Branding, Creative Consulting.
3. **What prospects are asking for** — inquiries: a contact-form submission expressing interest in a service, before any commercial commitment exists.
4. **What's actually being worked on** — projects: a converted inquiry that has become paid, active work, with a status and an assignee.

That's the entire MVP. Everything else in your "future" list is real, but premature.

### Entities and why each MVP entity exists

| Entity | Why it exists now |
|---|---|
| `User` | Every actor (client, admin) needs an identity; this is the row Supabase Auth hangs off. |
| `ClientProfile` | Client-specific fields (company, industry) don't belong on `User` — a role-specific extension, not a bloated base table. |
| `Service` | Your entire sellable catalog. Without this table, "services" would be hardcoded strings scattered across the codebase — unmaintainable the moment you add or reprice an offering. |
| `Inquiry` | Captures demand *before* commercial commitment. Critical distinction: not every inquiry becomes a project, and you need to track and analyze the ones that don't (why do people bounce?). |
| `Project` | The actual unit of paid work. This is where status, assignment, and eventually files/invoices attach. |

### What's explicitly postponed, and why

| Postponed feature | Why it's premature for MVP |
|---|---|
| **Admin Dashboard with RBAC** (multiple role tiers: Manager, Staff, etc.) | You don't have multiple team members yet. Building granular role tiers for a team of one (you) is speculative complexity — a single `ADMIN` boolean/role covers today's reality. Add `TeamMember` with real role tiers when you actually hire someone. |
| **File Uploads** | Real feature, real need eventually (deliverables, briefs) — but it's a distinct subsystem (storage bucket, access control, virus scanning consideration, size limits) that deserves its own design pass once `Project` exists to attach files to. Building it now means designing storage policy for a table that has zero rows. |
| **Invoicing & Payments** | This is the highest-risk subsystem in the entire product (money, compliance, reconciliation). Building it before you've validated that clients actually convert from inquiry to project is solving next quarter's problem before this quarter's. When you do build it: manual payment links first (no PCI scope), real gateway integration second — see the payments phasing we discussed earlier in this project. |
| **Notifications** | Needs a working `Project`/`Inquiry` lifecycle to have anything to notify *about*. Email-on-status-change is a one-day feature once the underlying tables exist — don't build the pipes before there's water to move. |
| **Blog** | Zero dependency on the rest of the system. Genuinely can be built any time, including in parallel by someone else, and has no bearing on whether the core product works. Deprioritized purely because it doesn't block anything and doesn't get you your first client. |
| **CRM** (activity logs, follow-up reminders, deal stages) | `Inquiry.status` already gives you a lightweight pipeline (NEW → CONTACTED → QUALIFIED → CONVERTED → CLOSED). A full CRM (activity timelines, task reminders, multi-stage deal tracking) is warranted once you have enough inquiry *volume* that a status enum stops being enough — not before.
| **Analytics** | You need production traffic before analytics has anything meaningful to analyze. Premature analytics infrastructure is a classic startup time-sink. |
| **Booking system (calendar-based scheduling)** | Conflated with "Project" in the brief but is actually a distinct concept (time-slot availability, calendar sync). Real projects here are engagements with a due date, not calendar appointments — you likely don't need slot-based booking at all unless you're planning discovery calls, which is a much smaller, simpler feature than a full booking system implies. Worth clarifying with you directly before ever building this.

---

## Step 2 — Entity Relationship Diagram

See the rendered ERD above. Summary of relationships and their cardinality:

- **User → ClientProfile**: one-to-one, optional. Only users with `role = CLIENT` have a `ClientProfile` row. Admin users don't.
- **ClientProfile → Inquiry**: one-to-many. A client can submit multiple inquiries over time.
- **ClientProfile → Project**: one-to-many. A client can have multiple active/past projects.
- **Service → Inquiry**: one-to-many. Each inquiry is about one service (nullable — see below).
- **Service → Project**: one-to-many. Each project delivers one service.
- **User → Project** (as assignee): one-to-many. An admin/team member can be assigned multiple projects. Nullable — a project can be unassigned initially.

### Why `Inquiry.serviceId` is nullable but `Project.serviceId` is not

An inquiry might come in as "I'm not sure what I need, let's talk" — genuinely serviceless at the point of submission. A project, by definition, has been scoped and priced against a specific service, so it's a required relation there. This is exactly the kind of optional-vs-required distinction that matters for data integrity — get it backwards and you either force fake data into inquiries or lose the ability to represent real projects.

---

## Step 3 — Database Design

Naming convention: PascalCase for Prisma models (matches Prisma community convention), camelCase for fields, snake_case is NOT used — Prisma's `@@map`/`@map` directives will translate to whatever Postgres convention you want at the SQL level, but the schema-level naming stays consistent and readable in TypeScript.

### `User`

| Column | Type | Notes |
|---|---|---|
| `id` | `text` (cuid) | PK |
| `email` | `text` | **Unique constraint.** This is your login identifier. |
| `fullName` | `text` | Required |
| `phone` | `text?` | Optional — not every client wants to share this |
| `role` | `enum(CLIENT, ADMIN)` | Required, default `CLIENT`. **Design review note**: a `STAFF` tier was proposed and declined — recorded as a conscious trade-off, revisit before hiring the first team member (see Step 4). |
| `timezone` | `text` | **Added in design review.** IANA zone name (e.g. `Asia/Kolkata`), never a raw UTC offset — offsets don't account for daylight saving transitions, IANA names do. Required for `AvailabilitySlot` to be computable into correct UTC ranges. |
| `isActive` | `boolean` | Default `true`. Soft-disable a user without deleting their history. |
| `createdAt` | `timestamptz` | Audit field, auto-set |
| `updatedAt` | `timestamptz` | Audit field, auto-updates |

**Indexes**: `email` (unique, also the natural lookup path for auth), `role` (you'll frequently query "all admins").
**Validation**: email format enforced at the API layer (Zod), not just the DB — Postgres doesn't validate email shape.
**Soft delete**: not applied to `User` directly — deactivate via `isActive`, since hard-linking auth identity to a "deleted" row causes headaches if that email needs to sign up again later. `isActive = false` is sufficient.

### `ClientProfile`

| Column | Type | Notes |
|---|---|---|
| `id` | `text` (cuid) | PK |
| `userId` | `text` | FK → User, **unique** (enforces the 1:1) |
| `companyName` | `text?` | Optional — some clients are individuals |
| `industry` | `text?` | Optional, useful for future segmentation |
| `createdAt` / `updatedAt` | `timestamptz` | Audit fields |
| `deletedAt` | `timestamptz?` | **Soft delete.** A client with project history should never hard-delete — you'd orphan or cascade-delete real business records. |

**Indexes**: `userId` (unique). **Cascade behavior**: deleting a `User` should be blocked (`onDelete: Restrict`) if a `ClientProfile` exists — don't allow accidental orphaning of a client's business relationship by deleting their login.

### `Service`

| Column | Type | Notes |
|---|---|---|
| `id` | `text` (cuid) | PK |
| `name` | `text` | e.g. "Brand Identity Package" |
| `slug` | `text` | **Unique.** URL-friendly identifier for the public services page, e.g. `brand-identity`. |
| `description` | `text` | |
| `category` | `enum` | `BRANDING, LOGO_DESIGN, UI_UX, WEBSITE_DESIGN, LANDING_PAGE, SOCIAL_MEDIA, CANVA_TEMPLATE, DIGITAL_BRANDING, CONSULTING` |
| `startingPriceInPaise` | `int?` | "Starting at" pricing shown publicly — nullable because some services are quote-only |
| `isActive` | `boolean` | Default `true`. Hide a service from the public catalog without deleting it (and losing history for projects that reference it). |
| `displayOrder` | `int` | Default `0`. Controls catalog sort order — a real product requirement, not decoration. |
| `createdAt` / `updatedAt` | `timestamptz` | Audit fields |

**Indexes**: `slug` (unique), `isActive` (you'll always filter the public catalog by this).
**Validation**: price stored as integer paise, never float — floating-point currency math is a well-known bug class.
**Soft delete**: not needed — `isActive = false` achieves the same effect (hide without delete) and is simpler than a parallel soft-delete mechanism for a table with no cascading business records depending on hard removal.

### `Inquiry`

| Column | Type | Notes |
|---|---|---|
| `id` | `text` (cuid) | PK |
| `clientId` | `text?` | FK → ClientProfile, **nullable** — see note below |
| `serviceId` | `text?` | FK → Service, nullable (see Step 2) |
| `contactName` | `text` | **Renamed in design review** (was `name`) to match `Booking.prospectName` — standardized naming for the same underlying concept of anonymous contact capture |
| `contactEmail` | `text` | **Renamed in design review** (was `email`), same reasoning |
| `message` | `text` | The actual inquiry content |
| `status` | `enum` | `NEW, CONTACTED, QUALIFIED, CONVERTED, CLOSED` |
| `createdAt` / `updatedAt` | `timestamptz` | Audit fields |

**Why `clientId` is nullable**: your public contact form should not require signup — that's a conversion killer. An inquiry captures `name`/`email` directly; `clientId` gets backfilled if/when that person creates an account or you manually link them.
**Indexes**: `status` (admin dashboard will constantly filter/sort by this), `email` (for de-duplication checks).
**Validation**: email format, message length bounds (prevent empty or absurdly long submissions) — enforced via Zod at the API boundary.

### `Project`

| Column | Type | Notes |
|---|---|---|
| `id` | `text` (cuid) | PK |
| `clientId` | `text` | FK → ClientProfile, required |
| `serviceId` | `text` | FK → Service, required |
| `assignedToUserId` | `text?` | FK → User, nullable — unassigned initially |
| `title` | `text` | e.g. "Acme Corp — Full Brand Identity" |
| `status` | `enum` | `NOT_STARTED, IN_PROGRESS, IN_REVIEW, COMPLETED, ON_HOLD, CANCELLED` |
| `priceInPaise` | `int` | The agreed price — may differ from `Service.startingPriceInPaise` since real quotes vary |
| `dueDate` | `date?` | Nullable — not every project has a hard deadline at creation |
| `createdAt` / `updatedAt` | `timestamptz` | Audit fields |
| `deletedAt` | `timestamptz?` | **Soft delete.** Never hard-delete a project — it's a financial and legal record. |

**Indexes**: `clientId`, `status`, `assignedToUserId` — all three are common dashboard filter/query paths.
**Cascade behavior**: `onDelete: Restrict` on both `clientId` and `serviceId` — you should never be able to delete a Client or Service that has project history; force the soft-delete/deactivate path instead.

---

## Step 4 — Security Review

### Finalized enforcement model: API-layer only, no RLS

**Resolved in design review**: Postgres RLS is intentionally NOT used. All database access goes through Prisma using a direct service connection from Next.js API routes — never through the Supabase client SDK with a user's session token. RLS policies only apply to connections authenticated as a specific end-user; a service connection bypasses them by default, so RLS policies would sit in the schema doing nothing while looking like protection. That's worse than the alternative.

**Every authorization decision lives in Next.js API route code, checked against the verified session on every request.** One enforcement path, one place to audit. If a future feature ever queries Postgres directly from the browser (bypassing the API layer), RLS must be revisited at that time — not before.

### Auth → User sync: Postgres trigger

**Resolved in design review**: signup is handled by a Postgres trigger firing on `auth.users` insert (Supabase's own internal table), which creates the matching `public.User` row in the same transaction. Chosen over an application webhook because it happens at the database level — can't be skipped by an app-layer bug or a brief outage, needs no server uptime to work correctly.

### Per-table access model

| Table | Read | Create | Update | Delete |
|---|---|---|---|---|
| `User` | Self (own row) + Admin (any row) | System only (via signup trigger) | Self (limited fields: name, phone) + Admin (any field) | Never (deactivate via `isActive`, enforced in API code) |
| `ClientProfile` | Self (own) + Admin (any) | Self, at signup | Self (own) + Admin | Never (soft delete only, Admin only) |
| `Service` | **Public** (anyone, including unauthenticated — it's your public catalog) | Admin only | Admin only | Never (deactivate via `isActive`) |
| `Inquiry` | Owner client (own inquiries) + Admin (all) | **Public** (unauthenticated form submission, rate-limited — see infra decisions) | Admin only (status changes) | Never |
| `Project` | Owner client (own projects, read-only) + Assigned team member + Admin (all) | Admin only | Assigned team member (status/notes) + Admin (all fields) | Never (soft delete, Admin only) |
| `Booking` | Assigned team member + Admin | Public (unauthenticated, rate-limited) | Assigned team member + Admin | Never (status change to CANCELLED instead) |
| `AuditLog` | Admin only | System only (written automatically on mutations) | Never | Never |

### Security risks identified (updated)

1. **The `POST /api/briefs`-style trust issue we already flagged**: any endpoint that accepts a client-supplied ID (`clientId`, `userId`) instead of deriving it from the verified session is an authorization bypass waiting to happen. Every write endpoint must derive identity from the session token, never from the request body.
2. **Public inquiry/booking submission is a spam/abuse vector** — mitigated by rate limiting, see infra decisions below.
3. **`Service.startingPriceInPaise` is public** — by design, but confirm you're comfortable with competitors seeing your public pricing before this ships.
4. **Soft-deleted rows must be excluded from every query by default** — a global Prisma middleware or consistent `where: { deletedAt: null }` pattern is required, or a soft-deleted client's data will silently leak back into lists. This is a common, easy-to-miss bug class with soft delete — flagging it explicitly now.
5. **Accepted risk, recorded**: `User.role` remains `CLIENT | ADMIN` only (no `STAFF` tier), a conscious decision made in design review despite the recommendation to add `STAFF` now. Any internal team member taking bookings or working projects will need full `ADMIN` rights until this is revisited — meaning broader access (pricing control, all client data) than their actual job requires. Revisit before the first hire.

---

## Step 5 — Prisma Design (structure, not code)

- **Five models**: `User`, `ClientProfile`, `Service`, `Inquiry`, `Project` — mapping directly to the tables above, one-to-one.
- **Relations**:
  - `User.clientProfile` — optional one-to-one back-reference.
  - `ClientProfile.inquiries` / `ClientProfile.projects` — one-to-many.
  - `Service.inquiries` / `Service.projects` — one-to-many.
  - `User.assignedProjects` — one-to-many, representing projects assigned to that admin/team member.
- **Cascade behavior**: `Restrict`, not `Cascade`, on every FK that points at a business record (`Project.clientId`, `Project.serviceId`, `ClientProfile.userId`). Cascading deletes are dangerous in a business system — accidentally deleting a `Service` should never silently wipe out project history. Force explicit handling instead.
- **Optional vs required relations, restated**: `ClientProfile.userId` required (a profile can't exist without a user); `Inquiry.clientId` optional (pre-signup submissions); `Project.assignedToUserId` optional (unassigned state is valid); `Project.clientId`/`serviceId` required (a project is meaningless without both).
- **Enums live in the Prisma schema directly** (`UserRole`, `ServiceCategory`, `InquiryStatus`, `ProjectStatus`) rather than as free-text columns — this gets you compile-time safety in TypeScript and a real Postgres `CHECK`-equivalent constraint, not just convention.

---

## Step 6 — API Planning

All endpoints are Next.js API routes. Every write endpoint validates input with Zod before touching the database. Every authenticated endpoint derives identity from the session — never trusts a client-supplied ID.

### Module: Services (public catalog)

| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /api/services` | None | List active services for the public catalog |
| `GET /api/services/:slug` | None | Single service detail page |
| `POST /api/services` | Admin | Create a new service |
| `PATCH /api/services/:id` | Admin | Update a service (price, description, active status) |

### Module: Inquiries

| Endpoint | Auth | Purpose |
|---|---|---|
| `POST /api/inquiries` | None (public form) | Submit a contact/inquiry form |
| `GET /api/inquiries` | Admin | List all inquiries, filterable by `status` |
| `PATCH /api/inquiries/:id` | Admin | Update status, link to a client, add notes |

### Module: Clients

| Endpoint | Auth | Purpose |
|---|---|---|
| `POST /api/clients` | Session (self-signup) | Create a `ClientProfile` for the current authenticated user |
| `GET /api/clients/:id` | Self or Admin | View a client profile |
| `GET /api/clients` | Admin | List all clients |

### Module: Projects

| Endpoint | Auth | Purpose |
|---|---|---|
| `POST /api/projects` | Admin | Create a project (typically from a converted inquiry) |
| `GET /api/projects` | Self (own only) or Admin (all, filterable) | List projects |
| `GET /api/projects/:id` | Owner client, assigned team member, or Admin | Project detail |
| `PATCH /api/projects/:id` | Assigned team member (status/notes) or Admin (all fields) | Update project |

### Fully worked example — the one endpoint worth showing in full detail

**`POST /api/inquiries`**

- **Purpose**: public-facing contact form submission
- **Auth required**: none
- **Authorization**: none — this is intentionally open, rate-limited instead
- **Request body**:
  ```json
  { "name": "string, 2-100 chars", "email": "valid email", "message": "string, 20-3000 chars", "serviceId": "optional cuid" }
  ```
- **Response (201)**: `{ "inquiry": { "id": "...", "status": "NEW", "createdAt": "..." } }`
- **Validation rules**: Zod schema rejecting anything outside the bounds above; `serviceId`, if present, must reference an existing active `Service`.
- **Possible errors**: `400` malformed JSON, `422` validation failure (with field-level detail), `404` if `serviceId` doesn't resolve to an active service, `429` if rate limit exceeded, `500` unexpected failure.

Every other write endpoint in the tables above follows this same pattern (Zod validation → auth/authorization check → DB write → typed response), so I haven't repeated the full breakdown for each one here — flag if you want a specific endpoint spelled out in this level of detail before we build it.

---

## Step 7 — Scalability Review (at ~10,000 users, hundreds of clients, thousands of projects)

**Bottlenecks likely at that scale:**
1. **Admin dashboard list queries** (`GET /api/projects`, `GET /api/inquiries`) will do full-table scans without the indexes specified in Step 3 — those indexes are not optional at this scale, they're required from day one since retrofitting an index on a live table with millions of rows is a real migration event.
2. **Serverless connection pool exhaustion.** Next.js on Vercel means each function invocation may open a new DB connection; without Supabase's pooler (which you're already using via `DATABASE_URL`'s `pgbouncer=true`), you'd exhaust Postgres's connection limit under real concurrent load. You're already positioned correctly here — just don't remove the pooler later without understanding why it's there.
3. **N+1 queries in dashboard views** — e.g. listing projects and then querying each one's client name separately. Use Prisma's `include`/`select` to fetch relations in a single query, not a loop.

**Caching opportunities:**
- `GET /api/services` is close to static — cache aggressively (ISR/`revalidate` in Next.js, or an edge cache) since the catalog changes rarely.
- Public service detail pages are excellent ISR candidates.

**Migration concerns:**
- If Supabase's connection pooler ever becomes the bottleneck (unlikely before thousands of concurrent users), the next step is a dedicated pooler (PgBouncer standalone) or moving to a larger Postgres tier — not a re-architecture, just a scaling knob.
- If admin-side reporting/analytics queries start competing with transactional load, a read replica becomes worth it — not needed at 10k users, worth knowing the lever exists.

**Indexing recap** (already specified per-table in Step 3, restated for visibility): `User.email`, `User.role`, `Service.slug`, `Service.isActive`, `Inquiry.status`, `Inquiry.email`, `Project.clientId`, `Project.status`, `Project.assignedToUserId`.

---

## Step 8 — Implementation Roadmap

**Phase 1 — Database** *(this document; next: implement the Prisma schema matching it)*
Five models, migrations applied to Supabase, verified via `prisma studio`.

**Phase 2 — Authentication**
Wire Supabase Auth (or Clerk — open decision from earlier, still needs a call). Session-derived identity in every protected API route. No more client-supplied `clientId`/`userId` in request bodies.

**Phase 3 — Public website**
Real homepage (design pass per the frontend-design process), public service catalog pages, public contact/inquiry form wired to `POST /api/inquiries`.

**Phase 4 — Admin dashboard**
Inquiry pipeline view (list, filter by status, convert to project), service catalog management (create/edit/deactivate), project list and detail/status management. Also includes content management for Portfolio and Digital Resources (see Addendum 5): three dedicated tables (`Service`, `PortfolioProject`, `Product`) unified only at the application layer via a Content Type Registry — a single "+ Create Content" flow with a type picker, not three separate CRUD screens. Multi-image upload via Supabase Storage, Featured/Published toggles.

**Phase 5 — Client dashboard**
Signup/login, "my projects" view (read-only in MVP — status and details), profile management.

**Phase 6 — Payments (Phase 1 of the payments plan already discussed)**
Payment links per project, manually reconciled. No escrow yet.

**Phase 7+ — Deferred**
File uploads, invoicing automation, notifications, blog, CRM depth, analytics, real escrow/payment-gateway integration, granular RBAC — each gets its own design pass when there's real usage data to design against, not before.

---

## Open decisions still needed from you before Phase 1 implementation starts

1. Auth provider: Supabase Auth vs Clerk (recommendation stands: Supabase Auth, avoids a second vendor).
2. Confirm the marketplace-to-agency pivot is intentional and final — I will delete the old `Match`/multi-creator schema and replace it with the five tables above unless you say otherwise.
3. Do you want a discovery-call booking feature (calendar-based) in an early phase, or is "submit an inquiry, we email you back" sufficient for now? This determines whether "Booking System" needs to be pulled forward from the deferred list.

---

## Addendum — Decisions finalized after initial review

**Marketplace**: confirmed additive, not simultaneous. Agency MVP (Phases 1-7) ships first. `CreatorProfile`, `Package`, `Match`, and `Project.fulfillmentType` are built in **Phase 8**, once the agency has real inquiry volume that justifies external creator capacity. The schema is designed so this is a genuine addition — no rework of `Service`, `Project`, or `Inquiry` required when Phase 8 starts.

**Auth**: Supabase Auth, confirmed.

**Booking**: confirmed **custom-built**, not a third-party embed, despite the cost trade-off being flagged (a custom booking system is realistically 2-3x the engineering effort of the rest of the MVP combined — recorded here so the estimate isn't lost). Moved from "deferred" into the active build, as **Phase 3.5**.

### Booking module — data model

**`Booking`**
| Column | Type | Notes |
|---|---|---|
| `id` | `text` (cuid) | PK |
| `assignedToUserId` | `text` | FK → User, required — which team member takes the call |
| `inquiryId` | `text?` | FK → Inquiry, nullable — a booking may originate from an inquiry or be requested standalone |
| `prospectName` / `prospectEmail` | `text` | Captured directly, same pre-signup pattern as `Inquiry` |
| `scheduledStart` / `scheduledEnd` | `timestamptz` | **Always stored in UTC.** Never store local time — this is the single most common bug source in booking systems. |
| `timezone` | `text` | IANA zone (e.g. `Asia/Kolkata`), stored purely for display conversion at render time |
| `status` | `enum` | `SCHEDULED, COMPLETED, CANCELLED, NO_SHOW, RESCHEDULED` |
| `notes` | `text?` | |
| `createdAt` / `updatedAt` | `timestamptz` | Audit fields |

**`AvailabilitySlot`** — a team member's recurring weekly pattern
| Column | Type | Notes |
|---|---|---|
| `id` | `text` (cuid) | PK |
| `userId` | `text` | FK → User |
| `dayOfWeek` | `int` | 0-6 |
| `startTime` / `endTime` | `time` | |
| `isActive` | `boolean` | Default `true` |

**`AvailabilityException`** — one-off overrides (holiday, sick day, or an extra slot outside the normal pattern)
| Column | Type | Notes |
|---|---|---|
| `id` | `text` (cuid) | PK |
| `userId` | `text` | FK → User |
| `date` | `date` | |
| `type` | `enum` | `BLOCKED, EXTRA` |
| `startTime` / `endTime` | `time?` | Required if `type = EXTRA` |
| `reason` | `text?` | |

### The non-negotiable engineering detail: preventing double-booking

Checking "is this slot free?" then inserting the booking as two separate application-layer steps is a **race condition** — two prospects can pass the availability check simultaneously and both get confirmed for the same slot. The fix is not more application code; it's a **Postgres `EXCLUDE` constraint** using the `btree_gist` extension:

```sql
create extension if not exists btree_gist;

alter table "Booking" add constraint no_overlapping_bookings
  exclude using gist (
    "assignedToUserId" with =,
    tstzrange("scheduledStart", "scheduledEnd") with &&
  ) where (status in ('SCHEDULED', 'RESCHEDULED'));
```

This makes double-booking **impossible at the database level**, regardless of concurrent request timing — the database itself rejects the second overlapping insert. This is exactly the kind of constraint that separates a booking system that merely looks correct from one that's actually safe under real concurrent traffic, and it's non-negotiable for this feature.

### Booking module — API endpoints

| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /api/availability/:userId?date=` | None | Compute open slots for a given team member and date (weekly pattern minus exceptions minus existing bookings) |
| `POST /api/bookings` | None (public) | Prospect books a slot. Validates against the exclusion constraint — a `409 Conflict` response means someone else took the slot first. |
| `GET /api/bookings` | Self (own) or Admin | List bookings, filterable by status/date |
| `PATCH /api/bookings/:id` | Assigned team member or Admin | Update status (mark completed/no-show), reschedule |
| `POST /api/availability` | Self (own) or Admin | Set recurring weekly availability |
| `POST /api/availability/exceptions` | Self (own) or Admin | Block a date or add an extra slot |

### Updated roadmap

| Phase | What ships |
|---|---|
| 1 | Database (now includes `Booking`, `AvailabilitySlot`, `AvailabilityException` alongside the original five tables) |
| 2 | Authentication (Supabase Auth) |
| 3 | Public website: homepage, service catalog, inquiry form |
| **3.5** | **Booking system**: availability management UI for team members, public slot picker, `EXCLUDE`-constraint-backed booking creation |
| 4 | Admin dashboard: inquiry pipeline, service management, project management, booking calendar view |
| 5 | Client dashboard |
| 6 | Payments (payment links, no escrow) |
| **8** | Marketplace layer: `CreatorProfile`, `Package`, `Match`, `Project.fulfillmentType` |
| 7+ | File uploads, invoicing automation, notifications, blog, CRM depth, analytics, real escrow — each gets its own design pass when there's usage data to design against |

---

## Addendum 2 — Design review resolution (all items closed)

Full findings in `DESIGN_REVIEW.md`. Resolutions:

| # | Item | Resolution |
|---|---|---|
| 1 | RLS enforcement | **Dropped entirely.** API-layer-only authorization, enforced in Next.js route code. See updated Step 4. |
| 2 | Auth → User sync | **Postgres trigger** on `auth.users` insert creates the matching `public.User` row. |
| 3 | `User.timezone` | **Added.** IANA zone name, required for correct availability computation. See updated Step 3. |
| 4 | `STAFF` role | **Declined.** `User.role` stays `CLIENT \| ADMIN`. Recorded as a conscious risk — revisit before hiring the first team member, since any staff will need full `ADMIN` rights until this changes. |
| 5 | Rate limiting | **Upstash Redis**, sliding-window limiter per IP and per email on `Inquiry` and `Booking` creation endpoints. |
| 6 | Email delivery | **Resend**, for booking confirmations, inquiry acknowledgments, and status-change notifications. |
| 7 | `AuditLog` | **Added.** See table definition below. |
| 8 | Naming standardization | **Done.** `Inquiry.name`/`email` renamed to `contactName`/`contactEmail` to match `Booking`. |

### `AuditLog` (new table)

| Column | Type | Notes |
|---|---|---|
| `id` | `text` (cuid) | PK |
| `actorUserId` | `text` | FK → User — who made the change |
| `entityType` | `text` | e.g. `"Project"`, `"Inquiry"`, `"Service"` |
| `entityId` | `text` | The affected row's ID |
| `action` | `enum` | `CREATE, UPDATE, DELETE` |
| `changes` | `jsonb` | Diff of what changed — field-level before/after |
| `createdAt` | `timestamptz` | Auto-set, no `updatedAt` — log entries are immutable |

Written automatically on every admin mutation of `Project`, `Inquiry`, and `Service`. Read access: Admin only. No update or delete path — an audit log that can be edited isn't an audit log.

**Architecture is now finalized pending your go-ahead to begin Phase 1 implementation**: the Prisma schema covering `User`, `ClientProfile`, `Service`, `Inquiry`, `Project`, `Booking`, `AvailabilitySlot`, `AvailabilityException`, and `AuditLog` — nine tables, agency-only, marketplace deferred to Phase 8 as agreed.


---

## Addendum 3 — Content Management design (Portfolio & Digital Resources, Phase 4 scope)

**⚠ Superseded in part by Addendum 4.** The `PortfolioProject` and
`Product` tables designed below are replaced by a unified `Content`
table — see Addendum 4. Neither table was ever migrated or built, so
this is a documentation correction, not a schema rollback. `Service`
(referenced throughout this addendum) is unaffected and unchanged.
Kept below for the reasoning that's still valid: why `Media` needs real
FKs (not `AuditLog`'s pattern), why money stays `priceInPaise`, the
auth/audit reuse decisions — all of that still holds, just pointing at
`Content` now instead of `PortfolioProject`/`Product` directly.

**Status**: design only, approved as an extension to the frozen v1.0
architecture. Not implemented — no migration exists yet, no admin UI
exists yet.

**Revision note**: this addendum originally modeled `Product` with a
`PHYSICAL | DIGITAL` fork. That's been removed per an explicit follow-up
correction — Nakshatra sells downloadable digital resources only, no
physical products, ever. `productType` and `isOneOfOne` are gone, along
with every assumption about shipping, inventory, or fulfillment. The
design below reflects the corrected, digital-only scope.

### Why this is an approved extension, not a violation of the freeze

Architecture v1.0 was frozen against *unrequested* scope creep. This
addendum, and its subsequent correction, exist because the owner
explicitly requested both. The freeze protocol still applies to
everything else.

### New entities

See the rendered ERD from this conversation. Three new tables:

**`Product`** — digital resources only, no physical fork:
- `title`, `slug` (unique), `description`
- `category` — reuses the existing `ServiceCategory` enum rather than a
  second categorization system. Worth flagging honestly: this is a
  judgment call, not an obvious fit — `ServiceCategory` describes
  *services offered*, and some real digital-resource categories (a
  Notion template pack, say) may not map cleanly onto it. Reusing it now
  because several values already fit (`CANVA_TEMPLATE`,
  `DIGITAL_BRANDING`) and a second enum for a handful of products would
  be premature. Revisit once real products exist and the fit is tested
  against actual inventory, not assumed.
- `priceInPaise: Int` — named to match the existing money convention used
  everywhere else in this schema (`Service.startingPriceInPaise`,
  `Project.priceInPaise`), not the bare "price" from the original
  request. Integer paise, never float, stays non-negotiable.
- `coverImage: String` — **deliberately a plain field on `Product`, not a
  `Media` row.** This is the one image every list view needs (shop grid,
  cards) — requiring a join to `Media` just to render a thumbnail on
  every listing page is overhead the most common query shouldn't pay.
  Denormalized on purpose.
- `downloadFile: String` — the actual purchasable deliverable (a file
  URL). **Not implemented as an access-gated download** — that's Phase 6
  (payments) work, explicitly out of scope here. For now this is just a
  schema field; when downloads are actually gated, this file should live
  in a *private* Supabase Storage bucket, separate from the public
  images bucket, unlocked only after a verified purchase.
- `tags: String[]` — a plain Postgres string array, not a many-to-many
  `Tag` table. A join table is the "more correct" normalized answer, and
  also over-engineering for what's realistically a small solo catalog.
  Flag to revisit only if tag-based filtering/search across a large
  catalog becomes a real need.
- `isFeatured`, `isPublished`, `publishedAt`, `displayOrder`,
  `createdAt`/`updatedAt` — same shape as `PortfolioProject` and every
  other content table in this schema.

Removed entirely: `productType`, `isOneOfOne`, and anything implying
shipping, inventory, weight/dimensions, or fulfillment. None of that
belongs in a digital-only catalog.

**`PortfolioProject`** — `title`, `slug`, `description`, `category`
(`ServiceCategory` — the design discipline demonstrated), `isFeatured`,
`isPublished`, `publishedAt`, `displayOrder`, `createdAt`/`updatedAt`.

**Addition**: `projectType: PortfolioProjectType` (`PERSONAL | CONCEPT |
BRANDING_EXPLORATION | UI_UX_CASE_STUDY | CLIENT_WORK`). This is a
*different* dimension from `category` — `category` says which design
discipline a piece demonstrates (branding, UI/UX, etc.), `projectType`
says what kind of engagement produced it (self-directed, speculative,
or real client work). Added because the Portfolio section must never
present invented work as client work — this field is what makes that
distinction structural rather than a copywriting convention that could
drift.

**`Media`** — gains one field since `Product` now needs to distinguish
two kinds of attached images:
- `role: MediaRole?` (`GALLERY | PREVIEW`) — nullable; meaningful only
  when the owner is a `Product` (a `PortfolioProject`'s images don't need
  this distinction, so it stays `null` there).
- Everything else unchanged: `url`, `altText`, `sortOrder`,
  `portfolioProjectId?`, `productId?` — exactly one owner FK set per row,
  enforced the same way as `Project`'s fulfillment fork: application-layer
  now, a `CHECK` constraint when this is actually built.

**Open question, not resolved here**: are `GALLERY` and `PREVIEW` a
real distinction for a *digital* product, or a leftover from when this
model still covered physical goods (where "gallery" meaningfully differs
from a pre-purchase "preview")? Implemented as requested since both were
explicitly listed, but this is worth a second look before Phase 4 build —
collapsing to a single role wouldn't lose anything if the two never end
up serving genuinely different purposes in practice.

### What does NOT change

No existing table (`User`, `ClientProfile`, `Service`, `Inquiry`,
`Project`, `Booking`, `AvailabilitySlot`, `AvailabilityException`,
`AuditLog`) is modified. This remains purely additive.

### Auth & audit — reusing what already exists, not building new

- Admin dashboard routes protect with `withRole(['ADMIN'], ...)` exactly
  as built in Phase 2. No new role, no new middleware.
- Admin mutations to `Product`/`PortfolioProject` log through the
  existing `AuditLog` table (`entityType: "Product"` or
  `"PortfolioProject"`). No new audit mechanism.

### Image & file storage

**Supabase Storage** — no new vendor, same platform already providing
the database and auth. Two distinct buckets when this is built: a public
bucket for `coverImage`/gallery/preview images, and a **private** bucket
for `downloadFile`, since the download itself needs to stay
access-gated behind a real purchase once Phase 6 exists — not public the
way marketing images are.

### Public API (Phase 4+, not built now)

`GET /api/portfolio` and `GET /api/products`, both filtered to
`isPublished = true` by default — the same pattern already established
by `GET /api/services` filtering on `isActive`.

### Open decision — not resolved here, needs your call

**Where do Digital Resources live in the site's information
architecture?** The current 9-section single-page build has no dedicated
section or nav anchor for this. Browsing a catalog of downloadable
resources doesn't fit the anchor-scroll narrative the rest of Phase 3
uses.

**My lean, unchanged from the original addendum**: a separate route
(e.g. `/resources` or `/shop` — naming itself is an open question) with
its own Navbar link, added when Phase 4 content management ships. Not
deciding this now.

### Keeping Phase 3 compatible — confirmed by the final implementation

Portfolio was built typed to mirror `PortfolioProject`/`Media` exactly —
`{ title, type, description, images, isFeatured, category }` — as a
static array. The array is genuinely empty right now: no fictional
projects, no invented case studies, since none of that would be truthful
content. Swapping to a real
`prisma.portfolioProject.findMany({ where: { isPublished: true } })` call
later is a data-source change only, not a component rewrite — and the
grid/empty-state logic was built to handle 0, 1, or any N items without
layout changes, since a real launch will start at zero real entries too.

**Featured items use a badge, not a grid span.** An earlier draft gave
featured items a wider grid cell, which only avoids layout gaps for one
specific count and ordering of items — adding a 5th item or changing
which ones are featured would silently break it. Corrected to a uniform
grid with a small "Featured" badge, which is safe for any number of
items in any combination, not just the one arrangement that happened to
be tested.

---

## Addendum 4 — Unified Content Management System (supersedes parts of Addendum 3)

**⚠ Superseded in part by Addendum 5.** The generic `Content` table
(`contentType` + `data: jsonb`) described below is reverted — separate,
strongly-typed models are kept for `PortfolioProject` and `Product`
after all, per an explicit follow-up correction. Neither table was ever
built, so this is a documentation correction, not a rollback.

**What survives unchanged**: the **Content Type Registry** concept — an
application-layer abstraction mapping each content type to a label, a
Zod field schema, and a storage adapter — is exactly what makes this
reversal cheap. It was built to decouple "how the dashboard behaves"
from "how a type is stored"; reverting the storage decision underneath
it doesn't require touching the dashboard-facing half of that
abstraction. See Addendum 5 for the updated registry shape.

**Status**: design only, approved extension. No migration, no dashboard
code. This addendum exists because building three-plus separate CRUD
areas (Service, Portfolio, Digital Resources, and every future type)
would mean duplicating the same list/create/edit/publish/media/audit
logic per type — exactly what was flagged as a risk to avoid.

### The core decision: `Content` is generic, `Service` is not

Two storage strategies, one dashboard experience:

- **`Service`** keeps its dedicated table, unchanged. It's part of the
  frozen, already-migrated v1.0 schema, and the public Services section
  is built around it. Folding it into a generic table would mean
  migrating something that already exists for real — a materially
  bigger and riskier move than "refinement only" authorizes, and not
  something this conversation approved.
- **Everything else — Portfolio Project, Digital Resource, and every
  future type (Blog Post, Case Study, Course, Resource Collection,
  Announcement, Event, Download, anything not yet named)** — lives in
  one new `Content` table.

The admin dashboard's "+ Create Content" button, the type picker, the
list view, the publish/feature toggles, and the media uploader are all
built once, against an abstraction — not against `Service` or `Content`
specifically. `Service` participates in that same UI through a thin
adapter; it doesn't get its own separate screen.

### `Content` table

| Column | Type | Notes |
|---|---|---|
| `id` | `text` (cuid) | PK |
| `contentType` | `text`, **not an enum** | See below — this is the choice that makes new types genuinely free to add |
| `title` | `text` | |
| `slug` | `text`, unique | |
| `data` | `jsonb` | Type-specific fields — a Portfolio Project's `category`, a Digital Resource's `priceInPaise`/`downloadFile`/`tags`, a future Course's `moduleCount`, whatever a type needs |
| `coverImage` | `text?` | Denormalized on every type, same reasoning as `Product.coverImage` in Addendum 3 — list views shouldn't need a join for a thumbnail |
| `isFeatured` | `boolean` | |
| `isPublished` | `boolean` | |
| `publishedAt` | `timestamptz?` | |
| `displayOrder` | `int` | |
| `createdAt`/`updatedAt` | `timestamptz` | |

### Why `contentType` is a plain string, not a Postgres enum

A DB enum requires `ALTER TYPE ... ADD VALUE` — a migration — every
time a new type is added. That quietly defeats "introduced without
redesigning" the first time it's tested against a real new type.
`contentType` is validated at the application layer instead, against
the registry described below (Zod, matching how every other input in
this codebase is already validated — not a new pattern).

**The honest trade-off**: a plain string loses the DB-level guarantee
that `contentType` is always one of the known values — a typo
(`"portfolio_projct"`) would insert successfully instead of being
rejected by Postgres. Accepted deliberately: the registry's Zod
validation catches this at the API boundary before it ever reaches the
database, and the alternative (an enum) fails the actual stated goal.

### The Content Type Registry — the abstraction that does the real work

Not a database table — an application-level registry (a plain object/map
in code, e.g. `lib/content/registry.ts` when this is built) mapping each
`contentType` key to:
- `label` — display name for the dashboard ("Portfolio Project", "Digital
  Resource")
- `fields` — a Zod schema describing that type's shape, used for both
  validation and driving a dynamic create/edit form
- `storage` — `{ kind: "content_table" }` for the generic path, or
  `{ kind: "dedicated_table", model: "Service" }` for `Service`'s
  special case

Adding a new type (say, "Course") means adding one entry to this
registry — a label and a field schema. The dashboard's list view,
form-rendering engine, publish toggle, and media picker all read from
the registry rather than being written per-type, so none of that code
changes. This is the concrete answer to "prefer reusable abstractions
over hardcoded implementations."

### `Media` — simplified, not just renamed

Addendum 3 gave `Media` two nullable FKs (`portfolioProjectId`,
`productId`) with a mutual-exclusivity rule enforced by a `CHECK`
constraint. With one generic `Content` table, that problem disappears
entirely:

| Column | Type | Notes |
|---|---|---|
| `id` | `text` (cuid) | PK |
| `contentId` | `text`, **required, single FK** | No mutual exclusivity to enforce — there's only one possible owner table now |
| `url` | `text` | |
| `altText` | `text?` | |
| `sortOrder` | `int` | |
| `role` | `enum?` (`GALLERY \| PREVIEW`) | Unchanged from Addendum 3 — still an open question whether this distinction earns its place for digital-only content, noted there, not re-litigated here |

`Service` has no `Media` relation, same as before — it never needed one.

### Auth & audit — unchanged, and simpler in practice

- Admin routes still protect with `withRole(['ADMIN'], ...)` — nothing
  about auth changes here.
- `AuditLog` still logs via `entityType`/`entityId` exactly as designed.
  In practice this gets *simpler*: most content mutations now log against
  one `entityType: "Content"` instead of a different type per table,
  with the specific `contentType` value available inside the logged
  diff if needed.

### Confirming Phase 3 compatibility — explicitly, not assumed

**Nothing built so far needs to change.** `Portfolio.tsx`'s static array
is shaped as `{ title, type, description, detail, featured }` —
`Services.tsx` reads from its own static array matching `Service`'s real
columns. Neither shape depended on `PortfolioProject`/`Product` being
separate tables versus rows in a generic `Content` table with type-
specific data in a JSON field. When Phase 4 ships, the real fetch for
Portfolio becomes something like:

```
prisma.content.findMany({ where: { contentType: 'portfolio_project', isPublished: true } })
```

...followed by a small mapping function that projects each row's
`data` JSON plus top-level columns into the exact flat shape
`PortfolioCard` already expects. That mapping function is new code;
`Portfolio.tsx` and `PortfolioCard.tsx` are not touched. This was true
under Addendum 3's design and remains true under Addendum 4 — the
compatibility promise made when Portfolio was built holds regardless of
which underlying table design won.

### Open question carried over, still not resolved here

Where Digital Resources (and now, by extension, any future content
type) live in the site's public information architecture — logged in
`FUTURE_ENHANCEMENTS.md`, unaffected by this addendum since it's about
the admin/database side, not the public site's navigation.

---

## Addendum 5 — Strong domain models, unified only at the application layer (supersedes Addendum 4's generic table)

**Status**: design only, approved correction. No migration, no
dashboard code — same as every addendum before it.

### The decision

`Service`, `PortfolioProject`, and `Product` are three separate,
strongly-typed tables. The generic `Content` table from Addendum 4 is
dropped — never built, so nothing to migrate away from, only documented
and then un-documented.

### Why this is the right call, not just the requested one

Different business concepts genuinely have different validation rules
and different future needs:
- A `Product` will likely need a real relation to an `Order`/`Transaction`
  table once Phase 6 (payments) exists. A real foreign key from a real
  `Order` row to a real `Product` row is clean; querying into a JSON
  `data` blob to find "which product was purchased" is not.
- A `PortfolioProject`'s `projectType` and a `Product`'s `priceInPaise`
  are validated differently and mean different things — encoding that as
  distinct Zod schemas per dedicated table loses nothing that the
  generic approach had, while keeping real database-level type safety
  the generic `data: jsonb` field explicitly traded away.
- The zero-migration extensibility Addendum 4 optimized for matters most
  for *genuinely new, not-yet-imagined* future types (a Course, an
  Event) — not for the three types already well understood today. Those
  three deserve real columns; something entirely new later can still use
  a lighter-weight approach if and when it actually arrives, without
  forcing today's well-understood types into a shape built for
  tomorrow's unknown ones.

### Entities — restored from Addendum 3, unchanged from their last correction

**`Service`** — was never affected by any of this; still the original
frozen, already-migrated table.

**`PortfolioProject`** — `title`, `slug`, `description`, `category`
(`ServiceCategory`), `projectType` (`PERSONAL | CONCEPT |
BRANDING_EXPLORATION | UI_UX_CASE_STUDY | CLIENT_WORK` — added during the
Portfolio content-honesty refinement, still valid, carried forward
unchanged), `isFeatured`, `isPublished`, `publishedAt`, `displayOrder`,
`createdAt`/`updatedAt`.

**`Product`** — the corrected, digital-only version: `title`, `slug`,
`description`, `category` (`ServiceCategory`), `priceInPaise`,
`coverImage`, `downloadFile`, `tags: String[]`, `isFeatured`,
`isPublished`, `publishedAt`, `displayOrder`, `createdAt`/`updatedAt`.
No `productType`, no `isOneOfOne` — that correction stands.

### `Media` — restored to per-type FKs, same reasoning as Addendum 3

With two real owner tables again (not one generic table), `Media` goes
back to `portfolioProjectId?` / `productId?` — exactly one set per row,
enforced application-side now, a `CHECK` constraint at implementation
time, identical reasoning to Addendum 3's original design and to the
`Project.assignedToUserId`/`creatorId` precedent from the marketplace
design before that. `role` (`GALLERY | PREVIEW`) unchanged, same open
question about whether it's a real distinction for digital-only content
— still not resolved, still not urgent.

### The Content Type Registry — simplified, not removed

Every entry now uses one storage shape instead of two:

```
{ key: "portfolio_project", label: "Portfolio Project", fields: <zod schema>, storage: { kind: "dedicated_table", model: "PortfolioProject" } }
{ key: "digital_resource",  label: "Digital Resource",  fields: <zod schema>, storage: { kind: "dedicated_table", model: "Product" } }
{ key: "service",           label: "Service",            fields: <zod schema>, storage: { kind: "dedicated_table", model: "Service" } }
```

The `"content_table"` storage kind from Addendum 4 is gone — there's no
generic table for it to point at. Everything else about the registry is
unchanged: the dashboard's "+ Create Content" button, type picker, list
view, publish/feature toggles, and media picker are still written once,
against this registry, not against three separate hardcoded CRUD flows.
**This is what delivers "unification at the application layer, not by
collapsing into one table" literally** — the registry *is* the
application-layer unification the correction asked for.

Adding a genuinely new future type (Course, Event, anything not yet
named) under this model means: create its own dedicated table (a real
migration, this time — the trade-off accepted in exchange for strong
typing) and add one registry entry. Slightly more work per new type than
Addendum 4's zero-migration promise, and a deliberate, informed trade for
the type safety and future-relation cleanliness described above.

### Auth & audit — unchanged mechanism, reverted entityType values

- `withRole(['ADMIN'], ...)` — untouched, as always.
- `AuditLog` logs against `entityType: "Service" | "PortfolioProject" |
  "Product"` again, instead of mostly `"Content"`. Same table, same
  mechanism, just three type names instead of one.

### Confirming Phase 3 compatibility — still holds, for the same reason as every time before

`Portfolio.tsx` and `Services.tsx` never depended on which of Addendum
3, 4, or 5 won. Their static arrays are flat shapes; whatever real query
eventually replaces them — `prisma.portfolioProject.findMany(...)` now,
concretely, rather than a generic `content.findMany` — ends in the same
kind of small mapping function projecting real columns into the shape
`PortfolioCard`/`ServiceCard` already expect. Nothing built changes.

---

## Addendum 6 — Dedicated `Category` table (resolves the category-management conflict from the Project Vision)

**Status**: design only, decided. No migration, no dashboard code.

### The decision

`ServiceCategory` (a Postgres enum) is replaced by a real `Category`
table, admin-manageable through the future dashboard without any
schema change:

| Column | Type | Notes |
|---|---|---|
| `id` | `text` (cuid) | PK |
| `name` | `text` | e.g. "Brand Identity" |
| `slug` | `text`, unique | |
| `displayOrder` | `int` | |
| `createdAt`/`updatedAt` | `timestamptz` | |

`Service`, `PortfolioProject`, and `Product` each get a `categoryId: text`
FK (`onDelete: Restrict` — a category in use shouldn't disappear out from
under its content) replacing their `category: ServiceCategory` enum
field.

### Why a table, not a plain string (unlike `contentType`)

`contentType` and `category` look like the same problem (both were
enums blocking schema-free extensibility) but aren't quite: `contentType`
has a fixed, small, code-meaningful set of values that only a developer
adds (a new content type always means new code — a new registry entry,
possibly a new table). Categories are different — the *business owner*
should be able to add "Packaging Design" as a category from the
dashboard with zero code or deploy involved. That needs a real,
queryable, admin-editable table, not a string a developer would still
need to type consistently by hand. A dedicated table also gives real
referential integrity — a typo'd category string on one row and a
correctly-spelled one on another would silently fragment the taxonomy;
a FK to a real table can't do that.

### Confirmed zero impact on Phase 3

Neither `Portfolio.tsx` nor `Services.tsx` reference a raw `category`
field in their static arrays — `Portfolio.tsx` uses `type`
(`PortfolioItemType`, the personal/concept/client distinction, unrelated
to design-discipline categorization) and `Services.tsx`'s entries don't
carry a category field at all. This decision has no code to reconcile
against.

---

## Addendum 7 — Staged hybrid information architecture (resolves the open Digital Resources IA question)

**Status**: decided, staged, not implemented now. Resolves the open
question originally logged when Product/Digital Resources was first
designed ("where does this live in the site's IA").

### The decision

**Phase 3 (current)**: the homepage stays exactly as built — a single
scrolling page, `Navbar → Hero → WhyNakshatra → Services → Portfolio →
Process → Testimonials → Contact → Footer`. No route changes, no
restructuring. Nothing built so far needs to change.

**Future, staged by actual growth, not built yet**: homepage sections
evolve into curated previews linking to dedicated pages, in this order:

1. **Work (`/work`) and Resources (`/resources`) first** — expected to
   grow fastest. Resources in particular has no homepage section to
   evolve *from* — it's new, not a rename, so it may go straight to a
   dedicated route without ever being a homepage anchor at all.
2. **Services (`/services`) and About (`/about`) later**, once each has
   enough content to justify a dedicated page. Until then they remain
   homepage sections (`Services` already built; `About` doesn't exist
   yet as distinct from `WhyNakshatra`).
3. **Contact stays a homepage section** — not slated to become a
   dedicated route under this plan.

### Why staging by growth rather than building all routes now

Matches the vision document's own design principle: "design for growth,
but do not over-engineer." Building five dedicated page routes today,
for content that in most cases doesn't exist yet (Resources has zero
real products; Work has zero real portfolio entries per the honesty
standard already applied), would be routes maintained for nothing.
Staged by which sections actually accumulate content first is the
concrete, non-speculative version of "designed for growth."

### No Phase 3 implication

Confirmed: this changes nothing about the current single-page build.
Contact proceeds as originally planned, as a homepage section.
