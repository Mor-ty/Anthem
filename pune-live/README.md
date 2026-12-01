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
  components/
    ui/                 # design system primitives (button, input, card, …)
    layout/             # site header/footer, dashboard shell, logo
  features/
    landing/            # landing page sections
    auth/               # auth forms + Zod schemas
    onboarding/         # wizard steps, schemas, payload builder, server action
    dashboard/          # dashboard widgets (empty states, …)
  lib/
    utils.ts            # cn() helper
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

`supabase/tests/rls_artist_onboarding.sql` is a pgTAP suite covering owner
CRUD, cross-user denial, public visibility of verified profiles, admin
verification, and privileged-column guards. Run it against a linked project:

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

## Notes

- Server Components are the default; Client Components are used only where
  interactivity requires them (forms, mobile nav, dialogs).
- Auth uses Supabase email/password. `/artist/dashboard` and
  `/artist/onboarding` enforce authentication server-side; the dashboard also
  requires a completed artist profile.
- `src/proxy.ts` refreshes Supabase sessions on every request.
- UI primitives follow shadcn/ui conventions; `components.json` is included so
  the CLI can add more components consistently.
