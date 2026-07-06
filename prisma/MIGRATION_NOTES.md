# Migration notes — Booking double-booking prevention

Prisma's schema language cannot express a Postgres `EXCLUDE` constraint, so
this one piece of the schema has to be added as raw SQL layered onto the
generated migration. Do not skip this step — without it, the Booking
system has no database-level guarantee against two bookings overlapping
for the same team member, which was a non-negotiable requirement from the
architecture review.

## Steps (run on your machine, not in a sandbox)

1. Generate the migration SQL without applying it yet:
   ```
   npx prisma migrate dev --create-only --name agency_mvp_v1
   ```
   This creates a new file under `prisma/migrations/<timestamp>_agency_mvp_v1/migration.sql`
   containing the SQL for every table in the current schema — but it will
   NOT yet include the exclusion constraint, since Prisma doesn't know
   about it.

2. Open that generated `migration.sql` file and append the following to
   the end of it:

   ```sql
   -- Enable the extension required for exclusion constraints on ranges
   CREATE EXTENSION IF NOT EXISTS btree_gist;

   -- Prevent two bookings for the same team member from overlapping in time.
   -- This is enforced at the database level so it holds even under
   -- concurrent requests — checking availability then inserting as two
   -- separate application steps would be a race condition.
   ALTER TABLE "Booking" ADD CONSTRAINT no_overlapping_bookings
     EXCLUDE USING gist (
       "assignedToUserId" WITH =,
       tstzrange("scheduledStart", "scheduledEnd") WITH &&
     ) WHERE (status IN ('SCHEDULED', 'RESCHEDULED'));
   ```

3. Apply the migration (now including the constraint):
   ```
   npx prisma migrate dev
   ```

4. Verify the constraint exists:
   ```
   npx prisma studio
   ```
   or connect via `psql` and run `\d "Booking"` — you should see
   `no_overlapping_bookings` listed under constraints.

## What happens if you skip this

Two prospects could both successfully book the same team member for an
overlapping time slot if their requests land close together. The
application-layer availability check alone cannot prevent this — it's a
textbook check-then-act race condition. This constraint is what makes it
actually impossible, not just unlikely.
