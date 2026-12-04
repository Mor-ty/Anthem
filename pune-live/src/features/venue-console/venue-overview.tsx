import Link from "next/link";
import { ArrowUpRight, CalendarPlus, Search } from "lucide-react";

import { ActivityFeed } from "@/components/workspace/activity-feed";
import { Agenda } from "@/components/workspace/agenda";
import { DataTable, Td, Th, Tr } from "@/components/workspace/data-table";
import { MetricStrip } from "@/components/workspace/metric-strip";
import { MonthCalendar } from "@/components/workspace/month-calendar";
import { Panel, PanelEmpty, PanelHeader } from "@/components/workspace/panel";
import { Pipeline } from "@/components/workspace/pipeline";
import { StageBadge, TONE_DOT } from "@/components/workspace/stage-badge";
import { WorkspaceHeader } from "@/components/workspace/workspace-header";
import { WsButton } from "@/components/workspace/ws-button";
import { cn } from "@/lib/utils";
import type { VenueOverviewModel } from "@/features/venue-console/overview-model";

function longDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}
function dm(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short" });
}

/** Venue Console overview. Presentational: everything comes from the model. */
export function VenueOverview({ model: m }: { model: VenueOverviewModel }) {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6">
      <WorkspaceHeader
        eyebrow={longDate(m.today)}
        title={`${m.greeting}, ${m.venueName}`}
        summary={m.summary}
        actions={
          <>
            <WsButton asChild variant="secondary">
              <Link href="/venue/dashboard/artists">
                <Search /> Find artists
              </Link>
            </WsButton>
            <WsButton asChild variant="primary">
              <Link href="/venue/dashboard/events/new">
                <CalendarPlus /> New event
              </Link>
            </WsButton>
          </>
        }
      />

      <MetricStrip metrics={m.metrics} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
          <Panel>
            <PanelHeader title="Upcoming schedule" count={m.schedule.length} href="/venue/dashboard/events" />
            {m.schedule.length ? (
              <Agenda items={m.schedule} today={m.today} />
            ) : (
              <PanelEmpty>No upcoming events. Post one and invite artists from their profiles.</PanelEmpty>
            )}
          </Panel>

          <Panel>
            <PanelHeader
              title="Events"
              description="Every upcoming event and where it stands"
              href="/venue/dashboard/events"
            />
            {m.events.length ? (
              <DataTable>
                <thead>
                  <tr>
                    <Th>Event</Th>
                    <Th>Date</Th>
                    <Th>Status</Th>
                    <Th align="right">Artists</Th>
                    <Th align="right">Budget</Th>
                  </tr>
                </thead>
                <tbody>
                  {m.events.map((e) => (
                    <Tr key={e.id}>
                      <Td className="max-w-[240px]">
                        <Link
                          href={`/venue/dashboard/events/${e.id}`}
                          className="block truncate font-medium text-fg hover:text-accent-fg"
                        >
                          {e.title}
                        </Link>
                        <span className="block truncate text-xs text-fg-subtle">
                          {e.locality}
                          {e.flag && (
                            <span className={cn("ml-1.5 font-medium", e.flag.tone === "bad" ? "text-bad" : "text-warn")}>
                              · {e.flag.label}
                            </span>
                          )}
                        </span>
                      </Td>
                      <Td className="whitespace-nowrap">
                        <span className="tabular text-fg">{dm(e.date)}</span>
                        <span className="tabular block text-xs text-fg-subtle">{e.time}</span>
                      </Td>
                      <Td>
                        <StageBadge tone={e.stage.tone}>{e.stage.label}</StageBadge>
                      </Td>
                      <Td align="right" className="whitespace-nowrap">
                        <span className={e.accepted ? "font-semibold text-ok" : "text-fg"}>{e.accepted}</span>
                        <span className="text-fg-subtle"> / {e.invited} invited</span>
                      </Td>
                      <Td align="right" className="whitespace-nowrap text-fg">
                        {e.budget}
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </DataTable>
            ) : (
              <PanelEmpty>Your events will be listed here.</PanelEmpty>
            )}
          </Panel>

          <Panel>
            <PanelHeader title="Recent activity" href="/venue/dashboard/invitations" hrefLabel="Invitations" />
            {m.activity.length ? (
              <ActivityFeed items={m.activity} />
            ) : (
              <PanelEmpty>Invitations you send and replies from artists will appear here.</PanelEmpty>
            )}
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-6 lg:col-span-4">
          <Panel>
            <PanelHeader title="Needs attention" count={m.attention.length} />
            {m.attention.length ? (
              <ul>
                {m.attention.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 border-t border-line px-4 py-3 first:border-t-0">
                    <span className={cn("size-2 shrink-0 rounded-full", TONE_DOT[a.tone])} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-fg">{a.title}</p>
                      <p className="truncate text-xs text-fg-subtle">{a.reason}</p>
                    </div>
                    <Link
                      href={a.href}
                      className="inline-flex shrink-0 items-center gap-0.5 rounded-md px-2 py-1 text-xs font-medium text-accent-fg hover:bg-accent-soft"
                    >
                      {a.cta} <ArrowUpRight className="size-3.5" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <PanelEmpty>You&apos;re all caught up.</PanelEmpty>
            )}
          </Panel>

          <Panel>
            <PanelHeader title="Booking pipeline" description="Upcoming events by stage" />
            <Pipeline stages={m.pipeline} />
          </Panel>

          <Panel>
            <MonthCalendar month={m.calendarMonth} today={m.today} marks={m.calendarMarks} />
          </Panel>
        </div>
      </div>
    </div>
  );
}
