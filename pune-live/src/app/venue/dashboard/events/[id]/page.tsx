import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, MapPin, UserPlus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EventForm } from "@/features/venue/event-form";
import { EventStatusActions } from "@/features/venue/event-status-actions";
import { VenueInvitationList } from "@/features/invitations/venue-invitation-list";
import { loadVenueInvitations } from "@/features/invitations/venue-queries";
import { puneToday } from "@/lib/format";
import {
  EVENT_STATUS_LABELS,
  EVENT_TYPE_LABELS,
  PERFORMANCE_FORMAT_LABELS,
} from "@/features/venue/constants";
import { createClient } from "@/lib/supabase/server";
import type { EventRequest } from "@/types/database";

export const metadata: Metadata = {
  title: "Event request",
};

export const instant = false;

const EDITABLE = ["draft", "submitted"];

function formatDate(d: string) {
  return new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();

  const { data: event } = await supabase
    .from("event_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!event) notFound();
  const e = event as EventRequest;

  const [{ data: genres }, { data: venue }] = await Promise.all([
    supabase.from("genres").select("id, name").order("name"),
    supabase.from("venue_profiles").select("id").maybeSingle(),
  ]);

  const editable = EDITABLE.includes(e.status);
  const invitable =
    ["submitted", "matching", "reviewing"].includes(e.status) && e.event_date >= puneToday();
  const invitations = await loadVenueInvitations(supabase, { eventId: e.id });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2">
            <Link href="/venue/dashboard/events">
              <ArrowLeft className="size-4" /> All requests
            </Link>
          </Button>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
              {e.title}
            </h1>
            <Badge
              variant={
                e.status === "draft"
                  ? "outline"
                  : e.status === "cancelled" || e.status === "closed"
                    ? "dark"
                    : "violet-soft"
              }
            >
              {EVENT_STATUS_LABELS[e.status]}
            </Badge>
          </div>
          <p className="mt-1.5 text-sm text-ink-500">
            {EVENT_TYPE_LABELS[e.event_type]} · {formatDate(e.event_date)} ·{" "}
            {e.start_time.slice(0, 5)}–{e.end_time.slice(0, 5)}
          </p>
        </div>
        <EventStatusActions eventId={e.id} status={e.status} />
      </div>

      {!editable && (
        <Card>
          <CardHeader>
            <CardTitle>Request summary</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-400">
                Location
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-ink-700">
                <MapPin className="size-3.5" /> {e.address}, {e.locality}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-400">
                Genres
              </p>
              <p className="mt-1 text-ink-700">{e.preferred_genres.join(", ")}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-400">
                Formats
              </p>
              <p className="mt-1 text-ink-700">
                {e.preferred_formats
                  .map((f) => PERFORMANCE_FORMAT_LABELS[f] ?? f)
                  .join(", ")}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-400">
                Budget
              </p>
              <p className="mt-1 text-ink-700">
                {e.budget_min !== null || e.budget_max !== null
                  ? `₹${e.budget_min ?? "—"} – ₹${e.budget_max ?? "—"}`
                  : "Not specified"}
              </p>
            </div>
            {e.sound_setup && (
              <div className="sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-400">
                  Sound setup
                </p>
                <p className="mt-1 text-ink-700">{e.sound_setup}</p>
              </div>
            )}
            {e.additional_requirements && (
              <div className="sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-400">
                  Additional requirements
                </p>
                <p className="mt-1 whitespace-pre-line text-ink-700">
                  {e.additional_requirements}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Artist invitations</CardTitle>
            <p className="mt-1 text-sm text-ink-500">
              {invitations.length === 0
                ? invitable
                  ? "Find verified artists and invite one or several — each responds independently."
                  : e.status === "draft"
                    ? "Submit this request to start inviting artists."
                    : "New invitations can't be sent for this event."
                : `${invitations.filter((i) => i.status === "accepted").length} accepted · ${invitations.filter((i) => i.status === "pending").length} awaiting reply`}
            </p>
          </div>
          {invitable && (
            <Button asChild>
              <Link href={`/venue/dashboard/artists?event=${e.id}`}>
                <UserPlus className="size-4" /> Find & invite artists
              </Link>
            </Button>
          )}
        </CardHeader>
        {invitations.length > 0 && (
          <CardContent className="py-0">
            <VenueInvitationList rows={invitations} />
          </CardContent>
        )}
      </Card>

      {editable && venue && (
        <div className="rounded-3xl border border-ink-100 bg-white p-5 shadow-sm sm:p-8">
          <EventForm genres={genres ?? []} initial={e} />
        </div>
      )}
    </div>
  );
}
