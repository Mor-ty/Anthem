-- Pune Live · Migration 0003: Row Level Security
-- All authorization is enforced here, server-side in Postgres. Client-side
-- checks are UX only and must never be treated as authorization.

-- ---------------------------------------------------------------------------
-- Helpers (security definer so they can read profiles regardless of RLS)
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.owns_artist(p_artist_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.artist_profiles
    where id = p_artist_id and owner_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Guard triggers: privileged columns cannot be self-modified.
-- ---------------------------------------------------------------------------
create or replace function public.profiles_guard_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only admins can change user roles';
  end if;
  return new;
end;
$$;

create or replace function public.artist_profiles_guard_privileged()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if new.verification_status is distinct from old.verification_status then
      raise exception 'Only admins can change verification status';
    end if;
    if new.owner_id is distinct from old.owner_id then
      raise exception 'Artist profile ownership cannot be transferred';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_guard_role_trg
  before update on public.profiles
  for each row execute function public.profiles_guard_role();

create trigger artist_profiles_guard_privileged_trg
  before update on public.artist_profiles
  for each row execute function public.artist_profiles_guard_privileged();

-- ---------------------------------------------------------------------------
-- Enable RLS
-- ---------------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.artist_profiles   enable row level security;
alter table public.genres            enable row level security;
alter table public.artist_genres     enable row level security;
alter table public.artist_members    enable row level security;
alter table public.artist_portfolio  enable row level security;
alter table public.artist_availability enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create policy profiles_select_own_or_admin
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());

create policy profiles_insert_own
  on public.profiles for insert
  with check (id = auth.uid());

create policy profiles_update_own
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

create policy profiles_delete_admin
  on public.profiles for delete
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- artist_profiles
-- Visibility: verified acts are public; owners always see their own;
-- admins see everything. Unverified acts are never publicly visible.
-- ---------------------------------------------------------------------------
create policy artist_profiles_select
  on public.artist_profiles for select
  using (
    verification_status = 'verified'
    or owner_id = auth.uid()
    or public.is_admin()
  );

create policy artist_profiles_insert_owner
  on public.artist_profiles for insert
  with check (owner_id = auth.uid());

create policy artist_profiles_update_owner
  on public.artist_profiles for update
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

create policy artist_profiles_delete_owner_or_admin
  on public.artist_profiles for delete
  using (owner_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- genres: public read, admin write
-- ---------------------------------------------------------------------------
create policy genres_select_all
  on public.genres for select
  using (true);

create policy genres_write_admin
  on public.genres for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Child tables: public read only when the parent artist is verified;
-- owner/admin always. Writes restricted to the artist owner (or admin).
-- ---------------------------------------------------------------------------
create policy artist_genres_select
  on public.artist_genres for select
  using (
    public.owns_artist(artist_id)
    or public.is_admin()
    or exists (
      select 1 from public.artist_profiles ap
      where ap.id = artist_id and ap.verification_status = 'verified'
    )
  );

create policy artist_genres_write_owner
  on public.artist_genres for all
  using (public.owns_artist(artist_id) or public.is_admin())
  with check (public.owns_artist(artist_id) or public.is_admin());

create policy artist_members_select
  on public.artist_members for select
  using (
    public.owns_artist(artist_id)
    or public.is_admin()
    or exists (
      select 1 from public.artist_profiles ap
      where ap.id = artist_id and ap.verification_status = 'verified'
    )
  );

create policy artist_members_write_owner
  on public.artist_members for all
  using (public.owns_artist(artist_id) or public.is_admin())
  with check (public.owns_artist(artist_id) or public.is_admin());

create policy artist_portfolio_select
  on public.artist_portfolio for select
  using (
    public.owns_artist(artist_id)
    or public.is_admin()
    or exists (
      select 1 from public.artist_profiles ap
      where ap.id = artist_id and ap.verification_status = 'verified'
    )
  );

create policy artist_portfolio_write_owner
  on public.artist_portfolio for all
  using (public.owns_artist(artist_id) or public.is_admin())
  with check (public.owns_artist(artist_id) or public.is_admin());

create policy artist_availability_select
  on public.artist_availability for select
  using (
    public.owns_artist(artist_id)
    or public.is_admin()
    or exists (
      select 1 from public.artist_profiles ap
      where ap.id = artist_id and ap.verification_status = 'verified'
    )
  );

create policy artist_availability_write_owner
  on public.artist_availability for all
  using (public.owns_artist(artist_id) or public.is_admin())
  with check (public.owns_artist(artist_id) or public.is_admin());
