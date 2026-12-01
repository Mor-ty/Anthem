"use client";

import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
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
  fusion: "Fusion",
  dj: "DJ / Electronic",
};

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
      performance_format: data.performance_format,
      performance_duration_minutes: data.performance_duration_minutes,
      members: data.members.map((m) => ({ name: m.name, role: m.role })),
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "members" });
  const selectedGenres = useWatch({ control, name: "genre_names" });
  const format = useWatch({ control, name: "performance_format" });
  const isGroup = data.act_type !== "solo";

  function toggleGenre(name: string) {
    const next = selectedGenres.includes(name)
      ? selectedGenres.filter((g) => g !== name)
      : [...selectedGenres, name];
    setValue("genre_names", next, { shouldValidate: true });
  }

  function onValid(values: MusicIdentityValues) {
    onNext({
      genre_names: values.genre_names,
      performance_format: values.performance_format,
      performance_duration_minutes: values.performance_duration_minutes,
      members: isGroup
        ? values.members
            .filter((m) => m.name.trim())
            .map((m) => ({ name: m.name.trim(), role: m.role?.trim() ?? "" }))
        : [],
    });
  }

  return (
    <form onSubmit={handleSubmit(onValid)} className="flex flex-col gap-6" noValidate>
      <Field>
        <FieldLabel>Genres</FieldLabel>
        <div className="flex flex-wrap gap-2">
          {genres.map((genre) => {
            const active = selectedGenres.includes(genre.name);
            return (
              <button
                key={genre.id}
                type="button"
                onClick={() => toggleGenre(genre.name)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "border-violet-600 bg-violet-600 text-cream-50"
                    : "border-ink-200 text-ink-600 hover:border-violet-400 hover:text-violet-700"
                )}
              >
                {genre.name}
              </button>
            );
          })}
        </div>
        {errors.genre_names && <FieldError>{errors.genre_names.message}</FieldError>}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel>Performance format</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {PERFORMANCE_FORMATS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() =>
                  setValue("performance_format", f, { shouldValidate: true })
                }
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                  format === f
                    ? "border-violet-600 bg-violet-50 text-violet-800"
                    : "border-ink-200 text-ink-600 hover:border-ink-400"
                )}
              >
                {FORMAT_LABELS[f]}
              </button>
            ))}
          </div>
          {errors.performance_format && (
            <FieldError>{errors.performance_format.message}</FieldError>
          )}
        </Field>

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
            Add the people in your {data.act_type}. You can skip this and edit
            later.
          </p>
          <div className="flex flex-col gap-2">
            {fields.map((field, index) => (
              <div key={field.id} className="flex gap-2">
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
            ))}
            {fields.length < 20 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start"
                onClick={() => append({ name: "", role: "" })}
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
