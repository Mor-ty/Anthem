import { describe, expect, it } from "vitest";

import {
  eventRequestSchema,
  venueProfileSchema,
} from "@/features/venue/schemas";

const validVenue = {
  business_name: "The Fern Café",
  venue_type: "cafe" as const,
  contact_name: "Priya Nair",
  contact_phone: "+919876543210",
  contact_email: "",
  address: "Baner Road, Pune",
  locality: "Baner",
  latitude: 18.559,
  longitude: 73.786,
  website_url: "",
  description: "",
};

const validEvent = {
  title: "Friday Unplugged",
  event_type: "live_music" as const,
  event_date: "2026-12-20",
  start_time: "19:00",
  end_time: "22:00",
  address: "Baner Road, Pune",
  locality: "Baner",
  latitude: null,
  longitude: null,
  preferred_genres: ["Indie", "Acoustic"],
  preferred_formats: ["acoustic" as const],
  budget_min: 5000,
  budget_max: 15000,
  performance_duration_minutes: 60,
  sound_setup: "",
  additional_requirements: "",
};

describe("venueProfileSchema", () => {
  it("accepts a valid venue profile", () => {
    expect(venueProfileSchema.safeParse(validVenue).success).toBe(true);
  });

  it("rejects a missing business name", () => {
    expect(
      venueProfileSchema.safeParse({ ...validVenue, business_name: "" }).success
    ).toBe(false);
  });

  it("accepts a fully populated profile", () => {
    const result = venueProfileSchema.safeParse({
      ...validVenue,
      specialties: ["Live music", "Open mic"],
      established_year: 2015,
      why_famous: "Pune's indie night hub",
      music_culture: "Acoustic Saturdays and open mics",
      budget_min: 15000,
      budget_max: 50000,
      performances: [
        {
          title: "Indie Night ft. Local Train",
          event_name: "Friday Unplugged",
          year: 2024,
          description: "500+ crowd",
          external_url: "https://example.com/gig",
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects budget_max below budget_min", () => {
    const result = venueProfileSchema.safeParse({
      ...validVenue,
      budget_min: 50000,
      budget_max: 10000,
    });
    expect(result.success).toBe(false);
  });

  it("rejects a performance without a title", () => {
    const result = venueProfileSchema.safeParse({
      ...validVenue,
      performances: [{ title: "", event_name: "", year: null, description: "", external_url: "" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid venue type", () => {
    expect(
      venueProfileSchema.safeParse({ ...validVenue, venue_type: "club" }).success
    ).toBe(false);
  });

  it("rejects a short phone number", () => {
    expect(
      venueProfileSchema.safeParse({ ...validVenue, contact_phone: "123" })
        .success
    ).toBe(false);
  });

  it("rejects a malformed email", () => {
    expect(
      venueProfileSchema.safeParse({ ...validVenue, contact_email: "nope" })
        .success
    ).toBe(false);
  });

  it("rejects out-of-range coordinates", () => {
    expect(
      venueProfileSchema.safeParse({ ...validVenue, latitude: 120 }).success
    ).toBe(false);
  });
});

describe("eventRequestSchema", () => {
  it("accepts a valid event request", () => {
    expect(eventRequestSchema.safeParse(validEvent).success).toBe(true);
  });

  it("requires at least one genre", () => {
    expect(
      eventRequestSchema.safeParse({ ...validEvent, preferred_genres: [] })
        .success
    ).toBe(false);
  });

  it("requires at least one format", () => {
    expect(
      eventRequestSchema.safeParse({ ...validEvent, preferred_formats: [] })
        .success
    ).toBe(false);
  });

  it("rejects end time before start time", () => {
    expect(
      eventRequestSchema.safeParse({
        ...validEvent,
        start_time: "22:00",
        end_time: "19:00",
      }).success
    ).toBe(false);
  });

  it("rejects budget_min greater than budget_max", () => {
    expect(
      eventRequestSchema.safeParse({
        ...validEvent,
        budget_min: 20000,
        budget_max: 10000,
      }).success
    ).toBe(false);
  });

  it("rejects invalid time format", () => {
    expect(
      eventRequestSchema.safeParse({ ...validEvent, start_time: "9pm" })
        .success
    ).toBe(false);
  });

  it("rejects duration outside 15–480 minutes", () => {
    expect(
      eventRequestSchema.safeParse({
        ...validEvent,
        performance_duration_minutes: 5,
      }).success
    ).toBe(false);
  });
});
