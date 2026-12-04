"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cancelEventRequest } from "@/features/venue/actions";
import type { EventRequestStatus } from "@/types/database";

const CANCELLABLE: EventRequestStatus[] = [
  "draft",
  "submitted",
  "matching",
  "reviewing",
];

export function EventStatusActions({
  eventId,
  status,
}: {
  eventId: string;
  status: EventRequestStatus;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!CANCELLABLE.includes(status)) return null;

  function handleCancel() {
    if (
      !window.confirm(
        "Cancel this event request? This can't be undone."
      )
    ) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await cancelEventRequest(eventId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        variant="outline"
        size="sm"
        className="border-red-200 text-red-700 hover:bg-red-50"
        onClick={handleCancel}
        disabled={pending}
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Cancelling…
          </>
        ) : (
          <>
            <Ban className="size-4" /> Cancel request
          </>
        )}
      </Button>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
