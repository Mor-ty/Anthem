-- pgTAP tests for admin review workflow (migration 0005).
-- Run: supabase test db
--
-- Fixtures run as the migration role with no JWT claims, so auth.uid() is
-- null and the privileged-column guards bypass (intended for out-of-band
-- provisioning). handle_new_user creates profiles normally.

begin;

create extension if not exists pgtap with schema extensions;

select plan(20);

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
-- 1-3. Non-admin cannot use admin paths
-- ---------------------------------------------------------------------------
select pg_temp.become('11111111-1111-1111-1111-111111111111');
select throws_ok(
  $$select public.admin_review_artist('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'approve')$$,
  'P0001',
  'Only admins can review artists',
  'non-admin cannot call admin_review_artist'
);

select throws_ok(
  $$update public.artist_profiles set verification_status = 'verified' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'P0001',
  'Only admins can change verification status',
  'artist cannot self-approve'
);

select throws_ok(
  $$update public.artist_profiles set verified_at = now() where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'P0001',
  'Only admins can change verification metadata',
  'artist cannot set verified_at'
);

-- 4. Artist CAN resubmit (transition to pending is allowed)
select lives_ok(
  $$update public.artist_profiles set verification_status = 'pending' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  'artist can resubmit to pending'
);

-- 5-7. Admin approves → verified + metadata + audit row
select pg_temp.become('33333333-3333-3333-3333-333333333333');
select lives_ok(
  $$select public.admin_review_artist('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'approve')$$,
  'admin can approve'
);
select is(
  (select verification_status from public.artist_profiles where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'verified',
  'status is verified after approve'
);
select isnt(
  (select verified_at from public.artist_profiles where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  null,
  'verified_at is set'
);
select is(
  (select count(*)::int from public.admin_audit_logs where artist_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and action = 'approve'),
  1,
  'audit log row written'
);

-- 8-9. Reject requires a reason, then stores it
select throws_ok(
  $$select public.admin_review_artist('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'reject')$$,
  'P0001',
  'A rejection reason is required',
  'reject without reason fails'
);
select lives_ok(
  $$select public.admin_review_artist('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'reject', 'Incomplete portfolio')$$,
  'admin can reject with reason'
);

-- 10-11. Owner sees rejection reason; resubmission clears it
select pg_temp.become('22222222-2222-2222-2222-222222222222');
select is(
  (select rejection_reason from public.artist_profiles where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  'Incomplete portfolio',
  'owner can read own rejection reason'
);
select lives_ok(
  $$update public.artist_profiles set verification_status = 'pending' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$,
  'rejected artist can resubmit'
);
select is(
  (select rejection_reason from public.artist_profiles where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  null,
  'resubmission clears rejection reason'
);

-- 12-14. Suspend rules
select pg_temp.become('33333333-3333-3333-3333-333333333333');
select throws_ok(
  $$select public.admin_review_artist('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'suspend')$$,
  'P0001',
  'Only verified artists can be suspended',
  'cannot suspend non-verified artist'
);
select lives_ok(
  $$select public.admin_review_artist('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'suspend')$$,
  'admin can suspend verified artist'
);
select is(
  (select verification_status from public.artist_profiles where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'suspended',
  'status is suspended'
);

-- 15. Suspended artist is not publicly visible
select pg_temp.become(null);
select is(
  (select count(*)::int from public.artist_profiles where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0,
  'suspended artist hidden from public'
);

-- 16-18. Audit logs are admin-only
select is(
  (select count(*)::int from public.admin_audit_logs),
  0,
  'anon cannot read audit logs'
);
select pg_temp.become('11111111-1111-1111-1111-111111111111');
select is(
  (select count(*)::int from public.admin_audit_logs),
  0,
  'artist cannot read audit logs'
);
select pg_temp.become('33333333-3333-3333-3333-333333333333');
select ok(
  (select count(*) from public.admin_audit_logs) >= 3,
  'admin can read audit logs'
);

select * from finish();
rollback;
