import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { CalendarSearch, CheckCircle2, Inbox, Music2, ShieldAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/features/dashboard/empty-state";
import { createClient } from "@/lib/supabase/server";
import type { ArtistProfile, VerificationStatus } from "@/types/database";

export const metadata: Metadata = {
  title: "Overview",
};

export const instant = false;

const STATUS_META: Record<
  VerificationStatus,
  { label: string; variant: "success" | "warning" | "outline" | "dark"; blurb: string }
> = {
  pending: {
    label: "Pending review",
    variant: "warning",
    blurb: "Your profile is in the admin review queue. We'll notify you once it's verified.",
  },
  verified: {
    label: "Verified",
    variant: "success",
    blurb: "Your profile is live — venues can discover and book you.",
  },
  rejected: {
    label: "Changes requested",
    variant: "outline",
    blurb: "Your profile was reviewed and needs changes. See the feedback below, edit, and resubmit.",
  },
  suspended: {
    label: "Suspended",
    variant: "dark",
    blurb: "Your profile has been suspended and is not publicly discoverable. Contact support for details.",
  },
};

export default async function DashboardOverviewPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: artist } = user
    ? await supabase
        .from("artist_profiles")
        .select("*")
        .eq("owner_id", user.id)
        .maybeSingle()
    : { data: null };

  const profile = artist as ArtistProfile | null;

  const [{ count: pendingCount }, { count: acceptedCount }, { count: openEvents }] =
    await Promise.all([
      supabase
        .from("artist_invitation_inbox")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending")
        .eq("is_past", false),
      supabase
        .from("artist_invitation_inbox")
        .select("id", { count: "exact", head: true })
        .eq("status", "accepted"),
      supabase.from("discoverable_events").select("id", { count: "exact", head: true }),
    ]);

  const stats = [
    { label: "Invitations awaiting you", value: pendingCount ?? 0, icon: Inbox, href: "/artist/dashboard/invitations" },
    { label: "Accepted invitations", value: acceptedCount ?? 0, icon: CheckCircle2, href: "/artist/dashboard/invitations?tab=accepted" },
    { label: "Open events in Pune", value: openEvents ?? 0, icon: CalendarSearch, href: "/artist/dashboard/events" },
  ];
  const status = profile ? STATUS_META[profile.verification_status] : null;

  const completeness = profile
    ? [
        profile.act_name,
        profile.bio,
        profile.base_location,
        profile.minimum_fee !== null,
        profile.performance_format,
        profile.equipment_provided.length > 0,
      ].filter(Boolean).length
    : 0;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
          Welcome back{profile ? `, ${profile.act_name}` : ""}
        </h1>
        <p className="mt-1.5 text-sm text-ink-500">
          Here&apos;s what&apos;s happening with your artist profile.
        </p>
      </div>

      {status && profile && (
        <Card
          className={
            profile.verification_status === "rejected"
              ? "border-red-200 bg-red-50/50"
              : profile.verification_status === "verified"
                ? "border-emerald-200 bg-emerald-50/50"
                : "border-amber-200 bg-amber-50/50"
          }
        >
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              {profile.verification_status === "rejected" && (
                <ShieldAlert className="mt-0.5 size-5 shrink-0 text-red-600" />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant={status.variant}>{status.label}</Badge>
                  <span className="text-xs text-ink-500">
                    Profile {completeness}/6 complete
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-ink-600">{status.blurb}</p>
                {profile.verification_status === "rejected" &&
                  profile.rejection_reason && (
                    <p className="mt-2 rounded-lg bg-white/70 px-3 py-2 text-sm text-red-800">
                      <span className="font-semibold">Reviewer feedback: </span>
                      {profile.rejection_reason}
                    </p>
                  )}
              </div>
            </div>
            {profile.verification_status === "rejected" && (
              <Button asChild>
                <Link href="/artist/onboarding">Edit & resubmit</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500">
          <Card className="h-full transition-colors hover:border-violet-200">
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
          </Link>
        ))}
      </div>

      {profile?.verification_status !== "verified" && (
        <Card className="border-violet-200 bg-gradient-to-br from-violet-50 to-cream-50">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Music2 className="size-5 text-violet-600" />
              <CardTitle>
                {profile ? "Keep your profile fresh" : "Complete your artist profile"}
              </CardTitle>
              <Badge variant="violet-soft">Recommended</Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-lg text-sm text-ink-600">
              {profile
                ? "Update your genres, set length, budget and portfolio so venues across Pune can discover and book you."
                : "Add your genres, set length, budget and a performance video so venues across Pune can discover and book you."}
            </p>
            <Button asChild>
              <Link href="/artist/onboarding">
                {profile ? "Edit profile" : "Set up profile"}
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {(pendingCount ?? 0) === 0 && (
        <EmptyState
          icon={CalendarSearch}
          title="Find your next gig"
          description="Browse open event requests from Pune venues. Venues can also discover you and send invitations directly."
          action={
            <Button asChild className="mt-2">
              <Link href="/artist/dashboard/events">Discover events</Link>
            </Button>
          }
        />
      )}
    </div>
  );
}
