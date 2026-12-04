import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, CalendarSearch, CheckCircle2, Inbox, ShieldAlert } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IdentityTile } from "@/components/ui/identity-tile";
import { StatTile } from "@/components/ui/stat-tile";
import { StatusChip } from "@/components/ui/status-chip";
import { createClient } from "@/lib/supabase/server";
import { formatBudget, formatEventDate, formatRelative } from "@/lib/format";
import type {
  ArtistInvitationInboxRow,
  ArtistProfile,
  DiscoverableEvent,
  VerificationStatus,
} from "@/types/database";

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
    ? await supabase.from("artist_profiles").select("*").eq("owner_id", user.id).maybeSingle()
    : { data: null };
  const profile = artist as ArtistProfile | null;
  const verified = profile?.verification_status === "verified";

  const [pendingRes, acceptedRes, eventsRes] = await Promise.all([
    supabase
      .from("artist_invitation_inbox")
      .select("*", { count: "exact" })
      .eq("status", "pending")
      .eq("is_past", false)
      .order("event_date", { ascending: true })
      .limit(3),
    supabase
      .from("artist_invitation_inbox")
      .select("id", { count: "exact", head: true })
      .eq("status", "accepted")
      .eq("is_past", false),
    supabase
      .from("discoverable_events")
      .select("*", { count: "exact" })
      .order("event_date", { ascending: true })
      .limit(3),
  ]);

  const pending = (pendingRes.data ?? []) as ArtistInvitationInboxRow[];
  const pendingCount = pendingRes.count ?? 0;
  const acceptedCount = acceptedRes.count ?? 0;
  const events = (eventsRes.data ?? []) as DiscoverableEvent[];
  const openEvents = eventsRes.count ?? 0;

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
      <PageHeader
        title={`Welcome back${profile ? `, ${profile.act_name}` : ""}`}
        description={
          pendingCount > 0
            ? `${pendingCount} venue${pendingCount === 1 ? " is" : "s are"} waiting to hear from you.`
            : "Find a gig that fits your sound."
        }
        actions={
          <Button asChild variant="outline">
            <Link href="/artist/dashboard/events">
              <CalendarSearch className="size-4" /> Discover events
            </Link>
          </Button>
        }
      />

      {status && profile && !verified && (
        <div
          className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
            profile.verification_status === "rejected"
              ? "border-red-200 bg-red-50/60"
              : "border-amber-200 bg-amber-50/60"
          }`}
        >
          <div className="flex items-start gap-3">
            {profile.verification_status === "rejected" && (
              <ShieldAlert className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden />
            )}
            <div>
              <div className="flex items-center gap-2">
                <Badge variant={status.variant}>{status.label}</Badge>
                <span className="text-xs text-ink-500">Profile {completeness}/6 complete</span>
              </div>
              <p className="mt-1.5 text-sm text-ink-600">{status.blurb}</p>
              {profile.verification_status === "rejected" && profile.rejection_reason && (
                <p className="mt-2 rounded-lg bg-white/70 px-3 py-2 text-sm text-red-800">
                  <span className="font-semibold">Reviewer feedback: </span>
                  {profile.rejection_reason}
                </p>
              )}
            </div>
          </div>
          {(profile.verification_status === "rejected" || !profile) && (
            <Button asChild>
              <Link href="/artist/onboarding">Edit & resubmit</Link>
            </Button>
          )}
        </div>
      )}

      {!profile && (
        <div className="flex flex-col gap-3 rounded-2xl border border-violet-200 bg-violet-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-700">Set up your artist profile so venues can find and invite you.</p>
          <Button asChild>
            <Link href="/artist/onboarding">Set up profile</Link>
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile icon={Inbox} label="Invitations to answer" value={pendingCount} href="/artist/dashboard/invitations" emphasis={pendingCount > 0} />
        <StatTile icon={CheckCircle2} label="Accepted, upcoming" value={acceptedCount} href="/artist/dashboard/invitations?tab=accepted" />
        <StatTile icon={CalendarSearch} label="Open events in Pune" value={openEvents} href="/artist/dashboard/events" />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Invitations</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/artist/dashboard/invitations">View all</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {pending.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-500">
              No invitations waiting. Venues that invite you will show up here.
            </p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {pending.map((i) => (
                <li key={i.id}>
                  <Link
                    href="/artist/dashboard/invitations"
                    className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-cream-100/70"
                  >
                    <IdentityTile name={i.venue_name} className="size-11 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink-900">{i.event_title}</p>
                      <p className="truncate text-xs text-ink-500">
                        {i.venue_name} · {formatEventDate(i.event_date)} · invited {formatRelative(i.invited_at)}
                      </p>
                    </div>
                    {i.availability_conflict && <StatusChip tone="waiting">Date conflict</StatusChip>}
                    <span className="hidden items-center gap-1 text-sm font-medium text-violet-700 sm:flex">
                      Reply <ArrowRight className="size-4" aria-hidden />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Open events</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/artist/dashboard/events">Browse all</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-500">
              No open events right now. New ones from Pune venues appear here.
            </p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {events.map((e) => (
                <li key={e.id}>
                  <Link
                    href={`/artist/dashboard/events/${e.id}`}
                    className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-cream-100/70"
                  >
                    <IdentityTile name={e.venue_name} className="size-11 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink-900">{e.title}</p>
                      <p className="truncate text-xs text-ink-500">
                        {e.venue_name} · {formatEventDate(e.event_date)} · {e.venue_locality}
                      </p>
                    </div>
                    <span className="hidden text-sm font-medium text-ink-700 sm:block">
                      {formatBudget(e.budget_min, e.budget_max)}
                    </span>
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
