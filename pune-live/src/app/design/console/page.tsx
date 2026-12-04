import type { Metadata } from "next";

import { AppShell } from "@/components/layout/app-shell";
import { readTheme } from "@/lib/theme";
import { assertDesignPreview } from "@/features/design-preview/guard";
import { sampleVenue } from "@/features/design-preview/fixtures";
import { buildVenueOverview } from "@/features/venue-console/overview-model";
import { VenueOverview } from "@/features/venue-console/venue-overview";
import { puneToday } from "@/lib/format";

export const instant = false;
export const metadata: Metadata = { title: "Design preview · Venue Console", robots: { index: false } };

export default async function ConsolePreview() {
  await assertDesignPreview();
  const now = new Date();
  const today = puneToday(now);
  const s = sampleVenue(today, now);
  const model = buildVenueOverview({ ...s, today, now, hour: 19 });
  return (
    <AppShell theme={await readTheme()} role="venue" workspaceName={s.venueName} unreadNotifications={3} invitationBadge={2} previewPath="/venue/dashboard">
      <p className="mx-auto mb-4 max-w-[1200px] rounded-lg bg-warn-soft px-3 py-2 text-xs font-medium text-warn">
        Design preview · sample data. The live page renders the same component from your real events and invitations.
      </p>
      <VenueOverview model={model} />
    </AppShell>
  );
}
