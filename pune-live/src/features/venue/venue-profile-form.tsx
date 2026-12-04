"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { LocationPicker } from "@/features/onboarding/location-picker";
import { saveVenueProfile } from "@/features/venue/actions";
import {
  VENUE_SPECIALTIES,
  VENUE_TYPES,
  VENUE_TYPE_LABELS,
} from "@/features/venue/constants";
import {
  venueProfileSchema,
  type VenueProfileValues,
} from "@/features/venue/schemas";
import type { VenuePerformance, VenueProfile } from "@/types/database";
import { cn } from "@/lib/utils";

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="font-display text-base font-semibold text-ink-900">
      {children}
    </h3>
  );
}

export function VenueProfileForm({
  initial,
  initialPerformances,
  submitLabel = "Save venue profile",
  onSaved,
}: {
  initial?: VenueProfile | null;
  initialPerformances?: VenuePerformance[];
  submitLabel?: string;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<VenueProfileValues>({
    resolver: zodResolver(venueProfileSchema),
    defaultValues: {
      business_name: initial?.business_name ?? "",
      venue_type: initial?.venue_type ?? "restaurant",
      contact_name: initial?.contact_name ?? "",
      contact_phone: initial?.contact_phone ?? "",
      contact_email: initial?.contact_email ?? "",
      address: initial?.address ?? "",
      locality: initial?.locality ?? "",
      latitude: initial?.latitude ?? null,
      longitude: initial?.longitude ?? null,
      website_url: initial?.website_url ?? "",
      description: initial?.description ?? "",
      specialties: initial?.specialties ?? [],
      established_year: initial?.established_year ?? null,
      why_famous: initial?.why_famous ?? "",
      music_culture: initial?.music_culture ?? "",
      budget_min: initial?.budget_min ?? null,
      budget_max: initial?.budget_max ?? null,
      performances: (initialPerformances ?? []).map((p) => ({
        title: p.title,
        event_name: p.event_name ?? "",
        year: p.year,
        description: p.description ?? "",
        external_url: p.external_url ?? "",
      })),
    },
  });

  const performances = useFieldArray({
    control,
    name: "performances",
  });

  register("latitude");
  register("longitude");

  const venueType = useWatch({ control, name: "venue_type" });
  const address = useWatch({ control, name: "address" });
  const specialties = useWatch({ control, name: "specialties" });

  function toggleSpecialty(s: string) {
    const current = specialties ?? [];
    setValue(
      "specialties",
      current.includes(s)
        ? current.filter((x) => x !== s)
        : [...current, s],
      { shouldValidate: true }
    );
  }

  async function onSubmit(values: VenueProfileValues) {
    setServerError(null);
    setIsSubmitting(true);
    const result = await saveVenueProfile(values);
    setIsSubmitting(false);

    if (!result.ok) {
      setServerError(result.error);
      return;
    }

    if (onSaved) {
      onSaved();
    } else {
      router.push("/venue/dashboard");
      router.refresh();
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-8" noValidate>
      <section className="flex flex-col gap-4">
        <SectionTitle>Venue details</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="business_name">Business / venue name</FieldLabel>
            <Input
              id="business_name"
              placeholder="e.g. The Fern Café, Baner"
              {...register("business_name")}
            />
            {errors.business_name && (
              <FieldError>{errors.business_name.message}</FieldError>
            )}
          </Field>
          <Field>
            <FieldLabel>Venue type</FieldLabel>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {VENUE_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() =>
                    setValue("venue_type", t, { shouldValidate: true })
                  }
                  aria-pressed={venueType === t}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-xs font-medium transition-colors",
                    venueType === t
                      ? "border-violet-600 bg-violet-50 text-violet-800"
                      : "border-ink-200 text-ink-600 hover:border-ink-400"
                  )}
                >
                  {VENUE_TYPE_LABELS[t]}
                </button>
              ))}
            </div>
            {errors.venue_type && (
              <FieldError>{errors.venue_type.message}</FieldError>
            )}
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="description">About the venue (optional)</FieldLabel>
          <Textarea
            id="description"
            rows={3}
            placeholder="Capacity, vibe, typical crowd…"
            {...register("description")}
          />
          {errors.description && (
            <FieldError>{errors.description.message}</FieldError>
          )}
        </Field>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle>What you host</SectionTitle>
        <Field>
          <FieldLabel>Specialties</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {VENUE_SPECIALTIES.map((s) => {
              const active = (specialties ?? []).includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSpecialty(s)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "border-violet-600 bg-violet-600 text-cream-50"
                      : "border-ink-200 text-ink-600 hover:border-violet-400"
                  )}
                >
                  {s}
                </button>
              );
            })}
          </div>
          {errors.specialties && (
            <FieldError>{errors.specialties.message}</FieldError>
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="established_year">
              Established in (optional)
            </FieldLabel>
            <Input
              id="established_year"
              type="number"
              min={1900}
              max={new Date().getFullYear() + 1}
              placeholder="e.g. 2015"
              {...register("established_year", {
                setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
              })}
            />
            {errors.established_year && (
              <FieldError>{errors.established_year.message}</FieldError>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="budget_min">Artist budget per gig (₹)</FieldLabel>
            <div className="grid grid-cols-2 gap-2">
              <Input
                id="budget_min"
                type="number"
                min={0}
                placeholder="Min"
                {...register("budget_min", {
                  setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
                })}
              />
              <Input
                id="budget_max"
                type="number"
                min={0}
                placeholder="Max"
                {...register("budget_max", {
                  setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
                })}
              />
            </div>
            {errors.budget_max && (
              <FieldError>{errors.budget_max.message}</FieldError>
            )}
          </Field>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle>Your story &amp; musical culture</SectionTitle>
        <Field>
          <FieldLabel htmlFor="why_famous">
            Why are you known? (optional)
          </FieldLabel>
          <Textarea
            id="why_famous"
            rows={3}
            placeholder="e.g. Pune's go-to spot for indie nights, hosted 200+ gigs…"
            {...register("why_famous")}
          />
          {errors.why_famous && (
            <FieldError>{errors.why_famous.message}</FieldError>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor="music_culture">
            What musical culture do you host? (optional)
          </FieldLabel>
          <Textarea
            id="music_culture"
            rows={3}
            placeholder="e.g. Acoustic Saturdays, Sufi evenings, open mics for new artists…"
            {...register("music_culture")}
          />
          {errors.music_culture && (
            <FieldError>{errors.music_culture.message}</FieldError>
          )}
        </Field>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle>Contact person</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="contact_name">Name</FieldLabel>
            <Input id="contact_name" autoComplete="name" {...register("contact_name")} />
            {errors.contact_name && (
              <FieldError>{errors.contact_name.message}</FieldError>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="contact_phone">Phone</FieldLabel>
            <Input
              id="contact_phone"
              type="tel"
              autoComplete="tel"
              placeholder="+91 …"
              {...register("contact_phone")}
            />
            {errors.contact_phone && (
              <FieldError>{errors.contact_phone.message}</FieldError>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor="contact_email">Email (optional)</FieldLabel>
            <Input
              id="contact_email"
              type="email"
              autoComplete="email"
              {...register("contact_email")}
            />
            {errors.contact_email && (
              <FieldError>{errors.contact_email.message}</FieldError>
            )}
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="website_url">Website / Instagram (optional)</FieldLabel>
          <Input
            id="website_url"
            type="url"
            placeholder="https://…"
            {...register("website_url")}
          />
          {errors.website_url && (
            <FieldError>{errors.website_url.message}</FieldError>
          )}
        </Field>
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
              placeholder="Search your venue address in Pune"
            />
            {errors.address && <FieldError>{errors.address.message}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="locality">Locality</FieldLabel>
            <Input
              id="locality"
              placeholder="e.g. Baner, Koregaon Park, FC Road"
              {...register("locality")}
            />
            {errors.locality && (
              <FieldError>{errors.locality.message}</FieldError>
            )}
          </Field>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <SectionTitle>Past performances (optional)</SectionTitle>
          {performances.fields.length < 12 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                performances.append({
                  title: "",
                  event_name: "",
                  year: null,
                  description: "",
                  external_url: "",
                })
              }
            >
              <Plus className="size-4" /> Add
            </Button>
          )}
        </div>
        <p className="text-xs text-ink-500">
          Showcase gigs, festivals or residencies you&apos;ve hosted — helps
          artists see the kind of events you run.
        </p>
        {performances.fields.length === 0 && (
          <p className="rounded-xl border border-dashed border-ink-200 px-4 py-6 text-center text-sm text-ink-400">
            No performances added yet.
          </p>
        )}
        <ul className="flex flex-col gap-4">
          {performances.fields.map((field, index) => (
            <li
              key={field.id}
              className="flex flex-col gap-3 rounded-2xl border border-ink-100 bg-cream-50/60 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
                  Performance {index + 1}
                </p>
                <button
                  type="button"
                  onClick={() => performances.remove(index)}
                  className="text-ink-400 hover:text-red-600"
                  aria-label="Remove performance"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Title / act</FieldLabel>
                  <Input
                    placeholder="e.g. Indie Night ft. The Local Train"
                    {...register(`performances.${index}.title`)}
                  />
                  {errors.performances?.[index]?.title && (
                    <FieldError>
                      {errors.performances[index]?.title?.message}
                    </FieldError>
                  )}
                </Field>
                <Field>
                  <FieldLabel>Event / series name</FieldLabel>
                  <Input
                    placeholder="e.g. Friday Unplugged"
                    {...register(`performances.${index}.event_name`)}
                  />
                </Field>
                <Field>
                  <FieldLabel>Year</FieldLabel>
                  <Input
                    type="number"
                    min={1900}
                    max={new Date().getFullYear() + 1}
                    {...register(`performances.${index}.year`, {
                      setValueAs: (v) =>
                        v === "" || v === null ? null : Number(v),
                    })}
                  />
                </Field>
                <Field>
                  <FieldLabel>Link (optional)</FieldLabel>
                  <Input
                    type="url"
                    placeholder="https://…"
                    {...register(`performances.${index}.external_url`)}
                  />
                  {errors.performances?.[index]?.external_url && (
                    <FieldError>
                      {errors.performances[index]?.external_url?.message}
                    </FieldError>
                  )}
                </Field>
              </div>
              <Field>
                <FieldLabel>Description (optional)</FieldLabel>
                <Textarea
                  rows={2}
                  placeholder="Crowd size, vibe, notable artists…"
                  {...register(`performances.${index}.description`)}
                />
              </Field>
            </li>
          ))}
        </ul>
        {errors.performances?.root && (
          <FieldError>{errors.performances.root.message}</FieldError>
        )}
      </section>

      {serverError && (
        <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {serverError}
        </p>
      )}

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Saving…
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </form>
  );
}
