import type { ArtistCardData } from "@/features/discovery/artist-grid";
import { withinTravelRadius } from "@/features/discovery/filters";
import type { createClient } from "@/lib/supabase/server";
import { puneToday } from "@/lib/format";
import { signedPortfolioUrls } from "@/lib/storage";
import type { DiscoverableArtist, EventRequest } from "@/types/database";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export const INVITABLE_STATUSES = ["submitted", "matching", "reviewing"] as const;

export type InvitableEvent = Pick<
  EventRequest,
  "id" | "title" | "event_date" | "start_time" | "end_time" | "latitude" | "longitude" | "status"
>;

/** The venue's own events that can receive invitations (RLS scopes to owner). */
export async function listInvitableEvents(supabase: Supabase): Promise<InvitableEvent[]> {
  const { data } = await supabase
    .from("event_requests")
    .select("id, title, event_date, start_time, end_time, latitude, longitude, status")
    .in("status", [...INVITABLE_STATUSES])
    .gte("event_date", puneToday())
    .order("event_date", { ascending: true })
    .limit(50);
  return (data ?? []) as InvitableEvent[];
}

export async function getVenueCoords(
  supabase: Supabase
): Promise<{ lat: number; lng: number } | null> {
  const { data } = await supabase
    .from("venue_profiles")
    .select("latitude, longitude")
    .maybeSingle();
  if (data?.latitude == null || data?.longitude == null) return null;
  return { lat: Number(data.latitude), lng: Number(data.longitude) };
}

/**
 * Turn view rows into card data: signed cover images, distance / travel
 * radius, and — when an event is given — the authoritative server-side
 * conflict check plus existing-invitation flags.
 */
export async function decorateArtists(
  supabase: Supabase,
  artists: DiscoverableArtist[],
  opts: {
    event?: InvitableEvent | null;
    target?: { lat: number; lng: number } | null;
  } = {}
): Promise<ArtistCardData[]> {
  const ids = artists.map((a) => a.id);
  const [urls, conflicts, invited] = await Promise.all([
    signedPortfolioUrls(
      supabase,
      artists.map((a) => a.cover_storage_path)
    ),
    opts.event && ids.length
      ? supabase
          .rpc("event_artist_conflicts", { p_event_id: opts.event.id, p_artist_ids: ids })
          .then(({ data }) => {
            const m = new Map<string, boolean>();
            for (const r of (data ?? []) as Array<{ artist_id: string; has_conflict: boolean }>) {
              m.set(r.artist_id, r.has_conflict);
            }
            return m;
          })
      : Promise.resolve(null),
    opts.event && ids.length
      ? supabase
          .from("event_invitations")
          .select("artist_profile_id")
          .eq("event_request_id", opts.event.id)
          .in("status", ["pending", "accepted"])
          .in("artist_profile_id", ids)
          .then(({ data }) => new Set((data ?? []).map((r) => r.artist_profile_id as string)))
      : Promise.resolve(null),
  ]);

  return artists.map((a) => {
    const geo = withinTravelRadius(a, opts.target ?? null);
    return {
      id: a.id,
      act_name: a.act_name,
      act_type: a.act_type,
      bio: a.bio,
      base_location: a.base_location,
      minimum_fee: a.minimum_fee,
      maximum_fee: a.maximum_fee,
      performance_formats: a.performance_formats,
      genres: a.genres,
      portfolio_count: a.portfolio_count,
      coverUrl: a.cover_storage_path ? urls[a.cover_storage_path] ?? null : null,
      distanceKm: geo.distanceKm,
      reachable: geo.reachable,
      hasConflict: conflicts ? conflicts.get(a.id) ?? false : undefined,
      alreadyInvited: invited ? invited.has(a.id) : undefined,
    };
  });
}
