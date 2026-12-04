-- pgTAP tests for discovery views, invitations and notifications (migration 0009).
-- Run: supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select plan(41);

-- ---------------------------------------------------------------------------
-- Fixtures
--   venue A (owner 1..), venue B (owner 2..), admin (3..),
--   artist X verified (4..), artist Y verified (5..), artist Z pending (6..)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'venue-a@test.dev'),
  ('22222222-2222-2222-2222-222222222222', 'venue-b@test.dev'),
  ('33333333-3333-3333-3333-333333333333', 'admin@test.dev'),
  ('44444444-4444-4444-4444-444444444444', 'artist-x@test.dev'),
  ('55555555-5555-5555-5555-555555555555', 'artist-y@test.dev'),
  ('66666666-6666-6666-6666-666666666666', 'artist-z@test.dev');

update public.profiles set role = 'venue'
where id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222');
update public.profiles set role = 'admin'
where id = '33333333-3333-3333-3333-333333333333';

insert into public.venue_profiles
  (id, owner_id, business_name, venue_type, contact_name, contact_phone, contact_email, address, locality)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111',
   'Venue A', 'cafe', 'Owner A', '9876543210', 'secret-a@venue.dev', 'Baner Road', 'Baner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222',
   'Venue B', 'bar_lounge', 'Owner B', '9876543211', null, 'FC Road', 'Koregaon Park');

insert into public.artist_profiles (id, owner_id, act_name, act_type, verification_status) values
  ('a1a1a1a1-0000-0000-0000-000000000001', '44444444-4444-4444-4444-444444444444', 'Artist X', 'solo', 'verified'),
  ('a1a1a1a1-0000-0000-0000-000000000002', '55555555-5555-5555-5555-555555555555', 'Artist Y', 'band', 'verified'),
  ('a1a1a1a1-0000-0000-0000-000000000003', '66666666-6666-6666-6666-666666666666', 'Artist Z', 'duo',  'pending');

-- Events: future submitted (A), future draft (A), future cancelled (A),
-- past submitted (A), future matching (B).
insert into public.event_requests
  (id, venue_id, title, event_type, event_date, start_time, end_time, address, locality, status)
