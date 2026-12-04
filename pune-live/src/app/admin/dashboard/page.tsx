import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock, ShieldCheck, ShieldX, Store, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth/admin";
import type { VerificationStatus } from "@/types/database";

export const metadata: Metadata = {
  title: "Overview",
};

export const instant = false;

const STATUS_ORDER: VerificationStatus[] = [
  "pending",
  "verified",
  "rejected",
  "suspended",
];

const STATUS_LABEL: Record<VerificationStatus, string> = {
  pending: "Pending review",
  verified: "Verified",
  rejected: "Rejected",
  suspended: "Suspended",
};

const STATUS_BADGE: Record<
  VerificationStatus,
  "warning" | "success" | "outline" | "dark"
> = {
  pending: "warning",
  verified: "success",
  rejected: "outline",
  suspended: "dark",
};

export default async function AdminDashboardPage() {
  await connection();
  const { supabase } = await requireAdmin();

  const [countsRes, recentRes, venueCountRes, venueRes, eventCountRes] =
    await Promise.all([
      supabase
        .from("artist_profiles")
        .select("verification_status")
        .returns<{ verification_status: VerificationStatus }[]>(),
      supabase
        .from("artist_profiles")
        .select("id, act_name, verification_status, submitted_at, created_at")
        .order("submitted_at", { ascending: false, nullsFirst: false })
        .limit(8),
      supabase
        .from("venue_profiles")
        .select("id", { count: "exact", head: true }),
      supabase
        .from("venue_profiles")
        .select("id, business_name, venue_type, locality, created_at")
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("event_requests")
        .select("id", { count: "exact", head: true }),
    ]);

  const counts: Record<VerificationStatus, number> = {
    pending: 0,
    verified: 0,
    rejected: 0,
    suspended: 0,
  };
  for (const row of countsRes.data ?? []) {
    counts[row.verification_status] += 1;
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  const recent = (recentRes.data ?? []) as {
    id: string;
    act_name: string;
    verification_status: VerificationStatus;
    submitted_at: string | null;
    created_at: string;
  }[];

  const venues = (venueRes.data ?? []) as {
    id: string;
    business_name: string;
    venue_type: string;
    locality: string;
    created_at: string;
  }[];

  const stats = [
    { label: "Total artists", value: total, icon: Users },
    { label: "Pending review", value: counts.pending, icon: Clock },
    { label: "Verified", value: counts.verified, icon: ShieldCheck },
    { label: "Rejected / suspended", value: counts.rejected + counts.suspended, icon: ShieldX },
  ];

  const venueStats = [
    { label: "Venues", value: venueCountRes.count ?? 0, icon: Store },
    { label: "Event requests", value: eventCountRes.count ?? 0, icon: CalendarDays },
  ];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
          Overview
        </h1>
        <p className="mt-1 text-sm text-ink-500">
          Artist verification pipeline at a glance.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex size-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <s.icon className="size-5" />
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-ink-900">
                  {s.value}
                </p>
                <p className="text-xs text-ink-500">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="mb-3 font-display text-lg font-semibold text-ink-900">
          Venues
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {venueStats.map((s) => (
            <Card key={s.label}>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex size-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <s.icon className="size-5" />
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-ink-900">
                    {s.value}
                  </p>
                  <p className="text-xs text-ink-500">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent venues</CardTitle>
          </CardHeader>
          <CardContent>
            {venues.length === 0 ? (
              <p className="text-sm text-ink-400">No venues yet.</p>
            ) : (
              <ul className="divide-y divide-ink-50">
                {venues.map((v) => (
                  <li
                    key={v.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-900">
                        {v.business_name}
                      </p>
                      <p className="text-xs text-ink-400">
                        {v.venue_type.replace(/_/g, " ")} · {v.locality}
                      </p>
                    </div>
                    <span className="text-xs text-ink-400">
                      {new Date(v.created_at).toLocaleDateString("en-IN")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>By status</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-ink-50">
              {STATUS_ORDER.map((status) => (
                <li
                  key={status}
                  className="flex items-center justify-between py-2.5"
                >
                  <Badge variant={STATUS_BADGE[status]}>
                    {STATUS_LABEL[status]}
                  </Badge>
                  <span className="text-sm font-semibold text-ink-900">
                    {counts[status]}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Recent submissions</CardTitle>
            <Link
              href="/admin/artists"
              className="inline-flex items-center gap-1 text-sm font-medium text-violet-700 hover:underline"
            >
              View all <ArrowRight className="size-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="text-sm text-ink-400">No artists yet.</p>
            ) : (
              <ul className="divide-y divide-ink-50">
                {recent.map((a) => (
                  <li key={a.id}>
                    <Link
                      href={`/admin/artists/${a.id}`}
                      className="flex items-center justify-between gap-3 py-2.5 hover:bg-cream-100/60 -mx-2 px-2 rounded-lg"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink-900">
                          {a.act_name}
                        </p>
                        <p className="text-xs text-ink-400">
                          {a.submitted_at
                            ? `Submitted ${new Date(a.submitted_at).toLocaleDateString("en-IN")}`
                            : "Draft"}
                        </p>
                      </div>
                      <Badge variant={STATUS_BADGE[a.verification_status]}>
                        {STATUS_LABEL[a.verification_status]}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
