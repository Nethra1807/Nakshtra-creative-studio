-- 001_auth_trigger.sql
--
-- Creates a matching public."User" row automatically whenever Supabase Auth
-- creates a row in its internal auth.users table (i.e. on every signup).
--
-- This is NOT managed by Prisma migrations — auth.users lives in Supabase's
-- own "auth" schema, which Prisma doesn't know about. Apply this manually,
-- once, via the Supabase SQL Editor (Dashboard -> SQL Editor -> New query),
-- AFTER your Prisma migration has created the "User" table.
--
-- Design notes:
-- - public."User".id is set to NEW.id (the same UUID as auth.users.id) —
--   this is what lets a verified JWT's `sub` claim map directly to our
--   User row with no translation layer. See schema.prisma for the
--   corresponding column definition (no @default, always supplied here).
-- - role defaults to CLIENT — every signup starts as a client. Promoting
--   someone to ADMIN is a manual, deliberate action (direct DB update or
--   a future admin tool), never something signup itself can grant.
-- - timezone defaults to 'UTC' if not supplied at signup time via
--   raw_user_meta_data. UTC is a safe, always-valid placeholder — real
--   timezone capture happens in the Phase 3 signup form and can update
--   this afterward. The column stays NOT NULL per the frozen architecture;
--   this default exists so signup never fails for lack of a timezone.
-- - fullName falls back to the email's local part if not supplied, so the
--   column's NOT NULL constraint is never violated by a bare-bones signup.
-- - On deleting the underlying auth.users row (e.g. a GDPR erasure request
--   via Supabase's Admin API), the FK constraint below cascades the delete
--   to our shadow row. This does not contradict "never hard-delete User"
--   from the architecture doc — that rule governs our own application
--   code, not Supabase Auth's own account-deletion mechanism.

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public."User" (
    id,
    email,
    "fullName",
    role,
    timezone,
    "isActive",
    "createdAt",
    "updatedAt"
  )
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      split_part(new.email, '@', 1)
    ),
    'CLIENT',
    coalesce(new.raw_user_meta_data ->> 'timezone', 'UTC'),
    true,
    now(),
    now()
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute procedure public.handle_new_auth_user();

-- Foreign key linking our shadow row to the real auth record, with cascade
-- delete as described above. Run this once the User table exists.
alter table public."User"
  add constraint "User_id_fkey"
  foreign key (id) references auth.users(id)
  on delete cascade;
