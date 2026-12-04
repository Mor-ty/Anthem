-- pgTAP tests for venue_profiles + event_requests RLS (migration 0007).
-- Run: supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select plan(12);

-- ---------------------------------------------------------------------------
-- Fixtures
-- ---------------------------------------------------------------------------
insert into auth.users (id, email)
values
  ('11111111-1111-1111-1111-111111111111', 'venue-a@test.dev'),
  ('22222222-2222-2222-2222-222222222222', 'venue-b@test.dev'),
  ('33333333-3333-3333-3333-333333333333', 'admin@test.dev'),
  ('44444444-4444-4444-4444-444444444444', 'artist@test.dev');

update public.profiles set role = 'admin'
where id = '33333333-3333-3333-3333-333333333333';
update public.profiles set role = 'venue'
where id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222');
update public.profiles set role = 'artist'
where id = '44444444-4444-4444-4444-444444444444';

insert into public.venue_profiles
  (id, owner_id, business_name, venue_type, contact_name, contact_phone, address, locality)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111',
   'Venue A', 'cafe', 'Owner A', '9876543210', 'Baner Road', 'Baner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222',
   'Venue B', 'bar_lounge', 'Owner B', '9876543211', 'FC Road', 'Koregaon Park');

insert into public.event_requests
  (id, venue_id, title, event_type, event_date, start_time, end_time, address, locality, status)
values
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'Launch Night', 'live_music', '2026-12-20', '19:00', '22:00', 'Baner Road', 'Baner', 'submitted');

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
-- venue_profiles
-- ---------------------------------------------------------------------------
select pg_temp.become('11111111-1111-1111-1111-111111111111');
select is(
  (select count(*)::int from public.venue_profiles where owner_id = '11111111-1111-1111-1111-111111111111'),
  1,
  'venue owner can read own profile'
);

select pg_temp.become('22222222-2222-2222-2222-222222222222');
select is(
  (select count(*)::int from public.venue_profiles where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0,
  'other venue cannot read venue A profile (private contact info)'
);

select pg_temp.become(null);
select is(
  (select count(*)::int from public.venue_profiles),
  0,
  'anon cannot read venue profiles'
);

select pg_temp.become('44444444-4444-4444-4444-444444444444');
select throws_ok(
  $$insert into public.venue_profiles
    (owner_id, business_name, venue_type, contact_name, contact_phone, address, locality)
    values ('11111111-1111-1111-1111-111111111111', 'Hijack', 'cafe', 'X', '9876543210', 'Somewhere', 'Pune')$$,
  '42501',
  null,
  'cannot create venue profile for another user'
);

-- ---------------------------------------------------------------------------
-- event_requests
-- ---------------------------------------------------------------------------
select pg_temp.become('11111111-1111-1111-1111-111111111111');
select is(
  (select count(*)::int from public.event_requests where venue_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1,
  'venue owner can read own event requests'
);

select lives_ok(
  $$insert into public.event_requests
    (venue_id, title, event_type, event_date, start_time, end_time, address, locality)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Open Mic', 'live_music',
            '2026-12-25', '18:00', '21:00', 'Baner Road', 'Baner')$$,
  'owner can create event request'
);

select throws_ok(
  $$insert into public.event_requests
    (venue_id, title, event_type, event_date, start_time, end_time, address, locality)
    values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Hijack', 'live_music',
            '2026-12-25', '18:00', '21:00', 'FC Road', 'Koregaon Park')$$,
  '42501',
  null,
  'cannot create event request for another venue'
);

select throws_ok(
  $$insert into public.event_requests
    (venue_id, title, event_type, event_date, start_time, end_time, address, locality)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Bad Times', 'live_music',
            '2026-12-25', '22:00', '19:00', 'Baner Road', 'Baner')$$,
  '23514',
  null,
  'end_time before start_time rejected by check'
);

select pg_temp.become('22222222-2222-2222-2222-222222222222');
select is(
  (select count(*)::int from public.event_requests where venue_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0,
  'other venue cannot read event requests'
);

select pg_temp.become(null);
select is(
  (select count(*)::int from public.event_requests),
  0,
  'anon cannot read event requests'
);

select pg_temp.become('33333333-3333-3333-3333-333333333333');
select ok(
  (select count(*) from public.event_requests) >= 1,
  'admin can read event requests'
);
select ok(
  (select count(*) from public.venue_profiles) >= 1,
  'admin can read venue profiles'
);

select * from finish();
rollback;
