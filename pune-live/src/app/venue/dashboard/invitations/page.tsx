import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { MailCheck, Users } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/features/dashboard/empty-state";
import { VenueInvitationList } from "@/features/invitations/venue-invitation-list";
import { loadVenueInvitations } from "@/features/invitations/venue-queries";
import { requireRole } from "@/lib/auth/role";
import type { InvitationStatus } from "@/types/database";

export const metadata: Metadata = { title: "Invitations" };
export const instant = false;

const SUMMARY: Array<{ status: InvitationStatus; label: string; className: string }> = [
  { status: "pending", label: "Awaiting reply", className: "text-amber-700" },
  { status: "accepted", label: "Accepted", className: "text-emerald-700" },
  { status: "declined", label: "Declined", className: "text-ink-600" },
];

export default async function VenueInvitationsPage() {
  await connection();
  const { supabase } = await requireRole("venue");
  const rows = await loadVenueInvitations(supabase);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <PageHeader
        eyebrow="Responses"
        title="Invitations"
        description="Every invitation you've sent, across all events. Accepted means the artist is interested — confirm the booking with them directly."
        actions={
          <Button asChild>
            <Link href="/venue/dashboard/artists">
              <Users className="size-4" /> Discover artists
            </Link>
          </Button>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={MailCheck}
          title="No invitations sent yet"
          description="Open one of your published events, find artists and send invitations. Responses will show up here."
          action={
            <Button asChild variant="outline" className="mt-2">
              <Link href="/venue/dashboard/events">Go to events</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            {SUMMARY.map((s) => (
              <Card key={s.status}>
                <CardContent className="p-4">
                  <p className={`font-display text-2xl font-bold ${s.className}`}>
                    {rows.filter((r) => r.status === s.status).length}
                  </p>
                  <p className="text-xs text-ink-500">{s.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <Card>
            <CardContent className="px-5 py-2">
              <VenueInvitationList rows={rows} showEvent />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
