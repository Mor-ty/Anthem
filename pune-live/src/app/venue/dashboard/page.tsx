import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  CalendarPlus,
  CalendarDays,
  Inbox,
  Send,
  Store,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/features/dashboard/empty-state";
import { createClient } from "@/lib/supabase/server";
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
    ? await supabase
        .from("venue_profiles")
        .select("*")
        .eq("owner_id", user.id)
        .maybeSingle()
    : { data: null };

  const profile = venue as VenueProfile | null;

  const { data: events } = profile
    ? await supabase
        .from("event_requests")
        .select("*")
        .eq("venue_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(50)
    : { data: [] };

  const requests = (events ?? []) as EventRequest[];
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });

  const total = requests.length;
  const active = requests.filter((e) =>
    ACTIVE_STATUSES.includes(e.status)
  ).length;
  const upcoming = requests.filter(
    (e) =>
      e.event_date >= today &&
      e.status !== "cancelled" &&
      e.status !== "closed"
  ).length;
  const drafts = requests.filter((e) => e.status === "draft").length;

  const stats = [
    { label: "Total requests", value: total, icon: Send },
    { label: "Active", value: active, icon: CalendarDays },
    { label: "Upcoming events", value: upcoming, icon: CalendarPlus },
    { label: "Pending responses", value: "0", icon: Inbox },
  ];

  const recent = requests.slice(0, 5);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
            Welcome back{profile ? `, ${profile.business_name}` : ""}
          </h1>
          <p className="mt-1.5 text-sm text-ink-500">
            Post an event request and we&apos;ll match you with Pune artists.
          </p>
        </div>
        <Button asChild>
          <Link href="/venue/dashboard/events/new">
            <CalendarPlus className="size-4" /> New event request
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="flex items-center gap-4 p-5">
              <span className="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <stat.icon className="size-5" />
              </span>
              <div>
                <p className="font-display text-2xl font-bold text-ink-900">
                  {stat.value}
                </p>
                <p className="text-xs text-ink-500">{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {drafts > 0 && (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Store className="mt-0.5 size-5 shrink-0 text-amber-600" />
              <div>
                <p className="text-sm font-semibold text-ink-900">
                  {drafts} draft request{drafts === 1 ? "" : "s"} not submitted
                </p>
                <p className="text-sm text-ink-600">
                  Drafts aren&apos;t visible to artists — submit them to start
                  matching.
                </p>
              </div>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/venue/dashboard/events">Review drafts</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Recent requests</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/venue/dashboard/events">View all</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <EmptyState
              icon={CalendarPlus}
              title="No event requests yet"
              description="Create your first event request — tell us the date, budget and the kind of artists you're looking for."
              action={
                <Button asChild>
                  <Link href="/venue/dashboard/events/new">
                    New event request
                  </Link>
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-ink-50">
              {recent.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/venue/dashboard/events/${e.id}`}
                    className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-3 hover:bg-cream-100/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-900">
                        {e.title}
                      </p>
                      <p className="text-xs text-ink-500">
                        {new Date(`${e.event_date}T00:00:00`).toLocaleDateString(
                          "en-IN",
                          { day: "numeric", month: "short", year: "numeric" }
                        )}{" "}
                        · {e.locality}
                      </p>
                    </div>
                    <Badge
                      variant={
                        e.status === "draft"
                          ? "outline"
                          : e.status === "cancelled" || e.status === "closed"
                            ? "dark"
                            : "violet-soft"
                      }
                    >
                      {e.status}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
