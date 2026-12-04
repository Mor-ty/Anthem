"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BlockedDatesCalendar } from "@/features/availability/blocked-dates-calendar";
import { saveBlockedDates } from "@/features/availability/actions";
import type { ArtistBlockedDate } from "@/types/database";
import type { BlockedDateDraft } from "@/features/onboarding/types";

function toDrafts(rows: ArtistBlockedDate[]): BlockedDateDraft[] {
  return rows.map((r) => ({
    start_date: r.start_date,
    end_date: r.end_date,
    reason: r.reason ?? "",
  }));
}

export function AvailabilityManager({
  initialBlocked,
}: {
  initialBlocked: ArtistBlockedDate[];
}) {
  const [drafts, setDrafts] = useState<BlockedDateDraft[]>(
    toDrafts(initialBlocked)
  );
  const [saved, setSaved] = useState(
    JSON.stringify(toDrafts(initialBlocked))
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const dirty = JSON.stringify(drafts) !== saved;

  function handleSave() {
    setError(null);
    startTransition(async () => {
      const result = await saveBlockedDates(drafts);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const next = toDrafts(result.blocked_dates);
      setDrafts(next);
      setSaved(JSON.stringify(next));
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <BlockedDatesCalendar value={drafts} onChange={setDrafts} />

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-ink-400">
          {drafts.length === 0
            ? "No dates blocked — you're open for enquiries on all dates."
            : `${drafts.length} blocked range${drafts.length === 1 ? "" : "s"}`}
        </p>
        <Button onClick={handleSave} disabled={!dirty || pending}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Saving…
            </>
          ) : dirty ? (
            "Save changes"
          ) : (
            <>
              <CheckCircle2 className="size-4" /> Saved
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
