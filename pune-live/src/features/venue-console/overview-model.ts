import type { ActivityItem } from "@/components/workspace/activity-feed";
import type { AgendaItem } from "@/components/workspace/agenda";
import type { Metric } from "@/components/workspace/metric-strip";
import type { PipelineStage } from "@/components/workspace/pipeline";
import type { Tone } from "@/components/workspace/stage-badge";
import { formatBudget, formatRelative } from "@/lib/format";
import type { EventRequestStatus, InvitationStatus } from "@/types/database";

/** Minimal event + invitation shapes the overview needs (real rows satisfy them). */
export interface OverviewEvent {
  id: string;
  title: string;
  status: EventRequestStatus;
  event_date: string;
  start_time: string;
  end_time: string;
  locality: string;
  budget_min: number | null;
  budget_max: number | null;
}
export interface OverviewInvitation {
  id: string;
  status: InvitationStatus;
  invited_at: string;
  responded_at: string | null;
  artist_name: string;
  event_id: string;
  event_title: string;
}

export interface EventRow {
  id: string;
  title: string;
  date: string;
  time: string;
  locality: string;
  stage: { label: string; tone: Tone };
  invited: number;
  pending: number;
  accepted: number;
  acceptedNames: string[];
  budget: string;
  flag?: { label: string; tone: Tone };
}

export interface AttentionItem {
  id: string;
  title: string;
  reason: string;
  tone: Tone;
  href: string;
  cta: string;
}

export interface VenueOverviewModel {
  venueName: string;
  today: string;
  greeting: string;
  summary: string;
  metrics: Metric[];
  pipeline: PipelineStage[];
  schedule: AgendaItem[];
  attention: AttentionItem[];
  events: EventRow[];
  activity: ActivityItem[];
  calendarMonth: string;
  calendarMarks: Record<string, Tone[]>;
}

const EVENT_URL = (id: string) => `/venue/dashboard/events/${id}`;

function daysBetween(a: string, b: string) {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}
const hm = (t: string) => t.slice(0, 5);
const plural = (n: number, w: string, many = `${w}s`) => `${n} ${n === 1 ? w : many}`;

function shortDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/**
 * Derive everything the Venue Console overview shows from the venue's own
 * events and invitations. Pure — the same function powers the live page and
 * the design preview, so the preview can't show anything the product can't.
 *
 * Note: "Artist accepted" is not a booking. The schema has no booking or
 * payment entity yet, so the overview never claims confirmed bookings or spend.
 */
