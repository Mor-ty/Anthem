import { describe, expect, it } from "vitest";

import {
  availabilitySchema,
  basicDetailsSchema,
  musicIdentitySchema,
  onboardingPayloadSchema,
  portfolioSchema,
  pricingSchema,
} from "@/features/onboarding/schemas";
import { buildOnboardingPayload } from "@/features/onboarding/payload";
import {
  EMPTY_ONBOARDING_DATA,
  type OnboardingFormData,
} from "@/features/onboarding/types";

const validBasic = {
  full_name: "Aarav Sharma",
  phone: "+919876543210",
  act_name: "The Pune Strings",
  act_type: "band" as const,
  bio: "Acoustic folk collective",
  base_location: "Baner, Pune",
  base_latitude: null,
  base_longitude: null,
};

const validMusic = {
  genre_names: ["Indie", "Acoustic"],
  performance_formats: ["acoustic"] as ("acoustic" | "electric" | "unplugged" | "semi_acoustic" | "full_band" | "solo" | "duo" | "trio" | "fusion" | "dj")[],
  performance_duration_minutes: 90,
  members: [
    {
      name: "Aarav",
      role: "Vocals",
      instagram_url: "",
      youtube_url: "",
      profile_url: "",
    },
  ],
};

const validPricing = {
  minimum_fee: 15000,
  maximum_fee: 40000,
  travel_radius_km: 50,
  equipment_provided: ["PA system"],
  equipment_required: [],
};

describe("basicDetailsSchema", () => {
  it("accepts valid input", () => {
    expect(basicDetailsSchema.safeParse(validBasic).success).toBe(true);
  });

  it("rejects short names and bad phones", () => {
    expect(
      basicDetailsSchema.safeParse({ ...validBasic, full_name: "A" }).success
    ).toBe(false);
    expect(
      basicDetailsSchema.safeParse({ ...validBasic, phone: "123" }).success
    ).toBe(false);
    expect(
      basicDetailsSchema.safeParse({ ...validBasic, phone: "abcdefghij" })
        .success
    ).toBe(false);
  });

  it("rejects missing act name and location", () => {
    expect(
      basicDetailsSchema.safeParse({ ...validBasic, act_name: "" }).success
    ).toBe(false);
    expect(
      basicDetailsSchema.safeParse({ ...validBasic, base_location: "" })
        .success
    ).toBe(false);
  });
});

describe("musicIdentitySchema", () => {
  it("requires at least one genre", () => {
    expect(
      musicIdentitySchema.safeParse({ ...validMusic, genre_names: [] })
        .success
    ).toBe(false);
  });

  it("rejects out-of-range set lengths", () => {
    expect(
      musicIdentitySchema.safeParse({
        ...validMusic,
        performance_duration_minutes: 5,
      }).success
    ).toBe(false);
    expect(
      musicIdentitySchema.safeParse({
        ...validMusic,
        performance_duration_minutes: 600,
      }).success
    ).toBe(false);
  });
});

describe("pricingSchema", () => {
  it("accepts null maximum fee", () => {
    expect(
      pricingSchema.safeParse({ ...validPricing, maximum_fee: null }).success
    ).toBe(true);
  });

  it("rejects max fee below min fee", () => {
    expect(
      pricingSchema.safeParse({ ...validPricing, maximum_fee: 100 }).success
    ).toBe(false);
  });

  it("rejects negative fees", () => {
    expect(
      pricingSchema.safeParse({ ...validPricing, minimum_fee: -1 }).success
    ).toBe(false);
  });
});

describe("portfolioSchema", () => {
  it("requires at least one item", () => {
    expect(portfolioSchema.safeParse({ portfolio: [] }).success).toBe(false);
  });

  it("requires storage_path for images and url for links", () => {
    expect(
      portfolioSchema.safeParse({
        portfolio: [
          {
            media_type: "image",
            storage_path: null,
            external_url: null,
            title: null,
            sort_order: 0,
          },
        ],
      }).success
    ).toBe(false);

    expect(
      portfolioSchema.safeParse({
        portfolio: [
          {
            media_type: "video",
            storage_path: null,
            external_url: "https://youtube.com/watch?v=x",
            title: null,
            sort_order: 0,
          },
        ],
      }).success
    ).toBe(true);
  });
});

describe("availabilitySchema", () => {
  it("rejects end time before start time", () => {
    expect(
      availabilitySchema.safeParse({
        availability: [
          {
            available_date: "2026-12-31",
            start_time: "22:00",
            end_time: "18:00",
            status: "available",
            timezone: "Asia/Kolkata",
            note: null,
          },
        ],
      }).success
    ).toBe(false);
  });

  it("accepts a valid slot", () => {
    expect(
      availabilitySchema.safeParse({
        availability: [
          {
            available_date: "2026-12-31",
            start_time: "18:00",
            end_time: "22:00",
            status: "tentative",
            timezone: "Asia/Kolkata",
            note: null,
          },
        ],
      }).success
    ).toBe(true);
  });
});

function validFormData(): OnboardingFormData {
  return {
    ...EMPTY_ONBOARDING_DATA,
    ...validBasic,
    ...validMusic,
    ...validPricing,
    portfolio: [
      {
        media_type: "image",
        storage_path: "uid/artist/abc-photo.jpg",
        external_url: null,
        title: "Stage photo",
        sort_order: 0,
      },
    ],
    availability: [
      {
        available_date: "2026-12-31",
        start_time: "18:00",
        end_time: "22:00",
        status: "available",
        timezone: "Asia/Kolkata",
        note: null,
      },
    ],
  };
}

describe("buildOnboardingPayload", () => {
  const artistId = "123e4567-e89b-42d3-a456-426614174000";

  it("produces a payload that passes the server schema", () => {
    const payload = buildOnboardingPayload(validFormData(), artistId);
    const result = onboardingPayloadSchema.safeParse(payload);
    expect(result.success).toBe(true);
  });

  it("maps empty member roles and bio to null", () => {
    const data = validFormData();
    data.bio = "";
    data.members = [
      {
        name: "Aarav",
        role: "",
        instagram_url: "",
        youtube_url: "",
        profile_url: "",
      },
    ];
    const payload = buildOnboardingPayload(data, artistId);
    expect(payload.artist.bio).toBeNull();
    expect(payload.members[0].role).toBeNull();
    expect(payload.members[0].sort_order).toBe(0);
  });
});
