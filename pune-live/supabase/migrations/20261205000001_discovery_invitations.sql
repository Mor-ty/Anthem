-- Pune Live · Migration 0009: two-sided discovery, invitations, notifications
-- (Milestones 3C–3F)
--
-- Additive only. Nothing existing is dropped or altered except adding new
-- objects. Design decisions:
--
--   * event_requests and venue_profiles stay private under their existing
--     RLS. Artists discover events through the `discoverable_events` view,
--     which exposes only artist-safe columns (no venue contact details, no
--     street address) and only for statuses submitted/matching/reviewing with
--     a date on or after today in Asia/Kolkata.
--   * Venues discover artists through `discoverable_artists` (verified only,
--     public columns + aggregated genre names).
--   * Blocked-date reasons are never exposed. Venues only learn a boolean
--     "marked unavailable" per artist, and only for one of their OWN eligible
--     events (no arbitrary calendar probing).
--   * event_invitations and notifications have NO client insert/update
--     policies. All writes go through SECURITY DEFINER functions that derive
--     identity from auth.uid() and re-check ownership, eligibility and state.
--   * Accepting an invitation is NOT a booking. Event status is not changed.
--   * Blocked dates are never removed automatically.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- "Today" in Pune. All event dates are Asia/Kolkata calendar dates.
create or replace function public.pune_today()
returns date
language sql
stable
as $$
  select (now() at time zone 'Asia/Kolkata')::date;
$$;

create or replace function public.current_artist_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.artist_profiles where owner_id = auth.uid();
$$;

