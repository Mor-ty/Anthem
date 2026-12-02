-- Pune Live · Migration 0005: admin review workflow
-- Adds verification metadata, a 'suspended' status, an admin audit log,
-- an atomic admin_review_artist RPC, and tightens privileged-column guards.

-- ---------------------------------------------------------------------------
-- artist_profiles: verification metadata
-- ---------------------------------------------------------------------------
alter table public.artist_profiles
  add column if not exists submitted_at     timestamptz,
  add column if not exists verified_at      timestamptz,
  add column if not exists verified_by      uuid references public.profiles (id),
  add column if not exists rejection_reason text,
  add column if not exists suspended_at     timestamptz,
  add column if not exists suspended_by     uuid references public.profiles (id);

-- Allow 'suspended' as a verification status.
alter table public.artist_profiles
  drop constraint if exists artist_profiles_verification_status_check;

alter table public.artist_profiles
  add constraint artist_profiles_verification_status_check
  check (verification_status in ('pending', 'verified', 'rejected', 'suspended'));

-- Backfill: existing rows were submitted at creation time.
update public.artist_profiles
set submitted_at = created_at
where submitted_at is null;

update public.artist_profiles
set verified_at = updated_at
where verification_status = 'verified' and verified_at is null;

create index artist_profiles_submitted_idx
  on public.artist_profiles (submitted_at desc);

-- ---------------------------------------------------------------------------
-- submitted_at maintenance: set on insert and whenever an artist
-- (re)submits for review, i.e. transitions into 'pending'.
-- ---------------------------------------------------------------------------
create or replace function public.artist_profiles_set_submitted_at()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if new.submitted_at is null then
      new.submitted_at := now();
    end if;
    return new;
  end if;

  -- UPDATE: entering 'pending' from any other state = a fresh submission.
  if new.verification_status = 'pending'
     and old.verification_status is distinct from 'pending' then
    new.submitted_at := now();
    -- A resubmission clears prior rejection/suspension metadata.
    new.rejection_reason := null;
    new.verified_at      := null;
    new.verified_by      := null;
    new.suspended_at     := null;
    new.suspended_by     := null;
  end if;
  return new;
end;
$$;

create trigger artist_profiles_submitted_at_trg
  before insert or update on public.artist_profiles
  for each row execute function public.artist_profiles_set_submitted_at();

-- ---------------------------------------------------------------------------
-- Strengthen the privileged-column guard.
-- Non-admins may only move verification_status INTO 'pending' (resubmission).
-- Terminal states (verified/rejected/suspended) and all review metadata are
-- admin-only, on both INSERT and UPDATE.
-- ---------------------------------------------------------------------------
create or replace function public.artist_profiles_guard_privileged()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Direct database access (SQL editor, migrations, service role) has no
  -- auth.uid(); allow it for privileged out-of-band fixes.
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.verification_status <> 'pending'
       or new.verified_at is not null
       or new.verified_by is not null
       or new.rejection_reason is not null
       or new.suspended_at is not null
       or new.suspended_by is not null then
      raise exception 'Only admins can set verification metadata';
    end if;
    return new;
  end if;

  -- UPDATE
  if new.owner_id is distinct from old.owner_id then
    raise exception 'Artist profile ownership cannot be transferred';
  end if;

  if new.verification_status is distinct from old.verification_status then
    -- Owners may resubmit (anything -> pending) but never reach a
    -- terminal state themselves.
    if new.verification_status <> 'pending' then
      raise exception 'Only admins can change verification status';
    end if;
  end if;

  if new.verified_at      is distinct from old.verified_at
     or new.verified_by      is distinct from old.verified_by
     or new.rejection_reason is distinct from old.rejection_reason
     or new.suspended_at     is distinct from old.suspended_at
     or new.suspended_by     is distinct from old.suspended_by then
    raise exception 'Only admins can change verification metadata';
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles_guard_role (from migration 0003): allow privileged DB sessions
-- (SQL editor, migrations, service role — auth.uid() is null) so the founder
-- admin can be provisioned out-of-band. App requests always carry a uid.
-- ---------------------------------------------------------------------------
create or replace function public.profiles_guard_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only admins can change user roles';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- admin_audit_logs: immutable record of every admin review action.
-- ---------------------------------------------------------------------------
create table public.admin_audit_logs (
  id          uuid primary key default gen_random_uuid(),
  admin_id    uuid not null references public.profiles (id) on delete restrict,
  artist_id   uuid not null references public.artist_profiles (id) on delete cascade,
  action      text not null check (action in ('approve', 'reject', 'suspend')),
  reason      text,
  created_at  timestamptz not null default now()
);

create index admin_audit_logs_artist_idx
  on public.admin_audit_logs (artist_id, created_at desc);

create index admin_audit_logs_admin_idx
  on public.admin_audit_logs (admin_id, created_at desc);

alter table public.admin_audit_logs enable row level security;

-- Admins can read the log; only admins can append (direct inserts allowed for
-- tooling, though the RPC is the preferred path). No update/delete policies —
-- the log is immutable.
create policy admin_audit_logs_select_admin
  on public.admin_audit_logs for select
  using (public.is_admin());

create policy admin_audit_logs_insert_admin
  on public.admin_audit_logs for insert
  with check (public.is_admin() and admin_id = auth.uid());

-- ---------------------------------------------------------------------------
-- admin_review_artist: single atomic admin action.
-- Validates admin role, applies the status transition + metadata, and writes
-- the audit row in one transaction. Callable by any authenticated user — the
-- function itself enforces admin authorization.
-- ---------------------------------------------------------------------------
create or replace function public.admin_review_artist(
  p_artist_id uuid,
  p_action    text,
  p_reason    text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid := auth.uid();
  v_artist   public.artist_profiles%rowtype;
begin
  if v_admin_id is null then
    raise exception 'Not authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'Only admins can review artists';
  end if;

  if p_action not in ('approve', 'reject', 'suspend') then
    raise exception 'Invalid action: %', p_action;
  end if;

  select * into v_artist
  from public.artist_profiles
  where id = p_artist_id;

  if not found then
    raise exception 'Artist profile not found';
  end if;

  if p_action = 'reject' and (p_reason is null or btrim(p_reason) = '') then
    raise exception 'A rejection reason is required';
  end if;

  if p_action = 'suspend' and v_artist.verification_status <> 'verified' then
    raise exception 'Only verified artists can be suspended';
  end if;

  if p_action = 'approve' and v_artist.verification_status = 'verified' then
    raise exception 'Artist is already verified';
  end if;

  update public.artist_profiles
  set verification_status = case p_action
        when 'approve' then 'verified'
        when 'reject'  then 'rejected'
        when 'suspend' then 'suspended'
      end,
      verified_at      = case when p_action = 'approve' then now() else verified_at end,
      verified_by      = case when p_action = 'approve' then v_admin_id else verified_by end,
      rejection_reason = case when p_action = 'reject' then btrim(p_reason) else rejection_reason end,
      suspended_at     = case when p_action = 'suspend' then now() else suspended_at end,
      suspended_by     = case when p_action = 'suspend' then v_admin_id else suspended_by end
  where id = p_artist_id;

  insert into public.admin_audit_logs (admin_id, artist_id, action, reason)
  values (v_admin_id, p_artist_id, p_action, nullif(btrim(coalesce(p_reason, '')), ''));
end;
$$;

revoke all on function public.admin_review_artist(uuid, text, text) from public;
grant execute on function public.admin_review_artist(uuid, text, text) to authenticated;
