# Pune Live — UI/UX audit (Dec 2026)

Scope: every route in `pune-live/src/app`, the three dashboard shells, shared
components and the public landing page. Items are ordered by user impact.

## High impact

| # | Finding | Where | Fix |
|---|---------|-------|-----|
| 1 | Venue login/signup have **no layout** — a bare full-width form with no brand, no back link. Artists get a branded split screen. | `app/venue/(auth)` | Shared `AuthShell` for both roles |
| 2 | Artist **Profile page is a "coming soon" stub**, so artists can't see what venues see. | `artist/dashboard/profile` | Real read-only portfolio view built from existing data, with an edit path |
| 3 | Venue overview shows a **hard-coded "Pending responses: 0"**. | `venue/dashboard/page.tsx` | Real counts from invitations/notifications |
| 4 | `/venue/profile` sits **outside the dashboard layout**, so its sidebar/bell never show unread counts. | `app/venue/profile` | Layout that loads the same counts |
| 5 | Artist overview leads with profile completeness and an empty state; the three questions an artist has (what's open, did anyone contact me, what next) are not answered first. | `artist/dashboard/page.tsx` | Invitations → open events → availability → profile |
| 6 | Mobile uses a hamburger drawer only; primary destinations are two taps away. | both shells | Bottom tab bar + "More" |

## Medium impact

- **Two near-identical shells** (artist, venue) plus a third for admin: ~160 duplicated lines each, already drifting. → one `AppShell`.
- Stat tiles are re-implemented in 3 places with different spacing.
- Invitation state is shown as plain badges; "new" vs "awaiting" is not distinguishable.
- Event cards have no venue identity (no venue imagery exists in the schema).
- Venue events list and event detail repeat the same header/filters pattern by hand rather than a shared header.
- Onboarding step indicator is fine on desktop but shows only numbers on mobile.
- No motion language: hover states exist, nothing else; no reduced-motion handling beyond dialogs.

## Low impact / polish

- Landing page is a generic 5-section template; hero has no visual beyond text and a ticker; no public proof of real supply.
- Footer and header link to sections that duplicate each other.
- Focus ring offset assumes a cream background (looks off on dark surfaces).

## Backend gaps (documented, not faked)

- **No venue or event imagery** in the schema (`venue_profiles` has no cover/logo column, no storage bucket). Venue "photography" is replaced by an identity tile until a bucket + column exist.
- **No "seen" state on invitations**, so "New" is derived from age (invited in the last 3 days and still pending).
- **No booking entity yet**, so the Bookings page remains an honest empty state.
- Artist **profile photo** is the first portfolio image; there is no dedicated avatar field.
