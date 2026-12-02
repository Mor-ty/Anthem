"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { BlockedDateDraft } from "@/features/onboarding/types";

// ---------------------------------------------------------------------------
// Date helpers — all dates are "YYYY-MM-DD" strings interpreted as
// Asia/Kolkata calendar dates. We never go through Date.UTC/toISOString to
// avoid timezone shifts; formatting is done from local components only.
// ---------------------------------------------------------------------------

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
    // Merge when overlapping or directly adjacent (end + 1 day >= start).
    if (last && addDays(last.end_date, 1) >= r.start_date) {
      if (r.end_date > last.end_date) last.end_date = r.end_date;
      if (!last.reason && r.reason) last.reason = r.reason;
    } else {
      merged.push({ ...r });
    }
  }
  return merged;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function BlockedDatesCalendar({
  value,
  onChange,
  disabled = false,
}: {
  value: BlockedDateDraft[];
  onChange: (next: BlockedDateDraft[]) => void;
  disabled?: boolean;
}) {
  const today = todayKey();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [pendingStart, setPendingStart] = useState<string | null>(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const cells = useMemo(() => {
    const first = new Date(year, month, 1);
    // Monday-first offset: JS getDay() 0=Sun..6=Sat → Mon=0..Sun=6
    const offset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const list: { key: string; day: number; inMonth: boolean }[] = [];
    for (let i = 0; i < offset; i++) {
      list.push({ key: "", day: 0, inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({ key: toKey(new Date(year, month, d)), day: d, inMonth: true });
    }
    return list;
  }, [year, month]);

  function isBlocked(key: string): boolean {
    return value.some((r) => key >= r.start_date && key <= r.end_date);
  }

  function rangeFor(key: string): BlockedDateDraft | undefined {
    return value.find((r) => key >= r.start_date && key <= r.end_date);
  }

  function inPendingPreview(key: string): boolean {
    if (!pendingStart) return false;
    const lo = pendingStart <= key ? pendingStart : key;
    const hi = pendingStart <= key ? key : pendingStart;
    return key >= lo && key <= hi;
  }

  function handleDayClick(key: string) {
    if (disabled || key < today) return;

    // Clicking a blocked date unblocks its whole range.
    const existing = rangeFor(key);
    if (existing) {
      onChange(
        mergeBlockedRanges(
          value.filter((r) => !(r.start_date === existing.start_date && r.end_date === existing.end_date))
        )
      );
      return;
    }

    if (!pendingStart) {
      setPendingStart(key);
      return;
    }

    // Complete the range.
    const start = pendingStart <= key ? pendingStart : key;
    const end = pendingStart <= key ? key : pendingStart;
    onChange(
      mergeBlockedRanges([...value, { start_date: start, end_date: end, reason: "" }])
    );
    setPendingStart(null);
  }

  function removeRange(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  function updateReason(index: number, reason: string) {
    onChange(value.map((r, i) => (i === index ? { ...r, reason } : r)));
  }

  function shiftMonth(delta: number) {
    setCursor(new Date(year, month + delta, 1));
    setPendingStart(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-ink-100 bg-white p-3 sm:p-4">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="rounded-lg p-2 text-ink-500 hover:bg-cream-100 hover:text-ink-900"
            aria-label="Previous month"
          >
            <ChevronLeft className="size-5" />
          </button>
          <p className="font-display text-sm font-semibold text-ink-900 sm:text-base">
            {MONTH_NAMES[month]} {year}
          </p>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="rounded-lg p-2 text-ink-500 hover:bg-cream-100 hover:text-ink-900"
            aria-label="Next month"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-ink-400">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell, i) => {
            if (!cell.inMonth) {
              return <div key={`pad-${i}`} className="aspect-square" />;
            }
            const blocked = isBlocked(cell.key);
            const preview = inPendingPreview(cell.key);
            const isToday = cell.key === today;
            const isPendingStart = pendingStart === cell.key;
            return (
              <button
                key={cell.key}
                type="button"
                disabled={disabled || cell.key < today}
                onClick={() => handleDayClick(cell.key)}
                aria-label={`${cell.key}${blocked ? " (blocked)" : ""}`}
                aria-pressed={blocked}
                className={cn(
                  "flex aspect-square items-center justify-center rounded-lg text-sm transition-colors",
                  cell.key < today && "cursor-not-allowed text-ink-300",
                  !blocked &&
                    cell.key >= today &&
                    "text-ink-700 hover:bg-violet-50 hover:text-violet-800",
                  blocked &&
                    "bg-red-100 font-semibold text-red-800 hover:bg-red-200",
                  preview && !blocked && "bg-violet-100 text-violet-800",
                  isPendingStart && "ring-2 ring-violet-500",
                  isToday && !blocked && "ring-1 ring-violet-400"
                )}
              >
                {cell.day}
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-xs text-ink-500">
          {pendingStart
            ? "Now tap the end date to block the range — or tap the same date for a single day."
            : "Tap a date to start blocking, tap a second date to block a range. Tap a blocked date to unblock it."}
        </p>
      </div>

      {value.length > 0 && (
        <ul className="flex flex-col gap-2">
          {value.map((range, i) => (
            <li
              key={`${range.start_date}-${range.end_date}-${i}`}
              className="flex flex-col gap-2 rounded-xl border border-ink-100 bg-white px-3 py-2.5 sm:flex-row sm:items-center"
            >
              <span className="shrink-0 text-sm font-medium text-ink-900">
                {range.start_date === range.end_date
                  ? range.start_date
                  : `${range.start_date} → ${range.end_date}`}
              </span>
              <Input
                value={range.reason}
                onChange={(e) => updateReason(i, e.target.value)}
                placeholder="Private note (optional, never shown publicly)"
                maxLength={200}
                disabled={disabled}
                className="h-8 flex-1 text-xs"
                aria-label="Block reason (private)"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled}
                onClick={() => removeRange(i)}
                aria-label="Remove blocked range"
                className="shrink-0 text-ink-400 hover:text-red-600"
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
