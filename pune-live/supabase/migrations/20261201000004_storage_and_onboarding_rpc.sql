-- Pune Live · Migration 0004: storage bucket + onboarding RPC

-- ---------------------------------------------------------------------------
-- Storage: private-by-default bucket for artist portfolio uploads.
-- Object paths are namespaced as {owner_uid}/{artist_id}/{filename} so RLS
-- can authorize by the first path segment (= auth.uid()).
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('artist-portfolio', 'artist-portfolio', false)
on conflict (id) do nothing;

-- Upload / overwrite / delete: only inside your own uid folder.
create policy artist_portfolio_storage_insert
  on storage.objects for insert
  with check (
    bucket_id = 'artist-portfolio'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy artist_portfolio_storage_update
  on storage.objects for update
  using (
    bucket_id = 'artist-portfolio'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'artist-portfolio'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy artist_portfolio_storage_delete
  on storage.objects for delete
  using (
    bucket_id = 'artist-portfolio'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Read: owner always; anyone for verified artists' portfolio objects.
create policy artist_portfolio_storage_select
  on storage.objects for select
  using (
    bucket_id = 'artist-portfolio'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.artist_portfolio ap
        join public.artist_profiles a on a.id = ap.artist_id
        where ap.storage_path = name
          and a.verification_status = 'verified'
      )
      or public.is_admin()
    )
  );

-- ---------------------------------------------------------------------------
-- submit_artist_onboarding: atomic server-side submission.
-- Called from a Server Action via supabase.rpc(). Runs as security definer so
-- it can write all child tables in one transaction; it still enforces that
-- the caller is authenticated and owns the resulting artist profile.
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
  v_member     record;
  v_item       record;
  v_artist     jsonb := p_data -> 'artist';
  v_profile    jsonb := p_data -> 'profile';
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if v_requested_id is null then
    raise exception 'artist_id is required';
  end if;

  -- Profile upsert (name/phone collected during onboarding).
  insert into public.profiles (id, full_name, phone)
  values (v_uid, v_profile ->> 'full_name', v_profile ->> 'phone')
  on conflict (id) do update
    set full_name = excluded.full_name,
        phone     = excluded.phone;

  -- Artist profile. verification_status is always 'pending' for new
  -- submissions; re-submission by the owner keeps the existing status
  -- unless it was 'rejected', in which case it returns to 'pending'.
  insert into public.artist_profiles (
    id, owner_id, act_name, act_type, bio, base_location,
    travel_radius_km, minimum_fee, maximum_fee,
    performance_duration_minutes, performance_format,
    equipment_provided, equipment_required, verification_status
  ) values (
    v_requested_id,
    v_uid,
    v_artist ->> 'act_name',
    v_artist ->> 'act_type',
    v_artist ->> 'bio',
    v_artist ->> 'base_location',
    (v_artist ->> 'travel_radius_km')::integer,
    (v_artist ->> 'minimum_fee')::numeric,
    (v_artist ->> 'maximum_fee')::numeric,
    (v_artist ->> 'performance_duration_minutes')::integer,
    v_artist ->> 'performance_format',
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
        travel_radius_km             = excluded.travel_radius_km,
        minimum_fee                  = excluded.minimum_fee,
        maximum_fee                  = excluded.maximum_fee,
        performance_duration_minutes = excluded.performance_duration_minutes,
        performance_format           = excluded.performance_format,
        equipment_provided           = excluded.equipment_provided,
        equipment_required           = excluded.equipment_required,
        verification_status          = case
          when artist_profiles.verification_status = 'rejected' then 'pending'
          else artist_profiles.verification_status
        end;

  -- Resolve the canonical artist id (may differ from the requested id when
  -- the owner already has a profile under a different uuid).
  select id into v_artist_id
  from public.artist_profiles
  where owner_id = v_uid;

  -- Replace child collections (delete + reinsert keeps the RPC idempotent).
  delete from public.artist_genres     where artist_id = v_artist_id;
  delete from public.artist_members    where artist_id = v_artist_id;
  delete from public.artist_portfolio  where artist_id = v_artist_id;
  delete from public.artist_availability where artist_id = v_artist_id;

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
      as x(name text, role text, sort_order integer)
  loop
    insert into public.artist_members (artist_id, name, role, sort_order)
    values (v_artist_id, v_member.name, v_member.role, coalesce(v_member.sort_order, 0));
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

  return v_artist_id;
end;
$$;

revoke all on function public.submit_artist_onboarding(jsonb) from public;
grant execute on function public.submit_artist_onboarding(jsonb) to authenticated;
