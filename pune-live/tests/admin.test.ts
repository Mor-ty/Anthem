import { describe, expect, it } from "vitest";

import { reviewArtistSchema } from "@/features/admin/schemas";

const artistId = "123e4567-e89b-42d3-a456-426614174000";

describe("reviewArtistSchema", () => {
  it("accepts approve without a reason", () => {
    expect(
      reviewArtistSchema.safeParse({ artistId, action: "approve" }).success
    ).toBe(true);
  });

  it("accepts reject and suspend with optional reason", () => {
    expect(
      reviewArtistSchema.safeParse({ artistId, action: "reject", reason: "Incomplete bio" }).success
    ).toBe(true);
    expect(
      reviewArtistSchema.safeParse({ artistId, action: "suspend" }).success
    ).toBe(true);
  });

  it("rejects invalid actions and ids", () => {
    expect(
      reviewArtistSchema.safeParse({ artistId, action: "delete" }).success
    ).toBe(false);
    expect(
      reviewArtistSchema.safeParse({ artistId: "not-a-uuid", action: "approve" }).success
    ).toBe(false);
  });

  it("caps reason length", () => {
    expect(
      reviewArtistSchema.safeParse({
        artistId,
        action: "reject",
        reason: "x".repeat(501),
      }).success
    ).toBe(false);
  });
});