values
  ('e0000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'Friday Unplugged', 'live_music', public.pune_today() + 10, '19:00', '22:00', 'Baner Road', 'Baner', 'submitted'),
  ('e0000000-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'Draft Night', 'live_music', public.pune_today() + 10, '19:00', '22:00', 'Baner Road', 'Baner', 'draft'),
  ('e0000000-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'Cancelled Night', 'live_music', public.pune_today() + 10, '19:00', '22:00', 'Baner Road', 'Baner', 'cancelled'),
  ('e0000000-0000-0000-0000-000000000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'Past Night', 'live_music', public.pune_today() - 3, '19:00', '22:00', 'Baner Road', 'Baner', 'submitted'),
  ('e0000000-0000-0000-0000-000000000005', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
   'KP Jazz', 'live_music', public.pune_today() + 12, '20:00', '23:00', 'FC Road', 'Koregaon Park', 'matching');

-- Artist X blocked the date of event 1, with a private reason.
insert into public.artist_blocked_dates (artist_id, start_date, end_date, reason) values
  ('a1a1a1a1-0000-0000-0000-000000000001', public.pune_today() + 9, public.pune_today() + 11, 'Family wedding — PRIVATE');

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
-- 1–6. Artist event discovery
-- ---------------------------------------------------------------------------
select pg_temp.become(null);
select throws_ok(
  $$select count(*) from public.discoverable_events$$,
  '42501', null,
  'anon cannot query event discovery'
);

select pg_temp.become('44444444-4444-4444-4444-444444444444');
select is(
  (select count(*)::int from public.discoverable_events),
  2,
  'artist sees only eligible future events (submitted + matching)'
);
select is(
  (select count(*)::int from public.discoverable_events
   where id in ('e0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000003')),
  0,
  'draft and cancelled events are not visible'
);
select is(
  (select count(*)::int from public.discoverable_events
   where id = 'e0000000-0000-0000-0000-000000000004'),
  0,
  'past events are not visible'
);
select hasnt_column('public', 'discoverable_events', 'address',
  'event feed does not expose street address');
select ok(
  not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'discoverable_events'
      and column_name in ('contact_phone', 'contact_email', 'contact_name', 'venue_id')
  ),
  'event feed exposes no venue contact info or venue id'
);

select pg_temp.become('11111111-1111-1111-1111-111111111111');
select is(
  (select count(*)::int from public.discoverable_events),
  0,
  'venue users get no rows from artist event discovery'
);

-- ---------------------------------------------------------------------------
-- 8–11. Venue artist discovery
-- ---------------------------------------------------------------------------
select is(
  (select count(*)::int from public.discoverable_artists),
  2,
  'venue sees verified artists only'
);
select is(
  (select count(*)::int from public.discoverable_artists
   where id = 'a1a1a1a1-0000-0000-0000-000000000003'),
  0,
  'pending artist is not discoverable'
);

select pg_temp.become('55555555-5555-5555-5555-555555555555');
select is(
  (select count(*)::int from public.discoverable_artists),
  0,
  'artist users get no rows from venue artist discovery'
);

select pg_temp.become('11111111-1111-1111-1111-111111111111');
select is(
  (select count(*)::int from public.artist_blocked_dates),
  0,
  'venue cannot read artist blocked dates (reasons stay private)'
);

-- ---------------------------------------------------------------------------
-- 12–14. Conflict detection
-- ---------------------------------------------------------------------------
select is(
  (select has_conflict from public.event_artist_conflicts(
     'e0000000-0000-0000-0000-000000000001',
     array['a1a1a1a1-0000-0000-0000-000000000001']::uuid[])),
  true,
  'blocked date range overlapping the event is detected'
);
select is(
  (select has_conflict from public.event_artist_conflicts(
     'e0000000-0000-0000-0000-000000000001',
     array['a1a1a1a1-0000-0000-0000-000000000002']::uuid[])),
  false,
  'artist without blocks has no conflict'
);
select ok(
  (select conflict_details::text not like '%PRIVATE%' from public.event_artist_conflicts(
     'e0000000-0000-0000-0000-000000000001',
     array['a1a1a1a1-0000-0000-0000-000000000001']::uuid[])),
  'conflict details never contain the private reason'
);

select pg_temp.become('22222222-2222-2222-2222-222222222222');
select throws_ok(
  $$select * from public.event_artist_conflicts(
     'e0000000-0000-0000-0000-000000000001',
     array['a1a1a1a1-0000-0000-0000-000000000001']::uuid[])$$,
  'P0001', 'Event not found',
  'other venue cannot probe conflicts for venue A''s event'
);

-- ---------------------------------------------------------------------------
-- 16–24. Sending invitations
-- ---------------------------------------------------------------------------
select pg_temp.become('22222222-2222-2222-2222-222222222222');
select throws_ok(
  $$select * from public.send_event_invitations(
     'e0000000-0000-0000-0000-000000000001',
     '[{"artist_id":"a1a1a1a1-0000-0000-0000-000000000002"}]'::jsonb)$$,
  'P0001', 'Event not found',
  'venue cannot invite for another venue''s event'
);

select pg_temp.become('44444444-4444-4444-4444-444444444444');
select throws_ok(
  $$select * from public.send_event_invitations(
     'e0000000-0000-0000-0000-000000000001',
     '[{"artist_id":"a1a1a1a1-0000-0000-0000-000000000002"}]'::jsonb)$$,
  'P0001', 'Only venues can send invitations',
  'artists cannot create invitations'
);
select throws_ok(
  $$insert into public.event_invitations (event_request_id, venue_id, artist_profile_id)
    values ('e0000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
            'a1a1a1a1-0000-0000-0000-000000000001')$$,
  '42501', null,
  'direct inserts into event_invitations are blocked by RLS'
);

select pg_temp.become('11111111-1111-1111-1111-111111111111');
select throws_ok(
  $$select * from public.send_event_invitations(
     'e0000000-0000-0000-0000-000000000002',
     '[{"artist_id":"a1a1a1a1-0000-0000-0000-000000000002"}]'::jsonb)$$,
  'P0001', 'Invitations can only be sent for published events',
  'cannot invite for a draft event'
);
select throws_ok(
  $$select * from public.send_event_invitations(
     'e0000000-0000-0000-0000-000000000001',
     '[{"artist_id":"a1a1a1a1-0000-0000-0000-000000000001"},
       {"artist_id":"a1a1a1a1-0000-0000-0000-000000000002"}]'::jsonb, false)$$,
  'P0001', 'CONFLICT_ACK_REQUIRED',
  'conflicts must be acknowledged before sending'
);

select results_eq(
  $$select artist_id, outcome, availability_conflict from public.send_event_invitations(
     'e0000000-0000-0000-0000-000000000001',
     '[{"artist_id":"a1a1a1a1-0000-0000-0000-000000000001","message":"Hope you can make it!"},
       {"artist_id":"a1a1a1a1-0000-0000-0000-000000000002"},
       {"artist_id":"a1a1a1a1-0000-0000-0000-000000000003"}]'::jsonb, true)
    order by artist_id$$,
  $$values
     ('a1a1a1a1-0000-0000-0000-000000000001'::uuid, 'sent', true),
     ('a1a1a1a1-0000-0000-0000-000000000002'::uuid, 'sent', false),
     ('a1a1a1a1-0000-0000-0000-000000000003'::uuid, 'not_eligible', false)$$,
  'multiple artists invited independently; conflict does not block; pending artist skipped'
);

select is(
  (select availability_conflict from public.event_invitations
   where artist_profile_id = 'a1a1a1a1-0000-0000-0000-000000000001'),
  true,
  'conflict flag stored at invitation time'
);

select is(
  (select outcome from public.send_event_invitations(
     'e0000000-0000-0000-0000-000000000001',
     '[{"artist_id":"a1a1a1a1-0000-0000-0000-000000000002"}]'::jsonb, true)),
  'already_invited',
  'duplicate active invitation is prevented'
);

update public.event_invitations set status = 'accepted';
select is(
  (select count(*)::int from public.event_invitations where status = 'accepted'),
  0,
  'venue cannot update invitations directly (no rows affected)'
);

-- ---------------------------------------------------------------------------
-- 25–29. Notifications created for the right people
-- ---------------------------------------------------------------------------
select pg_temp.become('44444444-4444-4444-4444-444444444444');
select is(
  (select count(*)::int from public.notifications where type = 'invitation_received'),
  1,
  'invited artist X received exactly one notification'
);
select ok(
  (select message like '%previously marked this date as unavailable%'
   from public.notifications where type = 'invitation_received'),
  'conflict notification uses the unavailable-date wording'
);

select pg_temp.become('55555555-5555-5555-5555-555555555555');
select ok(
  (select message not like '%unavailable%'
   from public.notifications where type = 'invitation_received'),
  'non-conflict notification has no conflict wording'
);

select pg_temp.become('66666666-6666-6666-6666-666666666666');
select is(
  (select count(*)::int from public.notifications),
  0,
  'not-eligible artist received no notification'
);

select pg_temp.become('11111111-1111-1111-1111-111111111111');
select is(
  (select count(*)::int from public.notifications),
  0,
  'venue gets no notification for its own sends'
);

-- ---------------------------------------------------------------------------
-- 30–33. Artist visibility of invitations
-- ---------------------------------------------------------------------------
select pg_temp.become('55555555-5555-5555-5555-555555555555');
select is(
  (select count(*)::int from public.event_invitations),
  1,
  'artist Y sees only their own invitation'
);
select is(
  (select count(*)::int from public.artist_invitation_inbox),
  1,
  'artist Y inbox has exactly one row'
);
select ok(
  not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'artist_invitation_inbox'
      and column_name in ('contact_phone', 'contact_email', 'contact_name')
  ),
  'invitation inbox exposes no venue contact info'
);

select throws_ok(
  $$select public.respond_to_invitation(
     (select id from public.event_invitations
      where artist_profile_id = 'a1a1a1a1-0000-0000-0000-000000000001' limit 1),
     'decline')$$,
  'P0001', 'Invitation not found',
  'artist Y cannot respond to artist X''s invitation'
);

-- ---------------------------------------------------------------------------
-- 34–39. Responding
-- ---------------------------------------------------------------------------
select pg_temp.become('44444444-4444-4444-4444-444444444444');
select throws_ok(
  $$select public.respond_to_invitation(
     (select id from public.event_invitations limit 1), 'accept', false)$$,
  'P0001', 'CONFLICT_CONFIRM_REQUIRED',
  'accepting despite a conflict requires explicit confirmation'
);
select is(
  public.respond_to_invitation(
    (select id from public.event_invitations limit 1), 'accept', true),
  'accepted',
  'artist can accept despite a conflict after confirming'
);
select is(
  (select count(*)::int from public.artist_blocked_dates),
  1,
  'accepting does not remove the artist''s blocked date'
);
select throws_ok(
  $$select public.respond_to_invitation(
     (select id from public.event_invitations limit 1), 'decline')$$,
  'P0001', 'This invitation has already been accepted',
  'duplicate / invalid response is rejected'
);

select pg_temp.become('11111111-1111-1111-1111-111111111111');
select is(
  (select count(*)::int from public.notifications where type = 'invitation_accepted'),
  1,
  'venue notified when artist accepts'
);
select is(
  (select status from public.event_requests where id = 'e0000000-0000-0000-0000-000000000001'),
  'submitted',
  'accepting an invitation does not change event status (not a booking)'
);

-- ---------------------------------------------------------------------------
-- 40–41. State machine (enforced even for privileged sessions)
-- ---------------------------------------------------------------------------
select is(
  public.withdraw_invitation(
    (select id from public.event_invitations
     where artist_profile_id = 'a1a1a1a1-0000-0000-0000-000000000002')),
  'withdrawn',
  'venue can withdraw its own pending invitation'
);

reset role;
select throws_ok(
  $$update public.event_invitations set status = 'pending'
    where artist_profile_id = 'a1a1a1a1-0000-0000-0000-000000000002'$$,
  'P0001', 'Invalid invitation transition: withdrawn -> pending',
  'terminal invitation states cannot be reopened'
);

select * from finish();
rollback;
