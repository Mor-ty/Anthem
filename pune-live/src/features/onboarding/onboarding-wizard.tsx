"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";

import { submitArtistOnboarding } from "@/features/onboarding/actions";
import { buildOnboardingPayload } from "@/features/onboarding/payload";
import { BasicDetailsStep } from "@/features/onboarding/steps/basic-details-step";
import { MusicIdentityStep } from "@/features/onboarding/steps/music-identity-step";
import { PricingStep } from "@/features/onboarding/steps/pricing-step";
import { PortfolioStep } from "@/features/onboarding/steps/portfolio-step";
import { AvailabilityStep } from "@/features/onboarding/steps/availability-step";
import { ReviewStep } from "@/features/onboarding/steps/review-step";
import {
  EMPTY_ONBOARDING_DATA,
  type OnboardingFormData,
} from "@/features/onboarding/types";
import { cn } from "@/lib/utils";

const STEPS = [
  "Basics",
  "Music",
  "Pricing",
  "Portfolio",
  "Availability",
  "Review",
] as const;

export function OnboardingWizard({
  genres,
}: {
  genres: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<OnboardingFormData>(EMPTY_ONBOARDING_DATA);
  const [artistId] = useState(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  function mergeNext(patch: Partial<OnboardingFormData>) {
    setData((prev) => ({ ...prev, ...patch }));
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function goBack() {
    setStep((s) => Math.max(s - 1, 0));
  }

  async function handleSubmit() {
    setSubmitting(true);
    setSubmitError(null);

    const result = await submitArtistOnboarding(
      buildOnboardingPayload(data, artistId)
    );

    setSubmitting(false);

    if (!result.ok) {
      setSubmitError(result.error);
      return;
    }

    router.push("/artist/dashboard");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Step indicator */}
      <ol className="flex items-center gap-1.5 sm:gap-2" aria-label="Onboarding progress">
        {STEPS.map((label, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <li key={label} className="flex flex-1 items-center gap-1.5 sm:gap-2">
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  done && "bg-violet-600 text-cream-50",
                  active && "bg-ink-900 text-cream-50 ring-2 ring-violet-500/40",
                  !done && !active && "bg-cream-200 text-ink-400"
                )}
              >
                {done ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span
                className={cn(
                  "hidden text-xs font-medium sm:block",
                  active ? "text-ink-900" : "text-ink-400"
                )}
              >
                {label}
              </span>
              {i < STEPS.length - 1 && (
                <span
                  className={cn(
                    "h-px flex-1",
                    done ? "bg-violet-600" : "bg-ink-200"
                  )}
                  aria-hidden
                />
              )}
            </li>
          );
        })}
      </ol>

      <div className="rounded-3xl border border-ink-100 bg-white p-5 shadow-sm sm:p-8">
        {step === 0 && <BasicDetailsStep data={data} onNext={mergeNext} />}
        {step === 1 && (
          <MusicIdentityStep
            data={data}
            genres={genres}
            onNext={mergeNext}
            onBack={goBack}
          />
        )}
        {step === 2 && <PricingStep data={data} onNext={mergeNext} onBack={goBack} />}
        {step === 3 && (
          <PortfolioStep
            data={data}
            artistId={artistId}
            onNext={mergeNext}
            onBack={goBack}
          />
        )}
        {step === 4 && (
          <AvailabilityStep data={data} onNext={mergeNext} onBack={goBack} />
        )}
        {step === 5 && (
          <ReviewStep
            data={data}
            submitting={submitting}
            error={submitError}
            onSubmit={handleSubmit}
            onBack={goBack}
          />
        )}
      </div>
    </div>
  );
}
