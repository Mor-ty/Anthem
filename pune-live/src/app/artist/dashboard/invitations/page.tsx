import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  CalendarDays,
  Clock,
  IndianRupee,
  Inbox,
  MapPin,
  MessageSquareQuote,
  TriangleAlert,
} from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/features/dashboard/empty-state";
import { MetaItem, TagList } from "@/features/discovery/ui";
import { InvitationResponse } from "@/features/invitations/invitation-response";
import {
  COPY,
  INVITATION_STATUS_BADGE,
  INVITATION_STATUS_LABELS,
} from "@/features/invitations/rules";
import { PERFORMANCE_FORMAT_LABELS } from "@/features/venue/constants";
import { requireRole } from "@/lib/auth/role";
import {
  formatBudget,
  formatEventDate,
  formatRelative,
  formatTimeRange,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ArtistInvitationInboxRow } from "@/types/database";

export const metadata: Metadata = { title: "Invitations" };
export const instant = false;

const TABS = [
  { value: "pending", label: "Awaiting you" },
  { value: "accepted", label: "Accepted" },
  { value: "closed", label: "Past & closed" },
] as const;

type Tab = (typeof TABS)[number]["value"];

export default async function ArtistInvitationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const { supabase } = await requireRole("artist");
  const sp = await searchParams;
  const tab: Tab = TABS.some((t) => t.value === sp.tab) ? (sp.tab as Tab) : "pending";

  const { data, error } = await supabase
    .from("artist_invitation_inbox")
    .select("*")
    .order("event_date", { ascending: true })
    .limit(200);
  if (error) throw new Error("Failed to load invitations");

  const all = (data ?? []) as ArtistInvitationInboxRow[];
  // A pending invite for a past date is effectively expired.
  const isOpen = (i: ArtistInvitationInboxRow) =>
    i.status === "pending" && !i.is_past && !["cancelled", "closed"].includes(i.event_status);

  const groups: Record<Tab, ArtistInvitationInboxRow[]> = {
    pending: all.filter(isOpen),
    accepted: all.filter((i) => i.status === "accepted"),
    closed: all.filter((i) => !isOpen(i) && i.status !== "accepted"),
  };
  const list = groups[tab];

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <PageHeader
        eyebrow="Invitations"
        title="Gig invitations"
        description="Venues invite you to specific events. Accepting tells them you're in — they'll follow up to confirm the booking."
      />

      <nav aria-label="Invitation status" className="flex gap-1 overflow-x-auto rounded-full bg-cream-100 p-1 sm:w-fit">
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={t.value === "pending" ? "?" : `?tab=${t.value}`}
            aria-current={tab === t.value ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              tab === t.value ? "bg-white text-ink-900 shadow-sm" : "text-ink-500 hover:text-ink-800"
            )}
          >
            {t.label}
            <span
              className={cn(
                "rounded-full px-1.5 text-xs",
                t.value === "pending" && groups.pending.length > 0
                  ? "bg-violet-600 text-cream-50"
                  : "bg-ink-100 text-ink-600"
              )}
            >
              {groups[t.value].length}
            </span>
          </Link>
        ))}
      </nav>

      {list.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={
            tab === "pending"
              ? "No invitations waiting"
              : tab === "accepted"
                ? "No accepted invitations yet"
                : "Nothing here yet"
          }
          description={
            tab === "pending"
              ? "When a venue invites you to an event it shows up here. A complete profile and up-to-date availability help venues find you."
              : "Invitations you've responded to, and ones that have closed, will be listed here."
          }
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {list.map((inv) => {
            const open = isOpen(inv);
            const statusLabel =
              inv.status === "pending" && !open ? "Expired" : INVITATION_STATUS_LABELS[inv.status];
            return (
              <li key={inv.id}>
                <Card className={cn(inv.availability_conflict && open && "ring-1 ring-amber-200")}>
                  <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-violet-700">{inv.venue_name}</p>
                        <h2 className="font-display text-xl font-semibold text-ink-900">
                          {inv.event_title}
                        </h2>
                        <p className="mt-0.5 text-xs text-ink-400">
                          Invited {formatRelative(inv.invited_at)}
                        </p>
                      </div>
                      <Badge
                        variant={
                          inv.status === "pending" && !open
                            ? "secondary"
                            : INVITATION_STATUS_BADGE[inv.status]
                        }
                      >
                        {statusLabel}
                      </Badge>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                      <MetaItem icon={CalendarDays}>{formatEventDate(inv.event_date, "long")}</MetaItem>
                      <MetaItem icon={Clock}>{formatTimeRange(inv.start_time, inv.end_time)} IST</MetaItem>
                      <MetaItem icon={MapPin}>
                        {inv.event_address}, {inv.event_locality}
                      </MetaItem>
                      <MetaItem icon={IndianRupee}>{formatBudget(inv.budget_min, inv.budget_max)}</MetaItem>
                    </div>

                    {inv.preferred_formats.length > 0 && (
                      <TagList
                        items={inv.preferred_formats.map((f) => PERFORMANCE_FORMAT_LABELS[f] ?? f)}
                      />
                    )}

                    {inv.message && (
                      <blockquote className="flex gap-3 rounded-xl bg-cream-100 p-4 text-sm text-ink-700">
                        <MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-violet-500" />
                        <p className="whitespace-pre-line">{inv.message}</p>
                      </blockquote>
                    )}

                    {inv.availability_conflict && (
                      <div className="flex gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
                        <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                        <p>
                          You previously marked this date as unavailable. The venue has still sent
                          you an invitation in case your plans have changed.
                        </p>
                      </div>
                    )}

                    {inv.status === "accepted" && (
                      <p className="text-sm text-ink-500">{COPY.acceptedNotBooking}</p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-4">
                      <Link
                        href={`/artist/dashboard/events/${inv.event_request_id}`}
                        className="text-sm font-medium text-violet-700 hover:underline"
                      >
                        View event details
                      </Link>
                      {open && (
                        <InvitationResponse
                          invitationId={inv.id}
                          hasConflict={inv.availability_conflict}
                          eventTitle={inv.event_title}
                        />
                      )}
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
