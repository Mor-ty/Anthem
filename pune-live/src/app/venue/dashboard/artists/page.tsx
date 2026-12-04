import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { CalendarCheck2, Info, UserSearch } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { EmptyState } from "@/features/dashboard/empty-state";
import { ArtistGrid } from "@/features/discovery/artist-grid";
import {
  escapeLike,
  PAGE_SIZE,
  parseArtistFilters,
  toQueryString,
  withinTravelRadius,
  type ArtistFilters,
} from "@/features/discovery/filters";
import { FilterField, FilterPanel, LoadMore, ResultsBar } from "@/features/discovery/ui";
import {
  decorateArtists,
  getVenueCoords,
  listInvitableEvents,
} from "@/features/discovery/venue-data";
import { PERFORMANCE_FORMAT_LABELS } from "@/features/venue/constants";
import { requireRole } from "@/lib/auth/role";
import { formatEventDate } from "@/lib/format";
import type { DiscoverableArtist } from "@/types/database";

export const metadata: Metadata = { title: "Discover artists" };
export const instant = false;

const BASE = "/venue/dashboard/artists";
// Radius filtering happens after the query (needs coordinates), so we pull a
// bounded candidate set and paginate in memory when it's switched on.
const RADIUS_CANDIDATES = 300;

function qs(f: ArtistFilters, overrides: Record<string, string | number | undefined> = {}) {
  return toQueryString({
    q: f.q,
    genre: f.genre,
    format: f.format,
    location: f.location,
    act: f.actType,
    budget: f.maxBudget,
    event: f.event,
    radius: f.withinRadius,
    ...overrides,
  });
}

