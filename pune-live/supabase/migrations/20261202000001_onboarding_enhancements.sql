-- Pune Live · Migration 0006: onboarding enhancements
-- performance_formats (multi), member profile links, geo coordinates,
-- artist_blocked_dates, and an updated submit_artist_onboarding RPC.

-- ---------------------------------------------------------------------------
-- artist_profiles: multi-format performance + base coordinates.
-- performance_format (single text) is kept for backward compatibility and is
-- kept in sync with the first entry of performance_formats by the RPC.
-- ---------------------------------------------------------------------------
alter table public.artist_profiles
  add column if not exists performance_formats text[] not null default '{}',
  add column if not exists base_latitude  numeric(9, 6)
    check (base_latitude  is null or base_latitude  between -90  and 90),
  add column if not exists base_longitude numeric(9, 6)
    check (base_longitude is null or base_longitude between -180 and 180);

-- Backfill: wrap the legacy single format into the array. Values outside the
-- new canonical set are preserved as-is (the check below allows the legacy
-- values too so nothing is lost).
alter table public.artist_profiles
  add constraint artist_profiles_formats_valid
  check (
    performance_formats <@ array[
      'acoustic', 'electric', 'unplugged', 'semi_acoustic',
      'full_band', 'solo', 'duo', 'trio', 'fusion', 'dj'
    ]::text[]
  );

update public.artist_profiles
set performance_formats = array[performance_format]
where performance_format is not null
  and performance_formats = '{}'
  and performance_format = any (array[
    'acoustic', 'electric', 'unplugged', 'semi_acoustic',
    'full_band', 'solo', 'duo', 'trio', 'fusion', 'dj'
  ]::text[]);

-- The legacy single-value column keeps a CHECK from migration 0002 that only
-- allows the old five values. Widen it so the RPC can mirror the first
-- selected format even when it is a new value (full_band, solo, …).
alter table public.artist_profiles
  drop constraint if exists artist_profiles_performance_format_check;

alter table public.artist_profiles
  add constraint artist_profiles_performance_format_check
  check (performance_format is null or performance_format = any (array[
    'acoustic', 'electric', 'unplugged', 'semi_acoustic',
    'full_band', 'solo', 'duo', 'trio', 'fusion', 'dj'
  ]::text[]));

-- Keep the legacy column roughly in sync for any old readers.
update public.artist_profiles
set performance_format = performance_formats[1]
where performance_formats <> '{}'
  and performance_format is distinct from performance_formats[1];

-- ---------------------------------------------------------------------------
-- artist_members: optional professional profile links.
-- ---------------------------------------------------------------------------
alter table public.artist_members
  add column if not exists instagram_url text,
  add column if not exists youtube_url  text,
  add column if not exists profile_url  text;

alter table public.artist_members
  add constraint artist_members_instagram_url_check
    check (instagram_url is null or instagram_url ~ '^https?://'),
  add constraint artist_members_youtube_url_check
    check (youtube_url is null or youtube_url ~ '^https?://'),
  add constraint artist_members_profile_url_check
    check (profile_url is null or profile_url ~ '^https?://');

-- ---------------------------------------------------------------------------
-- artist_blocked_dates: full-day unavailability, private to the artist.
-- Dates are stored as DATE (no timezone) — always interpreted as
-- Asia/Kolkata calendar dates. reason is private and never exposed publicly.
-- ---------------------------------------------------------------------------
create table public.artist_blocked_dates (
  id         uuid primary key default gen_random_uuid(),
  artist_id  uuid not null references public.artist_profiles (id) on delete cascade,
  start_date date not null,
  end_date   date not null,
  reason     text check (reason is null or char_length(reason) <= 200),
  created_at timestamptz not null default now(),

  constraint artist_blocked_dates_valid_range
    check (end_date >= start_date)
);

create index artist_blocked_dates_artist_start_idx
  on public.artist_blocked_dates (artist_id, start_date);
