# Pune Live

A production-oriented artist booking marketplace for Pune, India. Pune Live
connects musicians, singers, duos and bands with restaurants, cafes and
venues — with **Gig Rescue**, a signature feature that finds replacement acts
when a confirmed artist cancels.

This repository currently contains the **foundation plus artist onboarding**:
landing page, artist authentication, a six-step onboarding wizard, the
Supabase schema with Row Level Security, and the dashboard shell. Booking
flows, venue onboarding, payments, AI matching and Gig Rescue are not
implemented yet.

## Tech stack

- **Next.js 16** (App Router, Cache Components, `proxy.ts`)
- **TypeScript** (strict)
- **Tailwind CSS v4**
- **shadcn/ui-style** primitives (`src/components/ui`)
- **Supabase** — Auth, Postgres, Storage (`@supabase/ssr`)
- **Zod** + **React Hook Form**
- **Lucide** icons

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase credentials
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable                        | Purpose                                       |
| ------------------------------- | --------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase project URL (Project Settings → API) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key                      |

The app builds and renders without these variables, but artist sign-in/sign-up
will show a configuration notice until they are set. See `.env.example`.

## Project structure

```
src/
  app/                  # routes (App Router)
    page.tsx            # public landing page
    artist/(auth)/      # login & signup (shared split-screen layout)
    artist/onboarding/  # 6-step artist onboarding wizard
    artist/dashboard/   # artist dashboard shell + pages (guarded)
                       #   /availability — blocked-dates calendar manager
    admin/              # founder admin console (admin-role guarded)
  components/
    ui/                 # design system primitives (button, input, card, …)
    layout/             # site header/footer, dashboard shell, logo
  features/
    landing/            # landing page sections
    auth/               # auth forms + Zod schemas
    onboarding/         # wizard steps, schemas, payload builder, server action
    availability/       # blocked-dates calendar + dashboard manager + action
    admin/              # review action + zod schema
    dashboard/          # dashboard widgets (empty states, …)
  lib/
    utils.ts            # cn() helper
    auth/admin.ts       # requireAdmin() server-side guard
    supabase/           # browser + server Supabase clients
  types/
    database.ts         # row + payload types mirroring the SQL schema
  proxy.ts              # Supabase session refresh (Next.js 16 proxy)
supabase/
  migrations/           # versioned SQL: profiles, artist schema, RLS, storage, RPC
  tests/                # pgTAP RLS tests
```

## Scripts

```bash
npm run dev     # development server
npm run build   # production build
npm run start   # serve production build
npm run lint    # ESLint
npm test        # Vitest unit tests
```

## Database

Schema lives in `supabase/migrations/` and is applied in order:

1. `…000001_profiles.sql` — `profiles` table + auto-create trigger on signup.
2. `…000002_artist_schema.sql` — `genres`, `artist_profiles`, `artist_genres`,
   `artist_members`, `artist_portfolio`, `artist_availability`.
3. `…000003_rls.sql` — Row Level Security policies and guard triggers
   (owners manage their data; only admins can change `role` /
   `verification_status`; verified artists are publicly readable).
4. `…000004_storage_and_onboarding_rpc.sql` — `artist-portfolio` storage
   bucket with path-scoped policies and the `submit_artist_onboarding`
   RPC that writes the whole profile atomically.
5. `…000005_admin_review.sql` — verification metadata (`submitted_at`,
   `verified_at`, `verified_by`, `rejection_reason`, `suspended_at`,
   `suspended_by`), the `suspended` status, `admin_audit_logs`, and the
   `admin_review_artist` RPC that applies approve/reject/suspend
   atomically with audit logging.
6. `…000006_onboarding_enhancements.sql` — `performance_formats` array +
   `base_latitude`/`base_longitude` on `artist_profiles`, profile-link
   columns on `artist_members`, the private `artist_blocked_dates` table
   (owner/admin RLS), and an updated `submit_artist_onboarding` RPC.

Apply with the Supabase CLI:

```bash
supabase link --project-ref <your-ref>
supabase db push
```

Seed genres once (idempotent):

```sql
insert into public.genres (name) values
  ('Indie'), ('Rock'), ('Pop'), ('Classical'), ('Jazz'), ('Hip-Hop'),
  ('Electronic'), ('Folk'), ('Acoustic'), ('Bollywood'), ('Sufi'),
  ('Blues'), ('Reggae'), ('Metal'), ('R&B'), ('Other')
on conflict (name) do nothing;
```

### RLS tests

`supabase/tests/` contains pgTAP suites covering owner CRUD, cross-user
denial, public visibility of verified profiles, admin verification,
privileged-column guards, the admin review workflow, and blocked-dates
privacy. Run them against a linked project:

```bash
supabase test db
```

## Onboarding flow

