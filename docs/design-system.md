# Pune Live — Workspace design system (v1)

**One system, two rooms.** Venue Console and Artist Studio share every component,
spacing value and behaviour. Only the *surface* differs: the same semantic tokens
resolve to different values under `data-surface="console"` or `data-surface="studio"`.

| | Venue Console (B2B) | Artist Studio (B2C) |
|---|---|---|
| Feel | Warm daylight, operational, dense | After-dark, editorial, music-first |
| Canvas / panel | `#F7F6F2` / `#FFFFFF` | `#080D19` / `#0D1322` |
| Headline | Geist 24/600, −0.02em | Instrument Serif 40–46 |
| Data | Tables, pipeline, schedule | Invitations, ticket-stub opportunity cards, calendar |
| Accent | `#7546E8`: one primary action per view, selection, focus | same |

## Light and dark
Both workspaces support both modes. Defaults: Venue Console **light**, Artist Studio
**dark**. The toggle in the top bar stores the choice in the `pl-theme` cookie, read on
the server so there's no flash. Only pages rebuilt on the tokens switch
(`THEMED_ROUTES` in `nav-config.ts`); older pages stay light and the toggle is disabled
there with an explanation, until each page is migrated.

## Tokens (`pune-live/src/app/globals.css`)
`canvas · sidebar · panel · sunken · line · line-strong · fg · fg-muted · fg-subtle ·
accent(-hover/-soft/-fg) · ok · warn · bad · info (+ -soft)`; shadows `panel`, `raised`.
Use them as Tailwind classes (`bg-panel border-line text-fg-muted`). Never hard-code
ink/cream colours inside workspace components.

## Rules
- **8px grid.** 24px between panels, 16px inside; rows 40–48px; controls 32/36px.
- **Radii:** controls 8px, panels 12px, badges 6px. No pills inside workspaces.
- **Hairlines over shadows.** A Panel is the only container; no cards inside cards.
- **Numbers** use `.tabular`, right-aligned in tables. Labels use `.t-eyebrow`.
- **Status** is a `StageBadge` (dot + word). Colour never carries meaning alone.
- **Motion:** colour/border transitions only; `pl-rise` for entrances; respects
  `prefers-reduced-motion`.
- **Honesty:** no metric the backend can't support. "Artist accepted" is not a booking.

## Components (`pune-live/src/components/workspace/`)
`Panel / PanelHeader / PanelEmpty`, `MetricStrip`, `StageBadge`, `DataTable / Th / Tr / Td`,
`Agenda`, `MonthCalendar`, `Pipeline`, `ActivityFeed`, `OpportunityCard`,
`WorkspaceHeader` (`editorial` for Studio), `WsButton` (primary / secondary / ghost).
Shell: `components/layout/app-shell.tsx`: 240px sidebar with grouped nav and
workspace identity, 56px top bar with breadcrumb, mobile tab bar + More sheet.

## Responsive
- Below `lg`: the sidebar becomes a bottom tab bar; two-column layouts stack; metric
  strips are 2-up (an odd last metric spans the row); tables scroll horizontally.
- `lg` and up: 12-column grid, primary column 8, context column 4, max width 1200px.

## Preview
`/design`, `/design/console` and `/design/studio` render the system with **sample data**.
They 404 unless `DESIGN_PREVIEW=1` (or `next dev`). Product pages never import fixtures.

## Backend gaps the design is waiting on
- Venue/event/artist imagery fields: photo headers on cards and profiles.
- Booking entity (agreed fee, status, payment): Bookings, Payments, Earnings, spend.
- Shortlists table: venue Shortlists.
- Team membership: venue Team.
- Invitation `seen_at`: a reliable "New" badge.
