import type { Metadata } from "next";
import { connection } from "next/server";
import { CalendarSearch } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { EmptyState } from "@/features/dashboard/empty-state";
import { EventCard } from "@/features/discovery/event-card";
import {
  escapeLike,
  PAGE_SIZE,
  parseEventFilters,
  toQueryString,
  type EventFilters,
} from "@/features/discovery/filters";
import {
  FilterField,
  FilterPanel,
  LoadMore,
  ResultsBar,
  SortLinks,
} from "@/features/discovery/ui";
import {
  EVENT_TYPE_LABELS,
  EVENT_TYPES,
  PERFORMANCE_FORMAT_LABELS,
} from "@/features/venue/constants";
import { requireRole } from "@/lib/auth/role";
import { puneToday } from "@/lib/format";
import type { DiscoverableEvent } from "@/types/database";

export const metadata: Metadata = { title: "Discover events" };
export const instant = false;

const BASE = "/artist/dashboard/events";

function qs(f: EventFilters, overrides: Partial<Record<string, string | number | undefined>> = {}) {
  return toQueryString({
    from: f.from,
    to: f.to,
    location: f.location,
    genre: f.genre,
    format: f.format,
    budget: f.minBudget,
    type: f.type,
    sort: f.sort === "upcoming" ? undefined : f.sort,
    ...overrides,
  });
}

export default async function DiscoverEventsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const { supabase, userId } = await requireRole("artist");
  const f = parseEventFilters(await searchParams);

  let query = supabase.from("discoverable_events").select("*", { count: "exact" });
  if (f.from) query = query.gte("event_date", f.from);
  if (f.to) query = query.lte("event_date", f.to);
  if (f.location) query = query.ilike("locality", `%${escapeLike(f.location)}%`);
  if (f.genre) query = query.contains("preferred_genres", [f.genre]);
  if (f.format) query = query.contains("preferred_formats", [f.format]);
  if (f.type) query = query.eq("event_type", f.type);
  if (f.minBudget !== undefined) {
    query = query.or(`budget_max.gte.${f.minBudget},budget_max.is.null`);
  }
  query =
    f.sort === "recent"
      ? query.order("created_at", { ascending: false })
      : query.order("event_date", { ascending: true }).order("start_time", { ascending: true });

  const limit = f.page * PAGE_SIZE;

  const [{ data, count, error }, { data: genres }, { data: artist }] = await Promise.all([
    query.range(0, limit - 1),
    supabase.from("genres").select("name").order("name"),
    supabase.from("artist_profiles").select("id").eq("owner_id", userId).maybeSingle(),
  ]);

  if (error) throw new Error("Failed to load events");

  const events = (data ?? []) as DiscoverableEvent[];
  const total = count ?? events.length;

  // Mark events the artist has already been invited to.
  const invitedIds = new Set<string>();
  if (artist && events.length > 0) {
    const { data: inv } = await supabase
      .from("event_invitations")
      .select("event_request_id")
      .in(
        "event_request_id",
        events.map((e) => e.id)
      );
    for (const r of inv ?? []) invitedIds.add(r.event_request_id as string);
  }

  const activeCount = [f.from, f.to, f.location, f.genre, f.format, f.minBudget, f.type].filter(
    (v) => v !== undefined
  ).length;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <PageHeader
        eyebrow="Discover"
        title="Events looking for artists"
        description="Live requests from verified Pune venues. Venue contact details are shared once you're invited and accept."
      />

      <FilterPanel action={BASE} activeCount={activeCount} clearHref={BASE} hidden={{ sort: f.sort === "recent" ? "recent" : undefined }}>
        <FilterField label="From date" htmlFor="from">
          <Input id="from" name="from" type="date" min={puneToday()} defaultValue={f.from} />
        </FilterField>
        <FilterField label="To date" htmlFor="to">
          <Input id="to" name="to" type="date" min={puneToday()} defaultValue={f.to} />
        </FilterField>
        <FilterField label="Location" htmlFor="location">
          <Input
            id="location"
            name="location"
            placeholder="e.g. Baner, Koregaon Park"
            defaultValue={f.location}
            maxLength={80}
          />
        </FilterField>
        <FilterField label="Event type" htmlFor="type">
          <Select id="type" name="type" defaultValue={f.type ?? ""}>
            <option value="">Any type</option>
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {EVENT_TYPE_LABELS[t]}
              </option>
            ))}
          </Select>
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
        <FilterField label="Minimum budget (₹)" htmlFor="budget">
          <Input
            id="budget"
            name="budget"
            type="number"
            inputMode="numeric"
            min={0}
            step={500}
            placeholder="e.g. 5000"
            defaultValue={f.minBudget}
          />
        </FilterField>
      </FilterPanel>

      <ResultsBar
        shown={events.length}
        total={total}
        noun={["event", "events"]}
        sortSlot={
          <SortLinks
            current={f.sort}
            options={[
              { value: "upcoming", label: "Upcoming first" },
              { value: "recent", label: "Recently posted" },
            ]}
            hrefFor={(v) => `${BASE}${qs(f, { sort: v === "upcoming" ? undefined : v })}`}
          />
        }
      />

      {events.length === 0 ? (
        <EmptyState
          icon={CalendarSearch}
          title={activeCount > 0 ? "No events match these filters" : "No open events right now"}
          description={
            activeCount > 0
              ? "Try widening the dates or clearing a filter."
              : "When Pune venues publish new requests they'll appear here. Keep your availability up to date so venues can invite you."
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {events.map((e) => (
            <EventCard key={e.id} event={e} invited={invitedIds.has(e.id)} />
          ))}
        </div>
      )}

      <LoadMore
        href={`${BASE}${qs(f, { page: f.page + 1 })}`}
        remaining={Math.max(0, total - events.length)}
      />
    </div>
  );
}
