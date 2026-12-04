"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, CircleCheck, CircleX, MailPlus, Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { EmptyState } from "@/features/dashboard/empty-state";
import { markNotificationsRead } from "@/features/notifications/actions";
import { formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AppNotification, NotificationType } from "@/types/database";

const ICONS: Record<NotificationType, { icon: typeof Bell; className: string }> = {
  invitation_received: { icon: MailPlus, className: "bg-violet-50 text-violet-600" },
  invitation_accepted: { icon: CircleCheck, className: "bg-emerald-50 text-emerald-600" },
  invitation_declined: { icon: CircleX, className: "bg-red-50 text-red-600" },
  invitation_withdrawn: { icon: Undo2, className: "bg-ink-100 text-ink-600" },
};

export function NotificationList({
  items,
  hrefFor,
}: {
  items: AppNotification[];
  hrefFor: (n: AppNotification) => string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const unread = items.filter((n) => !n.read_at);

  function markAll() {
    startTransition(async () => {
      const res = await markNotificationsRead();
      if (!res.ok) toast.error(res.error);
      router.refresh();
    });
  }

  function open(n: AppNotification, href: string | null) {
    startTransition(async () => {
      if (!n.read_at) await markNotificationsRead([n.id]);
      if (href) router.push(href);
      else router.refresh();
    });
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Bell}
        title="You're all caught up"
        description="Invitation updates will appear here as they happen."
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-ink-500">
          {unread.length > 0 ? `${unread.length} unread` : "No unread notifications"}
        </p>
        {unread.length > 0 && (
          <Button variant="ghost" size="sm" onClick={markAll} disabled={pending}>
            <CheckCheck className="size-4" /> Mark all as read
          </Button>
        )}
      </div>
      <ul className="divide-y divide-ink-100 overflow-hidden rounded-2xl border border-ink-100 bg-white">
        {items.map((n) => {
          const { icon: Icon, className } = ICONS[n.type];
          const href = hrefFor(n);
          return (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => open(n, href)}
                disabled={pending}
                className={cn(
                  "flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-cream-50 sm:px-5",
                  !n.read_at && "bg-violet-50/40"
                )}
              >
                <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", className)}>
                  <Icon className="size-4.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className={cn("text-sm text-ink-900", !n.read_at && "font-semibold")}>
                      {n.title}
                    </span>
                    {!n.read_at && (
                      <span className="size-2 shrink-0 rounded-full bg-violet-600" aria-label="Unread" />
                    )}
                  </span>
                  <span className="mt-0.5 block text-sm text-ink-500">{n.message}</span>
                  <span className="mt-1 block text-xs text-ink-400">{formatRelative(n.created_at)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function NotificationBell({ href, unread }: { href: string; unread: number }) {
  return (
    <Link
      href={href}
      className="relative rounded-full p-2 text-ink-600 transition-colors hover:bg-cream-200 hover:text-ink-900"
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
    >
      <Bell className="size-5" />
      {unread > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-cream-50 ring-2 ring-cream-50">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
