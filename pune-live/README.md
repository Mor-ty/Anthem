# Pune Live

A production-oriented artist booking marketplace for Pune, India. Pune Live
connects musicians, singers, duos and bands with restaurants, cafes and
venues — with **Gig Rescue**, a signature feature that finds replacement acts
when a confirmed artist cancels.

This repository currently contains the **foundation**: landing page, artist
authentication, dashboard shell and the reusable design system. Booking flows,
payments and Gig Rescue are not implemented yet.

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
    artist/dashboard/   # artist dashboard shell + pages
  components/
    ui/                 # design system primitives (button, input, card, …)
    layout/             # site header/footer, dashboard shell, logo
  features/
    landing/            # landing page sections
    auth/               # auth forms + Zod schemas
    dashboard/          # dashboard widgets (empty states, …)
  lib/
    utils.ts            # cn() helper
    supabase/           # browser + server Supabase clients
  proxy.ts              # Supabase session refresh (Next.js 16 proxy)
```

## Scripts

```bash
npm run dev     # development server
npm run build   # production build
npm run start   # serve production build
npm run lint    # ESLint
```

## Notes

- Server Components are the default; Client Components are used only where
  interactivity requires them (forms, mobile nav, dialogs).
- Auth uses Supabase email/password. Route protection for
  `/artist/dashboard` will be enforced in `src/proxy.ts` once profiles exist.
- UI primitives follow shadcn/ui conventions; `components.json` is included so
  the CLI can add more components consistently.
