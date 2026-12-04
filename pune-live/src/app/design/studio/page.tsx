import type { Metadata } from "next";
import { CalendarSearch } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { Agenda } from "@/components/workspace/agenda";
import { MetricStrip } from "@/components/workspace/metric-strip";
import { MonthCalendar } from "@/components/workspace/month-calendar";
import { OpportunityCard } from "@/components/workspace/opportunity-card";
import { Panel, PanelHeader } from "@/components/workspace/panel";
import { StageBadge } from "@/components/workspace/stage-badge";
import { WorkspaceHeader } from "@/components/workspace/workspace-header";
import { WsButton } from "@/components/workspace/ws-button";
import { addDays } from "@/features/design-preview/fixtures";
import { readTheme } from "@/lib/theme";
import { assertDesignPreview } from "@/features/design-preview/guard";
import { initials, puneToday } from "@/lib/format";

export const instant = false;
export const metadata: Metadata = { title: "Design preview · Artist Studio", robots: { index: false } };

// SAMPLE DATA — preview only.
export default async function StudioPreview() {
  await assertDesignPreview();
  const today = puneToday();
  const inv = [
    { id: "a", title: "Sunday Jazz Brunch", venue: "Agent Jack's", date: addDays(today, 3), fee: "₹10,000 – ₹15,000", badge: { label: "New", tone: "accent" as const } },
    { id: "b", title: "Rooftop Sessions", venue: "High Spirits", date: addDays(today, 8), fee: "₹12,000", badge: { label: "Date conflict", tone: "warn" as const } },
    { id: "c", title: "Wedding Reception Set", venue: "The Westin Pune", date: addDays(today, 19), fee: "₹40,000 – ₹55,000", badge: { label: "Awaiting you", tone: "neutral" as const } },
  ];
  const marks = {
    [addDays(today, 1)]: ["ok" as const],
    [addDays(today, 5)]: ["ok" as const],
    [addDays(today, 6)]: ["bad" as const],
    [addDays(today, 7)]: ["bad" as const],
    [addDays(today, 3)]: ["accent" as const],
  };
  return (
    <AppShell theme={await readTheme()} role="artist" workspaceName="Blue Monsoon Trio" unreadNotifications={2} invitationBadge={3} previewPath="/artist/dashboard">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6">
        <p className="rounded-lg bg-warn-soft px-3 py-2 text-xs font-medium text-warn">
          Design preview · sample data. Studio pages are not rolled out yet.
        </p>
        <WorkspaceHeader
          editorial
          eyebrow="Artist Studio"
          title="Good evening, Blue Monsoon."
          summary="Three venues want you on stage this month. Two gigs are locked in."
          actions={
            <WsButton variant="primary">
              <CalendarSearch /> Find gigs
            </WsButton>
          }
        />
        <MetricStrip
          metrics={[
            { label: "Invitations to answer", value: 3, hint: "1 new today", hintTone: "accent" },
            { label: "Accepted gigs", value: 2, hint: "Next: tomorrow, 19:30", hintTone: "ok" },
            { label: "Open events for you", value: 14, hint: "6 match your genres" },
            { label: "Profile", value: "5/6", hint: "Add a performance video", hintTone: "warn" },
          ]}
        />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
            <Panel>
              <PanelHeader title="Invitations" count={inv.length} href="#" />
              <ul>
                {inv.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3.5 first:border-t-0 sm:flex-nowrap">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-sunken text-xs font-semibold text-fg-muted ring-1 ring-line">
                      {initials(i.venue)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[14px] font-semibold text-fg">
                        <span className="truncate">{i.title}</span>
                        <StageBadge tone={i.badge.tone}>{i.badge.label}</StageBadge>
                      </p>
                      <p className="tabular truncate text-xs text-fg-muted">
                        {i.venue} · {new Date(`${i.date}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" })} · {i.fee}
                      </p>
                    </div>
                    <div className="flex w-full justify-end gap-2 sm:w-auto">
                      <WsButton size="sm" variant="ghost">Decline</WsButton>
                      <WsButton size="sm" variant="primary">Accept</WsButton>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
            <div>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="font-serif-accent text-2xl text-fg">Opportunities this month</h2>
                <span className="text-xs text-fg-subtle">Matched to jazz, acoustic</span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <OpportunityCard href="#" date={addDays(today, 4)} title="Indie Showcase Vol. 4" venue="Agent Jack's" locality="Koregaon Park" time="19:00–22:30" budget="₹12k – ₹20k" tags={["Indie", "Acoustic", "Band"]} badge={{ label: "Good fit", tone: "ok" }} />
                <OpportunityCard href="#" date={addDays(today, 10)} title="Acoustic Sundowner" venue="Effingut, Baner" locality="Baner" time="17:30–19:30" budget="₹6k – ₹9k" tags={["Acoustic", "Duo"]} />
                <OpportunityCard href="#" date={addDays(today, 13)} title="Jazz & Wine Evening" venue="The Flour Works" locality="Kalyani Nagar" time="20:00–22:00" budget="₹15,000" tags={["Jazz", "Trio"]} badge={{ label: "Good fit", tone: "ok" }} />
                <OpportunityCard href="#" date={addDays(today, 21)} title="Corporate Offsite Night" venue="JW Marriott Pune" locality="Senapati Bapat Rd" time="19:30–22:00" budget="₹35k – ₹50k" tags={["Bollywood", "Band"]} />
              </div>
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-4">
            <Panel>
              <PanelHeader title="Next on stage" />
              <Agenda
                today={today}
                items={[
                  { id: "1", date: addDays(today, 1), start: "19:30", end: "22:00", title: "Friday Unplugged", subtitle: "Agent Jack's · Koregaon Park", status: { label: "Accepted", tone: "ok" } },
                  { id: "2", date: addDays(today, 5), start: "20:00", end: "23:30", title: "Retro Night", subtitle: "Hard Rock Cafe · Mundhwa", status: { label: "Accepted", tone: "ok" } },
                ]}
              />
            </Panel>
            <Panel>
              <PanelHeader title="Availability" href="#" hrefLabel="Manage" />
              <MonthCalendar month={today.slice(0, 7)} today={today} marks={marks} />
              <div className="flex gap-4 border-t border-line px-4 py-2.5 text-[11px] text-fg-subtle">
                <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-ok" />Gig</span>
                <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-accent" />Invitation</span>
                <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-bad" />Blocked</span>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
