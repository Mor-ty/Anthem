-- pgTAP tests for artist onboarding RLS.
-- Run against a Supabase branch/local DB with the migrations applied:
--   supabase test db
-- or manually: psql "$DATABASE_URL" -f supabase/tests/rls_artist_onboarding.sql

begin;

create extension if not exists pgtap with schema extensions;

select plan(18);

-- ---------------------------------------------------------------------------
-- Fixtures: two artists + one admin. Runs as the migration role with no JWT
-- claims, so auth.uid() is null and privileged guards bypass (intended for
-- out-of-band provisioning). handle_new_user creates profiles normally.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email)
values
  ('11111111-1111-1111-1111-111111111111', 'artist-a@test.dev'),
  ('22222222-2222-2222-2222-222222222222', 'artist-b@test.dev'),
  ('33333333-3333-3333-3333-333333333333', 'admin@test.dev');

update public.profiles set role = 'admin'
where id = '33333333-3333-3333-3333-333333333333';

insert into public.artist_profiles (id, owner_id, act_name, act_type, verification_status)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'Act A', 'solo', 'pending'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'Act B', 'band', 'verified');

insert into public.artist_members (artist_id, name, role, sort_order)
values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Member One', 'Guitar', 0);

insert into public.artist_availability (artist_id, available_date, start_time, end_time, status)
values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '2026-12-31', '18:00', '22:00', 'available');

-- Helper: impersonate a user for the remainder of the transaction.
create or replace function pg_temp.become(p_uid uuid) returns void
language plpgsql as $$
begin
  if p_uid is null then
    perform set_config('request.jwt.claims', '{}', true);
    perform set_config('role', 'anon', true);
  else
    perform set_config('request.jwt.claims',
      json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
    perform set_config('role', 'authenticated', true);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 1. Owner can read own pending profile
-- ---------------------------------------------------------------------------
select pg_temp.become('11111111-1111-1111-1111-111111111111');
select is(
  (select count(*)::int from public.artist_profiles
   where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1,
  'owner can read own pending artist profile'
);

-- 2. Owner can update own profile
select lives_ok(
  $$update public.artist_profiles set bio = 'updated' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'owner can update own artist profile'
);

-- 3. Owner cannot self-verify
select throws_ok(
  $$update public.artist_profiles set verification_status = 'verified' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'P0001',
  'Only admins can change verification status',
  'owner cannot self-verify'
);

-- 4. Owner cannot change owner_id
select throws_ok(
  $$update public.artist_profiles set owner_id = '22222222-2222-2222-2222-222222222222' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'P0001',
  'Artist profile ownership cannot be transferred',
  'owner cannot reassign owner_id'
);

-- 5. Cross-user cannot read pending profile
select pg_temp.become('22222222-2222-2222-2222-222222222222');
select is(
  (select count(*)::int from public.artist_profiles
   where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0,
  'other artist cannot read a pending profile'
);

-- 6. Public can read verified profile
select is(
  (select count(*)::int from public.artist_profiles
   where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  1,
  'verified profile is publicly readable'
);

-- 7. Cross-user cannot update another artist.
-- RLS USING filters the row silently (0 rows affected). Assert as the owner
-- afterwards since artist B cannot read artist A's pending profile.
update public.artist_profiles set bio = 'hacked' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select pg_temp.become('11111111-1111-1111-1111-111111111111');
select is(
  (select bio from public.artist_profiles where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'updated',
  'cross-user update is denied (row unchanged)'
);
select pg_temp.become('22222222-2222-2222-2222-222222222222');

-- 8. Cross-user cannot insert members for another artist
select throws_ok(
  $$insert into public.artist_members (artist_id, name) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Intruder')$$,
  '42501',
  null,
  'cross-user member insert is denied'
);

-- 9. Cross-user cannot delete another artist's availability.
-- Artist A attempts to delete artist B's row; RLS filters silently.
select pg_temp.become('11111111-1111-1111-1111-111111111111');
delete from public.artist_availability where artist_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select is(
  (select count(*)::int from public.artist_availability
   where artist_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  1,
  'cross-user availability delete is denied (row unchanged)'
);

-- 10. Owner can manage own child rows
select lives_ok(
  $$insert into public.artist_members (artist_id, name, role) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Member A', 'Keys')$$,
  'owner can add members'
);
select lives_ok(
  $$insert into public.artist_portfolio (artist_id, media_type, external_url) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'video', 'https://youtube.com/watch?v=x')$$,
  'owner can add portfolio links'
);
select lives_ok(
  $$insert into public.artist_availability (artist_id, available_date, start_time, end_time) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-12-31', '18:00', '21:00')$$,
  'owner can add availability'
);

-- 11. Availability end_time must be after start_time
select throws_ok(
  $$insert into public.artist_availability (artist_id, available_date, start_time, end_time) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-12-31', '22:00', '18:00')$$,
  '23514',
  null,
  'availability check constraint rejects inverted times'
);

-- 12. Admin can verify and read everything
select pg_temp.become('33333333-3333-3333-3333-333333333333');
select lives_ok(
  $$update public.artist_profiles set verification_status = 'verified' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'admin can verify an artist'
);
select is(
  (select count(*)::int from public.artist_profiles),
  2,
  'admin can read all artist profiles'
);

-- 13. Unauthenticated (anon) cannot read pending profiles
select pg_temp.become(null);
select is(
  (select count(*)::int from public.artist_profiles
   where verification_status = 'pending'),
  0,
  'anon cannot read pending profiles'
);

-- 14. Profiles: user can update own profile but not role
select pg_temp.become('11111111-1111-1111-1111-111111111111');
select lives_ok(
  $$update public.profiles set full_name = 'Artist A' where id = '11111111-1111-1111-1111-111111111111'$$,
  'user can update own profile'
);
select throws_ok(
  $$update public.profiles set role = 'admin' where id = '11111111-1111-1111-1111-111111111111'$$,
  'P0001',
  'Only admins can change user roles',
  'user cannot self-promote to admin'
);

select * from finish();
rollback;
