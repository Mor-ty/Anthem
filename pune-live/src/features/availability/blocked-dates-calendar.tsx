"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { BlockedDateDraft } from "@/features/onboarding/types";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function toKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function todayKey(): string {
  return toKey(new Date());
}

function addDays(key: string, days: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + days);
  return toKey(d);
}

/** Merge overlapping/adjacent blocked ranges and sort them. */
export function mergeBlockedRanges(
  ranges: BlockedDateDraft[]
): BlockedDateDraft[] {
  const sorted = [...ranges]
    .map((r) => ({
      start_date: r.start_date <= r.end_date ? r.start_date : r.end_date,
      end_date: r.start_date <= r.end_date ? r.end_date : r.start_date,
      reason: r.reason,
    }))
    .sort((a, b) => a.start_date.localeCompare(b.start_date));

  const merged: BlockedDateDraft[] = [];
  for (const r of sorted) {
    const last = merged[merged.length - 1];
    if (last && addDays(last.end_date, 1) >= r.start_date) {
      if (r.end_date > last.end_date) last.end_date = r.end_date;
    } else {
      merged.push({ ...r });
    }
  }
  return merged;
}

function formatRange(r: BlockedDateDraft): string {
  if (r.start_date === r.end_date) return r.start_date;
  return `${r.start_date} → ${r.end_date}`;
}

export function BlockedDatesCalendar({
  value,
  onChange,
}: {
  value: BlockedDateDraft[];
  onChange: (next: BlockedDateDraft[]) => void;
}) {
  const today = todayKey();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [anchor, setAnchor] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  const blockedSet = useMemo(() => {
    const set = new Set<string>();
    for (const r of value) {
      let cur = r.start_date;
      while (cur <= r.end_date) {
        set.add(cur);
        cur = addDays(cur, 1);
      }
    }
    return set;
  }, [value]);

  const previewRange = useMemo(() => {
    if (!anchor || !hover) return null;
    const [a, b] = [anchor, hover].sort();
    return { start: a, end: b };
  }, [anchor, hover]);

  const previewSet = useMemo(() => {
    const set = new Set<string>();
    if (!previewRange) return set;
    let cur = previewRange.start;
    while (cur <= previewRange.end) {
      set.add(cur);
      cur = addDays(cur, 1);
    }
    return set;
  }, [previewRange]);

  const firstOfMonth = new Date(cursor.year, cursor.month, 1);
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const startWeekday = firstOfMonth.getDay();
  const cells: (string | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(
      toKey(new Date(cursor.year, cursor.month, d))
    );
  }

  function shiftMonth(delta: number) {
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  }

  function handleDayClick(key: string) {
    if (key < today) return;
    if (!anchor) {
      setAnchor(key);
      setHover(key);
      return;
    }
    const [start, end] = [anchor, key].sort();
    const reason = window.prompt(
      "Reason for blocking (optional, private):",
      ""
    );
    if (reason === null) {
      setAnchor(null);
      setHover(null);
      return;
    }
    onChange(
      mergeBlockedRanges([
        ...value,
        { start_date: start, end_date: end, reason: reason || "" },
      ])
    );
    setAnchor(null);
    setHover(null);
  }

  function removeRange(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-display text-sm font-semibold text-ink-900">
          {MONTHS[cursor.month]} {cursor.year}
        </p>
        <div className="flex gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-ink-400">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((key, i) => {
          if (!key) return <div key={`empty-${i}`} />;
          const isPast = key < today;
          const isBlocked = blockedSet.has(key);
          const isPreview = previewSet.has(key);
          const isAnchor = anchor === key;
          const isToday = key === today;
          return (
            <button
              key={key}
              type="button"
              disabled={isPast}
              onClick={() => handleDayClick(key)}
              onMouseEnter={() => setHover(key)}
              onMouseLeave={() => setHover(null)}
              className={cn(
                "flex h-9 items-center justify-center rounded-lg text-sm transition-colors",
                isPast && "cursor-not-allowed text-ink-300",
                !isPast && !isBlocked && !isPreview && "text-ink-800 hover:bg-cream-200",
                isPreview && !isBlocked && "bg-violet-100 text-violet-900",
                isBlocked && "bg-red-100 font-medium text-red-800 line-through decoration-red-400",
                isAnchor && "ring-2 ring-violet-500",
                isToday && !isBlocked && "font-bold text-violet-700"
              )}
              aria-label={`${key}${isBlocked ? " (blocked)" : ""}`}
              aria-pressed={isBlocked}
            >
              {Number(key.slice(8))}
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-ink-500">
        Click a start date, then an end date to block a range. Struck-through
        dates are blocked. Past dates can&apos;t be blocked.
      </p>

      {value.length > 0 && (
        <ul className="mt-3 divide-y divide-ink-50 rounded-xl border border-ink-100">
          {value.map((r, i) => (
            <li
              key={`${r.start_date}-${r.end_date}-${i}`}
              className="flex items-center justify-between gap-3 px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink-900">
                  {formatRange(r)}
                </p>
                {r.reason && (
                  <p className="truncate text-xs text-ink-500">{r.reason}</p>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 shrink-0 text-ink-400 hover:text-red-600"
                onClick={() => removeRange(i)}
                aria-label={`Remove blocked range ${formatRange(r)}`}
              >
                <Trash2 className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
