// SAMPLE DATA — used only by /design preview routes. Never imported by product pages.
import type { OverviewEvent, OverviewInvitation } from "@/features/venue-console/overview-model";

export function addDays(iso: string, n: number) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
const ago = (now: Date, hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();

export function sampleVenue(today: string, now: Date) {
  const ev = (id: string, title: string, days: number, start: string, end: string, status: OverviewEvent["status"], min: number | null, max: number | null): OverviewEvent => ({
    id, title, status, event_date: addDays(today, days), start_time: `${start}:00`, end_time: `${end}:00`, locality: "Koregaon Park", budget_min: min, budget_max: max,
  });
  const events: OverviewEvent[] = [
    ev("e1", "Friday Unplugged", 1, "19:30", "22:00", "submitted", 8000, 12000),
    ev("e2", "Sunday Jazz Brunch", 3, "12:00", "15:00", "submitted", 10000, 15000),
    ev("e3", "Bollywood Retro Night", 5, "20:00", "23:30", "submitted", 18000, 25000),
    ev("e4", "Indie Showcase Vol. 4", 9, "19:00", "22:30", "matching", 12000, 20000),
    ev("e5", "Corporate Mixer — Tech Park", 12, "18:30", "21:00", "submitted", 25000, 35000),
    ev("e6", "New Year's Eve Live", 27, "21:00", "01:00", "draft", 60000, 90000),
    ev("e7", "Acoustic Sundowner", 16, "17:30", "19:30", "submitted", 6000, 9000),
  ];
  const inv = (id: string, ev: string, title: string, artist: string, status: OverviewInvitation["status"], sentH: number, repH?: number): OverviewInvitation => ({
    id, event_id: ev, event_title: title, artist_name: artist, status, invited_at: ago(now, sentH), responded_at: repH !== undefined ? ago(now, repH) : null,
  });
  const invitations: OverviewInvitation[] = [
    inv("i1", "e1", "Friday Unplugged", "Ankita Rao", "accepted", 70, 5),
    inv("i2", "e1", "Friday Unplugged", "The Deccan Strings", "declined", 70, 30),
    inv("i3", "e2", "Sunday Jazz Brunch", "Blue Monsoon Trio", "pending", 96),
    inv("i4", "e2", "Sunday Jazz Brunch", "Kabir Mehta Quartet", "pending", 20),
    inv("i5", "e3", "Bollywood Retro Night", "Retro Raag", "accepted", 120, 26),
    inv("i6", "e4", "Indie Showcase Vol. 4", "Paper Lanterns", "pending", 8),
    inv("i7", "e4", "Indie Showcase Vol. 4", "Saffron Static", "declined", 50, 2),
  ];
  return { venueName: "Agent Jack's", events, invitations };
}
