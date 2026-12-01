-- Pune Live · Migration 0002: artist domain schema
-- genres, artist_profiles, artist_genres, artist_members,
-- artist_portfolio, artist_availability

-- ---------------------------------------------------------------------------
-- genres: normalized lookup table
-- ---------------------------------------------------------------------------
create table public.genres (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  created_at timestamptz not null default now()
);

insert into public.genres (name) values
  ('Indie'), ('Rock'), ('Pop'), ('Classical'), ('Jazz'),
  ('Sufi'), ('Folk'), ('EDM'), ('Acoustic'), ('Hip-Hop'),
  ('Blues'), ('Metal'), ('Reggae'), ('Bollywood'), ('Ghazal'),
  ('Devotional'), ('Fusion'), ('Lo-fi');

-- ---------------------------------------------------------------------------
-- artist_profiles: one managed act per owner account (owner_id is unique).
-- The unique constraint keeps the schema honest today while leaving room for
-- a future artist_acts / team model.
-- ---------------------------------------------------------------------------
create table public.artist_profiles (
  id                            uuid primary key default gen_random_uuid(),
  owner_id                      uuid not null unique
                                references public.profiles (id) on delete cascade,
  act_name                      text not null,
  act_type                      text not null
                                check (act_type in ('solo', 'duo', 'band')),
  bio                           text,
  base_location                 text,
  travel_radius_km              integer check (travel_radius_km >= 0),
  minimum_fee                   numeric(10, 2) check (minimum_fee >= 0),
  maximum_fee                   numeric(10, 2),
  performance_duration_minutes  integer check (performance_duration_minutes > 0),
  performance_format            text
                                check (performance_format in
                                  ('acoustic', 'electric', 'unplugged', 'fusion', 'dj')),
  equipment_provided            text[] not null default '{}',
  equipment_required            text[] not null default '{}',
  verification_status           text not null default 'pending'
                                check (verification_status in ('pending', 'verified', 'rejected')),
  created_at                    timestamptz not null default now(),
  updated_at                    timestamptz not null default now(),

  constraint artist_profiles_fee_range
    check (maximum_fee is null or minimum_fee is null or maximum_fee >= minimum_fee)
);

create trigger artist_profiles_set_updated_at
  before update on public.artist_profiles
  for each row execute function public.set_updated_at();

create index artist_profiles_owner_idx on public.artist_profiles (owner_id);
create index artist_profiles_status_idx on public.artist_profiles (verification_status);

-- ---------------------------------------------------------------------------
-- artist_genres: many-to-many
-- ---------------------------------------------------------------------------
create table public.artist_genres (
  artist_id uuid not null references public.artist_profiles (id) on delete cascade,
  genre_id  uuid not null references public.genres (id) on delete cascade,
  primary key (artist_id, genre_id)
);

-- ---------------------------------------------------------------------------
-- artist_members: band/duo line-up
-- ---------------------------------------------------------------------------
create table public.artist_members (
  id         uuid primary key default gen_random_uuid(),
  artist_id  uuid not null references public.artist_profiles (id) on delete cascade,
  name       text not null,
  role       text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index artist_members_artist_idx on public.artist_members (artist_id);

-- ---------------------------------------------------------------------------
-- artist_portfolio: media references only — files live in Supabase Storage,
-- external links live as URLs. Never store binaries here.
-- ---------------------------------------------------------------------------
create table public.artist_portfolio (
  id           uuid primary key default gen_random_uuid(),
  artist_id    uuid not null references public.artist_profiles (id) on delete cascade,
  media_type   text not null check (media_type in ('image', 'audio', 'video')),
  storage_path text,
  external_url text,
  title        text,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),

  constraint artist_portfolio_has_media
    check (storage_path is not null or external_url is not null)
);

create index artist_portfolio_artist_idx on public.artist_portfolio (artist_id);

-- ---------------------------------------------------------------------------
-- artist_availability: date-specific intervals with explicit timezone.
-- ---------------------------------------------------------------------------
create table public.artist_availability (
  id              uuid primary key default gen_random_uuid(),
  artist_id       uuid not null references public.artist_profiles (id) on delete cascade,
  available_date  date not null,
  start_time      time not null,
  end_time        time not null,
  status          text not null default 'available'
                  check (status in ('available', 'unavailable', 'tentative')),
  timezone        text not null default 'Asia/Kolkata',
  note            text,
  created_at      timestamptz not null default now(),

  constraint artist_availability_time_order
    check (end_time > start_time)
);

create index artist_availability_artist_date_idx
  on public.artist_availability (artist_id, available_date);
