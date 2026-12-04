import type { VenueInvitationRow } from "@/features/invitations/venue-invitation-list";
import type { createClient } from "@/lib/supabase/server";
import type { InvitationStatus } from "@/types/database";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * The venue's invitations (RLS: own events only), with artist and event
 * names. Artist names are fetched separately because a suspended artist is
 * no longer publicly readable — we still show the invitation row.
 */
export async function loadVenueInvitations(
  supabase: Supabase,
  opts: { eventId?: string; limit?: number } = {}
): Promise<VenueInvitationRow[]> {
  let q = supabase
    .from("event_invitations")
    .select(
      "id, status, availability_conflict, invited_at, responded_at, artist_profile_id, event_request_id, event_requests(title, event_date)"
    )
    .order("invited_at", { ascending: false })
    .limit(opts.limit ?? 200);
  if (opts.eventId) q = q.eq("event_request_id", opts.eventId);

  const { data, error } = await q;
  if (error) throw new Error("Failed to load invitations");

  type Row = {
    id: string;
    status: InvitationStatus;
    availability_conflict: boolean;
    invited_at: string;
    responded_at: string | null;
    artist_profile_id: string;
    event_request_id: string;
    event_requests: { title: string; event_date: string } | { title: string; event_date: string }[] | null;
  };
  const rows = (data ?? []) as unknown as Row[];

  const artistIds = [...new Set(rows.map((r) => r.artist_profile_id))];
  const names = new Map<string, string>();
  if (artistIds.length) {
    const { data: artists } = await supabase
      .from("discoverable_artists")
      .select("id, act_name")
      .in("id", artistIds);
    for (const a of artists ?? []) names.set(a.id as string, a.act_name as string);
  }

  return rows.map((r) => {
    const ev = Array.isArray(r.event_requests) ? r.event_requests[0] : r.event_requests;
    return {
      id: r.id,
      status: r.status,
      availability_conflict: r.availability_conflict,
      invited_at: r.invited_at,
      responded_at: r.responded_at,
      artist_id: r.artist_profile_id,
      artist_name: names.get(r.artist_profile_id) ?? "Artist no longer listed",
      event_id: r.event_request_id,
      event_title: ev?.title ?? "Event",
      event_date: ev?.event_date ?? "",
    };
  });
}
