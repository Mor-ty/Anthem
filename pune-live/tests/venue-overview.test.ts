import { describe, expect, it } from "vitest";

import { buildVenueOverview, type OverviewEvent, type OverviewInvitation } from "@/features/venue-console/overview-model";

const today = "2026-12-04";
const now = new Date("2026-12-04T13:00:00Z");
const ev = (id: string, date: string, status: OverviewEvent["status"] = "submitted"): OverviewEvent => ({
  id, title: id, status, event_date: date, start_time: "19:00:00", end_time: "22:00:00", locality: "Baner", budget_min: 5000, budget_max: 8000,
});
const inv = (id: string, event: string, status: OverviewInvitation["status"], invited = "2026-12-01T10:00:00Z", responded: string | null = null): OverviewInvitation => ({
  id, event_id: event, event_title: event, artist_name: `Artist ${id}`, status, invited_at: invited, responded_at: responded,
});
const build = (events: OverviewEvent[], invitations: OverviewInvitation[] = []) =>
  buildVenueOverview({ venueName: "V", events, invitations, today, now, hour: 19 });

describe("buildVenueOverview", () => {
  it("assigns each upcoming event exactly one pipeline stage", () => {
    const m = build(
      [ev("draft", "2026-12-20", "draft"), ev("pub", "2026-12-10"), ev("wait", "2026-12-11"), ev("acc", "2026-12-12")],
      [inv("1", "wait", "pending"), inv("2", "acc", "accepted"), inv("3", "acc", "pending")]
    );
    const counts = Object.fromEntries(m.pipeline.map((s) => [s.key, s.count]));
    expect(counts).toEqual({ draft: 1, published: 1, awaiting: 1, accepted: 1 });
  });

  it("ignores past, cancelled and closed events", () => {
    const m = build([ev("past", "2026-12-01"), ev("c", "2026-12-10", "cancelled"), ev("x", "2026-12-10", "closed")]);
    expect(m.events).toHaveLength(0);
    expect(m.pipeline.every((s) => s.count === 0)).toBe(true);
  });

  it("flags events within 7 days that have no accepted artist as urgent", () => {
    const m = build([ev("soon", "2026-12-07"), ev("later", "2026-12-30")]);
    expect(m.events.find((e) => e.id === "soon")?.flag?.tone).toBe("bad");
    expect(m.events.find((e) => e.id === "later")?.flag).toBeUndefined();
    expect(m.attention[0].id).toBe("soon-noinv");
  });

  it("counts withdrawn invitations out of 'invited' and pluralises replies", () => {
    const m = build([ev("e", "2026-12-08")], [inv("1", "e", "withdrawn"), inv("2", "e", "pending"), inv("3", "e", "pending")]);
    expect(m.events[0].invited).toBe(2);
    expect(m.attention[0].reason).toContain("2 replies pending");
  });

  it("never claims bookings: accepted is labelled 'Artist accepted'", () => {
    const m = build([ev("e", "2026-12-08")], [inv("1", "e", "accepted", "2026-12-01T10:00:00Z", "2026-12-02T10:00:00Z")]);
    expect(m.events[0].stage.label).toBe("Artist accepted");
    expect(JSON.stringify(m)).not.toMatch(/booked|confirmed booking/i);
    expect(m.activity[0].text).toBe("accepted your invitation to e");
  });
});
