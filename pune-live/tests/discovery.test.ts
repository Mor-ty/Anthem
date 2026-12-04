import { describe, expect, it } from "vitest";

import {
  distanceKm,
  escapeLike,
  parseArtistFilters,
  parseEventFilters,
  toQueryString,
  withinTravelRadius,
} from "@/features/discovery/filters";
import {
  formatBudget,
  formatEventDate,
  formatTime,
  formatTimeRange,
  puneToday,
} from "@/lib/format";

const UUID = "123e4567-e89b-42d3-a456-426614174000";

describe("parseEventFilters", () => {
  it("defaults to upcoming sort, page 1, no filters", () => {
    expect(parseEventFilters({})).toEqual({
      from: undefined,
      to: undefined,
      location: undefined,
      genre: undefined,
      format: undefined,
      minBudget: undefined,
      type: undefined,
      sort: "upcoming",
      page: 1,
    });
  });

  it("accepts valid values", () => {
    const f = parseEventFilters({
      from: "2026-12-10",
      to: "2026-12-31",
      location: " Baner ",
      genre: "Jazz",
      format: "acoustic",
      budget: "5000",
      type: "live_music",
      sort: "recent",
      page: "3",
    });
    expect(f).toMatchObject({
      from: "2026-12-10",
      to: "2026-12-31",
      location: "Baner",
      genre: "Jazz",
      format: "acoustic",
      minBudget: 5000,
      type: "live_music",
      sort: "recent",
      page: 3,
    });
  });

  it("drops invalid values instead of throwing", () => {
    const f = parseEventFilters({
      from: "tomorrow",
      format: "bagpipes",
      budget: "-10",
      type: "rave",
      sort: "random",
      page: "9999",
    });
    expect(f.from).toBeUndefined();
    expect(f.format).toBeUndefined();
    expect(f.minBudget).toBeUndefined();
    expect(f.type).toBeUndefined();
    expect(f.sort).toBe("upcoming");
    expect(f.page).toBe(1);
  });

  it("swaps an inverted date range", () => {
    const f = parseEventFilters({ from: "2026-12-31", to: "2026-12-01" });
    expect(f.from).toBe("2026-12-01");
    expect(f.to).toBe("2026-12-31");
  });

  it("takes the first value of repeated params", () => {
    expect(parseEventFilters({ genre: ["Rock", "Jazz"] }).genre).toBe("Rock");
  });
});

describe("parseArtistFilters", () => {
  it("only accepts a UUID event id (never arbitrary input)", () => {
    expect(parseArtistFilters({ event: "1; drop table" }).event).toBeUndefined();
    expect(parseArtistFilters({ event: UUID }).event).toBe(UUID);
  });

  it("parses act type, budget and radius toggle", () => {
    const f = parseArtistFilters({ act: "band", budget: "15000", radius: "1" });
    expect(f.actType).toBe("band");
    expect(f.maxBudget).toBe(15000);
    expect(f.withinRadius).toBe(true);
    expect(parseArtistFilters({ act: "orchestra" }).actType).toBeUndefined();
  });
});

describe("escapeLike", () => {
  it("escapes wildcard characters", () => {
    expect(escapeLike("100%_rock\\")).toBe("100\\%\\_rock\\\\");
  });
});

describe("toQueryString", () => {
  it("drops empty values and encodes booleans as 1", () => {
    expect(toQueryString({ a: "x", b: undefined, c: "", d: false, e: true, f: 2 })).toBe(
      "?a=x&e=1&f=2"
    );
    expect(toQueryString({})).toBe("");
  });
});

describe("geography", () => {
  const baner = { lat: 18.559, lng: 73.7868 };
  const kp = { lat: 18.5362, lng: 73.8939 };

  it("computes a sensible Pune distance", () => {
    const d = distanceKm(baner, kp);
    expect(d).toBeGreaterThan(10);
    expect(d).toBeLessThan(13);
  });

  it("reports reachability against travel radius", () => {
    const artist = { base_latitude: baner.lat, base_longitude: baner.lng, travel_radius_km: 5 };
    expect(withinTravelRadius(artist, kp).reachable).toBe(false);
    expect(withinTravelRadius({ ...artist, travel_radius_km: 25 }, kp).reachable).toBe(true);
  });

  it("returns unknown (null), not false, when data is missing", () => {
    expect(
      withinTravelRadius({ base_latitude: null, base_longitude: null, travel_radius_km: 10 }, kp)
        .reachable
    ).toBeNull();
    expect(
      withinTravelRadius(
        { base_latitude: baner.lat, base_longitude: baner.lng, travel_radius_km: null },
        kp
      ).reachable
    ).toBeNull();
    expect(
      withinTravelRadius({ base_latitude: 1, base_longitude: 1, travel_radius_km: 1 }, null)
        .reachable
    ).toBeNull();
  });
});

describe("format helpers", () => {
  it("formats budgets in INR", () => {
    expect(formatBudget(5000, 8000)).toBe("₹5,000 – ₹8,000");
    expect(formatBudget(5000, null)).toBe("From ₹5,000");
    expect(formatBudget(null, 8000)).toBe("Up to ₹8,000");
    expect(formatBudget(null, null)).toBe("Budget on request");
    expect(formatBudget(150000, 150000)).toBe("₹1,50,000");
  });

  it("formats dates without timezone drift", () => {
    expect(formatEventDate("2026-12-20")).toContain("20");
    expect(formatEventDate("2026-12-20")).toContain("Dec");
    expect(formatEventDate("2026-01-01")).toContain("2026");
  });

  it("formats times", () => {
    expect(formatTime("19:00:00")).toBe("7 pm");
    expect(formatTime("00:30")).toBe("12:30 am");
    expect(formatTime("12:05:00")).toBe("12:05 pm");
    expect(formatTimeRange("19:00", "22:30")).toBe("7 pm – 10:30 pm");
  });

  it("computes today in Asia/Kolkata, not UTC", () => {
    // 20:00 UTC on 4 Dec is 01:30 on 5 Dec in Pune.
    expect(puneToday(new Date("2026-12-04T20:00:00Z"))).toBe("2026-12-05");
    expect(puneToday(new Date("2026-12-04T10:00:00Z"))).toBe("2026-12-04");
  });
});
