"use client";

import { useMemo, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Search, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { orderGenres } from "@/features/onboarding/genre-order";
import {
  musicIdentitySchema,
  PERFORMANCE_FORMATS,
  type MusicIdentityValues,
} from "@/features/onboarding/schemas";
import type { OnboardingFormData } from "@/features/onboarding/types";
import { cn } from "@/lib/utils";

const FORMAT_LABELS: Record<(typeof PERFORMANCE_FORMATS)[number], string> = {
  acoustic: "Acoustic",
  electric: "Electric",
  unplugged: "Unplugged",
  semi_acoustic: "Semi-acoustic",
  full_band: "Full band",
  solo: "Solo",
  duo: "Duo",
  trio: "Trio",
  fusion: "Fusion",
  dj: "DJ / Electronic",
};

const PRIORITY_COUNT = 6;

export function MusicIdentityStep({
  data,
  genres,
  onNext,
  onBack,
}: {
  data: OnboardingFormData;
  genres: { id: string; name: string }[];
  onNext: (patch: Partial<OnboardingFormData>) => void;
  onBack: () => void;
}) {
  const orderedGenres = useMemo(() => orderGenres(genres), [genres]);
  const priorityGenres = orderedGenres.slice(0, PRIORITY_COUNT);
  const otherGenres = orderedGenres.slice(PRIORITY_COUNT);

  const [genreQuery, setGenreQuery] = useState("");
  const filteredOthers = useMemo(() => {
    const q = genreQuery.trim().toLowerCase();
    if (!q) return otherGenres;
    return otherGenres.filter((g) => g.name.toLowerCase().includes(q));
  }, [otherGenres, genreQuery]);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<MusicIdentityValues>({
    resolver: zodResolver(musicIdentitySchema),
    defaultValues: {
      genre_names: data.genre_names,
      performance_formats: data.performance_formats,
      performance_duration_minutes: data.performance_duration_minutes,
      members: data.members.map((m) => ({
        name: m.name,
        role: m.role,
        instagram_url: m.instagram_url,
        youtube_url: m.youtube_url,
        profile_url: m.profile_url,
      })),
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "members" });
  const selectedGenres = useWatch({ control, name: "genre_names" }) ?? [];
  const selectedFormats =
    useWatch({ control, name: "performance_formats" }) ?? [];
  const isGroup = data.act_type !== "solo";

  function toggleGenre(name: string) {
    const next = selectedGenres.includes(name)
      ? selectedGenres.filter((g) => g !== name)
      : [...selectedGenres, name];
    setValue("genre_names", next, { shouldValidate: true });
  }

  function toggleFormat(format: (typeof PERFORMANCE_FORMATS)[number]) {
    const next = selectedFormats.includes(format)
      ? selectedFormats.filter((f) => f !== format)
      : [...selectedFormats, format];
    setValue("performance_formats", next, { shouldValidate: true });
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

  function onValid(values: MusicIdentityValues) {
    onNext({
      genre_names: values.genre_names,
      performance_formats: values.performance_formats,
      performance_duration_minutes: values.performance_duration_minutes,
      members: isGroup
        ? values.members
            .filter((m) => m.name.trim())
            .map((m) => ({
              name: m.name.trim(),
              role: m.role?.trim() ?? "",
              instagram_url: m.instagram_url?.trim() ?? "",
              youtube_url: m.youtube_url?.trim() ?? "",
              profile_url: m.profile_url?.trim() ?? "",
            }))
        : [],
    });
  }

  return (
    <form onSubmit={handleSubmit(onValid)} className="flex flex-col gap-6" noValidate>
      <Field>
        <FieldLabel>Genres</FieldLabel>
        <p className="text-xs text-ink-400">
          Popular Pune genres first — search for the rest.
        </p>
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
        {genreQuery && filteredOthers.length === 0 && (
          <p className="mt-2 text-xs text-ink-400">No genres match your search.</p>
        )}
        {errors.genre_names && <FieldError>{errors.genre_names.message}</FieldError>}
      </Field>

      <Field>
        <FieldLabel>Performance formats</FieldLabel>
        <p className="text-xs text-ink-400">
          Select all that apply — e.g. an acoustic duo that also does full band.
        </p>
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
                {FORMAT_LABELS[f]}
              </button>
            );
          })}
        </div>
        {errors.performance_formats && (
          <FieldError>{errors.performance_formats.message}</FieldError>
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="performance_duration_minutes">
            Typical set length (minutes)
          </FieldLabel>
          <Input
            id="performance_duration_minutes"
            type="number"
            min={15}
            max={480}
            {...register("performance_duration_minutes", { valueAsNumber: true })}
          />
          {errors.performance_duration_minutes && (
            <FieldError>{errors.performance_duration_minutes.message}</FieldError>
          )}
        </Field>
      </div>

      {isGroup && (
        <Field>
          <FieldLabel>Members</FieldLabel>
          <p className="text-xs text-ink-400">
            Add the people in your {data.act_type}. Profile links are optional —
            venues can see them on your public profile later.
          </p>
          <div className="flex flex-col gap-3">
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="rounded-xl border border-ink-100 bg-cream-50/50 p-3"
              >
                <div className="flex gap-2">
                  <Input
                    placeholder="Name"
                    aria-label={`Member ${index + 1} name`}
                    {...register(`members.${index}.name`)}
                  />
                  <Input
                    placeholder="Role (e.g. Guitar)"
                    aria-label={`Member ${index + 1} role`}
                    {...register(`members.${index}.role`)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove member"
                    onClick={() => remove(index)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <Input
                    placeholder="Instagram URL"
                    aria-label={`Member ${index + 1} Instagram`}
                    {...register(`members.${index}.instagram_url`)}
                  />
                  <Input
                    placeholder="YouTube URL"
                    aria-label={`Member ${index + 1} YouTube`}
                    {...register(`members.${index}.youtube_url`)}
                  />
                  <Input
                    placeholder="Other profile URL"
                    aria-label={`Member ${index + 1} profile`}
                    {...register(`members.${index}.profile_url`)}
                  />
                </div>
              </div>
            ))}
            {fields.length < 20 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start"
                onClick={() =>
                  append({
                    name: "",
                    role: "",
                    instagram_url: "",
                    youtube_url: "",
                    profile_url: "",
                  })
                }
              >
                <Plus className="size-4" /> Add member
              </Button>
            )}
          </div>
          {errors.members && <FieldError>{errors.members.message}</FieldError>}
        </Field>
      )}

      <div className="flex justify-between pt-1">
        <Button type="button" variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button type="submit" size="lg">
          Continue
        </Button>
      </div>
    </form>
  );
}
