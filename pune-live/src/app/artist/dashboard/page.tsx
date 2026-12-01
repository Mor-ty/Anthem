import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Inbox, Music2, UserRound } from "lucide-react";

import { EmptyState } from "@/features/dashboard/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Overview",
};

const stats = [
  { label: "Upcoming gigs", value: "0", icon: CalendarDays },
  { label: "Booking requests", value: "0", icon: Inbox },
  { label: "Profile views", value: "—", icon: UserRound },
];

export default function DashboardOverviewPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
          Welcome to Pune Live
        </h1>
        <p className="mt-1.5 text-sm text-ink-500">
          Your artist dashboard is ready. Complete your profile to start
          receiving booking requests.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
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

      <Card className="border-violet-200 bg-gradient-to-br from-violet-50 to-cream-50">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Music2 className="size-5 text-violet-600" />
            <CardTitle>Complete your artist profile</CardTitle>
            <Badge variant="violet-soft">Recommended</Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-lg text-sm text-ink-600">
            Add your genres, set length, budget and a performance video so
            venues across Pune can discover and book you.
          </p>
          <Button asChild>
            <Link href="/artist/dashboard/profile">Set up profile</Link>
          </Button>
        </CardContent>
      </Card>

      <EmptyState
        icon={CalendarDays}
        title="No gigs yet"
        description="Once venues send booking requests, they'll appear here. Finish your profile to get discovered faster."
      />
    </div>
  );
}
