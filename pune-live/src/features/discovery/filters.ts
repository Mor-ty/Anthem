import { z } from "zod";

/**
 * Search-param parsing for the discovery pages. Everything here is pure so it
 * can be unit-tested; the pages pass the parsed values to Supabase queries.
 * Invalid values are dropped (never thrown) so a hand-edited URL can't break
 * the page.
 */

export const PAGE_SIZE = 12;
export const MAX_PAGES = 20;

const FORMATS = [
  "acoustic",
  "electric",
  "unplugged",
  "semi_acoustic",
  "full_band",
  "solo",
  "duo",
  "trio",
  "fusion",
  "dj",
] as const;

const EVENT_TYPES = [
  "live_music",
  "private_party",
  "corporate",
  "festival",
  "wedding",
  "other",
] as const;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const uuid = z.string().uuid();
const shortText = z.string().trim().min(1).max(80);
const money = z.coerce.number().int().min(0).max(10_000_000);

type RawParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  return s === undefined || s === "" ? undefined : s;
}

function pick<T>(schema: z.ZodType<T>, v: string | string[] | undefined): T | undefined {
  const raw = first(v);
  if (raw === undefined) return undefined;
  const r = schema.safeParse(raw);
  return r.success ? r.data : undefined;
}

function pageOf(v: string | string[] | undefined): number {
  return pick(z.coerce.number().int().min(1).max(MAX_PAGES), v) ?? 1;
}

/** Escape % and _ so user text is matched literally in ILIKE. */
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}

// ---------------------------------------------------------------------------
// Artist → event discovery
// ---------------------------------------------------------------------------

export interface EventFilters {
  from?: string;
  to?: string;
  location?: string;
  genre?: string;
  format?: (typeof FORMATS)[number];
  minBudget?: number;
  type?: (typeof EVENT_TYPES)[number];
  sort: "upcoming" | "recent";
  page: number;
}

export function parseEventFilters(params: RawParams): EventFilters {
  let from = pick(isoDate, params.from);
  let to = pick(isoDate, params.to);
  if (from && to && from > to) [from, to] = [to, from];
  return {
    from,
    to,
    location: pick(shortText, params.location),
    genre: pick(shortText, params.genre),
    format: pick(z.enum(FORMATS), params.format),
    minBudget: pick(money, params.budget),
    type: pick(z.enum(EVENT_TYPES), params.type),
    sort: pick(z.enum(["upcoming", "recent"]), params.sort) ?? "upcoming",
    page: pageOf(params.page),
  };
}

// ---------------------------------------------------------------------------
// Venue → artist discovery
// ---------------------------------------------------------------------------

export interface ArtistFilters {
  q?: string;
  genre?: string;
  format?: (typeof FORMATS)[number];
  location?: string;
  actType?: "solo" | "duo" | "band";
  maxBudget?: number;
  /** One of the venue's own events: drives availability + distance. */
  event?: string;
  /** Only artists whose travel radius reaches the event / venue. */
  withinRadius: boolean;
  page: number;
}

export function parseArtistFilters(params: RawParams): ArtistFilters {
  return {
    q: pick(shortText, params.q),
    genre: pick(shortText, params.genre),
    format: pick(z.enum(FORMATS), params.format),
    location: pick(shortText, params.location),
    actType: pick(z.enum(["solo", "duo", "band"]), params.act),
    maxBudget: pick(money, params.budget),
    event: pick(uuid, params.event),
    withinRadius: first(params.radius) === "1",
    page: pageOf(params.page),
  };
}

/** Build a query string from filters, dropping empty values. */
export function toQueryString(
  values: Record<string, string | number | boolean | undefined | null>
): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(values)) {
    if (v === undefined || v === null || v === "" || v === false) continue;
    sp.set(k, v === true ? "1" : String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

// ---------------------------------------------------------------------------
// Geography
// ---------------------------------------------------------------------------

/** Great-circle distance in km between two lat/lng points. */
export function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Does the artist's travel radius reach the target? Returns null when it
 * can't be determined (missing coordinates or radius) — callers should not
 * treat unknown as "no".
 */
export function withinTravelRadius(
  artist: {
    base_latitude: number | null;
    base_longitude: number | null;
    travel_radius_km: number | null;
  },
  target: { lat: number; lng: number } | null
): { reachable: boolean | null; distanceKm: number | null } {
  if (
    !target ||
    artist.base_latitude === null ||
    artist.base_longitude === null
  ) {
    return { reachable: null, distanceKm: null };
  }
  const d = distanceKm(
    { lat: Number(artist.base_latitude), lng: Number(artist.base_longitude) },
    target
  );
  if (artist.travel_radius_km === null) return { reachable: null, distanceKm: d };
  return { reachable: d <= artist.travel_radius_km, distanceKm: d };
}
