"use client";

import { CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { OnboardingFormData } from "@/features/onboarding/types";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <dt className="text-sm text-ink-500">{label}</dt>
      <dd className="text-right text-sm font-medium text-ink-900">{value}</dd>
    </div>
  );
}

export function ReviewStep({
  data,
  submitting,
  error,
  onSubmit,
  onBack,
}: {
  data: OnboardingFormData;
  submitting: boolean;
  error: string | null;
  onSubmit: () => void;
  onBack: () => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl border border-ink-100 bg-white">
        <div className="border-b border-ink-100 px-5 py-3">
          <h3 className="font-display text-sm font-semibold text-ink-900">
            Basics
          </h3>
        </div>
        <dl className="divide-y divide-ink-50 px-5">
          <Row label="Name" value={data.full_name} />
          <Row label="Phone" value={data.phone} />
          <Row label="Act" value={data.act_name} />
          <Row label="Act type" value={data.act_type} />
          <Row label="Base" value={data.base_location} />
          {data.bio && <Row label="Bio" value={data.bio} />}
        </dl>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-white">
        <div className="border-b border-ink-100 px-5 py-3">
          <h3 className="font-display text-sm font-semibold text-ink-900">
            Music identity
          </h3>
        </div>
        <dl className="divide-y divide-ink-50 px-5">
          <Row
            label="Genres"
            value={
              <span className="flex flex-wrap justify-end gap-1">
                {data.genre_names.map((g) => (
                  <Badge key={g} variant="violet-soft">
                    {g}
                  </Badge>
                ))}
              </span>
            }
          />
          <Row label="Formats" value={data.performance_formats.join(", ")} />
          <Row label="Set length" value={`${data.performance_duration_minutes} min`} />
          {data.members.length > 0 && (
            <Row
              label="Members"
              value={data.members.map((m) => m.name).join(", ")}
            />
          )}
        </dl>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-white">
        <div className="border-b border-ink-100 px-5 py-3">
          <h3 className="font-display text-sm font-semibold text-ink-900">
            Pricing & requirements
          </h3>
        </div>
        <dl className="divide-y divide-ink-50 px-5">
          <Row
            label="Fee range"
            value={`₹${data.minimum_fee.toLocaleString("en-IN")} – ${
              data.maximum_fee === null
                ? "flexible"
                : `₹${data.maximum_fee.toLocaleString("en-IN")}`
            }`}
          />
          <Row label="Travel radius" value={`${data.travel_radius_km} km`} />
          <Row
            label="Provides"
            value={data.equipment_provided.join(", ") || "—"}
          />
          <Row
            label="Needs"
            value={data.equipment_required.join(", ") || "—"}
          />
        </dl>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-white">
        <div className="border-b border-ink-100 px-5 py-3">
          <h3 className="font-display text-sm font-semibold text-ink-900">
            Portfolio & availability
          </h3>
        </div>
        <dl className="divide-y divide-ink-50 px-5">
          <Row label="Portfolio items" value={data.portfolio.length} />
          <Row label="Blocked date ranges" value={data.blocked_dates.length} />
          <Row label="Time slots" value={data.availability.length} />
        </dl>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl bg-violet-50 px-4 py-3 text-sm text-violet-900">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
        <p>
          Submitting sends your profile for admin review. You&apos;ll appear in
          venue searches once verified — usually within 1–2 business days.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex justify-between pt-1">
        <Button type="button" variant="ghost" onClick={onBack} disabled={submitting}>
          Back
        </Button>
        <Button type="button" size="lg" onClick={onSubmit} disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Submitting…
            </>
          ) : (
            "Submit for review"
          )}
        </Button>
      </div>
    </div>
  );
}