create index artist_blocked_dates_artist_end_idx
  on public.artist_blocked_dates (artist_id, end_date);

alter table public.artist_blocked_dates enable row level security;

-- Private data: only the owning artist and admins can read block records.
-- There is intentionally NO public/verified read policy — venue-facing
-- free/busy will be exposed later through a dedicated RPC/view that never
-- returns reasons.
create policy artist_blocked_dates_select_owner
  on public.artist_blocked_dates for select
  using (public.owns_artist(artist_id) or public.is_admin());

create policy artist_blocked_dates_insert_owner
  on public.artist_blocked_dates for insert
  with check (public.owns_artist(artist_id) or public.is_admin());

create policy artist_blocked_dates_update_owner
  on public.artist_blocked_dates for update
  using (public.owns_artist(artist_id) or public.is_admin())
  with check (public.owns_artist(artist_id) or public.is_admin());

create policy artist_blocked_dates_delete_owner
  on public.artist_blocked_dates for delete
  using (public.owns_artist(artist_id) or public.is_admin());

-- ---------------------------------------------------------------------------
-- submit_artist_onboarding: updated for performance_formats[], member links,
-- geo coordinates and optional blocked_dates. Everything else unchanged.
-- ---------------------------------------------------------------------------
create or replace function public.submit_artist_onboarding(p_data jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid          uuid := auth.uid();
  v_requested_id uuid := (p_data ->> 'artist_id')::uuid;
  v_artist_id    uuid;
  v_genre        record;
  v_member       record;
  v_item         record;
  v_block        record;
  v_artist       jsonb := p_data -> 'artist';
  v_profile      jsonb := p_data -> 'profile';
  v_formats      text[];
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if v_requested_id is null then
    raise exception 'artist_id is required';
  end if;

  -- Multi-format list; fall back to the legacy single value if the array is
  -- absent so older clients keep working.
  select coalesce(
    (select array_agg(value) from jsonb_array_elements_text(
       coalesce(v_artist -> 'performance_formats', '[]'::jsonb)) as value),
    case
      when v_artist ? 'performance_format' and v_artist ->> 'performance_format' is not null
        then array[v_artist ->> 'performance_format']
      else '{}'
    end
  ) into v_formats;

  -- Profile upsert (name/phone collected during onboarding).
  insert into public.profiles (id, full_name, phone)
  values (v_uid, v_profile ->> 'full_name', v_profile ->> 'phone')
  on conflict (id) do update
    set full_name = excluded.full_name,
        phone     = excluded.phone;

  insert into public.artist_profiles (
    id, owner_id, act_name, act_type, bio, base_location,
    base_latitude, base_longitude,
    travel_radius_km, minimum_fee, maximum_fee,
    performance_duration_minutes, performance_format, performance_formats,
    equipment_provided, equipment_required, verification_status
  ) values (
    v_requested_id,
    v_uid,
    v_artist ->> 'act_name',
    v_artist ->> 'act_type',
    v_artist ->> 'bio',
    v_artist ->> 'base_location',
    (v_artist ->> 'base_latitude')::numeric,
    (v_artist ->> 'base_longitude')::numeric,
    (v_artist ->> 'travel_radius_km')::integer,
    (v_artist ->> 'minimum_fee')::numeric,
    (v_artist ->> 'maximum_fee')::numeric,
    (v_artist ->> 'performance_duration_minutes')::integer,
    coalesce(v_formats[1], 'acoustic'),
    v_formats,
    coalesce(
      (select array_agg(value) from jsonb_array_elements_text(coalesce(v_artist -> 'equipment_provided', '[]'::jsonb)) as value),
      '{}'
    ),
    coalesce(
      (select array_agg(value) from jsonb_array_elements_text(coalesce(v_artist -> 'equipment_required', '[]'::jsonb)) as value),
      '{}'
    ),
    'pending'
  )
  on conflict (owner_id) do update
    set act_name                     = excluded.act_name,
        act_type                     = excluded.act_type,
        bio                          = excluded.bio,
        base_location                = excluded.base_location,
        base_latitude                = excluded.base_latitude,
        base_longitude               = excluded.base_longitude,
        travel_radius_km             = excluded.travel_radius_km,
        minimum_fee                  = excluded.minimum_fee,
        maximum_fee                  = excluded.maximum_fee,
        performance_duration_minutes = excluded.performance_duration_minutes,
        performance_format           = excluded.performance_format,
        performance_formats          = excluded.performance_formats,
        equipment_provided           = excluded.equipment_provided,
        equipment_required           = excluded.equipment_required,
        verification_status          = case
          when artist_profiles.verification_status = 'rejected' then 'pending'
          else artist_profiles.verification_status
        end;

  select id into v_artist_id
  from public.artist_profiles
  where owner_id = v_uid;

  -- Replace child collections (delete + reinsert keeps the RPC idempotent).
  delete from public.artist_genres     where artist_id = v_artist_id;
  delete from public.artist_members    where artist_id = v_artist_id;
  delete from public.artist_portfolio  where artist_id = v_artist_id;
  delete from public.artist_availability where artist_id = v_artist_id;
  delete from public.artist_blocked_dates where artist_id = v_artist_id;

  for v_genre in
    select g.id from public.genres g
    where g.name = any (
      select jsonb_array_elements_text(coalesce(p_data -> 'genre_names', '[]'::jsonb))
    )
  loop
    insert into public.artist_genres (artist_id, genre_id)
    values (v_artist_id, v_genre.id)
    on conflict do nothing;
  end loop;

  for v_member in
    select * from jsonb_to_recordset(coalesce(p_data -> 'members', '[]'::jsonb))
      as x(name text, role text, instagram_url text, youtube_url text, profile_url text, sort_order integer)
  loop
    insert into public.artist_members
      (artist_id, name, role, instagram_url, youtube_url, profile_url, sort_order)
    values
      (v_artist_id, v_member.name, v_member.role,
       v_member.instagram_url, v_member.youtube_url, v_member.profile_url,
       coalesce(v_member.sort_order, 0));
  end loop;

  for v_item in
    select * from jsonb_to_recordset(coalesce(p_data -> 'portfolio', '[]'::jsonb))
      as x(media_type text, storage_path text, external_url text, title text, sort_order integer)
  loop
    insert into public.artist_portfolio
      (artist_id, media_type, storage_path, external_url, title, sort_order)
    values
      (v_artist_id, v_item.media_type, v_item.storage_path, v_item.external_url,
       v_item.title, coalesce(v_item.sort_order, 0));
  end loop;

  for v_item in
    select * from jsonb_to_recordset(coalesce(p_data -> 'availability', '[]'::jsonb))
      as x(available_date date, start_time time, end_time time, status text, timezone text, note text)
  loop
    insert into public.artist_availability
      (artist_id, available_date, start_time, end_time, status, timezone, note)
    values
      (v_artist_id, v_item.available_date, v_item.start_time, v_item.end_time,
       coalesce(v_item.status, 'available'), coalesce(v_item.timezone, 'Asia/Kolkata'), v_item.note);
  end loop;

  -- Blocked dates submitted during onboarding (ranges already validated
  -- client-side; the table check enforces end_date >= start_date).
  for v_block in
    select * from jsonb_to_recordset(coalesce(p_data -> 'blocked_dates', '[]'::jsonb))
      as x(start_date date, end_date date, reason text)
  loop
    insert into public.artist_blocked_dates (artist_id, start_date, end_date, reason)
    values (v_artist_id, v_block.start_date, v_block.end_date, v_block.reason);
  end loop;

  return v_artist_id;
end;
$$;

revoke all on function public.submit_artist_onboarding(jsonb) from public;
grant execute on function public.submit_artist_onboarding(jsonb) to authenticated;
