# Proposal 0010 — Venue and event photos

**Status:** proposed, not applied. Needs your approval before a migration is written.

## Why
Every venue and event currently shows a monogram (initials). Real photos make
event cards, invitations and venue profiles feel like a hospitality marketplace and
help artists judge a venue before accepting. **Artists already have photos**: their
first portfolio image is their cover, so nothing changes for artists.

## Smallest safe change
Three nullable columns, one private bucket, two views extended. No existing column,
policy or RPC changes; every current page keeps working if no photo is uploaded.

| Change | Detail |
|---|---|
| `venue_profiles.cover_photo_path` | The venue's hero photo (interior, stage). |
| `venue_profiles.logo_path` | Square logo for small tiles. |
| `event_requests.cover_photo_path` | Optional per-event photo; falls back to the venue cover. |
| Bucket `venue-media` (private) | JPEG/PNG/WebP, 5 MB max. Paths `{owner_uid}/…`. |
| `discoverable_events`, `artist_invitation_inbox` | Append `cover_photo_path`, `venue_logo_path`. |

### Draft SQL (for review)
```sql
alter table public.venue_profiles
  add column cover_photo_path text,
  add column logo_path        text,
  add constraint venue_media_in_own_folder check (
    (cover_photo_path is null or cover_photo_path like owner_id::text || '/%') and
    (logo_path        is null or logo_path        like owner_id::text || '/%'));

alter table public.event_requests add column cover_photo_path text;
-- trigger: event cover must live in the owning venue's folder (owner_id/…)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('venue-media', 'venue-media', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- write/update/delete: only inside your own uid folder, and only venue users
-- read: any signed-in user (artists must see venue photos to judge a gig);
--       anonymous visitors get nothing
create policy venue_media_select on storage.objects for select to authenticated
  using (bucket_id = 'venue-media');
create policy venue_media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'venue-media'
              and (storage.foldername(name))[1] = auth.uid()::text
              and public.current_role() = 'venue');
-- (update + delete mirror insert)

-- views: columns appended at the end so `create or replace view` is allowed
--   discoverable_events      + coalesce(e.cover_photo_path, v.cover_photo_path) as cover_photo_path,
--                            + v.logo_path as venue_logo_path
--   artist_invitation_inbox  + same two columns
```

## Product changes it unlocks
- **Venue profile editor:** upload cover + logo, with preview, replace and remove.
- **Event form (step 1):** optional event photo; shows the venue cover by default.
- **Artist Studio:** opportunity cards and invitations get a photo header; the event
  detail page gets a hero image.
- **Venue Console:** event rows and the venue profile use the real cover/logo.
- Monograms remain the fallback whenever a photo is missing.

## Tests
- pgTAP: a venue can't write into another uid folder; an artist can't upload to
  `venue-media`; anon can't read; the path check constraints reject foreign folders;
  the views expose the new columns only for rows they already expose.
- Vitest: upload action validates type/size and stores the path; UI falls back to monogram.

## Your part
Once applied (`npx supabase db push`), upload the photos through the venue profile
page (or send them to me and I'll place them through the same flow).
