-- ---------------------------------------------------------------------------
-- Venue profile enrichment (Milestone 3C)
-- Adds the fields venues use to sell themselves to artists: specialties,
-- established year, why they're famous, the musical culture they host,
-- typical artist budget, and a portfolio of past performances.
-- ---------------------------------------------------------------------------

alter table public.venue_profiles
  add column specialties        text[] not null default '{}',
  add column established_year   smallint
    check (established_year is null
           or established_year between 1900 and extract(year from now())::int + 1),
  add column why_famous         text
    check (why_famous is null or char_length(why_famous) <= 1000),
  add column music_culture      text
    check (music_culture is null or char_length(music_culture) <= 1000),
  add column budget_min         numeric(10, 2)
    check (budget_min is null or budget_min >= 0),
  add column budget_max         numeric(10, 2)
    check (budget_max is null or budget_max >= 0),
  add constraint venue_profiles_budget_range
    check (budget_max is null or budget_min is null or budget_max >= budget_min);

-- ---------------------------------------------------------------------------
-- venue_performances — portfolio of past gigs/events hosted at the venue.
-- Private like venue_profiles: owner + admin only.
-- ---------------------------------------------------------------------------
create table public.venue_performances (
  id            uuid primary key default gen_random_uuid(),
  venue_id      uuid not null references public.venue_profiles (id) on delete cascade,
  title         text not null check (char_length(title) between 2 and 140),
  event_name    text check (event_name is null or char_length(event_name) <= 140),
  year          smallint check (year is null or year between 1900 and extract(year from now())::int + 1),
  description   text check (description is null or char_length(description) <= 500),
  external_url  text check (external_url is null or external_url ~ '^https?://'),
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now()
);

create index venue_performances_venue_idx
  on public.venue_performances (venue_id, sort_order);

alter table public.venue_performances enable row level security;

create policy venue_performances_select_owner_or_admin
  on public.venue_performances for select
  using (public.owns_venue(venue_id) or public.is_admin());

create policy venue_performances_insert_owner
  on public.venue_performances for insert
  with check (public.owns_venue(venue_id) or public.is_admin());

create policy venue_performances_update_owner_or_admin
  on public.venue_performances for update
  using (public.owns_venue(venue_id) or public.is_admin())
  with check (public.owns_venue(venue_id) or public.is_admin());

create policy venue_performances_delete_owner_or_admin
  on public.venue_performances for delete
  using (public.owns_venue(venue_id) or public.is_admin());
