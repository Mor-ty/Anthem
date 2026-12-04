"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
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

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="font-display text-base font-semibold text-ink-900">
      {children}
    </h3>
  );
}

const PRIORITY_COUNT = 6;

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

  return (
    <form
      onSubmit={handleSubmit(onValid)}
      className="flex flex-col gap-8"
      noValidate
    >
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

      {serverError && (
        <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {serverError}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={pendingAction !== null}
          onClick={() => router.back()}
        >
          Cancel
        </Button>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            type="submit"
            variant="outline"
            size="lg"
            disabled={pendingAction !== null}
          >
            {pendingAction === "draft" ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Saving…
              </>
            ) : (
              "Save draft"
            )}
          </Button>
          <Button
            type="button"
            size="lg"
            disabled={pendingAction !== null}
            onClick={handleSubmit(onSubmitRequest)}
          >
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
        </div>
      </div>
    </form>
  );
}
