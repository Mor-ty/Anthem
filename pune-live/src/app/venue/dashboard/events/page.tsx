import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { CalendarPlus, MapPin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/features/dashboard/empty-state";
import {
  EVENT_STATUS_LABELS,
  EVENT_TYPE_LABELS,
} from "@/features/venue/constants";
import { createClient } from "@/lib/supabase/server";
import type { EventRequest, EventRequestStatus } from "@/types/database";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Event requests",
};

export const instant = false;

const FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "submitted", label: "Submitted" },
  { value: "active", label: "Active" },
  { value: "closed", label: "Closed" },
];

const ACTIVE: EventRequestStatus[] = ["submitted", "matching", "reviewing"];

function statusVariant(status: EventRequestStatus) {
  switch (status) {
    case "draft":
      return "outline" as const;
    case "cancelled":
    case "closed":
      return "dark" as const;
    default:
      return "violet-soft" as const;
  }
}

export default async function VenueEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await connection();
  const { status: filter = "all" } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: venue } = user
    ? await supabase
        .from("venue_profiles")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle()
    : { data: null };

  let query = supabase
    .from("event_requests")
    .select("*")
    .order("event_date", { ascending: true });

  if (venue) query = query.eq("venue_id", venue.id);

  if (filter === "active") {
    query = query.in("status", ACTIVE);
  } else if (filter !== "all" && filter !== "closed") {
    query = query.eq("status", filter);
  } else if (filter === "closed") {
    query = query.in("status", ["closed", "cancelled"]);
  }

  const { data: events } = await query;
  const requests = (events ?? []) as EventRequest[];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
            Event requests
          </h1>
          <p className="mt-1.5 text-sm text-ink-500">
            Describe what you need — we&apos;ll match you with suitable artists.
          </p>
        </div>
        <Button asChild>
          <Link href="/venue/dashboard/events/new">
            <CalendarPlus className="size-4" /> New request
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={`/venue/dashboard/events?status=${f.value}`}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
              filter === f.value
                ? "border-violet-600 bg-violet-600 text-cream-50"
                : "border-ink-200 text-ink-600 hover:border-violet-400"
            )}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={CalendarPlus}
          title={filter === "all" ? "No event requests yet" : "Nothing here"}
          description={
            filter === "all"
              ? "Post your first event request to start matching with artists."
              : "No requests match this filter."
          }
          action={
            filter === "all" ? (
              <Button asChild>
                <Link href="/venue/dashboard/events/new">New event request</Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {requests.map((e) => (
            <li key={e.id}>
              <Link href={`/venue/dashboard/events/${e.id}`} className="block">
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardContent className="flex h-full flex-col gap-3 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate font-display font-semibold text-ink-900">
                          {e.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-ink-500">
                          {EVENT_TYPE_LABELS[e.event_type]}
                        </p>
                      </div>
                      <Badge variant={statusVariant(e.status)}>
                        {EVENT_STATUS_LABELS[e.status]}
                      </Badge>
                    </div>
                    <div className="mt-auto space-y-1 text-sm text-ink-600">
                      <p className="flex items-center gap-1.5">
                        <CalendarPlus className="size-3.5 text-violet-500" />
                        {new Date(`${e.event_date}T00:00:00`).toLocaleDateString(
                          "en-IN",
                          { day: "numeric", month: "short", year: "numeric" }
                        )}{" "}
                        · {e.start_time.slice(0, 5)}–{e.end_time.slice(0, 5)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="size-3.5 text-violet-500" />
                        <span className="truncate">
                          {e.address}, {e.locality}
                        </span>
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
