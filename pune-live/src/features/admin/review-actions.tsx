"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ShieldAlert, ShieldX } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { reviewArtist } from "@/features/admin/actions";
import type { VerificationStatus } from "@/types/database";

type PendingAction = "approve" | "reject" | "suspend" | null;

const ACTION_META: Record<
  Exclude<PendingAction, null>,
  { title: string; description: string; confirmLabel: string; destructive?: boolean }
> = {
  approve: {
    title: "Approve artist",
    description:
      "The artist will be publicly discoverable to venues immediately.",
    confirmLabel: "Approve",
  },
  reject: {
    title: "Reject artist",
    description:
      "The artist will see your reason and can update their profile and resubmit.",
    confirmLabel: "Reject",
    destructive: true,
  },
  suspend: {
    title: "Suspend artist",
    description:
      "The artist will be removed from public discovery. Their data is preserved.",
    confirmLabel: "Suspend",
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

  const needsReason = dialogAction === "reject" || dialogAction === "suspend";

  function openDialog(action: Exclude<PendingAction, null>) {
    setDialogAction(action);
    setReason("");
    setError(null);
  }

  function handleConfirm() {
    if (!dialogAction) return;
    setError(null);
    startTransition(async () => {
      const result = await reviewArtist({
        artist_id: artistId,
        action: dialogAction,
        reason,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDialogAction(null);
      router.refresh();
    });
  }

  const meta = dialogAction ? ACTION_META[dialogAction] : null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {status !== "verified" && (
          <Button size="sm" onClick={() => openDialog("approve")} disabled={pending}>
            <CheckCircle2 className="size-4" /> Approve
          </Button>
        )}
        {status !== "rejected" && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => openDialog("reject")}
            disabled={pending}
          >
            <ShieldX className="size-4" /> Reject
          </Button>
        )}
        {status === "verified" && (
          <Button
            size="sm"
            variant="outline"
            className="border-red-200 text-red-700 hover:bg-red-50"
            onClick={() => openDialog("suspend")}
            disabled={pending}
          >
            <ShieldAlert className="size-4" /> Suspend
          </Button>
        )}
      </div>

      <Dialog
        open={dialogAction !== null}
        onOpenChange={(open) => !open && setDialogAction(null)}
      >
        <DialogContent>
          {meta && (
            <>
              <DialogHeader>
                <DialogTitle>{meta.title}</DialogTitle>
                <DialogDescription>{meta.description}</DialogDescription>
              </DialogHeader>

              {needsReason && (
                <Field>
                  <FieldLabel htmlFor="review-reason">Reason (required)</FieldLabel>
                  <Textarea
                    id="review-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Explain what needs to change…"
                    rows={4}
                    maxLength={500}
                  />
                </Field>
              )}

              {error && (
                <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {error}
                </p>
              )}

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setDialogAction(null)}
                  disabled={pending}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirm}
                  disabled={pending || (needsReason && reason.trim() === "")}
                  className={
                    meta.destructive
                      ? "bg-red-600 text-white hover:bg-red-700"
                      : undefined
                  }
                >
                  {pending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" /> Working…
                    </>
                  ) : (
                    meta.confirmLabel
                  )}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
