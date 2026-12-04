import Link from "next/link";
import { Clock, MapPin } from "lucide-react";

import { StageBadge, type Tone } from "@/components/workspace/stage-badge";

/**
 * Artist-facing event card styled as a ticket stub: the date sits on the
 * stub (editorial serif), the perforation separates it from the details.
 */
export function OpportunityCard({
  href,
  date,
  title,
  venue,
  locality,
  time,
  budget,
  tags,
  badge,
}: {
  href: string;
  date: string; // YYYY-MM-DD
  title: string;
  venue: string;
  locality: string;
  time: string;
  budget: string;
  tags: string[];
  badge?: { label: string; tone: Tone };
}) {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const month = dt.toLocaleDateString("en-IN", { timeZone: "UTC", month: "short" });
  const weekday = dt.toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short" });

  return (
    <Link
      href={href}
      className="group flex overflow-hidden rounded-xl border border-line bg-panel shadow-panel transition-colors hover:border-line-strong"
    >
      <div className="relative flex w-20 shrink-0 flex-col items-center justify-center bg-sunken py-4">
        <span className="t-eyebrow">{month}</span>
        <span className="font-serif-accent text-[42px] leading-none text-fg">{d}</span>
        <span className="mt-1 text-[11px] text-fg-subtle">{weekday}</span>
        {/* perforation */}
        <span className="absolute inset-y-3 right-0 border-r border-dashed border-line-strong" aria-hidden />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold text-fg group-hover:text-accent-fg">{title}</p>
            <p className="truncate text-xs text-fg-muted">{venue}</p>
          </div>
          {badge && <StageBadge tone={badge.tone}>{badge.label}</StageBadge>}
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-fg-subtle">
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5" aria-hidden /> {time}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden /> {locality}
          </span>
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-3">
          <ul className="flex min-w-0 flex-wrap gap-1">
            {tags.slice(0, 3).map((t) => (
              <li key={t} className="rounded-md bg-sunken px-1.5 py-0.5 text-[11px] text-fg-muted ring-1 ring-line">
                {t}
              </li>
            ))}
          </ul>
          <span className="tabular shrink-0 text-[13px] font-semibold text-fg">{budget}</span>
        </div>
      </div>
    </Link>
  );
}
