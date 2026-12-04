"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarPlus,
  LayoutDashboard,
  LogOut,
  MailCheck,
  Menu,
  Store,
  Users,
  X,
} from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/features/notifications/notification-list";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

const navItems = [
  { href: "/venue/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/venue/dashboard/artists", label: "Discover Artists", icon: Users },
  { href: "/venue/dashboard/events", label: "Events", icon: CalendarPlus },
  { href: "/venue/dashboard/invitations", label: "Invitations", icon: MailCheck, badge: "invitations" },
  { href: "/venue/profile", label: "Venue profile", icon: Store },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/venue/dashboard") return pathname === href;
  return pathname.startsWith(href);
}

export function VenueShell({
  children,
  unreadNotifications = 0,
  pendingInvitations = 0,
}: {
  children: React.ReactNode;
  unreadNotifications?: number;
  /** Responses the venue hasn't seen yet (accepted/declined since last visit). */
  pendingInvitations?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/venue/login");
    router.refresh();
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-ink-950 text-ink-200">
      <div className="flex h-16 items-center justify-between border-b border-ink-800 px-5">
        <div className="flex items-center gap-2.5">
          <Logo tone="light" />
          <span className="rounded-full bg-violet-600/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-violet-300">
            Venue
          </span>
        </div>
        <button
          type="button"
          className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-800 hover:text-cream-50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
        >
          <X className="size-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Venue dashboard">
        {navItems.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-violet-600/15 text-cream-50"
                  : "text-ink-300 hover:bg-ink-800 hover:text-cream-50"
              )}
            >
              <item.icon
                className={cn("size-4.5", active ? "text-violet-400" : "text-ink-500")}
              />
              {item.label}
              {"badge" in item && pendingInvitations > 0 ? (
                <span className="ml-auto rounded-full bg-violet-600 px-1.5 text-[11px] font-semibold text-cream-50">
                  {pendingInvitations}
                </span>
              ) : (
                active && (
                  <span className="ml-auto size-1.5 rounded-full bg-violet-400" aria-hidden />
                )
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-ink-800 p-3">
        <Button
          variant="ghost-light"
          className="w-full justify-start"
          onClick={handleSignOut}
          disabled={isSigningOut}
        >
          <LogOut className="size-4" />
          {isSigningOut ? "Signing out…" : "Sign out"}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-cream-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
          <aside className="absolute inset-y-0 left-0 w-72 shadow-2xl">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-ink-100 bg-cream-50/80 px-4 backdrop-blur-md sm:px-6">
          <button
            type="button"
            className="rounded-lg p-2 text-ink-600 hover:bg-cream-200 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>
          <div className="flex items-center gap-2 text-sm text-ink-500">
            <Store className="size-4 text-violet-600" />
            <span className="font-medium text-ink-800">Venue dashboard</span>
          </div>
          <div className="ml-auto">
            <NotificationBell href="/venue/dashboard/notifications" unread={unreadNotifications} />
          </div>
        </header>

        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
