import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  Music2,
  ShieldBan,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/features/dashboard/empty-state";
import { requireAdmin } from "@/lib/auth/admin";
import type { VerificationStatus } from "@/types/database";

export const metadata: Metadata = {
  title: "Admin overview",
};

export const instant = false;

const STATUS_META: Record<
  VerificationStatus,
  { label: string; variant: "success" | "warning" | "outline" | "dark" }
> = {
  verified: { label: "Verified", variant: "success" },
  pending: { label: "Pending", variant: "warning" },
  rejected: { label: "Rejected", variant: "outline" },
  suspended: { label: "Suspended", variant: "dark" },
};

async function countRows(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  table: "profiles" | "artist_profiles",
  filter?: { column: string; value: string }
) {
  let query = supabase
    .from(table)
    .select("id", { count: "exact", head: true });
  if (filter) query = query.eq(filter.column, filter.value);
  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export default async function AdminDashboardPage() {
  await connection();
  const { supabase } = await requireAdmin();

  const [
    artistAccounts,
    completedProfiles,
    verified,
    pending,
    rejected,
    suspended,
    recentArtists,
    pendingQueue,
  ] = await Promise.all([
    countRows(supabase, "profiles", { column: "role", value: "artist" }),
    countRows(supabase, "artist_profiles"),
    countRows(supabase, "artist_profiles", {
      column: "verification_status",
      value: "verified",
    }),
    countRows(supabase, "artist_profiles", {
      column: "verification_status",
      value: "pending",
    }),
    countRows(supabase, "artist_profiles", {
      column: "verification_status",
      value: "rejected",
    }),
    countRows(supabase, "artist_profiles", {
      column: "verification_status",
      value: "suspended",
    }),
    supabase
      .from("artist_profiles")
      .select("id, act_name, base_location, verification_status, created_at, owner_id")
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("artist_profiles")
      .select("id, act_name, base_location, submitted_at, owner_id")
      .eq("verification_status", "pending")
      .order("submitted_at", { ascending: true, nullsFirst: true })
      .limit(6),
  ]);

  if (recentArtists.error) throw new Error(recentArtists.error.message);
  if (pendingQueue.error) throw new Error(pendingQueue.error.message);

  // Resolve owner names in one query (no N+1).
  const ownerIds = [
    ...new Set(
      [...recentArtists.data, ...pendingQueue.data].map((a) => a.owner_id)
    ),
  ];
  const { data: owners } = ownerIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", ownerIds)
    : { data: [] };
  const ownerName = new Map((owners ?? []).map((o) => [o.id, o.full_name]));

  const incomplete = Math.max(artistAccounts - completedProfiles, 0);

  const metrics = [
    { label: "Artist accounts", value: artistAccounts, icon: Users },
    { label: "Completed profiles", value: completedProfiles, icon: Music2 },
    { label: "Verified", value: verified, icon: BadgeCheck },
    { label: "Pending review", value: pending, icon: Clock },
    { label: "Rejected", value: rejected, icon: UserX },
    { label: "Suspended", value: suspended, icon: ShieldBan },
    { label: "Incomplete onboarding", value: incomplete, icon: UserCheck },
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
          Admin overview
        </h1>
        <p className="mt-1.5 text-sm text-ink-500">
          Artist supply health across Pune Live.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m) => (
          <Card key={m.label}>
            <CardContent className="flex items-center gap-4 p-5">
              <span className="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <m.icon className="size-5" />
              </span>
              <div>
                <p className="font-display text-2xl font-bold text-ink-900">
                  {m.value}
                </p>
                <p className="text-xs text-ink-500">{m.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Pending queue */}
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Pending verification</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/artists?status=pending">
                View all <ArrowRight className="size-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {pendingQueue.data.length === 0 ? (
              <EmptyState
                icon={BadgeCheck}
                title="Queue is clear"
                description="No artists are waiting for review."
              />
            ) : (
              <ul className="divide-y divide-ink-100">
                {pendingQueue.data.map((a) => (
                  <li key={a.id}>
                    <Link
                      href={`/admin/artists/${a.id}`}
                      className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-cream-100/60 -mx-2 px-2 rounded-lg"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink-900">
                          {a.act_name}
                        </p>
                        <p className="truncate text-xs text-ink-500">
                          {ownerName.get(a.owner_id) ?? "Unknown"}
                          {a.base_location ? ` · ${a.base_location}` : ""}
                        </p>
                      </div>
                      <Badge variant={STATUS_META.pending.variant}>
                        {STATUS_META.pending.label}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Recent registrations */}
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Recent registrations</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/artists">
                Manage <ArrowRight className="size-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentArtists.data.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No artists yet"
                description="Artist profiles will appear here after onboarding."
              />
            ) : (
              <ul className="divide-y divide-ink-100">
                {recentArtists.data.map((a) => {
                  const meta =
                    STATUS_META[a.verification_status as VerificationStatus];
                  return (
                    <li key={a.id}>
                      <Link
                        href={`/admin/artists/${a.id}`}
                        className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-cream-100/60 -mx-2 px-2 rounded-lg"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink-900">
                            {a.act_name}
                          </p>
                          <p className="truncate text-xs text-ink-500">
                            {ownerName.get(a.owner_id) ?? "Unknown"}
                            {a.base_location ? ` · ${a.base_location}` : ""}
                          </p>
                        </div>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