-- Authoritative conflict check for one artist against one event slot.
-- Returns NULL when there is no conflict, otherwise non-sensitive details
-- (never the artist's private reason/note).
create or replace function public.artist_conflict_details(
  p_artist_id  uuid,
  p_event_date date,
  p_start_time time,
  p_end_time   time
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select case
    when exists (
      select 1 from public.artist_blocked_dates b
      where b.artist_id = p_artist_id
        and p_event_date between b.start_date and b.end_date
    ) then jsonb_build_object(
      'kind', 'blocked_date',
      'event_date', p_event_date,
      'timezone', 'Asia/Kolkata'
    )
    when exists (
      select 1 from public.artist_availability a
      where a.artist_id = p_artist_id
        and a.available_date = p_event_date
        and a.status = 'unavailable'
        and a.start_time < p_end_time
        and a.end_time   > p_start_time
    ) then jsonb_build_object(
      'kind', 'unavailable_time_slot',
      'event_date', p_event_date,
      'timezone', 'Asia/Kolkata'
    )
    else null
  end;
$$;

-- Internal helper: not callable by clients.
revoke all on function public.artist_conflict_details(uuid, date, time, time) from public;
revoke all on function public.artist_conflict_details(uuid, date, time, time) from anon, authenticated;

-- ---------------------------------------------------------------------------
-- discoverable_events: artist-facing event feed (read-only view).
-- Runs with the view owner's rights so it can read private tables, and
-- filters rows itself. security_barrier stops caller-supplied predicates from
-- being evaluated before the view's own WHERE clause.
-- ---------------------------------------------------------------------------
create or replace view public.discoverable_events
with (security_barrier = true)
as
select
  e.id,
  e.title,
  e.event_type,
  e.event_date,
  e.start_time,
  e.end_time,
  e.locality,
  e.preferred_genres,
  e.preferred_formats,
  e.budget_min,
  e.budget_max,
  e.performance_duration_minutes,
  e.sound_setup,
  e.additional_requirements,
  e.status,
  e.created_at,
  v.business_name as venue_name,
  v.venue_type,
  v.locality      as venue_locality
from public.event_requests e
join public.venue_profiles v on v.id = e.venue_id
where e.status in ('submitted', 'matching', 'reviewing')
  and e.event_date >= public.pune_today()
  and public.current_role() in ('artist', 'admin');

revoke all on public.discoverable_events from public, anon;
grant select on public.discoverable_events to authenticated;

-- ---------------------------------------------------------------------------
-- discoverable_artists: venue-facing directory of verified artists.
-- ---------------------------------------------------------------------------
create or replace view public.discoverable_artists
with (security_barrier = true)
as
select
  a.id,
  a.act_name,
  a.act_type,
  a.bio,
  a.base_location,
  a.base_latitude,
  a.base_longitude,
  a.travel_radius_km,
  a.minimum_fee,
  a.maximum_fee,
  a.performance_duration_minutes,
  a.performance_formats,
  a.equipment_provided,
  a.verified_at,
  coalesce(
    (select array_agg(g.name order by g.name)
     from public.artist_genres ag
     join public.genres g on g.id = ag.genre_id
     where ag.artist_id = a.id),
    '{}'
  ) as genres,
  (select p.storage_path from public.artist_portfolio p
   where p.artist_id = a.id and p.media_type = 'image' and p.storage_path is not null
   order by p.sort_order, p.created_at limit 1) as cover_storage_path,
  (select count(*)::int from public.artist_portfolio p where p.artist_id = a.id) as portfolio_count
from public.artist_profiles a
where a.verification_status = 'verified'
  and public.current_role() in ('venue', 'admin');

revoke all on public.discoverable_artists from public, anon;
grant select on public.discoverable_artists to authenticated;

-- ---------------------------------------------------------------------------
-- event_artist_conflicts: venue asks "which of these artists marked the
-- date of MY event unavailable?". Boolean + non-sensitive kind only.
-- ---------------------------------------------------------------------------
create or replace function public.event_artist_conflicts(
  p_event_id   uuid,
  p_artist_ids uuid[]
)
returns table (artist_id uuid, has_conflict boolean, conflict_details jsonb)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_event public.event_requests%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_event from public.event_requests where id = p_event_id;
  if not found or not (public.owns_venue(v_event.venue_id) or public.is_admin()) then
    raise exception 'Event not found';
  end if;

  if coalesce(array_length(p_artist_ids, 1), 0) > 100 then
    raise exception 'Too many artists in one request';
  end if;

  return query
  select
    a.id,
    d.details is not null,
    d.details
  from public.artist_profiles a
  cross join lateral (
    select public.artist_conflict_details(
      a.id, v_event.event_date, v_event.start_time, v_event.end_time
    ) as details
  ) d
  where a.id = any (p_artist_ids)
    and a.verification_status = 'verified';
end;
$$;

revoke all on function public.event_artist_conflicts(uuid, uuid[]) from public, anon;
grant execute on function public.event_artist_conflicts(uuid, uuid[]) to authenticated;

-- ---------------------------------------------------------------------------
-- event_invitations
-- ---------------------------------------------------------------------------
create table public.event_invitations (
  id                    uuid primary key default gen_random_uuid(),
  event_request_id      uuid not null references public.event_requests (id) on delete cascade,
  venue_id              uuid not null references public.venue_profiles (id) on delete cascade,
  artist_profile_id     uuid not null references public.artist_profiles (id) on delete cascade,
  status                text not null default 'pending' check (status in (
    'pending', 'accepted', 'declined', 'withdrawn', 'expired'
  )),
  availability_conflict boolean not null default false,
  conflict_details      jsonb,
  message               text check (message is null or char_length(message) <= 1000),
  invited_by            uuid references public.profiles (id) on delete set null,
  invited_at            timestamptz not null default now(),
  responded_at          timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- One ACTIVE invitation per event + artist. A declined/withdrawn/expired
-- invitation does not block a fresh invite later.
create unique index event_invitations_one_active_idx
  on public.event_invitations (event_request_id, artist_profile_id)
  where status in ('pending', 'accepted');

create index event_invitations_artist_idx
  on public.event_invitations (artist_profile_id, invited_at desc);
create index event_invitations_venue_idx
  on public.event_invitations (venue_id, invited_at desc);
create index event_invitations_event_idx
  on public.event_invitations (event_request_id);

create trigger event_invitations_set_updated_at
  before update on public.event_invitations
  for each row execute function public.set_updated_at();

-- Valid transitions (enforced for everyone, admins included):
--   pending  → accepted | declined | withdrawn | expired
--   accepted → withdrawn
--   declined / withdrawn / expired are terminal.
create or replace function public.invitation_transition_allowed(p_from text, p_to text)
returns boolean
language sql
immutable
as $$
  select case
    when p_from = p_to then true
    when p_from = 'pending'  then p_to in ('accepted', 'declined', 'withdrawn', 'expired')
    when p_from = 'accepted' then p_to = 'withdrawn'
    else false
  end;
$$;

create or replace function public.event_invitations_guard()
returns trigger
language plpgsql
as $$
begin
  if new.event_request_id   is distinct from old.event_request_id
     or new.venue_id          is distinct from old.venue_id
     or new.artist_profile_id is distinct from old.artist_profile_id
     or new.availability_conflict is distinct from old.availability_conflict
     or new.conflict_details  is distinct from old.conflict_details
     or new.message           is distinct from old.message
     or new.invited_by        is distinct from old.invited_by
     or new.invited_at        is distinct from old.invited_at then
    raise exception 'Invitation details cannot be changed';
  end if;

  if not public.invitation_transition_allowed(old.status, new.status) then
    raise exception 'Invalid invitation transition: % -> %', old.status, new.status;
  end if;
  return new;
end;
$$;

create trigger event_invitations_guard_trg
  before update on public.event_invitations
  for each row execute function public.event_invitations_guard();

alter table public.event_invitations enable row level security;

-- Read: the invited artist, the inviting venue, admins. No write policies —
-- writes only happen inside the SECURITY DEFINER functions below.
create policy event_invitations_select_party
  on public.event_invitations for select
  using (
    public.owns_artist(artist_profile_id)
    or public.owns_venue(venue_id)
    or public.is_admin()
  );

-- ---------------------------------------------------------------------------
-- notifications (in-app). Recipients can read, mark read and delete their
-- own. Rows are created only by SECURITY DEFINER functions.
-- ---------------------------------------------------------------------------
create table public.notifications (
  id               uuid primary key default gen_random_uuid(),
  recipient_id     uuid not null references public.profiles (id) on delete cascade,
  type             text not null check (type in (
    'invitation_received', 'invitation_accepted',
    'invitation_declined', 'invitation_withdrawn'
  )),
  title            text not null check (char_length(title) <= 200),
  message          text not null check (char_length(message) <= 1000),
  event_request_id uuid references public.event_requests (id) on delete set null,
  invitation_id    uuid references public.event_invitations (id) on delete set null,
  read_at          timestamptz,
  created_at       timestamptz not null default now()
);

create index notifications_recipient_idx
  on public.notifications (recipient_id, created_at desc);
create index notifications_unread_idx
  on public.notifications (recipient_id) where read_at is null;

create or replace function public.notifications_guard()
returns trigger
language plpgsql
as $$
begin
  if new.recipient_id     is distinct from old.recipient_id
     or new.type             is distinct from old.type
     or new.title            is distinct from old.title
     or new.message          is distinct from old.message
     or new.event_request_id is distinct from old.event_request_id
     or new.invitation_id    is distinct from old.invitation_id
     or new.created_at       is distinct from old.created_at then
    raise exception 'Only read status can be changed on a notification';
  end if;
  return new;
end;
$$;

create trigger notifications_guard_trg
  before update on public.notifications
  for each row execute function public.notifications_guard();

alter table public.notifications enable row level security;

create policy notifications_select_own
  on public.notifications for select
  using (recipient_id = auth.uid() or public.is_admin());

create policy notifications_update_own
  on public.notifications for update
  using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());

create policy notifications_delete_own
  on public.notifications for delete
  using (recipient_id = auth.uid());

-- ---------------------------------------------------------------------------
-- artist_invitation_inbox: what an artist sees about their invitations.
-- Reveals the event address (they were invited) but never venue contact
-- phone/email.
-- ---------------------------------------------------------------------------
create or replace view public.artist_invitation_inbox
with (security_barrier = true)
as
select
  i.id,
  i.status,
  i.availability_conflict,
  i.message,
  i.invited_at,
  i.responded_at,
  i.event_request_id,
  e.title            as event_title,
  e.event_type,
  e.event_date,
  e.start_time,
  e.end_time,
  e.address          as event_address,
  e.locality         as event_locality,
  e.budget_min,
  e.budget_max,
  e.preferred_formats,
  e.preferred_genres,
  e.performance_duration_minutes,
  e.sound_setup,
  e.status           as event_status,
  v.business_name    as venue_name,
  v.venue_type,
  (i.status = 'pending' and e.event_date < public.pune_today()) as is_past
from public.event_invitations i
join public.event_requests e on e.id = i.event_request_id
join public.venue_profiles v on v.id = i.venue_id
where i.artist_profile_id = public.current_artist_id();

revoke all on public.artist_invitation_inbox from public, anon;
grant select on public.artist_invitation_inbox to authenticated;

-- ---------------------------------------------------------------------------
-- send_event_invitations
-- p_artists: jsonb array of {"artist_id": uuid, "message": text|null}
-- p_acknowledge_conflicts: venue confirmed it saw "marked unavailable"
--   warnings. Conflicts never block a send once acknowledged.
-- Returns one result per artist: sent | already_invited | not_eligible.
-- One artist's outcome never affects another's.
-- ---------------------------------------------------------------------------
create or replace function public.send_event_invitations(
  p_event_id              uuid,
  p_artists               jsonb,
  p_acknowledge_conflicts boolean default false
)
returns table (artist_id uuid, invitation_id uuid, outcome text, availability_conflict boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_event    public.event_requests%rowtype;
  v_venue    public.venue_profiles%rowtype;
  v_row      record;
  v_artist   public.artist_profiles%rowtype;
  v_details  jsonb;
  v_inv_id   uuid;
  v_date_txt text;
  v_msg      text;
  v_any_conflict boolean := false;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if public.current_role() is distinct from 'venue' then
    raise exception 'Only venues can send invitations';
  end if;

  select * into v_event from public.event_requests where id = p_event_id for update;
  if not found or not public.owns_venue(v_event.venue_id) then
    raise exception 'Event not found';
  end if;

  if v_event.status not in ('submitted', 'matching', 'reviewing') then
    raise exception 'Invitations can only be sent for published events';
  end if;

  if v_event.event_date < public.pune_today() then
    raise exception 'This event date has already passed';
  end if;

  if jsonb_typeof(p_artists) is distinct from 'array'
     or jsonb_array_length(p_artists) = 0 then
    raise exception 'Select at least one artist';
  end if;

  if jsonb_array_length(p_artists) > 25 then
    raise exception 'You can invite up to 25 artists at a time';
  end if;

  select * into v_venue from public.venue_profiles where id = v_event.venue_id;
  v_date_txt := to_char(v_event.event_date, 'FMDy, FMDD FMMon YYYY');

  -- Pre-pass: authoritative conflict check. Refuse the whole batch only if
  -- the venue has not acknowledged conflicts (so the UI must show them).
  for v_row in
    select (x ->> 'artist_id')::uuid as aid
    from jsonb_array_elements(p_artists) x
  loop
    if public.artist_conflict_details(
         v_row.aid, v_event.event_date, v_event.start_time, v_event.end_time
       ) is not null then
      v_any_conflict := true;
    end if;
  end loop;

  if v_any_conflict and not coalesce(p_acknowledge_conflicts, false) then
    raise exception 'CONFLICT_ACK_REQUIRED'
      using hint = 'One or more artists marked this date unavailable. Acknowledge to continue.';
  end if;

  for v_row in
    select distinct on ((x ->> 'artist_id')::uuid)
      (x ->> 'artist_id')::uuid as aid,
      nullif(btrim(x ->> 'message'), '') as msg
    from jsonb_array_elements(p_artists) x
  loop
    artist_id := v_row.aid;
    invitation_id := null;
    availability_conflict := false;

    select * into v_artist from public.artist_profiles
    where id = v_row.aid and verification_status = 'verified';

    if not found then
      outcome := 'not_eligible';
      return next;
      continue;
    end if;

    if v_row.msg is not null and char_length(v_row.msg) > 1000 then
      outcome := 'not_eligible';
      return next;
      continue;
    end if;

    if exists (
      select 1 from public.event_invitations i
      where i.event_request_id = v_event.id
        and i.artist_profile_id = v_artist.id
        and i.status in ('pending', 'accepted')
    ) then
      outcome := 'already_invited';
      return next;
      continue;
    end if;

    v_details := public.artist_conflict_details(
      v_artist.id, v_event.event_date, v_event.start_time, v_event.end_time
    );

    insert into public.event_invitations (
      event_request_id, venue_id, artist_profile_id, status,
      availability_conflict, conflict_details, message, invited_by
    ) values (
      v_event.id, v_event.venue_id, v_artist.id, 'pending',
      v_details is not null, v_details, v_row.msg, v_uid
    )
    on conflict do nothing
    returning id into v_inv_id;

    if v_inv_id is null then
      outcome := 'already_invited';
      return next;
      continue;
    end if;

    v_msg := format(
      'You''ve received an invitation from %s for %s on %s.',
      v_venue.business_name, v_event.title, v_date_txt
    );
    if v_details is not null then
      v_msg := v_msg || ' You previously marked this date as unavailable. '
        || 'The venue has still sent you an invitation in case your plans have changed.';
    end if;

    insert into public.notifications
      (recipient_id, type, title, message, event_request_id, invitation_id)
    values
      (v_artist.owner_id, 'invitation_received',
       format('New invitation from %s', v_venue.business_name),
       v_msg, v_event.id, v_inv_id);

    invitation_id := v_inv_id;
    availability_conflict := v_details is not null;
    outcome := 'sent';
    return next;
  end loop;
end;
$$;

revoke all on function public.send_event_invitations(uuid, jsonb, boolean) from public, anon;
grant execute on function public.send_event_invitations(uuid, jsonb, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- respond_to_invitation: artist accepts or declines their own invitation.
-- Accepting with a calendar conflict requires p_confirm_conflict = true.
-- Accepting is NOT a booking and does NOT touch blocked dates.
-- ---------------------------------------------------------------------------
create or replace function public.respond_to_invitation(
  p_invitation_id    uuid,
  p_response         text,
  p_confirm_conflict boolean default false
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv      public.event_invitations%rowtype;
  v_event    public.event_requests%rowtype;
  v_artist   public.artist_profiles%rowtype;
  v_venue    public.venue_profiles%rowtype;
  v_conflict boolean;
  v_new      text;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if p_response not in ('accept', 'decline') then
    raise exception 'Invalid response';
  end if;

  select * into v_inv from public.event_invitations
  where id = p_invitation_id for update;

  if not found or not public.owns_artist(v_inv.artist_profile_id) then
    raise exception 'Invitation not found';
  end if;

  if v_inv.status <> 'pending' then
    raise exception 'This invitation has already been %', v_inv.status;
  end if;

  select * into v_event  from public.event_requests  where id = v_inv.event_request_id;
  select * into v_artist from public.artist_profiles where id = v_inv.artist_profile_id;
  select * into v_venue  from public.venue_profiles  where id = v_inv.venue_id;

  if v_event.status in ('cancelled', 'closed') then
    raise exception 'This event is no longer open';
  end if;

  if v_event.event_date < public.pune_today() then
    raise exception 'This invitation has expired';
  end if;

  v_new := case p_response when 'accept' then 'accepted' else 'declined' end;

  if v_new = 'accepted' then
    -- Stored flag OR a live re-check (the artist may have blocked the date
    -- after being invited).
    v_conflict := v_inv.availability_conflict
      or public.artist_conflict_details(
           v_artist.id, v_event.event_date, v_event.start_time, v_event.end_time
         ) is not null;
    if v_conflict and not coalesce(p_confirm_conflict, false) then
      raise exception 'CONFLICT_CONFIRM_REQUIRED'
        using hint = 'You previously marked this date as unavailable.';
    end if;
  end if;

  update public.event_invitations
  set status = v_new, responded_at = now()
  where id = v_inv.id;

  insert into public.notifications
    (recipient_id, type, title, message, event_request_id, invitation_id)
  values (
    v_venue.owner_id,
    case v_new when 'accepted' then 'invitation_accepted' else 'invitation_declined' end,
    format('%s %s your invitation', v_artist.act_name, v_new),
    format('%s %s your invitation for %s on %s.%s',
      v_artist.act_name, v_new, v_event.title,
      to_char(v_event.event_date, 'FMDy, FMDD FMMon YYYY'),
      case when v_new = 'accepted'
        then ' This is not yet a confirmed booking — follow up to finalise the details.'
        else '' end),
    v_event.id, v_inv.id
  );

  return v_new;
end;
$$;

revoke all on function public.respond_to_invitation(uuid, text, boolean) from public, anon;
grant execute on function public.respond_to_invitation(uuid, text, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- withdraw_invitation: venue withdraws a pending or accepted invitation.
-- ---------------------------------------------------------------------------
create or replace function public.withdraw_invitation(p_invitation_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv    public.event_invitations%rowtype;
  v_event  public.event_requests%rowtype;
  v_venue  public.venue_profiles%rowtype;
  v_owner  uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_inv from public.event_invitations
  where id = p_invitation_id for update;

  if not found or not public.owns_venue(v_inv.venue_id) then
    raise exception 'Invitation not found';
  end if;

  if v_inv.status not in ('pending', 'accepted') then
    raise exception 'This invitation has already been %', v_inv.status;
  end if;

  update public.event_invitations set status = 'withdrawn' where id = v_inv.id;

  select * into v_event from public.event_requests where id = v_inv.event_request_id;
  select * into v_venue from public.venue_profiles where id = v_inv.venue_id;
  select owner_id into v_owner from public.artist_profiles where id = v_inv.artist_profile_id;

  insert into public.notifications
    (recipient_id, type, title, message, event_request_id, invitation_id)
  values (
    v_owner, 'invitation_withdrawn',
    format('%s withdrew an invitation', v_venue.business_name),
    format('%s withdrew their invitation for %s on %s.',
      v_venue.business_name, v_event.title,
      to_char(v_event.event_date, 'FMDy, FMDD FMMon YYYY')),
    v_event.id, v_inv.id
  );

  return 'withdrawn';
end;
$$;

revoke all on function public.withdraw_invitation(uuid) from public, anon;
grant execute on function public.withdraw_invitation(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- expire_past_invitations: housekeeping. Marks pending invitations for past
-- events as expired. Intended for a scheduled job (pg_cron / n8n) using a
-- privileged connection; also callable by admins.
-- ---------------------------------------------------------------------------
create or replace function public.expire_past_invitations()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Only admins can expire invitations';
  end if;

  update public.event_invitations i
  set status = 'expired'
  from public.event_requests e
  where e.id = i.event_request_id
    and i.status = 'pending'
    and e.event_date < public.pune_today();

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.expire_past_invitations() from public, anon;
grant execute on function public.expire_past_invitations() to authenticated;
