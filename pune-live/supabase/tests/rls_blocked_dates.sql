-- pgTAP tests for artist_blocked_dates RLS (migration 0006).
-- Run: supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select plan(10);

-- ---------------------------------------------------------------------------
-- Fixtures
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

insert into public.artist_blocked_dates (artist_id, start_date, end_date, reason)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-12-25', '2026-12-26', 'Private reason');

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
-- 1. Owner can read own blocked dates (including private reason)
-- ---------------------------------------------------------------------------
select pg_temp.become('11111111-1111-1111-1111-111111111111');
select is(
  (select count(*)::int from public.artist_blocked_dates
   where artist_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1,
  'owner can read own blocked dates'
);
select is(
  (select reason from public.artist_blocked_dates
   where artist_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'Private reason',
  'owner can read private reason'
);

-- 2. Owner can insert and delete own blocked dates
select lives_ok(
  $$insert into public.artist_blocked_dates (artist_id, start_date, end_date)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2027-01-01', '2027-01-02')$$,
  'owner can add blocked range'
);
select lives_ok(
  $$delete from public.artist_blocked_dates
    where artist_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      and start_date = '2027-01-01'$$,
  'owner can remove blocked range'
);

-- 3. Invalid range rejected by check constraint
select throws_ok(
  $$insert into public.artist_blocked_dates (artist_id, start_date, end_date)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2027-02-10', '2027-02-01')$$,
  '23514',
  null,
  'inverted date range rejected'
);

-- 4. Cross-user cannot read another artist's blocked dates (private)
select pg_temp.become('22222222-2222-2222-2222-222222222222');
select is(
  (select count(*)::int from public.artist_blocked_dates
   where artist_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0,
  'other artist cannot read blocked dates'
);

-- 5. Cross-user cannot insert for another artist
select throws_ok(
  $$insert into public.artist_blocked_dates (artist_id, start_date, end_date)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2027-03-01', '2027-03-01')$$,
  '42501',
  null,
  'cross-user insert denied'
);

-- 6. Cross-user delete is silently filtered (RLS USING)
select pg_temp.become('22222222-2222-2222-2222-222222222222');
delete from public.artist_blocked_dates
where artist_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select pg_temp.become('11111111-1111-1111-1111-111111111111');
select is(
  (select count(*)::int from public.artist_blocked_dates
   where artist_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1,
  'cross-user delete denied (row unchanged)'
);

-- 7. Anon cannot read blocked dates
select pg_temp.become(null);
select is(
  (select count(*)::int from public.artist_blocked_dates),
  0,
  'anon cannot read blocked dates'
);

-- 8. Admin can read all blocked dates
select pg_temp.become('33333333-3333-3333-3333-333333333333');
select ok(
  (select count(*) from public.artist_blocked_dates) >= 1,
  'admin can read blocked dates'
);

select * from finish();
rollback;