export function buildVenueOverview(input: {
  venueName: string;
  events: OverviewEvent[];
  invitations: OverviewInvitation[];
  today: string;
  now: Date;
  hour: number;
}): VenueOverviewModel {
  const { events, invitations, today, now } = input;

  const byEvent = new Map<string, OverviewInvitation[]>();
  for (const i of invitations) byEvent.set(i.event_id, [...(byEvent.get(i.event_id) ?? []), i]);

  const upcoming = events
    .filter((e) => e.event_date >= today && e.status !== "cancelled" && e.status !== "closed")
    .sort((a, b) => (a.event_date + a.start_time).localeCompare(b.event_date + b.start_time));

  const rows: EventRow[] = upcoming.map((e) => {
    const inv = byEvent.get(e.id) ?? [];
    const pending = inv.filter((i) => i.status === "pending");
    const accepted = inv.filter((i) => i.status === "accepted");
    const inDays = daysBetween(today, e.event_date);
    let stage: EventRow["stage"];
    if (e.status === "draft") stage = { label: "Draft", tone: "neutral" };
    else if (accepted.length) stage = { label: "Artist accepted", tone: "ok" };
    else if (pending.length) stage = { label: "Awaiting replies", tone: "warn" };
    else stage = { label: "Published", tone: "info" };

    let flag: EventRow["flag"];
    if (e.status !== "draft" && !accepted.length && inDays <= 14)
      flag = { label: inDays <= 7 ? `No artist · ${inDays}d left` : `No artist yet`, tone: inDays <= 7 ? "bad" : "warn" };

    return {
      id: e.id,
      title: e.title,
      date: e.event_date,
      time: `${hm(e.start_time)}–${hm(e.end_time)}`,
      locality: e.locality,
      stage,
      invited: inv.filter((i) => i.status !== "withdrawn").length,
      pending: pending.length,
      accepted: accepted.length,
      acceptedNames: accepted.map((a) => a.artist_name),
      budget: formatBudget(e.budget_min, e.budget_max),
      flag,
    };
  });

  const live = rows.filter((r) => r.stage.label !== "Draft");
  const drafts = rows.filter((r) => r.stage.label === "Draft");
  const pendingInv = invitations.filter((i) => i.status === "pending" && upcoming.some((e) => e.id === i.event_id));
  const oldestPending = pendingInv.reduce<string | null>((o, i) => (!o || i.invited_at < o ? i.invited_at : o), null);
  const oldestDays = oldestPending ? Math.floor((now.getTime() - new Date(oldestPending).getTime()) / 86_400_000) : 0;
  const acceptedRows = live.filter((r) => r.accepted > 0);
  const needArtist = live.filter((r) => r.accepted === 0);
  const urgent = needArtist.filter((r) => daysBetween(today, r.date) <= 7);
  const thisWeek = live.filter((r) => daysBetween(today, r.date) <= 6);

  const metrics: Metric[] = [
    {
      label: "Upcoming events",
      value: live.length,
      hint: live[0] ? `Next: ${shortDate(live[0].date)}` : "Nothing scheduled",
      href: "/venue/dashboard/events",
    },
    {
      label: "Awaiting replies",
      value: pendingInv.length,
      hint: pendingInv.length ? `Oldest sent ${oldestDays === 0 ? "today" : `${oldestDays}d ago`}` : "No open invitations",
      hintTone: pendingInv.length && oldestDays >= 3 ? "warn" : "neutral",
      href: "/venue/dashboard/invitations",
    },
    {
      label: "Artists accepted",
      value: acceptedRows.reduce((n, r) => n + r.accepted, 0),
      hint: acceptedRows.length ? `Across ${plural(acceptedRows.length, "event")}` : "None yet",
      hintTone: acceptedRows.length ? "ok" : "neutral",
      href: "/venue/dashboard/invitations",
    },
    {
      label: "Need an artist",
      value: needArtist.length,
      hint: urgent.length ? `${urgent.length} within 7 days` : needArtist.length ? "None this week" : "All covered",
      hintTone: urgent.length ? "bad" : needArtist.length ? "neutral" : "ok",
      href: "/venue/dashboard/artists",
    },
    {
      label: "Drafts",
      value: drafts.length,
      hint: drafts.length ? "Not visible to artists" : "Nothing unpublished",
      href: "/venue/dashboard/events",
    },
  ];

  const pipeline: PipelineStage[] = [
    { key: "draft", label: "Draft", count: drafts.length, tone: "neutral", description: "Only you can see these" },
    {
      key: "published",
      label: "Published",
      count: live.filter((r) => r.stage.label === "Published").length,
      tone: "info",
      description: "Discoverable, no invitations sent",
    },
    {
      key: "awaiting",
      label: "Awaiting replies",
      count: live.filter((r) => r.stage.label === "Awaiting replies").length,
      tone: "warn",
      description: "Invited, waiting on artists",
    },
    {
      key: "accepted",
      label: "Artist accepted",
      count: acceptedRows.length,
      tone: "ok",
      description: "Confirm details with the artist",
    },
  ];

  const attention: AttentionItem[] = [];
  for (const r of needArtist) {
    const d = daysBetween(today, r.date);
    if (r.invited === 0)
      attention.push({
        id: `${r.id}-noinv`,
        title: r.title,
        reason: `${shortDate(r.date)} · no artists invited yet`,
        tone: d <= 7 ? "bad" : "warn",
        href: `/venue/dashboard/events/${r.id}/invite`,
        cta: "Invite",
      });
    else if (d <= 14)
      attention.push({
        id: `${r.id}-nores`,
        title: r.title,
        reason: `${shortDate(r.date)} · ${plural(r.pending, "reply", "replies")} pending, none accepted`,
        tone: d <= 7 ? "bad" : "warn",
        href: EVENT_URL(r.id),
        cta: "Review",
      });
  }
  for (const r of drafts.filter((r) => daysBetween(today, r.date) <= 21))
    attention.push({
      id: `${r.id}-draft`,
      title: r.title,
      reason: `${shortDate(r.date)} · still a draft`,
      tone: "neutral",
      href: EVENT_URL(r.id),
      cta: "Publish",
    });
  attention.sort((a, b) => (a.tone === "bad" ? -1 : 0) - (b.tone === "bad" ? -1 : 0));

  const schedule: AgendaItem[] = live.slice(0, 6).map((r) => ({
    id: r.id,
    date: r.date,
    start: r.time.split("–")[0],
    end: r.time.split("–")[1],
    title: r.title,
    subtitle: r.acceptedNames.length
      ? `${r.acceptedNames.join(", ")} · ${r.locality}`
      : `${r.pending ? plural(r.pending, "invitation") + " out" : "No artist yet"} · ${r.locality}`,
    status: r.stage,
    href: EVENT_URL(r.id),
  }));

  type Ev = { at: string; item: ActivityItem };
  const feed: Ev[] = [];
  for (const i of invitations) {
    feed.push({
      at: i.invited_at,
      item: { id: `${i.id}-sent`, actor: "You", text: `invited ${i.artist_name} to ${i.event_title}`, when: formatRelative(i.invited_at, now), tone: "accent" },
    });
    if (i.responded_at && (i.status === "accepted" || i.status === "declined"))
      feed.push({
        at: i.responded_at,
        item: {
          id: `${i.id}-resp`,
          actor: i.artist_name,
          text: `${i.status} your invitation to ${i.event_title}`,
          when: formatRelative(i.responded_at, now),
          tone: i.status === "accepted" ? "ok" : "neutral",
        },
      });
  }
  const activity = feed.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6).map((f) => f.item);

  const calendarMonth = today.slice(0, 7);
  const calendarMarks: Record<string, Tone[]> = {};
  for (const r of rows) (calendarMarks[r.date] ??= []).push(r.stage.tone);

  const greeting = input.hour < 12 ? "Good morning" : input.hour < 17 ? "Good afternoon" : "Good evening";
  const parts = [
    thisWeek.length ? `${plural(thisWeek.length, "event")} this week` : "no events this week",
    pendingInv.length ? `${plural(pendingInv.length, "invitation")} awaiting a reply` : null,
    urgent.length ? `${urgent.length} without an artist inside 7 days` : null,
  ].filter(Boolean);

  return {
    venueName: input.venueName,
    today,
    greeting,
    summary: `You have ${parts.join(", ").replace(/, ([^,]*)$/, " and $1")}.`,
    metrics,
    pipeline,
    schedule,
    attention: attention.slice(0, 5),
    events: rows.slice(0, 8),
    activity,
    calendarMonth,
    calendarMarks,
  };
}
