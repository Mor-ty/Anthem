import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { CalendarPlus, CalendarDays, Inbox, Search, Store, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatTile } from "@/components/ui/stat-tile";
import { StatusChip } from "@/components/ui/status-chip";
import { IdentityTile } from "@/components/ui/identity-tile";
import { EmptyState } from "@/features/dashboard/empty-state";
import { loadVenueInvitations } from "@/features/invitations/venue-queries";
import { formatEventDate, formatRelative, puneToday } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import type {
  EventRequest,
  EventRequestStatus,
  VenueProfile,
} from "@/types/database";

export const metadata: Metadata = {
  title: "Overview",
};

export const instant = false;

const ACTIVE_STATUSES: EventRequestStatus[] = [
  "submitted",
  "matching",
  "reviewing",
];

export default async function VenueDashboardPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: venue } = user
    ? await supabase.from("venue_profiles").select("*").eq("owner_id", user.id).maybeSingle()
    : { data: null };
  const profile = venue as VenueProfile | null;

  const { data: events } = profile
    ? await supabase
        .from("event_requests")
        .select("*")
        .eq("venue_id", profile.id)
        .order("event_date", { ascending: true })
        .limit(50)
    : { data: [] };
  const requests = (events ?? []) as EventRequest[];
  const invitations = profile ? await loadVenueInvitations(supabase, { limit: 50 }) : [];

  const today = puneToday();
  const live = requests.filter((e) => ACTIVE_STATUSES.includes(e.status) && e.event_date >= today);
  const drafts = requests.filter((e) => e.status === "draft").length;
  const pending = invitations.filter((i) => i.status === "pending").length;
  const accepted = invitations.filter((i) => i.status === "accepted").length;
  const responses = invitations
    .filter((i) => i.responded_at && (i.status === "accepted" || i.status === "declined"))
    .sort((a, b) => (b.responded_at! > a.responded_at! ? 1 : -1))
    .slice(0, 4);
  const upcoming = requests
    .filter((e) => e.event_date >= today && e.status !== "cancelled" && e.status !== "closed")
    .slice(0, 4);

  const hasEvents = requests.length > 0;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
      <PageHeader
        title={`Welcome back${profile ? `, ${profile.business_name}` : ""}`}
        description={
          accepted > 0
            ? `${accepted} artist${accepted === 1 ? " has" : "s have"} said yes. Confirm the details with them directly.`
            : "Post an event, find artists, and keep track of who replied."
        }
        actions={
          <Button asChild>
            <Link href="/venue/dashboard/events/new">
              <CalendarPlus className="size-4" /> Post an event
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={Inbox} label="Awaiting replies" value={pending} href="/venue/dashboard/invitations" emphasis={pending > 0} />
        <StatTile icon={Users} label="Artists said yes" value={accepted} href="/venue/dashboard/invitations" />
        <StatTile icon={CalendarDays} label="Live events" value={live.length} href="/venue/dashboard/events" />
        <StatTile icon={Search} label="Find artists" value="Browse" href="/venue/dashboard/artists" />
      </div>

      {drafts > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Store className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden />
            <div>
              <p className="text-sm font-semibold text-ink-900">
                {drafts} draft{drafts === 1 ? "" : "s"} not yet visible to artists
              </p>
              <p className="text-sm text-ink-600">Submit a draft to make it discoverable and start inviting.</p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/venue/dashboard/events">Review drafts</Link>
          </Button>
        </div>
      )}

      {!hasEvents ? (
        <Card>
          <CardContent className="p-2">
            <EmptyState
              icon={CalendarPlus}
              title="Post your first event"
              description="Add the date, budget and the sound you want. Then invite artists straight from their profiles."
              action={
                <Button asChild>
                  <Link href="/venue/dashboard/events/new">Post an event</Link>
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Upcoming events</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/venue/dashboard/events">View all</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {upcoming.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-500">No upcoming events. Post one to get started.</p>
              ) : (
                <ul className="divide-y divide-ink-100">
                  {upcoming.map((e) => (
                    <li key={e.id}>
                      <Link
                        href={`/venue/dashboard/events/${e.id}`}
                        className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-cream-100/70"
                      >
                        <IdentityTile name={e.title} className="size-11 rounded-xl" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink-900">{e.title}</p>
                          <p className="truncate text-xs text-ink-500">
                            {formatEventDate(e.event_date)} · {e.locality}
                          </p>
                        </div>
                        <StatusChip tone={e.status === "draft" ? "neutral" : "success"}>
                          {e.status === "draft" ? "Draft" : "Open"}
                        </StatusChip>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Recent replies</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/venue/dashboard/invitations">All</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {responses.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-500">
                  Replies appear here once invited artists respond.
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {responses.map((r) => (
                    <li key={r.id} className="flex items-center gap-3">
                      <IdentityTile name={r.artist_name} className="size-9 rounded-full text-xs" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink-900">{r.artist_name}</p>
                        <p className="truncate text-xs text-ink-500">
                          {r.event_title} · {formatRelative(r.responded_at!)}
                        </p>
                      </div>
                      <StatusChip tone={r.status === "accepted" ? "success" : "muted"}>
                        {r.status === "accepted" ? "Yes" : "Declined"}
                      </StatusChip>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
