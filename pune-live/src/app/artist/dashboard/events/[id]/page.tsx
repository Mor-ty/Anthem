import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  IndianRupee,
  Info,
  MailCheck,
  MapPin,
  Store,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DetailRow, MetaItem, TagList } from "@/features/discovery/ui";
import { INVITATION_STATUS_LABELS } from "@/features/invitations/rules";
import {
  EVENT_TYPE_LABELS,
  PERFORMANCE_FORMAT_LABELS,
  VENUE_TYPE_LABELS,
} from "@/features/venue/constants";
import { requireRole } from "@/lib/auth/role";
import {
  formatBudget,
  formatDuration,
  formatEventDate,
  formatTimeRange,
} from "@/lib/format";
import type { DiscoverableEvent, InvitationStatus } from "@/types/database";

export const metadata: Metadata = { title: "Event details" };
export const instant = false;

export default async function ArtistEventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const { supabase } = await requireRole("artist");

  const [{ data }, { data: invitation }] = await Promise.all([
    supabase.from("discoverable_events").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("event_invitations")
      .select("id, status")
      .eq("event_request_id", id)
      .order("invited_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (!data) notFound();
  const e = data as DiscoverableEvent;
  const inviteStatus = invitation?.status as InvitationStatus | undefined;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-3">
          <Link href="/artist/dashboard/events">
            <ArrowLeft className="size-4" /> All events
          </Link>
        </Button>

        <div className="overflow-hidden rounded-3xl bg-ink-950 text-cream-50">
          <div className="glow-violet relative p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="dark" className="border border-ink-600">
                {EVENT_TYPE_LABELS[e.event_type]}
              </Badge>
              {inviteStatus && (
                <Badge variant="success">
                  <MailCheck className="size-3" />
                  Invitation · {INVITATION_STATUS_LABELS[inviteStatus]}
                </Badge>
              )}
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              {e.title}
            </h1>
            <p className="mt-2 flex items-center gap-2 text-ink-300">
              <Store className="size-4" />
              {e.venue_name} · {VENUE_TYPE_LABELS[e.venue_type]}
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 [&_span]:text-ink-100 [&_svg]:text-violet-300">
              <MetaItem icon={CalendarDays}>{formatEventDate(e.event_date, "long")}</MetaItem>
              <MetaItem icon={Clock}>{formatTimeRange(e.start_time, e.end_time)} IST</MetaItem>
              <MetaItem icon={MapPin}>{e.locality}, Pune</MetaItem>
              <MetaItem icon={IndianRupee}>{formatBudget(e.budget_min, e.budget_max)}</MetaItem>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <Card>
          <CardHeader>
            <CardTitle>Requirements</CardTitle>
          </CardHeader>
          <CardContent>
            <dl>
              <DetailRow label="Genres">
                {e.preferred_genres.length ? (
                  <TagList items={e.preferred_genres} max={20} tone="violet" />
                ) : (
                  "Open to any genre"
                )}
              </DetailRow>
              <DetailRow label="Performance format">
                {e.preferred_formats.length ? (
                  <TagList
                    items={e.preferred_formats.map((f) => PERFORMANCE_FORMAT_LABELS[f] ?? f)}
                    max={20}
                  />
                ) : (
                  "Flexible"
                )}
              </DetailRow>
              <DetailRow label="Set length">
                {formatDuration(e.performance_duration_minutes) ?? "To be discussed"}
              </DetailRow>
              <DetailRow label="Sound & equipment">
                {e.sound_setup ?? "Not specified — confirm with the venue"}
              </DetailRow>
              <DetailRow label="About this event">
                <p className="whitespace-pre-line">
                  {e.additional_requirements ?? "No additional notes."}
                </p>
              </DetailRow>
            </dl>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardContent className="flex flex-col gap-3 p-5">
            <span className="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <Info className="size-5" />
            </span>
            {inviteStatus ? (
              <>
                <p className="font-semibold text-ink-900">You&apos;ve been invited</p>
                <p className="text-sm text-ink-500">
                  Respond from your invitations inbox. Accepting is not a confirmed booking
                  yet — the venue will follow up to finalise details.
                </p>
                <Button asChild>
                  <Link href="/artist/dashboard/invitations">Open invitations</Link>
                </Button>
              </>
            ) : (
              <>
                <p className="font-semibold text-ink-900">How bookings work</p>
                <p className="text-sm text-ink-500">
                  Venues browse verified artists and send invitations. Keep your profile,
                  pricing and availability current so you show up for events like this.
                </p>
                <Button asChild variant="outline">
                  <Link href="/artist/dashboard/availability">Update availability</Link>
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
