import Link from "next/link";
import {
  CalendarDays,
  Clock,
  IndianRupee,
  MapPin,
  Speaker,
  Timer,
} from "lucide-react";

import { MetaItem, TagList } from "@/features/discovery/ui";
import {
  EVENT_TYPE_LABELS,
  PERFORMANCE_FORMAT_LABELS,
} from "@/features/venue/constants";
import {
  formatBudget,
  formatDuration,
  formatEventDate,
  formatTimeRange,
} from "@/lib/format";
import type { DiscoverableEvent } from "@/types/database";

function dateBlock(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return {
    day: dt.toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric" }),
    month: dt.toLocaleDateString("en-IN", { timeZone: "UTC", month: "short" }),
    weekday: dt.toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short" }),
  };
}

export function EventCard({
  event,
  invited,
}: {
  event: DiscoverableEvent;
  invited?: boolean;
}) {
  const d = dateBlock(event.event_date);
  const duration = formatDuration(event.performance_duration_minutes);

  return (
    <Link
      href={`/artist/dashboard/events/${event.id}`}
      className="group flex flex-col rounded-2xl border border-ink-100 bg-white p-5 shadow-[0_1px_2px_rgb(11_17_32/0.04)] transition-all hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-[0_12px_32px_-16px_rgb(91_33_182/0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
    >
      <div className="flex items-start gap-4">
        <div
          className="flex w-14 shrink-0 flex-col items-center rounded-xl bg-ink-950 py-2 text-cream-50"
          aria-hidden
        >
          <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-300">
            {d.month}
          </span>
          <span className="font-display text-xl font-bold leading-none">{d.day}</span>
          <span className="mt-0.5 text-[10px] text-ink-300">{d.weekday}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-xs font-medium uppercase tracking-wider text-violet-700">
              {EVENT_TYPE_LABELS[event.event_type]}
            </p>
            {invited && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                Invited
              </span>
            )}
          </div>
          <h3 className="mt-0.5 line-clamp-2 font-display text-lg font-semibold leading-snug text-ink-900 group-hover:text-violet-800">
            {event.title}
          </h3>
          <p className="mt-0.5 truncate text-sm text-ink-500">{event.venue_name}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2">
        <MetaItem icon={MapPin}>{event.locality}</MetaItem>
        <MetaItem icon={Clock}>{formatTimeRange(event.start_time, event.end_time)}</MetaItem>
        <MetaItem icon={IndianRupee}>
          {formatBudget(event.budget_min, event.budget_max)}
        </MetaItem>
        {duration ? (
          <MetaItem icon={Timer}>{duration} set</MetaItem>
        ) : (
          <MetaItem icon={CalendarDays}>{formatEventDate(event.event_date)}</MetaItem>
        )}
        {event.sound_setup && (
          <MetaItem icon={Speaker} className="col-span-2">
            {event.sound_setup}
          </MetaItem>
        )}
      </div>

      {event.additional_requirements && (
        <p className="mt-3 line-clamp-2 text-sm text-ink-500">{event.additional_requirements}</p>
      )}

      <div className="mt-auto flex flex-col gap-2 pt-4">
        <TagList items={event.preferred_genres} tone="violet" />
        <TagList
          items={event.preferred_formats.map((f) => PERFORMANCE_FORMAT_LABELS[f] ?? f)}
        />
      </div>
    </Link>
  );
}
