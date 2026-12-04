"use client";

import { NotificationList } from "@/features/notifications/notification-list";
import type { AppNotification } from "@/types/database";

// Functions can't cross the server→client boundary, so each role gets a tiny
// client wrapper that knows where its notifications link to.

export function ArtistNotificationList({ items }: { items: AppNotification[] }) {
  return (
    <NotificationList
      items={items}
      hrefFor={(n) =>
        n.type === "invitation_received" || n.type === "invitation_withdrawn"
          ? "/artist/dashboard/invitations"
          : null
      }
    />
  );
}

export function VenueNotificationList({ items }: { items: AppNotification[] }) {
  return (
    <NotificationList
      items={items}
      hrefFor={(n) => (n.event_request_id ? `/venue/dashboard/events/${n.event_request_id}` : null)}
    />
  );
}