export default async function DiscoverArtistsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const { supabase } = await requireRole("venue");
  const f = parseArtistFilters(await searchParams);

  const [events, venueCoords, { data: genres }] = await Promise.all([
    listInvitableEvents(supabase),
    getVenueCoords(supabase),
    supabase.from("genres").select("name").order("name"),
  ]);

  // Only the venue's own eligible events can be used for availability.
  const event = f.event ? (events.find((e) => e.id === f.event) ?? null) : null;
  const target =
    event?.latitude != null && event?.longitude != null
      ? { lat: Number(event.latitude), lng: Number(event.longitude) }
      : venueCoords;

  let query = supabase.from("discoverable_artists").select("*", { count: "exact" });
  if (f.q) query = query.ilike("act_name", `%${escapeLike(f.q)}%`);
  if (f.location) query = query.ilike("base_location", `%${escapeLike(f.location)}%`);
  if (f.genre) query = query.contains("genres", [f.genre]);
  if (f.format) query = query.contains("performance_formats", [f.format]);
  if (f.actType) query = query.eq("act_type", f.actType);
  if (f.maxBudget !== undefined) {
    query = query.or(`minimum_fee.lte.${f.maxBudget},minimum_fee.is.null`);
  }
  query = query.order("verified_at", { ascending: false, nullsFirst: false }).order("act_name");

  const limit = f.page * PAGE_SIZE;
  const radiusActive = f.withinRadius && !!target;
  const { data, count, error } = await query.range(0, (radiusActive ? RADIUS_CANDIDATES : limit) - 1);
  if (error) throw new Error("Failed to load artists");

  let rows = (data ?? []) as DiscoverableArtist[];
  let total = count ?? rows.length;
  if (radiusActive) {
    // Keep artists whose radius reaches the target, plus those we can't
    // measure (unknown ≠ unreachable).
    rows = rows.filter((a) => withinTravelRadius(a, target).reachable !== false);
    total = rows.length;
    rows = rows.slice(0, limit);
  }

  const artists = await decorateArtists(supabase, rows, { event, target });

  const activeCount = [f.q, f.genre, f.format, f.location, f.actType, f.maxBudget].filter(
    (v) => v !== undefined
  ).length + (f.withinRadius ? 1 : 0);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <PageHeader
        eyebrow="Discover"
        title="Verified artists in Pune"
        description="Every artist here has been reviewed by the Pune Live team. Pick one of your events to check date availability and build a shortlist."
      />

      {/* Event context: drives availability + shortlist */}
      <div className="flex flex-col gap-3 rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-cream-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-cream-50">
            <CalendarCheck2 className="size-4.5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink-900">
              {event ? `Inviting for: ${event.title}` : "Inviting for an event?"}
            </p>
            <p className="text-sm text-ink-500">
              {event
                ? `${formatEventDate(event.event_date, "long")} · select artists, then review & invite.`
                : events.length > 0
                  ? "Choose an event to see who has marked the date unavailable and to shortlist artists."
                  : "Publish an event request first — then you can shortlist and invite artists for it."}
            </p>
          </div>
        </div>
        {events.length > 0 ? (
          <form action={BASE} method="get" className="flex gap-2">
            {/* keep other filters when switching event */}
            {Object.entries({ q: f.q, genre: f.genre, format: f.format, location: f.location, act: f.actType, budget: f.maxBudget, radius: f.withinRadius ? "1" : undefined }).map(
              ([k, v]) => (v !== undefined ? <input key={k} type="hidden" name={k} value={String(v)} /> : null)
            )}
            <Select name="event" defaultValue={event?.id ?? ""} aria-label="Event" className="min-w-56">
              <option value="">No event selected</option>
              {events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title} · {formatEventDate(e.event_date)}
                </option>
              ))}
            </Select>
            <button
              type="submit"
              className="h-10 rounded-full bg-ink-900 px-4 text-sm font-medium text-cream-50 hover:bg-ink-800"
            >
              Use
            </button>
          </form>
        ) : (
          <Link
            href="/venue/dashboard/events/new"
            className="text-sm font-semibold text-violet-700 hover:underline"
          >
            Create an event request →
          </Link>
        )}
      </div>

      <FilterPanel
        action={BASE}
        activeCount={activeCount}
        clearHref={`${BASE}${toQueryString({ event: event?.id })}`}
        hidden={{ event: event?.id }}
      >
        <FilterField label="Artist or band name" htmlFor="q">
          <Input id="q" name="q" placeholder="Search by name" defaultValue={f.q} maxLength={80} />
        </FilterField>
        <FilterField label="Genre" htmlFor="genre">
          <Select id="genre" name="genre" defaultValue={f.genre ?? ""}>
            <option value="">Any genre</option>
            {(genres ?? []).map((g) => (
              <option key={g.name as string} value={g.name as string}>
                {g.name as string}
              </option>
            ))}
          </Select>
        </FilterField>
        <FilterField label="Performance format" htmlFor="format">
          <Select id="format" name="format" defaultValue={f.format ?? ""}>
            <option value="">Any format</option>
            {Object.entries(PERFORMANCE_FORMAT_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </FilterField>
        <FilterField label="Artist type" htmlFor="act">
          <Select id="act" name="act" defaultValue={f.actType ?? ""}>
            <option value="">Solo, duo or band</option>
            <option value="solo">Solo</option>
            <option value="duo">Duo</option>
            <option value="band">Band</option>
          </Select>
        </FilterField>
        <FilterField label="Based in" htmlFor="location">
          <Input id="location" name="location" placeholder="e.g. Kothrud" defaultValue={f.location} maxLength={80} />
        </FilterField>
        <FilterField label="Your budget (₹)" htmlFor="budget">
          <Input
            id="budget"
            name="budget"
            type="number"
            inputMode="numeric"
            min={0}
            step={500}
            placeholder="Max fee"
            defaultValue={f.maxBudget}
          />
        </FilterField>
        <FilterField label="Travel radius" htmlFor="radius" className="sm:col-span-2">
          <label className="flex h-10 items-center gap-2.5 text-sm text-ink-700">
            <input
              id="radius"
              type="checkbox"
              name="radius"
              value="1"
              defaultChecked={f.withinRadius}
              disabled={!target}
              className="size-4 rounded border-ink-300 accent-violet-600"
            />
            {target
              ? `Only artists who travel to ${event ? "this event" : "your venue"}`
              : "Add a map location to your venue or event to use this"}
          </label>
        </FilterField>
      </FilterPanel>

      <ResultsBar shown={artists.length} total={total} noun={["artist", "artists"]} />

      {event && artists.length > 0 && (
        <p className="flex items-start gap-2 text-xs text-ink-500">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          Availability is based on dates artists have blocked on their own calendar. No conflict
          doesn&apos;t mean confirmed — every invitation still needs the artist&apos;s acceptance.
        </p>
      )}

      {artists.length === 0 ? (
        <EmptyState
          icon={UserSearch}
          title={activeCount > 0 ? "No artists match these filters" : "No verified artists yet"}
          description={
            activeCount > 0
              ? "Try a different genre or format, or raise your budget."
              : "Artists appear here once the Pune Live team has verified their profile."
          }
        />
      ) : (
        <ArtistGrid artists={artists} eventId={event?.id} eventTitle={event?.title} />
      )}

      <LoadMore
        href={`${BASE}${qs(f, { page: f.page + 1 })}`}
        remaining={Math.max(0, total - artists.length)}
      />
    </div>
  );
}
