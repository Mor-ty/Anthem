import { describe, expect, it } from "vitest";

import { orderGenres, PRIORITY_GENRES } from "@/features/onboarding/genre-order";
import { buildOnboardingPayload } from "@/features/onboarding/payload";
import {
  blockedDateSchema,
  musicIdentitySchema,
  onboardingPayloadSchema,
} from "@/features/onboarding/schemas";
import { EMPTY_ONBOARDING_DATA } from "@/features/onboarding/types";

const artistId = "123e4567-e89b-42d3-a456-426614174000";

describe("orderGenres", () => {
  const genres = [
    { id: "1", name: "Jazz" },
    { id: "2", name: "Rock" },
    { id: "3", name: "Acoustic" },
    { id: "4", name: "Bollywood" },
    { id: "5", name: "Pop" },
    { id: "6", name: "Sufi" },
    { id: "7", name: "Indie" },
    { id: "8", name: "Devotional" },
  ];

  it("puts priority genres first in the specified order", () => {
    const ordered = orderGenres(genres);
    expect(ordered.slice(0, PRIORITY_GENRES.length).map((g) => g.name)).toEqual([
      "Acoustic",
      "Bollywood",
      "Indie",
      "Rock",
      "Sufi",
      "Devotional",
    ]);
  });

  it("sorts remaining genres alphabetically", () => {
    const ordered = orderGenres(genres);
    expect(ordered.slice(PRIORITY_GENRES.length).map((g) => g.name)).toEqual([
      "Jazz",
      "Pop",
    ]);
  });
});

describe("musicIdentitySchema", () => {
  const base = {
    genre_names: ["Rock"],
    performance_formats: ["acoustic", "full_band"],
    performance_duration_minutes: 60,
    members: [],
  };

  it("accepts multiple performance formats", () => {
    expect(musicIdentitySchema.safeParse(base).success).toBe(true);
  });

  it("rejects empty format list", () => {
    expect(
      musicIdentitySchema.safeParse({ ...base, performance_formats: [] }).success
    ).toBe(false);
  });

  it("rejects invalid format values", () => {
    expect(
      musicIdentitySchema.safeParse({
        ...base,
        performance_formats: ["opera"],
      }).success
    ).toBe(false);
  });

  it("validates member profile URLs", () => {
    const withBadUrl = {
      ...base,
      members: [
        {
          name: "Asha",
          role: "Vocals",
          instagram_url: "not-a-url",
          youtube_url: "",
          profile_url: "",
        },
      ],
    };
    expect(musicIdentitySchema.safeParse(withBadUrl).success).toBe(false);

    const withGoodUrls = {
      ...base,
      members: [
        {
          name: "Asha",
          role: "Vocals",
          instagram_url: "https://instagram.com/asha",
          youtube_url: "https://youtube.com/@asha",
          profile_url: "",
        },
      ],
    };
    expect(musicIdentitySchema.safeParse(withGoodUrls).success).toBe(true);
  });
});

describe("blockedDateSchema", () => {
  it("accepts a valid single-day block", () => {
    expect(
      blockedDateSchema.safeParse({
        start_date: "2026-12-25",
        end_date: "2026-12-25",
        reason: "Christmas",
      }).success
    ).toBe(true);
  });

  it("accepts a valid range", () => {
    expect(
      blockedDateSchema.safeParse({
        start_date: "2026-12-24",
        end_date: "2026-12-26",
      }).success
    ).toBe(true);
  });

  it("rejects inverted ranges", () => {
    expect(
      blockedDateSchema.safeParse({
        start_date: "2026-12-26",
        end_date: "2026-12-24",
      }).success
    ).toBe(false);
  });

  it("normalizes empty reason to null", () => {
    const result = blockedDateSchema.safeParse({
      start_date: "2026-12-25",
      end_date: "2026-12-25",
      reason: "",
    });
    expect(result.success && result.data.reason).toBeNull();
  });
});

describe("buildOnboardingPayload", () => {
  it("maps new fields into the RPC payload", () => {
    const data = {
      ...EMPTY_ONBOARDING_DATA,
      full_name: "Test Artist",
      phone: "+919876543210",
      act_name: "Test Act",
      base_location: "Baner, Pune",
      base_latitude: 18.559,
      base_longitude: 73.786,
      genre_names: ["Rock"],
      performance_formats: ["acoustic", "full_band"] as const,
      members: [
        {
          name: "Asha",
          role: "Vocals",
          instagram_url: "https://instagram.com/asha",
          youtube_url: "",
          profile_url: "",
        },
      ],
      blocked_dates: [
        { start_date: "2026-12-25", end_date: "2026-12-26", reason: "" },
      ],
    };
    // performance_formats typed as readonly tuple — cast for the builder.
    const payload = buildOnboardingPayload(
      { ...data, performance_formats: [...data.performance_formats] },
      artistId
    );

    expect(payload.artist.performance_formats).toEqual([
      "acoustic",
      "full_band",
    ]);
    expect(payload.artist.performance_format).toBe("acoustic");
    expect(payload.artist.base_latitude).toBe(18.559);
    expect(payload.members[0]?.instagram_url).toBe(
      "https://instagram.com/asha"
    );
    expect(payload.members[0]?.youtube_url).toBeNull();
    expect(payload.blocked_dates[0]?.reason).toBeNull();
  });
});

describe("onboardingPayloadSchema", () => {
  it("accepts a complete payload with new fields", () => {
    const payload = buildOnboardingPayload(
      {
        ...EMPTY_ONBOARDING_DATA,
        full_name: "Test Artist",
        phone: "+919876543210",
        act_name: "Test Act",
        base_location: "Pune",
        genre_names: ["Rock"],
        portfolio: [
          {
            media_type: "video",
            storage_path: null,
            external_url: "https://youtube.com/watch?v=x",
            title: null,
            sort_order: 0,
          },
        ],
      },
      artistId
    );
    expect(onboardingPayloadSchema.safeParse(payload).success).toBe(true);
  });
});
