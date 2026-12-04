import type { Metadata } from "next";
import { Plus } from "lucide-react";

import { DataTable, Td, Th, Tr } from "@/components/workspace/data-table";
import { MetricStrip } from "@/components/workspace/metric-strip";
import { Panel, PanelHeader } from "@/components/workspace/panel";
import { StageBadge, type Tone } from "@/components/workspace/stage-badge";
import { WsButton } from "@/components/workspace/ws-button";
import { assertDesignPreview } from "@/features/design-preview/guard";

export const instant = false;
export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const TOKENS = [
  ["canvas", "Page background"],
  ["sidebar", "Navigation rail"],
  ["panel", "Containers"],
  ["sunken", "Table heads, wells"],
  ["line", "Hairlines"],
  ["fg", "Primary text"],
  ["fg-muted", "Secondary text"],
  ["fg-subtle", "Labels, meta"],
  ["accent", "One primary action"],
] as const;

const STAGES: Array<[string, Tone]> = [
  ["Draft", "neutral"],
  ["Published", "info"],
  ["Awaiting replies", "warn"],
  ["Artist accepted", "ok"],
  ["New", "accent"],
  ["Cancelled", "bad"],
];

function Specimen({ surface, title, note }: { surface: "console" | "studio"; title: string; note: string }) {
  return (
    <section data-surface={surface} className="flex flex-col gap-6 rounded-2xl border border-line bg-canvas p-6 text-fg lg:p-8">
      <header>
        <p className="t-eyebrow">Surface · {surface}</p>
        <h2 className={surface === "studio" ? "font-serif-accent mt-1 text-4xl" : "mt-1 text-2xl font-semibold tracking-[-0.02em]"}>
          {title}
        </h2>
        <p className="mt-1 max-w-xl text-sm text-fg-muted">{note}</p>
      </header>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
        {TOKENS.map(([t, label]) => (
          <div key={t} className="flex flex-col gap-1.5">
            <span className="h-12 rounded-lg ring-1 ring-line" style={{ background: `var(--color-${t})` }} />
            <span className="text-[11px] font-medium text-fg">{t}</span>
            <span className="text-[10.5px] leading-tight text-fg-subtle">{label}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <WsButton variant="primary"><Plus /> New event</WsButton>
        <WsButton variant="secondary">Find artists</WsButton>
        <WsButton variant="ghost">Cancel</WsButton>
        <span className="mx-2 h-6 w-px bg-line" />
        {STAGES.map(([l, t]) => (
          <StageBadge key={l} tone={t}>{l}</StageBadge>
        ))}
      </div>

      <MetricStrip
        metrics={[
          { label: "Upcoming events", value: 6, hint: "Next: Sat 5 Dec" },
          { label: "Awaiting replies", value: 3, hint: "Oldest sent 4d ago", hintTone: "warn" },
          { label: "Artists accepted", value: 2, hint: "Across 2 events", hintTone: "ok" },
          { label: "Need an artist", value: 1, hint: "1 within 7 days", hintTone: "bad" },
        ]}
      />

      <Panel>
        <PanelHeader title="Table" description="Hairline rows, uppercase heads, numbers right-aligned and tabular" />
        <DataTable>
          <thead>
            <tr><Th>Event</Th><Th>Status</Th><Th align="right">Invited</Th><Th align="right">Budget</Th></tr>
          </thead>
          <tbody>
            <Tr><Td className="font-medium text-fg">Friday Unplugged</Td><Td><StageBadge tone="ok">Artist accepted</StageBadge></Td><Td align="right">2</Td><Td align="right" className="text-fg">₹8,000 – ₹12,000</Td></Tr>
            <Tr><Td className="font-medium text-fg">Sunday Jazz Brunch</Td><Td><StageBadge tone="warn">Awaiting replies</StageBadge></Td><Td align="right">2</Td><Td align="right" className="text-fg">₹10,000 – ₹15,000</Td></Tr>
          </tbody>
        </DataTable>
      </Panel>
    </section>
  );
}

export default async function DesignSystemPage() {
  await assertDesignPreview();
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10">
      <header data-surface="console" className="text-fg">
        <p className="t-eyebrow">Pune Live · Design system v1</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-[-0.02em]">One system, two rooms.</h1>
        <p className="mt-2 max-w-2xl text-sm text-fg-muted">
          Every component reads semantic tokens. The Venue Console sets them to warm daylight for long working
          sessions; the Artist Studio sets them to after-dark for a music-first, editorial feel. Type: Geist for
          interface, Instrument Serif only for Studio headlines and dates. 8px grid, 8px control radius, 12px panel
          radius, hairlines instead of shadows.
        </p>
      </header>
      <Specimen surface="console" title="Venue Console" note="Operational and dense. Daylight canvas, white panels, violet reserved for the one primary action and selection." />
      <Specimen surface="studio" title="Artist Studio" note="After-dark and editorial. Midnight canvas, serif headlines, the same components and spacing — a different room in the same building." />
    </main>
  );
}
