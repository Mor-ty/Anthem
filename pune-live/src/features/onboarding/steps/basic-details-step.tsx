"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { LocationPicker } from "@/features/onboarding/location-picker";
import {
  ACT_TYPES,
  basicDetailsSchema,
  type BasicDetailsValues,
} from "@/features/onboarding/schemas";
import type { OnboardingFormData } from "@/features/onboarding/types";
import { cn } from "@/lib/utils";

const ACT_TYPE_LABELS: Record<(typeof ACT_TYPES)[number], string> = {
  solo: "Solo artist",
  duo: "Duo",
  band: "Band",
};

export function BasicDetailsStep({
  data,
  onNext,
}: {
  data: OnboardingFormData;
  onNext: (patch: Partial<OnboardingFormData>) => void;
}) {
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<BasicDetailsValues>({
    resolver: zodResolver(basicDetailsSchema),
    defaultValues: {
      full_name: data.full_name,
      phone: data.phone,
      act_name: data.act_name,
      act_type: data.act_type,
      bio: data.bio,
      base_location: data.base_location,
      base_latitude: data.base_latitude,
      base_longitude: data.base_longitude,
    },
  });

  // Register base_location so the resolver validates it even though the
  // LocationPicker renders its own input.
  register("base_location");
  register("base_latitude");
  register("base_longitude");

  const actType = useWatch({ control, name: "act_type" });
  const baseLocation = useWatch({ control, name: "base_location" });

  function onValid(values: BasicDetailsValues) {
    onNext({
      full_name: values.full_name,
      phone: values.phone,
      act_name: values.act_name,
      act_type: values.act_type,
      bio: values.bio ?? "",
      base_location: values.base_location,
      base_latitude: values.base_latitude,
      base_longitude: values.base_longitude,
    });
  }

  return (
    <form onSubmit={handleSubmit(onValid)} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="full_name">Your name</FieldLabel>
          <Input id="full_name" autoComplete="name" {...register("full_name")} />
          {errors.full_name && <FieldError>{errors.full_name.message}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor="phone">Phone</FieldLabel>
          <Input id="phone" type="tel" autoComplete="tel" placeholder="+91 …" {...register("phone")} />
          {errors.phone && <FieldError>{errors.phone.message}</FieldError>}
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor="act_name">Act / stage name</FieldLabel>
        <Input id="act_name" placeholder="e.g. The Pune Strings" {...register("act_name")} />
        {errors.act_name && <FieldError>{errors.act_name.message}</FieldError>}
      </Field>

      <Field>
        <FieldLabel>Act type</FieldLabel>
        <div className="grid grid-cols-3 gap-2">
          {ACT_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setValue("act_type", type, { shouldValidate: true })}
              className={cn(
                "rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                actType === type
                  ? "border-violet-600 bg-violet-50 text-violet-800"
                  : "border-ink-200 text-ink-600 hover:border-ink-400"
              )}
            >
              {ACT_TYPE_LABELS[type]}
            </button>
          ))}
        </div>
        {errors.act_type && <FieldError>{errors.act_type.message}</FieldError>}
      </Field>

      <Field>
        <FieldLabel htmlFor="bio">Bio</FieldLabel>
        <Textarea
          id="bio"
          rows={4}
          placeholder="Tell venues about your sound, influences and what a set with you feels like."
          {...register("bio")}
        />
        {errors.bio && <FieldError>{errors.bio.message}</FieldError>}
      </Field>

      <Field>
        <FieldLabel htmlFor="base_location">Base location</FieldLabel>
        <LocationPicker
          id="base_location"
          value={baseLocation ?? ""}
          onTextChange={(text) =>
            setValue("base_location", text, { shouldValidate: true })
          }
          onPlaceSelect={(place) => {
            setValue("base_latitude", place?.latitude ?? null);
            setValue("base_longitude", place?.longitude ?? null);
          }}
          placeholder="Search your city or area in Pune"
        />
        {errors.base_location && (
          <FieldError>{errors.base_location.message}</FieldError>
        )}
      </Field>

      <div className="flex justify-end pt-1">
        <Button type="submit" size="lg">
          Continue
        </Button>
      </div>
    </form>
  );
}
