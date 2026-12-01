"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldHint, FieldLabel } from "@/components/ui/field";
import { ChipInput } from "@/features/onboarding/chip-input";
import {
  pricingSchema,
  type PricingValues,
} from "@/features/onboarding/schemas";
import type { OnboardingFormData } from "@/features/onboarding/types";

const EQUIPMENT_SUGGESTIONS = [
  "PA system",
  "Microphones",
  "Drum kit",
  "Keyboard",
  "Guitar amps",
  "Lighting",
  "DJ setup",
];

export function PricingStep({
  data,
  onNext,
  onBack,
}: {
  data: OnboardingFormData;
  onNext: (patch: Partial<OnboardingFormData>) => void;
  onBack: () => void;
}) {
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<PricingValues>({
    resolver: zodResolver(pricingSchema),
    defaultValues: {
      minimum_fee: data.minimum_fee,
      maximum_fee: data.maximum_fee,
      travel_radius_km: data.travel_radius_km,
      equipment_provided: data.equipment_provided,
      equipment_required: data.equipment_required,
    },
  });

  const provided = useWatch({ control, name: "equipment_provided" });
  const required = useWatch({ control, name: "equipment_required" });

  function onValid(values: PricingValues) {
    onNext({
      minimum_fee: values.minimum_fee,
      maximum_fee: values.maximum_fee,
      travel_radius_km: values.travel_radius_km,
      equipment_provided: values.equipment_provided,
      equipment_required: values.equipment_required,
    });
  }

  return (
    <form onSubmit={handleSubmit(onValid)} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field>
          <FieldLabel htmlFor="minimum_fee">Min fee (₹)</FieldLabel>
          <Input
            id="minimum_fee"
            type="number"
            min={0}
            placeholder="5000"
            {...register("minimum_fee", { valueAsNumber: true })}
          />
          {errors.minimum_fee && <FieldError>{errors.minimum_fee.message}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor="maximum_fee">Max fee (₹)</FieldLabel>
          <Input
            id="maximum_fee"
            type="number"
            min={0}
            placeholder="Optional"
            {...register("maximum_fee", {
              valueAsNumber: true,
              setValueAs: (v) => (v === "" || v === null || Number.isNaN(v) ? null : Number(v)),
            })}
          />
          {errors.maximum_fee && <FieldError>{errors.maximum_fee.message}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor="travel_radius_km">Travel radius (km)</FieldLabel>
          <Input
            id="travel_radius_km"
            type="number"
            min={0}
            max={2000}
            {...register("travel_radius_km", { valueAsNumber: true })}
          />
          {errors.travel_radius_km && (
            <FieldError>{errors.travel_radius_km.message}</FieldError>
          )}
        </Field>
      </div>
      <FieldHint>All fees in Indian Rupees. Leave max fee empty if flexible.</FieldHint>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="equipment_provided">Equipment you provide</FieldLabel>
          <ChipInput
            id="equipment_provided"
            values={provided}
            onChange={(v) => setValue("equipment_provided", v, { shouldValidate: true })}
            placeholder="e.g. PA system"
            suggestions={EQUIPMENT_SUGGESTIONS}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="equipment_required">Equipment you need</FieldLabel>
          <ChipInput
            id="equipment_required"
            values={required}
            onChange={(v) => setValue("equipment_required", v, { shouldValidate: true })}
            placeholder="e.g. Drum kit"
            suggestions={EQUIPMENT_SUGGESTIONS}
          />
        </Field>
      </div>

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
