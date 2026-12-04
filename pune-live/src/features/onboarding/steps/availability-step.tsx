"use client";

import { useState } from "react";
import { CalendarPlus, ChevronDown, ChevronUp, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";
import { BlockedDatesCalendar } from "@/features/availability/blocked-dates-calendar";
import { availabilitySchema } from "@/features/onboarding/schemas";
import type {
  AvailabilityDraft,
  BlockedDateDraft,
  OnboardingFormData,
} from "@/features/onboarding/types";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<AvailabilityDraft["status"], string> = {
  available: "border-emerald-300 bg-emerald-50 text-emerald-800",
  tentative: "border-amber-300 bg-amber-50 text-amber-800",
  unavailable: "border-red-300 bg-red-50 text-red-700",
};

const EMPTY_SLOT: AvailabilityDraft = {
  available_date: "",
  start_time: "18:00",
  end_time: "22:00",
  status: "available",
  timezone: "Asia/Kolkata",
  note: null,
};

export function AvailabilityStep({
  data,
  onNext,
  onBack,
}: {
  data: OnboardingFormData;
  onNext: (patch: Partial<OnboardingFormData>) => void;
  onBack: () => void;
}) {
  const [blockedDates, setBlockedDates] = useState<BlockedDateDraft[]>(
    data.blocked_dates
  );
  const [slots, setSlots] = useState<AvailabilityDraft[]>(data.availability);
  const [showSlots, setShowSlots] = useState(data.availability.length > 0);
  const [error, setError] = useState<string | null>(null);

  function updateSlot(index: number, patch: Partial<AvailabilityDraft>) {
    setSlots((prev) =>
      prev.map((slot, i) => (i === index ? { ...slot, ...patch } : slot))
    );
  }

  function addSlot() {
    setSlots((prev) => [...prev, { ...EMPTY_SLOT }]);
  }

  function removeSlot(index: number) {
    setSlots((prev) => prev.filter((_, i) => i !== index));
  }

  function handleContinue() {
    const result = availabilitySchema.safeParse({ availability: slots });
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Check your availability slots");
      return;
    }
    onNext({
      blocked_dates: blockedDates,
      availability: result.data.availability,
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl border border-violet-200 bg-violet-50/60 px-4 py-3">
        <p className="text-sm text-violet-900">
          <span className="font-semibold">You&apos;re generally open to booking
          enquiries.</span>{" "}
          Block the dates you can&apos;t perform — everything else stays
          bookable. Dates are in IST.
        </p>
      </div>

      <BlockedDatesCalendar value={blockedDates} onChange={setBlockedDates} />

      <div className="rounded-2xl border border-ink-100 bg-white">
        <button
          type="button"
          onClick={() => setShowSlots((s) => !s)}
          className="flex w-full items-center justify-between px-4 py-3 text-left"
          aria-expanded={showSlots}
        >
          <span>
            <span className="block text-sm font-semibold text-ink-900">
              Specific time slots (optional)
            </span>
            <span className="block text-xs text-ink-500">
              Only add these if certain dates have set performance hours.
            </span>
          </span>
          {showSlots ? (
            <ChevronUp className="size-4 text-ink-400" />
          ) : (
            <ChevronDown className="size-4 text-ink-400" />
          )}
        </button>

        {showSlots && (
          <div className="flex flex-col gap-4 border-t border-ink-100 p-4">
            {slots.map((slot, index) => (
              <div
                key={index}
                className="rounded-xl border border-ink-100 bg-cream-50/50 p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">
                    Slot {index + 1}
                  </span>
                  {slots.length > 1 && (
                    <button
                      type="button"
                      aria-label="Remove slot"
                      onClick={() => removeSlot(index)}
                      className="rounded-lg p-1.5 text-ink-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Field>
                    <FieldLabel htmlFor={`date-${index}`}>Date</FieldLabel>
                    <Input
                      id={`date-${index}`}
                      type="date"
                      value={slot.available_date}
                      onChange={(e) =>
                        updateSlot(index, { available_date: e.target.value })
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`start-${index}`}>From</FieldLabel>
                    <Input
                      id={`start-${index}`}
                      type="time"
                      value={slot.start_time}
                      onChange={(e) =>
                        updateSlot(index, { start_time: e.target.value })
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`end-${index}`}>To</FieldLabel>
                    <Input
                      id={`end-${index}`}
                      type="time"
                      value={slot.end_time}
                      onChange={(e) =>
                        updateSlot(index, { end_time: e.target.value })
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`status-${index}`}>Status</FieldLabel>
                    <select
                      id={`status-${index}`}
                      value={slot.status}
                      onChange={(e) =>
                        updateSlot(index, {
                          status: e.target.value as AvailabilityDraft["status"],
                        })
                      }
                      className="flex h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm text-ink-900 shadow-sm outline-none focus-visible:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-500/20"
                    >
                      <option value="available">Available</option>
                      <option value="tentative">Tentative</option>
                      <option value="unavailable">Unavailable</option>
                    </select>
                  </Field>
                </div>
                <div
                  className={cn(
                    "mt-3 inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium",
                    STATUS_STYLES[slot.status]
                  )}
                >
                  {slot.status}
                </div>
              </div>
            ))}

            <Button
              type="button"
              variant="outline"
              className="self-start"
              onClick={addSlot}
            >
              <CalendarPlus className="size-4" /> Add time slot
            </Button>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex justify-between pt-1">
        <Button type="button" variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button type="button" size="lg" onClick={handleContinue}>
          Review profile
        </Button>
      </div>
    </div>
  );
}
