"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Ellipsis, LogOut, X } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import {
  activeNavItem,
  isNavActive,
  NAV,
  ROLE_META,
  type NavItem,
  type ShellRole,
} from "@/components/layout/nav-config";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/features/notifications/notification-list";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * One shell for artist and venue workspaces.
 * - Desktop: dark sidebar, slim top bar with the current section and bell.
 * - Mobile: bottom tab bar for the four primary destinations; everything
 *   else (and sign out) lives in a "More" sheet.
 */
export function AppShell({
  role,
  children,
  unreadNotifications = 0,
  invitationBadge = 0,
}: {
  role: ShellRole;
  children: React.ReactNode;
  unreadNotifications?: number;
  invitationBadge?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const items = NAV[role];
  const meta = ROLE_META[role];
  const current = activeNavItem(pathname, role);

  useEffect(() => {
    // Close the sheet whenever navigation happens.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMoreOpen(false);
  }, [pathname]);

  async function signOut() {
    setSigningOut(true);
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    router.push(meta.login);
    router.refresh();
  }

  const badgeFor = (item: NavItem) => (item.badge === "invitations" ? invitationBadge : 0);

  const navLink = (item: NavItem, variant: "side" | "sheet") => {
    const active = isNavActive(pathname, item.href, role);
    const badge = badgeFor(item);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
          variant === "side"
            ? active
              ? "bg-violet-600/15 text-cream-50"
              : "text-ink-300 hover:bg-ink-800 hover:text-cream-50"
            : active
              ? "bg-violet-50 text-violet-800"
              : "text-ink-700 hover:bg-cream-100"
        )}
      >
        <item.icon
          className={cn(
            "size-[18px]",
            variant === "side"
              ? active ? "text-violet-400" : "text-ink-500"
              : active ? "text-violet-600" : "text-ink-400"
          )}
          aria-hidden
        />
        {item.label}
        {badge > 0 ? (
          <span className="ml-auto rounded-full bg-violet-600 px-1.5 text-[11px] font-semibold text-cream-50">
            {badge}
          </span>
        ) : (
          variant === "side" &&
          active && <span className="ml-auto size-1.5 rounded-full bg-violet-400" aria-hidden />
        )}
      </Link>
    );
  };

  const secondary = items.filter((i) => !i.primary);
  const primary = items.filter((i) => i.primary);
  const moreActive = secondary.some((i) => isNavActive(pathname, i.href, role));

  return (
    <div className="flex min-h-screen bg-cream-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <div className="flex h-full flex-col bg-ink-950 text-ink-200">
          <div className="flex h-16 items-center gap-2.5 border-b border-ink-800 px-5">
            <Logo tone="light" />
            <span className="rounded-full bg-violet-600/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-violet-300">
              {meta.label}
            </span>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-5" aria-label={`${meta.label} dashboard`}>
            {items.map((i) => navLink(i, "side"))}
          </nav>
          <div className="border-t border-ink-800 p-3">
            <Button variant="ghost-light" className="w-full justify-start" onClick={signOut} disabled={signingOut}>
              <LogOut className="size-4" /> {signingOut ? "Signing out…" : "Sign out"}
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-ink-100 bg-cream-50/85 px-4 backdrop-blur-md sm:px-6 lg:h-16">
          <div className="lg:hidden">
            <Logo />
          </div>
          <p className="hidden items-center gap-2 text-sm lg:flex">
            <span className="text-ink-400">{meta.label}</span>
            <span className="text-ink-300" aria-hidden>/</span>
            <span className="font-medium text-ink-800">{current?.label ?? "Dashboard"}</span>
          </p>
          <div className="ml-auto">
            <NotificationBell href={meta.notifications} unread={unreadNotifications} />
          </div>
        </header>

        <main className="flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:py-8 lg:pb-8">{children}</main>
      </div>

      {/* Mobile tab bar */}
      <nav
        aria-label={`${meta.label} primary`}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-5">
          {primary.map((item) => {
            const active = isNavActive(pathname, item.href, role);
            const badge = badgeFor(item);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors",
                    active ? "text-violet-700" : "text-ink-500"
                  )}
                >
                  <item.icon className="size-5" aria-hidden />
                  <span className="max-w-full truncate">{item.label.replace("Discover ", "")}</span>
                  {badge > 0 && (
                    <span className="absolute right-[22%] top-1.5 min-w-4 rounded-full bg-violet-600 px-1 text-center text-[10px] font-bold text-cream-50">
                      {badge}
                    </span>
                  )}
                  {active && <span className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-violet-600" aria-hidden />}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              aria-haspopup="dialog"
              className={cn(
                "flex min-h-14 w-full flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium",
                moreActive ? "text-violet-700" : "text-ink-500"
              )}
            >
              <Ellipsis className="size-5" aria-hidden />
              More
            </button>
          </li>
        </ul>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="More">
          <div className="absolute inset-0 bg-ink-950/50 backdrop-blur-sm" onClick={() => setMoreOpen(false)} aria-hidden />
          <div className="pl-rise absolute inset-x-0 bottom-0 rounded-t-3xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[var(--shadow-pop)]">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="font-display text-base font-semibold text-ink-900">More</p>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-full p-2 text-ink-500 hover:bg-cream-100"
                aria-label="Close"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="flex flex-col gap-1">
              {secondary.map((i) => navLink(i, "sheet"))}
              <Link
                href={meta.notifications}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-700 hover:bg-cream-100"
              >
                Notifications
                {unreadNotifications > 0 && (
                  <span className="ml-auto rounded-full bg-violet-600 px-1.5 text-[11px] font-semibold text-cream-50">
                    {unreadNotifications}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={signOut}
                disabled={signingOut}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-ink-700 hover:bg-cream-100"
              >
                <LogOut className="size-[18px] text-ink-400" /> {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
