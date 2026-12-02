"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ShieldBan, XCircle } from "lucide-react";

import { reviewArtist } from "@/features/admin/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { VerificationStatus } from "@/types/database";

type PendingAction = "approve" | "reject" | "suspend" | null;

const ACTION_META: Record<
  Exclude<PendingAction, null>,
  { title: string; description: string; confirmLabel: string; destructive?: boolean }
> = {
  approve: {
    title: "Approve this artist?",
    description:
      "The artist will become publicly discoverable to venues immediately.",
    confirmLabel: "Approve artist",
  },
  reject: {
    title: "Reject this artist?",
    description:
      "The artist will see your reason and can edit and resubmit their profile.",
    confirmLabel: "Reject artist",
    destructive: true,
  },
  suspend: {
    title: "Suspend this artist?",
    description:
      "The artist will lose public discoverability. Their data is preserved and an admin can reinstate them later by approving again.",
    confirmLabel: "Suspend artist",
    destructive: true,
  },
};

export function ReviewActions({
  artistId,
  status,
}: {
  artistId: string;
  status: VerificationStatus;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [dialogAction, setDialogAction] = useState<PendingAction>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const meta = dialogAction ? ACTION_META[dialogAction] : null;
  const needsReason = dialogAction === "reject";

  function openDialog(action: Exclude<PendingAction, null>) {
    setError(null);
    setReason("");
    setDialogAction(action);
  }

  function confirm() {
    if (!dialogAction) return;
    setError(null);
    startTransition(async () => {
      const result = await reviewArtist({
        artistId,
        action: dialogAction,
        reason: reason.trim() || undefined,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDialogAction(null);
      router.refresh();
    });
  }

  const canApprove = status !== "verified";
  const canReject = status !== "rejected";
  const canSuspend = status === "verified";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {canApprove && (
          <Button onClick={() => openDialog("approve")} disabled={pending}>
            <CheckCircle2 className="size-4" /> Approve
          </Button>
        )}
        {canReject && (
          <Button
            variant="outline"
            onClick={() => openDialog("reject")}
            disabled={pending}
          >
            <XCircle className="size-4" /> Reject
          </Button>
        )}
        {canSuspend && (
          <Button
            variant="outline"
            className="border-red-200 text-red-700 hover:bg-red-50"
            onClick={() => openDialog("suspend")}
            disabled={pending}
          >
            <ShieldBan className="size-4" /> Suspend
          </Button>
        )}
        {status === "suspended" && (
          <Button onClick={() => openDialog("approve")} disabled={pending}>
            <CheckCircle2 className="size-4" /> Reinstate (approve)
          </Button>
        )}
      </div>

      <Dialog
        open={dialogAction !== null}
        onOpenChange={(open) => !open && !pending && setDialogAction(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{meta?.title}</DialogTitle>
            <DialogDescription>{meta?.description}</DialogDescription>
          </DialogHeader>

          {needsReason && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="reject-reason">Reason (shown to the artist)</Label>
              <Textarea
                id="reject-reason"
                rows={3}
                placeholder="e.g. Portfolio links are broken and bio is incomplete."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setDialogAction(null)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              variant={meta?.destructive ? "outline" : "default"}
              className={
                meta?.destructive
                  ? "border-red-300 bg-red-600 text-white hover:bg-red-700"
                  : undefined
              }
              onClick={confirm}
              disabled={pending || (needsReason && reason.trim().length < 3)}
            >
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Working…
                </>
              ) : (
                meta?.confirmLabel
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
