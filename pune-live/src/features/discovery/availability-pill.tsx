import { CalendarCheck2, CalendarX2 } from "lucide-react";

import { COPY } from "@/features/invitations/rules";
import { cn } from "@/lib/utils";

/**
 * Date-specific availability signal for venues. Deliberately worded so that
 * "no conflict" is never read as a confirmation, and a conflict is never read
 * as a booking.
 */
export function AvailabilityPill({
  hasConflict,
  compact = false,
}: {
  hasConflict: boolean;
  compact?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-start gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ring-1",
        hasConflict
          ? "bg-amber-50 text-amber-900 ring-amber-200"
          : "bg-emerald-50 text-emerald-800 ring-emerald-200"
      )}
    >
      {hasConflict ? (
        <CalendarX2 className="mt-px size-3.5 shrink-0" aria-hidden />
      ) : (
        <CalendarCheck2 className="mt-px size-3.5 shrink-0" aria-hidden />
      )}
      {hasConflict
        ? COPY.conflict
        : compact
          ? "No calendar conflict — confirmation needed"
          : COPY.noConflict}
    </span>
  );
}
