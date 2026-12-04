"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, TriangleAlert, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast";
import { respondToInvitation } from "@/features/invitations/actions";
import { COPY } from "@/features/invitations/rules";

/**
 * Accept / decline controls for one invitation.
 * - Decline always asks for confirmation.
 * - Accept asks for confirmation only when the date conflicts with the
 *   artist's own calendar; the server enforces the same rule.
 */
export function InvitationResponse({
  invitationId,
  hasConflict,
  eventTitle,
}: {
  invitationId: string;
  hasConflict: boolean;
  eventTitle: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [dialog, setDialog] = useState<null | "accept" | "decline">(null);

  function submit(response: "accept" | "decline", confirmConflict: boolean) {
    startTransition(async () => {
      const res = await respondToInvitation({ invitationId, response, confirmConflict });
      if (!res.ok) {
        if (res.code === "CONFLICT_CONFIRM_REQUIRED") {
          // The date became unavailable after the invite was sent.
          setDialog("accept");
          return;
        }
        toast.error("Couldn't send your response", res.error);
        setDialog(null);
        router.refresh();
        return;
      }
      setDialog(null);
      if (res.status === "accepted") {
        toast.success("Invitation accepted", "The venue has been notified. This isn't a confirmed booking yet.");
      } else {
        toast.info("Invitation declined", "The venue has been notified.");
      }
      router.refresh();
    });
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() => (hasConflict ? setDialog("accept") : submit("accept", false))}
          disabled={pending}
        >
          <Check className="size-4" />
          {pending && dialog === null ? "Sending…" : "Accept"}
        </Button>
        <Button size="sm" variant="outline" onClick={() => setDialog("decline")} disabled={pending}>
          <X className="size-4" /> Decline
        </Button>
      </div>

      <ConfirmDialog
        open={dialog === "accept"}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Accept despite your calendar?"
        description={COPY.acceptConflictConfirm}
        confirmLabel="Yes, accept invitation"
        pending={pending}
        onConfirm={() => submit("accept", true)}
      >
        <div className="flex gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <p>
            Your blocked date stays on your calendar — update it on the Availability page if
            your plans have changed. {COPY.acceptedNotBooking}
          </p>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === "decline"}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Decline this invitation?"
        description={`The venue will be told you can't perform at “${eventTitle}”. This can't be undone.`}
        confirmLabel="Decline invitation"
        tone="danger"
        pending={pending}
        onConfirm={() => submit("decline", false)}
      />
    </>
  );
}
