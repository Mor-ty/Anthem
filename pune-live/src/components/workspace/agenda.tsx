import Link from "next/link";

import { cn } from "@/lib/utils";
import { StageBadge, TONE_DOT, type Tone } from "@/components/workspace/stage-badge";

export interface AgendaItem {
  id: string;
  date: string; // YYYY-MM-DD
  start: string; // "19:00"
  end: string;
  title: string;
  subtitle: string;
  status: { label: string; tone: Tone };
  href?: string;
}

function dayLabel(date: string, today: string) {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const [ty, tm, td] = today.split("-").map(Number);
  const diff = Math.round((dt.getTime() - Date.UTC(ty, tm - 1, td)) / 86_400_000);
  const rel = diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : diff < 7 ? `In ${diff} days` : null;
  const abs = dt.toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
  return { abs, rel };
}

/** Upcoming schedule grouped by day: time column, status rail, title. */
export function Agenda({ items, today }: { items: AgendaItem[]; today: string }) {
  const groups = new Map<string, AgendaItem[]>();
  for (const i of items) groups.set(i.date, [...(groups.get(i.date) ?? []), i]);

  return (
    <div className="flex flex-col">
      {[...groups.entries()].map(([date, list]) => {
        const { abs, rel } = dayLabel(date, today);
        return (
          <div key={date} className="border-t border-line first:border-t-0">
            <p className="flex items-center gap-2 bg-sunken/70 px-4 py-1.5 text-xs">
              <span className="font-semibold text-fg">{abs}</span>
              {rel && <span className="text-fg-subtle">· {rel}</span>}
            </p>
            <ul>
              {list.map((i) => {
                const row = (
                  <>
                    <span className="tabular w-[92px] shrink-0 text-xs text-fg-muted">
                      {i.start}–{i.end}
                    </span>
                    <span className={cn("h-8 w-[3px] shrink-0 rounded-full", TONE_DOT[i.status.tone])} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-fg">{i.title}</span>
                      <span className="block truncate text-xs text-fg-subtle">{i.subtitle}</span>
                    </span>
                    <StageBadge tone={i.status.tone} className="hidden sm:inline-flex">
                      {i.status.label}
                    </StageBadge>
                  </>
                );
                const cls = "flex items-center gap-3 px-4 py-2.5";
                return (
                  <li key={i.id} className="border-t border-line first:border-t-0">
                    {i.href ? (
                      <Link href={i.href} className={cn(cls, "transition-colors hover:bg-sunken")}>
                        {row}
                      </Link>
                    ) : (
                      <div className={cls}>{row}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
