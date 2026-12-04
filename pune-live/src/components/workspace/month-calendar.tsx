import { cn } from "@/lib/utils";
import { TONE_DOT, type Tone } from "@/components/workspace/stage-badge";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/**
 * Compact month grid (Monday first) with status dots per day.
 * `marks` maps YYYY-MM-DD → tones of the things happening that day.
 */
export function MonthCalendar({
  month,
  today,
  marks,
}: {
  month: string; // YYYY-MM
  today: string;
  marks: Record<string, Tone[]>;
}) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const cells: (number | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);
  const title = first.toLocaleDateString("en-IN", { timeZone: "UTC", month: "long", year: "numeric" });

  return (
    <div className="p-4">
      <p className="mb-3 text-[13px] font-semibold text-fg">{title}</p>
      <div className="grid grid-cols-7 text-center" role="grid" aria-label={title}>
        {WEEKDAYS.map((d) => (
          <span key={d} className="pb-1.5 text-[10.5px] font-medium text-fg-subtle" role="columnheader">
            {d}
          </span>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <span key={`e${i}`} />;
          const iso = `${month}-${String(d).padStart(2, "0")}`;
          const tones = marks[iso] ?? [];
          const isToday = iso === today;
          const past = iso < today;
          return (
            <span
              key={iso}
              role="gridcell"
              aria-label={`${d}${tones.length ? `, ${tones.length} event${tones.length > 1 ? "s" : ""}` : ""}`}
              className="flex h-9 flex-col items-center justify-center gap-0.5"
            >
              <span
                className={cn(
                  "tabular flex size-6 items-center justify-center rounded-md text-xs",
                  isToday ? "bg-fg font-semibold text-canvas" : past ? "text-fg-subtle" : "text-fg",
                  tones.length > 0 && !isToday && "font-semibold"
                )}
              >
                {d}
              </span>
              <span className="flex h-1 gap-0.5">
                {tones.slice(0, 3).map((t, k) => (
                  <span key={k} className={cn("size-1 rounded-full", TONE_DOT[t])} />
                ))}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
