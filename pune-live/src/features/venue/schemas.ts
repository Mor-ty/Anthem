import { z } from "zod";

import { EVENT_TYPES, VENUE_TYPES } from "@/features/venue/constants";
import { PERFORMANCE_FORMATS } from "@/features/onboarding/schemas";

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https?:\/\//.test(v), {
    message: "Must be a valid http(s) URL",
  });

const currentYear = new Date().getFullYear();

export const venuePerformanceSchema = z.object({
  title: z.string().trim().min(2, "Required").max(140),
  event_name: z.string().trim().max(140),
  year: z
    .number()
    .int()
    .min(1900)
    .max(currentYear + 1)
    .nullable(),
  description: z.string().trim().max(500),
  external_url: optionalUrl,
});

export const venueProfileSchema = z
  .object({
    business_name: z.string().trim().min(2, "Required").max(120),
    venue_type: z.enum(VENUE_TYPES),
    contact_name: z.string().trim().min(2, "Required").max(80),
    contact_phone: z
      .string()
      .trim()
      .min(8, "Enter a valid phone number")
      .max(15),
    contact_email: z
      .string()
      .trim()
      .max(120)
      .refine((v) => v === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), {
        message: "Enter a valid email",
      }),
    address: z.string().trim().min(5, "Required").max(300),
    locality: z.string().trim().min(2, "Required").max(80),
    latitude: z.number().min(-90).max(90).nullable(),
    longitude: z.number().min(-180).max(180).nullable(),
    website_url: optionalUrl,
    description: z.string().trim().max(1000),
    specialties: z.array(z.string().trim().min(1).max(60)).max(12).default([]),
    established_year: z
      .number()
      .int()
      .min(1900)
      .max(currentYear + 1)
      .nullable()
      .default(null),
    why_famous: z.string().trim().max(1000).default(""),
    music_culture: z.string().trim().max(1000).default(""),
    budget_min: z.number().min(0).nullable().default(null),
    budget_max: z.number().min(0).nullable().default(null),
    performances: z
      .array(venuePerformanceSchema)
      .max(12, "Up to 12 performances")
      .default([]),
  })
  .superRefine((data, ctx) => {
    if (
      data.budget_min !== null &&
      data.budget_max !== null &&
      data.budget_min > data.budget_max
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["budget_max"],
        message: "Maximum budget must be ≥ minimum budget",
      });
    }
  });

export type VenueProfileValues = z.input<typeof venueProfileSchema>;

const timeString = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM (24h)");

export const eventRequestSchema = z
  .object({
    title: z.string().trim().min(3, "Give your event a title").max(140),
    event_type: z.enum(EVENT_TYPES),
    event_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")
      .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date"),
    start_time: timeString,
    end_time: timeString,
    address: z.string().trim().min(5, "Required").max(300),
    locality: z.string().trim().min(2, "Required").max(80),
    latitude: z.number().min(-90).max(90).nullable(),
    longitude: z.number().min(-180).max(180).nullable(),
    preferred_genres: z.array(z.string()).min(1, "Pick at least one genre"),
    preferred_formats: z.array(z.enum(PERFORMANCE_FORMATS)).min(1, "Pick at least one format"),
    budget_min: z.number().min(0).nullable(),
    budget_max: z.number().min(0).nullable(),
    performance_duration_minutes: z
      .number()
      .int()
      .min(15)
      .max(480)
      .nullable(),
    sound_setup: z.string().trim().max(500),
    additional_requirements: z.string().trim().max(2000),
  })
  .superRefine((data, ctx) => {
    if (data.end_time <= data.start_time) {
      ctx.addIssue({
        code: "custom",
        path: ["end_time"],
        message: "End time must be after start time",
      });
    }
    if (
      data.budget_min !== null &&
      data.budget_max !== null &&
      data.budget_min > data.budget_max
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["budget_max"],
        message: "Maximum budget must be ≥ minimum budget",
      });
    }
  });

export type EventRequestValues = z.input<typeof eventRequestSchema>;
