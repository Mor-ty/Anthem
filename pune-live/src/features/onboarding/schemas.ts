import { z } from "zod";

import type {
  ActType,
  AvailabilityStatus,
  MediaType,
  OnboardingPayload,
  PerformanceFormat,
} from "@/types/database";

export const ACT_TYPES = ["solo", "duo", "band"] as const;
export const PERFORMANCE_FORMATS = [
  "acoustic",
  "electric",
  "unplugged",
  "fusion",
  "dj",
] as const;
export const AVAILABILITY_STATUSES = [
  "available",
  "unavailable",
  "tentative",
] as const;
export const MEDIA_TYPES = ["image", "audio", "video"] as const;

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

// ---------------------------------------------------------------------------
// Per-step schemas (client-side progressive validation)
// ---------------------------------------------------------------------------

export const basicDetailsSchema = z.object({
  full_name: z.string().min(2, "Enter your name").max(80),
  phone: z
    .string()
    .min(8, "Enter a valid phone number")
    .max(15)
    .regex(/^[+\d][\d\s-]{7,14}$/, "Enter a valid phone number"),
  act_name: z.string().min(2, "Enter your act name").max(80),
  act_type: z.enum(ACT_TYPES),
  bio: z.string().max(1000).optional().or(z.literal("")),
  base_location: z.string().min(2, "Enter your base city/area").max(120),
});

export const musicIdentitySchema = z
  .object({
    genre_names: z.array(z.string()).min(1, "Select at least one genre"),
    performance_format: z.enum(PERFORMANCE_FORMATS),
    performance_duration_minutes: z
      .number()
      .int()
      .min(15, "Minimum set length is 15 minutes")
      .max(480, "Maximum set length is 8 hours"),
    members: z.array(
      z.object({
        name: z.string().min(1, "Member name is required").max(80),
        role: z.string().max(60).optional().or(z.literal("")),
      })
    ),
  })
  .superRefine((data, ctx) => {
    // Duo/band acts should list at least one other member.
    if (data.members.length > 0) return;
    // act_type is checked by the wizard; schema-level we only cap the count.
    if (data.members.length > 20) {
      ctx.addIssue({ code: "custom", message: "Too many members", path: ["members"] });
    }
  });

export const pricingSchema = z
  .object({
    minimum_fee: z
      .number()
      .min(0, "Fee cannot be negative")
      .max(10_000_000, "Fee is too large"),
    maximum_fee: z
      .number()
      .min(0, "Fee cannot be negative")
      .max(10_000_000, "Fee is too large")
      .nullable(),
    travel_radius_km: z.number().int().min(0).max(2000),
    equipment_provided: z.array(z.string()),
    equipment_required: z.array(z.string()),
  })
  .refine(
    (data) =>
      data.maximum_fee === null || data.maximum_fee >= data.minimum_fee,
    {
      message: "Maximum fee must be greater than or equal to minimum fee",
      path: ["maximum_fee"],
    }
  );

export const portfolioItemSchema = z
  .object({
    media_type: z.enum(MEDIA_TYPES),
    storage_path: z.string().nullable(),
    external_url: z.string().url("Enter a valid URL").nullable(),
    title: z.string().max(120).nullable(),
    sort_order: z.number().int(),
  })
  .refine(
    (item) =>
      (item.media_type === "image" && item.storage_path !== null) ||
      (item.media_type !== "image" && item.external_url !== null),
    { message: "Image items need an upload; audio/video need a link" }
  );

export const portfolioSchema = z.object({
  portfolio: z.array(portfolioItemSchema).min(1, "Add at least one portfolio item"),
});

export const availabilityItemSchema = z
  .object({
    available_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date"),
    start_time: z.string().regex(timeRegex, "Use HH:MM format"),
    end_time: z.string().regex(timeRegex, "Use HH:MM format"),
    status: z.enum(AVAILABILITY_STATUSES),
    timezone: z.string().default("Asia/Kolkata"),
    note: z.string().max(200).nullable(),
  })
  .refine((item) => item.end_time > item.start_time, {
    message: "End time must be after start time",
    path: ["end_time"],
  });

export const availabilitySchema = z.object({
  availability: z
    .array(availabilityItemSchema)
    .min(1, "Add at least one availability slot"),
});

// ---------------------------------------------------------------------------
// Full submission payload (validated again server-side)
// ---------------------------------------------------------------------------

export const onboardingPayloadSchema = z.object({
  artist_id: z.uuid(),
  profile: z.object({
    full_name: z.string().min(2).max(80),
    phone: z.string().min(8).max(15),
  }),
  artist: z.object({
    act_name: z.string().min(2).max(80),
    act_type: z.enum(ACT_TYPES),
    bio: z.string().max(1000).nullable(),
    base_location: z.string().min(2).max(120),
    travel_radius_km: z.number().int().min(0).max(2000),
    minimum_fee: z.number().min(0),
    maximum_fee: z.number().min(0).nullable(),
    performance_duration_minutes: z.number().int().min(15).max(480),
    performance_format: z.enum(PERFORMANCE_FORMATS),
    equipment_provided: z.array(z.string()),
    equipment_required: z.array(z.string()),
  }),
  genre_names: z.array(z.string()).min(1),
  members: z.array(
    z.object({
      name: z.string().min(1).max(80),
      role: z.string().max(60).nullable(),
      sort_order: z.number().int(),
    })
  ),
  portfolio: z.array(portfolioItemSchema),
  availability: z.array(availabilityItemSchema),
}) satisfies z.ZodType<OnboardingPayload>;

export type BasicDetailsValues = z.infer<typeof basicDetailsSchema>;
export type MusicIdentityValues = z.infer<typeof musicIdentitySchema>;
export type PricingValues = z.infer<typeof pricingSchema>;
export type PortfolioValues = z.infer<typeof portfolioSchema>;
export type AvailabilityValues = z.infer<typeof availabilitySchema>;
export type OnboardingPayloadInput = z.input<typeof onboardingPayloadSchema>;

export type { ActType, AvailabilityStatus, MediaType, PerformanceFormat };
