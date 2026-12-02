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
  "semi_acoustic",
  "full_band",
  "solo",
  "duo",
  "trio",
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
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https?:\/\/.+/.test(v), {
    message: "Enter a valid http(s) URL",
  })
  .optional()
  .or(z.literal(""));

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
  base_latitude: z.number().min(-90).max(90).nullable(),
  base_longitude: z.number().min(-180).max(180).nullable(),
});

const memberSchema = z.object({
  name: z.string().min(1, "Member name is required").max(80),
  role: z.string().max(60).optional().or(z.literal("")),
  instagram_url: optionalUrl,
  youtube_url: optionalUrl,
  profile_url: optionalUrl,
});

export const musicIdentitySchema = z.object({
  genre_names: z.array(z.string()).min(1, "Select at least one genre"),
  performance_formats: z
    .array(z.enum(PERFORMANCE_FORMATS))
    .min(1, "Select at least one performance format"),
  performance_duration_minutes: z
    .number()
    .int()
    .min(15, "Minimum set length is 15 minutes")
    .max(480, "Maximum set length is 8 hours"),
  members: z.array(memberSchema).max(20, "Too many members"),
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
    available_date: z.string().regex(dateRegex, "Pick a valid date"),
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

// Availability is now optional — artists are "generally open to booking
// enquiries unless a date is blocked". Time-specific slots are a bonus.
export const availabilitySchema = z.object({
  availability: z.array(availabilityItemSchema),
});

export const blockedDateSchema = z
  .object({
    start_date: z.string().regex(dateRegex, "Pick a valid start date"),
    end_date: z.string().regex(dateRegex, "Pick a valid end date"),
    reason: z
      .string()
      .max(200)
      .optional()
      .or(z.literal(""))
      .transform((v) => (v ? v : null)),
  })
  .refine((d) => d.end_date >= d.start_date, {
    message: "End date must be on or after start date",
    path: ["end_date"],
  });

export const blockedDatesSchema = z.object({
  blocked_dates: z.array(blockedDateSchema).max(365, "Too many blocked ranges"),
});

// ---------------------------------------------------------------------------
// Full submission payload (validated again server-side)
// ---------------------------------------------------------------------------

const payloadUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https?:\/\/.+/.test(v), {
    message: "Enter a valid http(s) URL",
  })
  .nullable();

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
    base_latitude: z.number().min(-90).max(90).nullable(),
    base_longitude: z.number().min(-180).max(180).nullable(),
    travel_radius_km: z.number().int().min(0).max(2000),
    minimum_fee: z.number().min(0),
    maximum_fee: z.number().min(0).nullable(),
    performance_duration_minutes: z.number().int().min(15).max(480),
    performance_format: z.enum(PERFORMANCE_FORMATS).nullable(),
    performance_formats: z.array(z.enum(PERFORMANCE_FORMATS)).min(1),
    equipment_provided: z.array(z.string()),
    equipment_required: z.array(z.string()),
  }),
  genre_names: z.array(z.string()).min(1),
  members: z.array(
    z.object({
      name: z.string().min(1).max(80),
      role: z.string().max(60).nullable(),
      instagram_url: payloadUrl,
      youtube_url: payloadUrl,
      profile_url: payloadUrl,
      sort_order: z.number().int(),
    })
  ),
  portfolio: z.array(portfolioItemSchema),
  availability: z.array(availabilityItemSchema),
  blocked_dates: z.array(blockedDateSchema),
}) satisfies z.ZodType<OnboardingPayload>;

export type BasicDetailsValues = z.infer<typeof basicDetailsSchema>;
export type MusicIdentityValues = z.infer<typeof musicIdentitySchema>;
export type PricingValues = z.infer<typeof pricingSchema>;
export type PortfolioValues = z.infer<typeof portfolioSchema>;
export type AvailabilityValues = z.infer<typeof availabilitySchema>;
export type OnboardingPayloadInput = z.input<typeof onboardingPayloadSchema>;

export type { ActType, AvailabilityStatus, MediaType, PerformanceFormat };
