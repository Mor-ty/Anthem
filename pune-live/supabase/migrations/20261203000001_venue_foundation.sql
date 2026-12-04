-- Pune Live · Migration 0007: venue foundation
-- venue_profiles, event_requests, role-aware signup provisioning, RLS.

-- ---------------------------------------------------------------------------
-- Signup provisioning: allow the client to request role 'venue' via user
-- metadata. 'admin' can NEVER be self-assigned — it stays SQL-only.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text := coalesce(new.raw_user_meta_data ->> 'role', 'artist');
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name'
    ),
    case when v_role in ('artist', 'venue') then v_role else 'artist' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- venue_profiles
-- Private by default: contact details are never publicly readable. A future
-- public discovery view/RPC can expose safe fields (business_name, locality,
-- venue_type) without leaking contact info.
-- ---------------------------------------------------------------------------
create table public.venue_profiles (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null unique references public.profiles (id) on delete cascade,
  business_name text not null check (char_length(business_name) between 2 and 120),
  venue_type    text not null check (venue_type in (
    'restaurant', 'cafe', 'bar_lounge', 'event_space',
    'event_planner', 'private_customer', 'other'
  )),
  contact_name  text not null check (char_length(contact_name) between 2 and 80),
  contact_phone text not null check (char_length(contact_phone) between 8 and 15),
  contact_email text check (contact_email is null or contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  address       text not null check (char_length(address) between 5 and 300),
  locality      text not null check (char_length(locality) between 2 and 80),
  latitude      numeric(9, 6)
    check (latitude  is null or latitude  between -90  and 90),
  longitude     numeric(9, 6)
    check (longitude is null or longitude between -180 and 180),
  website_url   text check (website_url is null or website_url ~ '^https?://'),
  description   text check (description is null or char_length(description) <= 1000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index venue_profiles_locality_idx on public.venue_profiles (locality);
create index venue_profiles_venue_type_idx on public.venue_profiles (venue_type);

create trigger venue_profiles_set_updated_at
  before update on public.venue_profiles
  for each row execute function public.set_updated_at();

-- Ownership cannot be transferred.
create or replace function public.venue_profiles_guard_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.owner_id is distinct from old.owner_id and not public.is_admin() then
    raise exception 'Venue profile ownership cannot be transferred';
  end if;
  return new;
end;
$$;

create trigger venue_profiles_guard_owner_trg
  before update on public.venue_profiles
  for each row execute function public.venue_profiles_guard_owner();

-- ---------------------------------------------------------------------------
-- Helpers (must be defined after venue_profiles exists — SQL functions are
-- validated at creation time)
-- ---------------------------------------------------------------------------
create or replace function public.owns_venue(p_venue_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.venue_profiles
    where id = p_venue_id and owner_id = auth.uid()
  );
$$;

create or replace function public.current_venue_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.venue_profiles where owner_id = auth.uid();
$$;

alter table public.venue_profiles enable row level security;

create policy venue_profiles_select_owner_or_admin
  on public.venue_profiles for select
  using (owner_id = auth.uid() or public.is_admin());

create policy venue_profiles_insert_owner
  on public.venue_profiles for insert
  with check (owner_id = auth.uid());

create policy venue_profiles_update_owner_or_admin
  on public.venue_profiles for update
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

create policy venue_profiles_delete_owner_or_admin
  on public.venue_profiles for delete
  using (owner_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- event_requests
-- A venue's booking brief. 'submitted' means "sent for matching" — it is NOT
-- a booking. Status machine: draft → submitted → matching → reviewing →
-- closed, with cancelled reachable from any non-terminal state.
-- ---------------------------------------------------------------------------
create table public.event_requests (
  id                          uuid primary key default gen_random_uuid(),
  venue_id                    uuid not null references public.venue_profiles (id) on delete cascade,
  title                       text not null check (char_length(title) between 3 and 140),
  event_type                  text not null check (event_type in (
    'live_music', 'private_party', 'corporate', 'festival',
    'wedding', 'other'
  )),
  event_date                  date not null,
  start_time                  time not null,
  end_time                    time not null,
  address                     text not null check (char_length(address) between 5 and 300),
  locality                    text not null check (char_length(locality) between 2 and 80),
  latitude                    numeric(9, 6)
    check (latitude  is null or latitude  between -90  and 90),
  longitude                   numeric(9, 6)
    check (longitude is null or longitude between -180 and 180),
  preferred_genres            text[] not null default '{}',
  preferred_formats           text[] not null default '{}',
  budget_min                  numeric(10, 2) check (budget_min is null or budget_min >= 0),
  budget_max                  numeric(10, 2) check (budget_max is null or budget_max >= 0),
  performance_duration_minutes integer check (
    performance_duration_minutes is null
    or performance_duration_minutes between 15 and 480
  ),
  sound_setup                 text check (sound_setup is null or char_length(sound_setup) <= 500),
  additional_requirements     text check (
    additional_requirements is null or char_length(additional_requirements) <= 2000
  ),
  status                      text not null default 'draft' check (status in (
    'draft', 'submitted', 'matching', 'reviewing', 'closed', 'cancelled'
  )),
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now(),

  constraint event_requests_time_order check (end_time > start_time),
  constraint event_requests_budget_order check (
    budget_min is null or budget_max is null or budget_min <= budget_max
  ),
  constraint event_requests_formats_valid check (
    preferred_formats <@ array[
      'acoustic', 'electric', 'unplugged', 'semi_acoustic',
      'full_band', 'solo', 'duo', 'trio', 'fusion', 'dj'
    ]::text[]
  )
);

create index event_requests_venue_idx on public.event_requests (venue_id, created_at desc);
create index event_requests_status_idx on public.event_requests (status);
create index event_requests_date_idx   on public.event_requests (event_date);

create trigger event_requests_set_updated_at
  before update on public.event_requests
  for each row execute function public.set_updated_at();

-- venue_id is immutable; closed/cancelled requests are frozen for owners
-- (admins may still update for support purposes).
create or replace function public.event_requests_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.venue_id is distinct from old.venue_id then
    raise exception 'Event request venue cannot be changed';
  end if;
  if not public.is_admin()
     and old.status in ('closed', 'cancelled')
     and new.status is distinct from old.status then
    raise exception 'Closed or cancelled requests cannot change status';
  end if;
  if not public.is_admin()
     and old.status in ('closed', 'cancelled') then
    raise exception 'Closed or cancelled requests cannot be edited';
  end if;
  return new;
end;
$$;

create trigger event_requests_guard_trg
  before update on public.event_requests
  for each row execute function public.event_requests_guard();

alter table public.event_requests enable row level security;

-- Private data: only the owning venue and admins can read event requests.
-- There is intentionally NO public read policy — artist-facing discovery
-- will go through a dedicated RPC/view in a later milestone.
create policy event_requests_select_owner_or_admin
  on public.event_requests for select
  using (public.owns_venue(venue_id) or public.is_admin());

create policy event_requests_insert_owner
  on public.event_requests for insert
  with check (public.owns_venue(venue_id) or public.is_admin());

create policy event_requests_update_owner_or_admin
  on public.event_requests for update
  using (public.owns_venue(venue_id) or public.is_admin())
  with check (public.owns_venue(venue_id) or public.is_admin());

create policy event_requests_delete_owner_or_admin
  on public.event_requests for delete
  using (public.owns_venue(venue_id) or public.is_admin());