`/artist/onboarding` is a six-step wizard (basics → music identity → pricing →
portfolio → availability → review). Each step validates with Zod + React Hook
Form; the final step calls the `submit_artist_onboarding` server action, which
re-validates the payload and invokes the Postgres RPC in a single transaction.
New profiles start as `verification_status = 'pending'`; `/artist/dashboard`
redirects users without an artist profile back to onboarding.

Enhancements on top of the base flow:

- **Location** — Google Places Autocomplete fills `base_location` and stores
  `base_latitude`/`base_longitude` (requires `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`;
  falls back to plain text without it).
- **Genres** — Pune-prioritised ordering (Acoustic, Bollywood, Indie, Rock,
  Sufi, Devotional first) with search across the full catalogue.
- **Formats** — multi-select performance formats stored in
  `performance_formats` (the legacy `performance_format` column mirrors the
  first selection for backward compatibility).
- **Members** — optional Instagram / YouTube / profile URLs per member,
  validated as http(s) URLs.
- **Availability** — calendar-based blocked dates (private ranges with
  optional notes) managed at `/artist/dashboard/availability`; artists are
  open by default and only blocked ranges are stored. Specific time slots
  remain available as an optional extra.

## Admin console

`/admin/dashboard`, `/admin/artists` and `/admin/artists/[id]` are protected by
`requireAdmin()` (`src/lib/auth/admin.ts`), which re-reads the caller's
`profiles.role` server-side on every request — non-admins are redirected to
the artist dashboard.

Review actions go through the `admin_review_artist` RPC, which enforces the
admin check in Postgres, applies the status transition and writes an
`admin_audit_logs` row in one transaction. Rejection requires a reason; the
reason is stored on the artist profile and shown on their dashboard.
Suspension sets `verification_status = 'suspended'`, which removes public
discoverability (all public-read policies require `verified`) without
deleting data.

### Provisioning the founder admin

There is no public path to the admin role. After signing up normally, run
this once against your database (SQL editor or `supabase db execute`):

```sql
update public.profiles
set role = 'admin'
where id = '<founder-auth-user-uuid>';
```

The `profiles_guard_role` trigger permits this only when executed by an
existing admin or via a privileged DB session (e.g. the SQL editor), so it
cannot be done from the app.

## Discovery & invitations (Milestone 3C–3F)

Migration `20261205000001_discovery_invitations.sql` (additive) adds:

| Object | Purpose |
| --- | --- |
| `discoverable_events` view | Artist-only event feed: `submitted` / `matching` / `reviewing`, today or later (Asia/Kolkata). Venue name + locality only — no contact details or street address. |
| `discoverable_artists` view | Venue-only directory of **verified** artists with genre names and a cover image path. |
| `event_artist_conflicts()` | For a venue's **own** event: which artists marked the date unavailable. Boolean + kind only, never the private reason. |
| `event_invitations` table | One active (`pending`/`accepted`) invite per event + artist. State machine enforced by trigger. Clients can read their own rows; all writes go through the RPCs below. |
| `send_event_invitations()` / `respond_to_invitation()` / `withdraw_invitation()` / `expire_past_invitations()` | Guarded `SECURITY DEFINER` functions that re-derive identity from `auth.uid()`. |
| `notifications` table | In-app notifications. Recipients can only read, mark read, or delete their own. |
| `artist_invitation_inbox` view | What an artist sees about their invitations (event address, no venue contact). |

Invitation transitions: `pending → accepted | declined | withdrawn | expired`, `accepted → withdrawn`; everything else is terminal.

Availability: a blocked date **never** prevents an invitation. The venue must acknowledge
"Marked unavailable for this date" before sending; the artist must explicitly confirm before
accepting. Accepting is **not** a booking, does not change the event status and does not remove
the artist's blocked date.

Routes: `/artist/dashboard/events`, `/artist/dashboard/events/[id]`, `/artist/dashboard/invitations`,
`/artist/dashboard/notifications`, `/venue/dashboard/artists`, `/venue/dashboard/artists/[id]`,
`/venue/dashboard/events/[id]/invite`, `/venue/dashboard/invitations`, `/venue/dashboard/notifications`.

Email/WhatsApp are not wired up — notifications are in-app only.

Run `npm run typecheck` (generates Next route types, then runs `tsc`).

## Notes

- Server Components are the default; Client Components are used only where
  interactivity requires them (forms, mobile nav, dialogs).
- Auth uses Supabase email/password. `/artist/dashboard` and
  `/artist/onboarding` enforce authentication server-side; the dashboard also
  requires a completed artist profile.
- `src/proxy.ts` refreshes Supabase sessions on every request.
- UI primitives follow shadcn/ui conventions; `components.json` is included so
  the CLI can add more components consistently.
