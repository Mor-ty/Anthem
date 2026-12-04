"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarClock,
  CalendarDays,
  CalendarSearch,
  LayoutDashboard,
  LogOut,
  MailOpen,
  Menu,
  User,
  X,
} from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/features/notifications/notification-list";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

const navItems = [
  { href: "/artist/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/artist/dashboard/events", label: "Discover Events", icon: CalendarSearch },
  { href: "/artist/dashboard/invitations", label: "Invitations", icon: MailOpen, badge: "invitations" },
  { href: "/artist/dashboard/bookings", label: "Bookings", icon: CalendarDays },
  { href: "/artist/dashboard/availability", label: "Availability", icon: CalendarClock },
  { href: "/artist/dashboard/profile", label: "Profile", icon: User },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/artist/dashboard") {
    return pathname === href;
  }
  return pathname.startsWith(href);
}

export function DashboardShell({
  children,
  unreadNotifications = 0,
  pendingInvitations = 0,
}: {
  children: React.ReactNode;
  unreadNotifications?: number;
  pendingInvitations?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/artist/login");
    router.refresh();
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-ink-950 text-ink-200">
      <div className="flex h-16 items-center justify-between border-b border-ink-800 px-5">
        <Logo tone="light" />
        <button
          type="button"
          className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-800 hover:text-cream-50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
        >
          <X className="size-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Dashboard">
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
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {sidebar}
      </aside>

      {/* Mobile sidebar */}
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
        {/* Top bar */}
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
            <span className="font-medium text-ink-800">Artist dashboard</span>
          </div>
          <div className="ml-auto">
            <NotificationBell href="/artist/dashboard/notifications" unread={unreadNotifications} />
          </div>
        </header>

        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
