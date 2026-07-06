# Project Vision & Development Principles — Nakshatra Creative Studio

**Status**: guiding document for all future design, architectural, UX,
and implementation decisions, per explicit instruction. Supersedes
informal understanding where the two conflict; does not override
`ARCHITECTURE.md`'s frozen decisions on its own — changes to those still
go through the same addendum process already established.

This file is the source text as given. Where it has concrete
implications for already-documented architecture, those are captured as
addenda in `ARCHITECTURE.md` and cross-referenced here, not duplicated.

---

## Identity

Independent creative studio, founded and run by one designer. Not a
large agency, never presented as one.

Feel: premium, timeless, elegant, thoughtful, calm, authentic,
design-first, personal without being a diary, minimal yet warm.

Never inflate the business. No fake client stories, testimonials,
awards, statistics, years of experience, agency clichés, startup
buzzwords, or empty marketing language. Everything shown must be
truthful — this is the standard already applied to Portfolio and
Testimonials (both ship with genuinely empty data and honest empty
states, not invented content).

## Brand voice

Fully consistent with `docs/BRAND_VOICE.md` — neutral studio language by
default, first-person only where it adds real authenticity (the naming-
decision test already established there), no repetitive "I," the
constellation metaphor used sparingly (Hero + Why Nakshatra only, per the
frequency rule already documented).

## Information architecture — RESOLVED (hybrid, staged)

**Phase 3 (now)**: homepage stays a single scrolling experience, exactly
as built. No restructuring, no route changes.

**Future evolution, staged by growth**: homepage sections become
curated previews linking to dedicated pages. **Work and Resources get
dedicated routes first** (`/work`, `/resources`) — they're expected to
grow fastest, and Resources doesn't have a homepage presence at all yet
(it's genuinely new, not a rename of an existing section). **Services
and About become dedicated pages later**, once there's enough content
to justify it — for now they stay as homepage sections
(Services already built; About doesn't exist yet as a separate concept
from Why Nakshatra). Contact isn't slated to become a dedicated route in
this plan — it stays a homepage section/preview.

This resolves the open "where do Digital Resources live" question from
`FUTURE_ENHANCEMENTS.md` — see `ARCHITECTURE.md` Addendum 7.

Primary sections: **Home, Services, Work, Resources, About, Contact.**

- **Services** — creative services (Brand Identity, Logo Design, UI/UX
  Design, Website Design, Landing Pages, Social Media Design, Design
  Consultation)
- **Work** — real work only (personal, concept, client, branding
  explorations, UI/UX case studies, websites). Never invented. Honest
  empty state if nothing exists yet — already the standard applied to
  the Portfolio section.
- **Resources** — downloadable digital products only. No physical
  goods, no shipping, no inventory, no fulfillment — matches the
  digital-only `Product` correction already made in `ARCHITECTURE.md`.
- **About, Contact, Home** — not yet built as dedicated pages. Contact
  is next in the current homepage build order; About and Home (as
  distinct pages) are future work per the staged plan above.

## Admin dashboard vision (Phase 4 — not built, design already exists)

"+ Create Content" as the single primary action, with a type picker
(Portfolio Project / Digital Resource / Service, extensible to Blog
Post / Case Study / Course / Resource Collection / Announcement / Event
/ future types) — matches `ARCHITECTURE.md` Addendum 5 exactly: strong
domain models (`Service`, `PortfolioProject`, `Product`), unified only
at the application layer via the Content Type Registry.

### Content creation workflow (new detail, recorded for Phase 4)

Consistent across every content type: Create → Choose Type → Fill
Details → Upload Images/Files → Preview → Save Draft → Publish → Edit →
Archive. Fields vary by type; the workflow shape doesn't.

### Content lifecycle (new detail, recorded for Phase 4)

Draft → Preview → Published → Updated → Archived. **Implication**:
`isPublished: boolean` as currently designed doesn't represent
"Archived" as a distinct state from "unpublished." Worth a real status
enum (`DRAFT | PUBLISHED | ARCHIVED`) instead of a boolean when Phase 4
is actually built — noted in `FUTURE_ENHANCEMENTS.md`, not resolved now.

## Extensibility & categories

New content types should be addable without redesigning the dashboard
(Addendum 5's registry does this). **New implication, flagged below**:
"categories should be manageable through the future Admin Dashboard
rather than requiring schema changes" — this has a concrete conflict
with the current design that needs a decision, see below.

## Design principles

Simplicity over cleverness, correctness over visual tricks, honest
content over placeholders, accessibility over decoration, strong domain
models over unnecessary generic abstractions, reusable components over
duplication, long-term maintainability over short-term convenience,
elegant restraint over visual excess. When two solutions are equally
good, prefer the one that serves a solo creative studio, not a
general-purpose CMS.

## Phase 3 scope, restated

Not implementing: Admin Dashboard, Payments, File delivery, Secure
downloads, CMS, Analytics. Only ensuring the public site is
architecturally compatible with these — the standard already followed
for every section built so far.

## Review process for every remaining section

1. Senior UI/UX review
2. Senior frontend engineering review
3. Accessibility review
4. Responsiveness review
5. Refactor where meaningful
6. Explain design decisions
7. Document architectural implications
8. **Stop and wait for approval before continuing** — adopted starting
   with the next section built.
