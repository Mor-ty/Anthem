import { describe, expect, it } from "vitest";

import { adminReviewSchema } from "@/features/admin/schemas";

const artistId = "123e4567-e89b-42d3-a456-426614174000";

describe("adminReviewSchema", () => {
  it("accepts approve without a reason", () => {
    expect(
      adminReviewSchema.safeParse({
        artist_id: artistId,
        action: "approve",
      }).success
    ).toBe(true);
  });

  it("requires a reason for reject", () => {
    expect(
      adminReviewSchema.safeParse({
        artist_id: artistId,
        action: "reject",
      }).success
    ).toBe(false);
    expect(
      adminReviewSchema.safeParse({
        artist_id: artistId,
        action: "reject",
        reason: "Portfolio links are broken",
      }).success
    ).toBe(true);
  });

  it("requires a reason for suspend", () => {
    expect(
      adminReviewSchema.safeParse({
        artist_id: artistId,
        action: "suspend",
      }).success
    ).toBe(false);
    expect(
      adminReviewSchema.safeParse({
        artist_id: artistId,
        action: "suspend",
        reason: "Policy violation",
      }).success
    ).toBe(true);
  });

  it("rejects invalid actions and artist ids", () => {
    expect(
      adminReviewSchema.safeParse({
        artist_id: artistId,
        action: "delete",
      }).success
    ).toBe(false);
    expect(
      adminReviewSchema.safeParse({
        artist_id: "not-a-uuid",
        action: "approve",
      }).success
    ).toBe(false);
  });
});
