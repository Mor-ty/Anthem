import type { Metadata } from "next";
import { connection } from "next/server";

import { buildVenueOverview, type OverviewEvent } from "@/features/venue-console/overview-model";
import { VenueOverview } from "@/features/venue-console/venue-overview";
import { loadVenueInvitations } from "@/features/invitations/venue-queries";
import { puneToday } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Overview" };
export const instant = false;

export default async function VenueDashboardPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: venue } = user
    ? await supabase.from("venue_profiles").select("id, business_name").eq("owner_id", user.id).maybeSingle()
    : { data: null };

  const today = puneToday();
  const [{ data: events }, invitations] = venue
    ? await Promise.all([
        supabase
          .from("event_requests")
          .select("id, title, status, event_date, start_time, end_time, locality, budget_min, budget_max")
          .eq("venue_id", venue.id)
          .gte("event_date", today)
          .order("event_date", { ascending: true })
          .limit(100),
        loadVenueInvitations(supabase, { limit: 200 }),
      ])
    : [{ data: [] }, []];

  const now = new Date();
  const hour = Number(
    now.toLocaleString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false })
  );

  const model = buildVenueOverview({
    venueName: (venue?.business_name as string | undefined) ?? "there",
    events: (events ?? []) as OverviewEvent[],
    invitations,
    today,
    now,
    hour,
  });

  return <VenueOverview model={model} />;
}
