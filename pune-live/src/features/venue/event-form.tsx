"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Loader2, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Stepper } from "@/components/ui/stepper";
import { Input, Textarea } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { LocationPicker } from "@/features/onboarding/location-picker";
import { orderGenres } from "@/features/onboarding/genre-order";
import { saveEventRequest } from "@/features/venue/actions";
import {
  EVENT_TYPES,
  EVENT_TYPE_LABELS,
  PERFORMANCE_FORMAT_LABELS,
} from "@/features/venue/constants";
import {
  eventRequestSchema,
  type EventRequestValues,
} from "@/features/venue/schemas";
import { PERFORMANCE_FORMATS } from "@/features/onboarding/schemas";
import type { EventRequest, PerformanceFormat } from "@/types/database";
import { cn } from "@/lib/utils";
import { formatBudget, formatEventDate, formatTimeRange } from "@/lib/format";

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="font-display text-base font-semibold text-ink-900">
      {children}
    </h3>
  );
}

const PRIORITY_COUNT = 6;

const STEPS = ["Event", "Place", "Music & budget", "Details"] as const;

// Fields validated before moving on from each step.
const STEP_FIELDS: Array<Array<keyof EventRequestValues>> = [
  ["title", "event_type", "event_date", "start_time", "end_time"],
  ["address", "locality"],
  ["preferred_genres", "preferred_formats", "budget_min", "budget_max", "performance_duration_minutes"],
  ["sound_setup", "additional_requirements"],
];

function stepOfError(errors: Record<string, unknown>): number {
  const idx = STEP_FIELDS.findIndex((fields) => fields.some((f) => f in errors));
  return idx === -1 ? 0 : idx;
}

