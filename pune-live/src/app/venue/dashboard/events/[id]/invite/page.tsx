import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, CalendarDays, Clock, IndianRupee, MapPin } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MetaItem } from "@/features/discovery/ui";
import { decorateArtists, INVITABLE_STATUSES } from "@/features/discovery/venue-data";
import { InviteComposer } from "@/features/invitations/invite-composer";
import { MAX_INVITES_PER_BATCH } from "@/features/invitations/rules";
import { requireRole } from "@/lib/auth/role";
import { formatBudget, formatEventDate, formatTimeRange, puneToday } from "@/lib/format";
import type { DiscoverableArtist, EventRequest } from "@/types/database";

export const metadata: Metadata = { title: "Invite artists" };
export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function InviteArtistsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const sp = await searchParams;
  const { supabase } = await requireRole("venue");

  // RLS limits this to the caller's own events.
  const { data: ev } = await supabase.from("event_requests").select("*").eq("id", id).maybeSingle();
  if (!ev) notFound();
  const event = ev as EventRequest;

  const eligible =
    (INVITABLE_STATUSES as readonly string[]).includes(event.status) && event.event_date >= puneToday();

  const raw = typeof sp.artists === "string" ? sp.artists : "";
  const ids = [...new Set(raw.split(",").filter((x) => UUID.test(x)))].slice(0, MAX_INVITES_PER_BATCH);

  let initial: Awaited<ReturnType<typeof decorateArtists>> = [];
  if (eligible && ids.length > 0) {
    const { data } = await supabase.from("discoverable_artists").select("*").in("id", ids);
    const rows = (data ?? []) as DiscoverableArtist[];
    // Preserve shortlist order.
    rows.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    const target =
      event.latitude != null && event.longitude != null
        ? { lat: Number(event.latitude), lng: Number(event.longitude) }
        : null;
    initial = await decorateArtists(supabase, rows, { event, target });
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link href={`/venue/dashboard/events/${event.id}`}>
          <ArrowLeft className="size-4" /> Back to event
        </Link>
      </Button>

      <PageHeader eyebrow="Invite artists" title={event.title} />

      <Card>
        <CardContent className="grid gap-2 p-5 sm:grid-cols-2">
          <MetaItem icon={CalendarDays}>{formatEventDate(event.event_date, "long")}</MetaItem>
          <MetaItem icon={Clock}>{formatTimeRange(event.start_time, event.end_time)} IST</MetaItem>
          <MetaItem icon={MapPin}>{event.locality}</MetaItem>
          <MetaItem icon={IndianRupee}>{formatBudget(event.budget_min, event.budget_max)}</MetaItem>
        </CardContent>
      </Card>

      {!eligible ? (
        <Card className="border-amber-200 bg-amber-50/60">
          <CardContent className="p-5 text-sm text-amber-900">
            {event.status === "draft"
              ? "Submit this event request before inviting artists."
              : event.event_date < puneToday()
                ? "This event date has passed, so new invitations can't be sent."
                : "This event is closed or cancelled, so new invitations can't be sent."}
          </CardContent>
        </Card>
      ) : (
        <InviteComposer
          eventId={event.id}
          eventTitle={event.title}
          initialArtists={initial}
          budgetMax={event.budget_max}
        />
      )}
    </div>
  );
}
