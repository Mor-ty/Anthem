"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarX2, Undo2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast";
import { withdrawInvitation } from "@/features/invitations/actions";
import {
  canTransition,
  COPY,
  INVITATION_STATUS_BADGE,
  INVITATION_STATUS_LABELS,
} from "@/features/invitations/rules";
import { formatEventDate, formatRelative, initials } from "@/lib/format";
import type { InvitationStatus } from "@/types/database";

export interface VenueInvitationRow {
  id: string;
  status: InvitationStatus;
  availability_conflict: boolean;
  invited_at: string;
  responded_at: string | null;
  artist_id: string;
  artist_name: string;
  event_id: string;
  event_title: string;
  event_date: string;
}

export function VenueInvitationList({
  rows,
  showEvent = false,
}: {
  rows: VenueInvitationRow[];
  showEvent?: boolean;
}) {
  const router = useRouter();
  const [target, setTarget] = useState<VenueInvitationRow | null>(null);
  const [pending, startTransition] = useTransition();

  function withdraw() {
    if (!target) return;
    startTransition(async () => {
      const res = await withdrawInvitation({ invitationId: target.id });
      if (!res.ok) toast.error("Couldn't withdraw", res.error);
      else toast.success("Invitation withdrawn", `${target.artist_name} has been notified.`);
      setTarget(null);
      router.refresh();
    });
  }

  return (
    <>
      <ul className="divide-y divide-ink-100">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-3 py-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-xs font-semibold text-cream-50">
              {initials(r.artist_name)}
            </span>
            <div className="min-w-0 flex-1">
              <Link
                href={`/venue/dashboard/artists/${r.artist_id}`}
                className="text-sm font-semibold text-ink-900 hover:text-violet-800"
              >
                {r.artist_name}
              </Link>
              <p className="truncate text-xs text-ink-500">
                {showEvent && (
                  <>
                    <Link href={`/venue/dashboard/events/${r.event_id}`} className="hover:underline">
                      {r.event_title}
                    </Link>{" "}
                    · {formatEventDate(r.event_date)} ·{" "}
                  </>
                )}
                Invited {formatRelative(r.invited_at)}
                {r.responded_at && ` · responded ${formatRelative(r.responded_at)}`}
              </p>
              {r.availability_conflict && r.status === "pending" && (
                <p className="mt-1 flex items-center gap-1 text-xs text-amber-800">
                  <CalendarX2 className="size-3.5" /> {COPY.conflict}
                </p>
              )}
            </div>
            <Badge variant={INVITATION_STATUS_BADGE[r.status]}>
              {INVITATION_STATUS_LABELS[r.status]}
            </Badge>
            {canTransition(r.status, "withdrawn") && (
              <Button variant="ghost" size="sm" onClick={() => setTarget(r)} disabled={pending}>
                <Undo2 className="size-3.5" /> Withdraw
              </Button>
            )}
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={!!target}
        onOpenChange={(o) => !o && setTarget(null)}
        title="Withdraw this invitation?"
        description={
          target
            ? `${target.artist_name} will be notified that you've withdrawn the invitation for “${target.event_title}”. This can't be undone, but you can invite them again later.`
            : undefined
        }
        confirmLabel="Withdraw invitation"
        tone="danger"
        pending={pending}
        onConfirm={withdraw}
      />
    </>
  );
}