export function EventForm({
  genres,
  initial,
}: {
  genres: { id: string; name: string }[];
  initial?: EventRequest | null;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<"draft" | "submit" | null>(
    null
  );
  const [genreQuery, setGenreQuery] = useState("");
  const [step, setStep] = useState(0);

  const orderedGenres = useMemo(() => orderGenres(genres), [genres]);
  const priorityGenres = orderedGenres.slice(0, PRIORITY_COUNT);
  const otherGenres = orderedGenres.slice(PRIORITY_COUNT);
  const filteredOthers = useMemo(() => {
    const q = genreQuery.trim().toLowerCase();
    if (!q) return otherGenres;
    return otherGenres.filter((g) => g.name.toLowerCase().includes(q));
  }, [otherGenres, genreQuery]);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    trigger,
    getValues,
    formState: { errors },
  } = useForm<EventRequestValues>({
    resolver: zodResolver(eventRequestSchema),
    defaultValues: {
      title: initial?.title ?? "",
      event_type: initial?.event_type ?? "live_music",
      event_date: initial?.event_date ?? "",
      start_time: initial?.start_time?.slice(0, 5) ?? "19:00",
      end_time: initial?.end_time?.slice(0, 5) ?? "22:00",
      address: initial?.address ?? "",
      locality: initial?.locality ?? "",
      latitude: initial?.latitude ?? null,
      longitude: initial?.longitude ?? null,
      preferred_genres: initial?.preferred_genres ?? [],
      preferred_formats: initial?.preferred_formats ?? ["acoustic"],
      budget_min: initial?.budget_min ?? null,
      budget_max: initial?.budget_max ?? null,
      performance_duration_minutes:
        initial?.performance_duration_minutes ?? 60,
      sound_setup: initial?.sound_setup ?? "",
      additional_requirements: initial?.additional_requirements ?? "",
    },
  });

  register("latitude");
  register("longitude");

  const eventType = useWatch({ control, name: "event_type" });
  const address = useWatch({ control, name: "address" });
  const selectedGenres = useWatch({ control, name: "preferred_genres" }) ?? [];
  const selectedFormats =
    useWatch({ control, name: "preferred_formats" }) ?? [];

  function toggleGenre(name: string) {
    const next = selectedGenres.includes(name)
      ? selectedGenres.filter((g) => g !== name)
      : [...selectedGenres, name];
    setValue("preferred_genres", next, { shouldValidate: true });
  }

  function toggleFormat(format: PerformanceFormat) {
    const next = selectedFormats.includes(format)
      ? selectedFormats.filter((f) => f !== format)
      : [...selectedFormats, format];
    setValue("preferred_formats", next, { shouldValidate: true });
  }

  function genreChip(name: string, id: string) {
    const active = selectedGenres.includes(name);
    return (
      <button
        key={id}
        type="button"
        onClick={() => toggleGenre(name)}
        aria-pressed={active}
        className={cn(
          "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
          active
            ? "border-violet-600 bg-violet-600 text-cream-50"
            : "border-ink-200 text-ink-600 hover:border-violet-400 hover:text-violet-700"
        )}
      >
        {name}
      </button>
    );
  }

  async function submit(values: EventRequestValues, submit: boolean) {
    setServerError(null);
    setPendingAction(submit ? "submit" : "draft");
    const result = await saveEventRequest({
      id: initial?.id,
      submit,
      data: values,
    });
    setPendingAction(null);

    if (!result.ok) {
      setServerError(result.error);
      return;
    }

    router.push(`/venue/dashboard/events/${result.event.id}`);
    router.refresh();
  }

  const onValid = (values: EventRequestValues) => submit(values, false);
  const onSubmitRequest = (values: EventRequestValues) => submit(values, true);
  // If validation fails on a step the user can't currently see, jump to it.
  const onInvalid = (errs: Record<string, unknown>) => setStep(stepOfError(errs));

  async function next() {
    const ok = await trigger(STEP_FIELDS[step]);
    if (ok) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }
  const summary = getValues();

  return (
    <form
      onSubmit={(e) => {
        // Enter on a field should advance the guided flow, not save a draft.
        e.preventDefault();
        if (step < STEPS.length - 1) void next();
        else void handleSubmit(onValid, onInvalid)(e);
      }}
      className="flex flex-col gap-8"
      noValidate
    >
      <Stepper steps={STEPS} current={step} onSelect={setStep} label="Event request steps" />

      <div className="flex flex-col gap-8" hidden={step !== 0}>
      <section className="flex flex-col gap-4">
        <SectionTitle>Event details</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="title">Event title</FieldLabel>
            <Input
              id="title"
              placeholder="e.g. Friday Unplugged Session"
              {...register("title")}
            />
            {errors.title && <FieldError>{errors.title.message}</FieldError>}
          </Field>
          <Field>
            <FieldLabel>Event type</FieldLabel>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {EVENT_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() =>
                    setValue("event_type", t, { shouldValidate: true })
                  }
                  aria-pressed={eventType === t}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-xs font-medium transition-colors",
                    eventType === t
                      ? "border-violet-600 bg-violet-50 text-violet-800"
                      : "border-ink-200 text-ink-600 hover:border-ink-400"
                  )}
                >
                  {EVENT_TYPE_LABELS[t]}
                </button>
              ))}
            </div>
            {errors.event_type && (
              <FieldError>{errors.event_type.message}</FieldError>
            )}
          </Field>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle>Date & time</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="event_date">Date</FieldLabel>
            <Input id="event_date" type="date" {...register("event_date")} />
            {errors.event_date && (
              <FieldError>{errors.event_date.message}</FieldError>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="start_time">Start</FieldLabel>
            <Input id="start_time" type="time" {...register("start_time")} />
            {errors.start_time && (
              <FieldError>{errors.start_time.message}</FieldError>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="end_time">End</FieldLabel>
            <Input id="end_time" type="time" {...register("end_time")} />
            {errors.end_time && (
              <FieldError>{errors.end_time.message}</FieldError>
            )}
          </Field>
        </div>
      </section>

      </div>

      <div className="flex flex-col gap-8" hidden={step !== 1}>
      <section className="flex flex-col gap-4">
        <SectionTitle>Location</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="address">Address</FieldLabel>
            <LocationPicker
              id="address"
              value={address ?? ""}
              onTextChange={(text) =>
                setValue("address", text, { shouldValidate: true })
              }
              onPlaceSelect={(place) => {
                setValue("latitude", place?.latitude ?? null);
                setValue("longitude", place?.longitude ?? null);
              }}
              placeholder="Search the event address"
            />
            {errors.address && <FieldError>{errors.address.message}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="locality">Locality</FieldLabel>
            <Input
              id="locality"
              placeholder="e.g. Baner, Koregaon Park"
              {...register("locality")}
            />
            {errors.locality && (
              <FieldError>{errors.locality.message}</FieldError>
            )}
          </Field>
        </div>
      </section>

      </div>

      <div className="flex flex-col gap-8" hidden={step !== 2}>
      <section className="flex flex-col gap-4">
        <SectionTitle>Music preferences</SectionTitle>
        <Field>
          <FieldLabel>Preferred genres</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {priorityGenres.map((g) => genreChip(g.name, g.id))}
          </div>
          {otherGenres.length > 0 && (
            <div className="relative mt-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
              <Input
                value={genreQuery}
                onChange={(e) => setGenreQuery(e.target.value)}
                placeholder="Search genres…"
                className="pl-9"
                aria-label="Search genres"
              />
            </div>
          )}
          {filteredOthers.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {filteredOthers.map((g) => genreChip(g.name, g.id))}
            </div>
          )}
          {errors.preferred_genres && (
            <FieldError>{errors.preferred_genres.message}</FieldError>
          )}
        </Field>

        <Field>
          <FieldLabel>Performance formats</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {PERFORMANCE_FORMATS.map((f) => {
              const active = selectedFormats.includes(f);
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => toggleFormat(f)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "border-violet-600 bg-violet-50 text-violet-800"
                      : "border-ink-200 text-ink-600 hover:border-ink-400"
                  )}
                >
                  {PERFORMANCE_FORMAT_LABELS[f]}
                </button>
              );
            })}
          </div>
          {errors.preferred_formats && (
            <FieldError>{errors.preferred_formats.message}</FieldError>
          )}
        </Field>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle>Budget & duration</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="budget_min">Min budget (₹)</FieldLabel>
            <Input
              id="budget_min"
              type="number"
              min={0}
              placeholder="e.g. 5000"
              {...register("budget_min", { setValueAs: (v) => (v === "" || v == null ? null : Number(v)) })}
            />
            {errors.budget_min && (
              <FieldError>{errors.budget_min.message}</FieldError>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="budget_max">Max budget (₹)</FieldLabel>
            <Input
              id="budget_max"
              type="number"
              min={0}
              placeholder="e.g. 15000"
              {...register("budget_max", { setValueAs: (v) => (v === "" || v == null ? null : Number(v)) })}
            />
            {errors.budget_max && (
              <FieldError>{errors.budget_max.message}</FieldError>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="performance_duration_minutes">
              Set length (min)
            </FieldLabel>
            <Input
              id="performance_duration_minutes"
              type="number"
              min={15}
              max={480}
              {...register("performance_duration_minutes", {
                setValueAs: (v) => (v === "" || v == null ? null : Number(v)),
              })}
            />
            {errors.performance_duration_minutes && (
              <FieldError>
                {errors.performance_duration_minutes.message}
              </FieldError>
            )}
          </Field>
        </div>
      </section>

      </div>

      <div className="flex flex-col gap-8" hidden={step !== 3}>
      <section className="flex flex-col gap-4">
        <SectionTitle>Requirements</SectionTitle>
        <Field>
          <FieldLabel htmlFor="sound_setup">Sound setup</FieldLabel>
          <Input
            id="sound_setup"
            placeholder="e.g. PA system + 2 vocal mics provided"
            {...register("sound_setup")}
          />
          {errors.sound_setup && (
            <FieldError>{errors.sound_setup.message}</FieldError>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor="additional_requirements">
            Anything else artists should know
          </FieldLabel>
          <Textarea
            id="additional_requirements"
            rows={4}
            placeholder="Parking, load-in access, audience size, past artists you loved…"
            {...register("additional_requirements")}
          />
          {errors.additional_requirements && (
            <FieldError>{errors.additional_requirements.message}</FieldError>
          )}
        </Field>
      </section>

      <section className="rounded-2xl bg-cream-100 p-4 text-sm text-ink-700">
        <p className="font-display text-sm font-semibold text-ink-900">Before you submit</p>
        <dl className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
          <div className="flex gap-2"><dt className="text-ink-500">Event</dt><dd className="font-medium">{summary.title || "—"}</dd></div>
          <div className="flex gap-2"><dt className="text-ink-500">When</dt><dd className="font-medium">{summary.event_date ? `${formatEventDate(summary.event_date)} · ${formatTimeRange(summary.start_time, summary.end_time)}` : "—"}</dd></div>
          <div className="flex gap-2"><dt className="text-ink-500">Where</dt><dd className="font-medium">{summary.locality || "—"}</dd></div>
          <div className="flex gap-2"><dt className="text-ink-500">Budget</dt><dd className="font-medium">{formatBudget(summary.budget_min, summary.budget_max)}</dd></div>
        </dl>
        <p className="mt-2 text-xs text-ink-500">Submitting publishes this request to verified artists. Drafts stay private.</p>
      </section>
      </div>

      {serverError && (
        <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {serverError}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        {step === 0 ? (
          <Button type="button" variant="ghost" size="lg" disabled={pendingAction !== null} onClick={() => router.back()}>
            Cancel
          </Button>
        ) : (
          <Button type="button" variant="outline" size="lg" disabled={pendingAction !== null} onClick={() => setStep((s) => s - 1)}>
            <ArrowLeft className="size-4" /> Back
          </Button>
        )}
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={pendingAction !== null}
            onClick={handleSubmit(onValid, onInvalid)}
          >
            {pendingAction === "draft" ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Saving…
              </>
            ) : (
              "Save draft"
            )}
          </Button>
          {step < STEPS.length - 1 ? (
            <Button type="button" size="lg" onClick={next} disabled={pendingAction !== null}>
              Continue <ArrowRight className="size-4" />
            </Button>
          ) : (
            <Button type="button" size="lg" disabled={pendingAction !== null} onClick={handleSubmit(onSubmitRequest, onInvalid)}>
              {pendingAction === "submit" ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Submitting…
                </>
              ) : initial?.status === "submitted" ? (
                "Update & resubmit"
              ) : (
                "Submit request"
              )}
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
