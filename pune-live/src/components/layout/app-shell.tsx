"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AudioLines, Bell, Ellipsis, LogOut, Moon, Sun, X } from "lucide-react";

import {
  activeNavItem,
  isNavActive,
  isThemedRoute,
  NAV,
  ROLE_META,
  type NavItem,
  type ShellRole,
} from "@/components/layout/nav-config";
import { createClient } from "@/lib/supabase/client";
import { initials } from "@/lib/format";
import { THEME_COOKIE, type Theme } from "@/lib/theme-shared";
import { cn } from "@/lib/utils";

/**
 * Workspace shell shared by Venue Console and Artist Studio.
 * The `surface` (light console / dark studio) only changes token values;
 * layout and behaviour are identical.
 *
 * Desktop: 240px sidebar (product mark, workspace identity, grouped nav,
 * notifications + sign out) and a 56px top bar with the breadcrumb.
 * Mobile: bottom tab bar for primary destinations, the rest in "More".
 */
export function AppShell({
  role,
  children,
  workspaceName,
  theme: initialTheme = null,
  unreadNotifications = 0,
  invitationBadge = 0,
  previewPath,
}: {
  role: ShellRole;
  children: React.ReactNode;
  workspaceName?: string;
  /** Saved light/dark choice from the cookie; null = workspace default. */
  theme?: Theme | null;
  unreadNotifications?: number;
  invitationBadge?: number;
  /** Design preview only: highlight nav as if on this path. */
  previewPath?: string;
}) {
  const realPath = usePathname();
  const pathname = previewPath ?? realPath;
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const items = NAV[role];
  const meta = ROLE_META[role];
  const current = activeNavItem(pathname, role);
  const [themePref, setThemePref] = useState<Theme | null>(initialTheme);
  const effectiveTheme: Theme = themePref ?? meta.defaultTheme;
  // Pages not yet rebuilt on workspace tokens always render light.
  const themable = previewPath !== undefined || isThemedRoute(pathname);
  const theme = themable && effectiveTheme === "dark" ? "studio" : "console";

  function toggleTheme() {
    const next: Theme = effectiveTheme === "dark" ? "light" : "dark";
    setThemePref(next);
    document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close sheet on navigation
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

  const navLink = (item: NavItem) => {
    const active = isNavActive(pathname, item.href, role);
    const badge = badgeFor(item);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors",
          active
            ? "bg-panel text-fg shadow-panel ring-1 ring-line"
            : "text-fg-muted hover:bg-panel/60 hover:text-fg"
        )}
      >
        <item.icon
          className={cn("size-4 shrink-0", active ? "text-accent-fg" : "text-fg-subtle group-hover:text-fg-muted")}
          aria-hidden
        />
        <span className="truncate">{item.label}</span>
        {badge > 0 && (
          <span className="tabular ml-auto rounded-md bg-accent px-1.5 text-[11px] font-semibold leading-[18px] text-white">
            {badge}
          </span>
        )}
      </Link>
    );
  };

  // Group nav: ungrouped items first ("Workspace"), then each named group.
  const groups = new Map<string, NavItem[]>();
  for (const i of items) {
    const g = i.group ?? "Workspace";
    groups.set(g, [...(groups.get(g) ?? []), i]);
  }

  const secondary = items.filter((i) => !i.primary);
  const primary = items.filter((i) => i.primary);
  const moreActive = secondary.some((i) => isNavActive(pathname, i.href, role));

  return (
    <div data-surface={theme} className="flex min-h-screen bg-canvas text-fg">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-sidebar lg:flex">
        <div className="flex h-14 items-center gap-2 px-4">
          <Link href="/" className="flex items-center gap-2" aria-label="Pune Live home">
            <span className="flex size-6 items-center justify-center rounded-md bg-accent text-white">
              <AudioLines className="size-3.5" strokeWidth={2.4} aria-hidden />
            </span>
            <span className="text-[14px] font-semibold tracking-tight text-fg">Pune Live</span>
          </Link>
          <span className="ml-auto rounded-md px-1.5 py-0.5 text-[10.5px] font-medium text-fg-subtle ring-1 ring-line">
            {meta.product}
          </span>
        </div>

        {workspaceName && (
          <div className="mx-3 mb-2 flex items-center gap-2.5 rounded-lg border border-line bg-panel px-2.5 py-2 shadow-panel">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-fg text-[11px] font-semibold text-canvas">
              {initials(workspaceName)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-fg">{workspaceName}</p>
              <p className="text-[11px] text-fg-subtle">{meta.label} workspace</p>
            </div>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-3 py-2" aria-label={meta.product}>
          {[...groups.entries()].map(([g, list]) => (
            <div key={g} className="mb-4">
              <p className="t-eyebrow px-2.5 pb-1.5">{g}</p>
              <div className="flex flex-col gap-0.5">{list.map(navLink)}</div>
            </div>
          ))}
        </nav>

        <div className="flex flex-col gap-0.5 border-t border-line p-3">
          <Link
            href={meta.notifications}
            className="flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-fg-muted transition-colors hover:bg-panel/60 hover:text-fg"
          >
            <Bell className="size-4 text-fg-subtle" aria-hidden /> Notifications
            {unreadNotifications > 0 && (
              <span className="tabular ml-auto rounded-md bg-sunken px-1.5 text-[11px] font-semibold text-fg ring-1 ring-line">
                {unreadNotifications}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-medium text-fg-muted transition-colors hover:bg-panel/60 hover:text-fg"
          >
            <LogOut className="size-4 text-fg-subtle" aria-hidden /> {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <Link href={meta.home} className="flex items-center gap-2 lg:hidden" aria-label={`${meta.product} home`}>
            <span className="flex size-7 items-center justify-center rounded-md bg-accent text-white">
              <AudioLines className="size-4" strokeWidth={2.4} aria-hidden />
            </span>
            <span className="text-[14px] font-semibold text-fg">{meta.product}</span>
          </Link>
          <nav aria-label="Breadcrumb" className="hidden text-[13px] lg:block">
            <ol className="flex items-center gap-2">
              <li className="text-fg-subtle">{workspaceName ?? meta.product}</li>
              <li className="text-fg-subtle" aria-hidden>/</li>
              <li className="font-medium text-fg" aria-current="page">
                {current?.label ?? "Dashboard"}
              </li>
            </ol>
          </nav>
          <button
            type="button"
            onClick={toggleTheme}
            disabled={!themable}
            aria-pressed={theme === "studio"}
            aria-label={theme === "studio" ? "Switch to light mode" : "Switch to dark mode"}
            title={themable ? undefined : "Dark mode arrives on this page once it's redesigned"}
            className="ml-auto flex size-9 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-sunken hover:text-fg disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
          >
            {theme === "studio" ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
          </button>
          <Link
            href={meta.notifications}
            className="relative flex size-9 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-sunken hover:text-fg"
            aria-label={unreadNotifications > 0 ? `Notifications, ${unreadNotifications} unread` : "Notifications"}
          >
            <Bell className="size-[18px]" />
            {unreadNotifications > 0 && (
              <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-canvas" aria-hidden />
            )}
          </Link>
        </header>

        <main className="flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:py-8 lg:pb-10">{children}</main>
      </div>

      {/* Mobile tab bar */}
      <nav
        aria-label={`${meta.product} primary`}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-panel/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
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
                    active ? "text-accent-fg" : "text-fg-subtle"
                  )}
                >
                  <item.icon className="size-5" aria-hidden />
                  <span className="max-w-full truncate">{item.label.replace("Discover ", "")}</span>
                  {badge > 0 && (
                    <span className="absolute right-[22%] top-1.5 min-w-4 rounded-md bg-accent px-1 text-center text-[10px] font-bold text-white">
                      {badge}
                    </span>
                  )}
                  {active && <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-accent" aria-hidden />}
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
                moreActive ? "text-accent-fg" : "text-fg-subtle"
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
          <div className="absolute inset-0 bg-black/50" onClick={() => setMoreOpen(false)} aria-hidden />
          <div className="pl-rise absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-line bg-panel p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-raised">
            <div className="mb-1 flex items-center justify-between px-2.5">
              <p className="text-[13px] font-semibold text-fg">{workspaceName ?? meta.product}</p>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-lg p-2 text-fg-muted hover:bg-sunken"
                aria-label="Close"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="flex flex-col gap-0.5">
              {secondary.map(navLink)}
              <Link
                href={meta.notifications}
                className="flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-fg-muted hover:bg-sunken"
              >
                <Bell className="size-4 text-fg-subtle" aria-hidden /> Notifications
                {unreadNotifications > 0 && (
                  <span className="tabular ml-auto rounded-md bg-accent px-1.5 text-[11px] font-semibold text-white">
                    {unreadNotifications}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={signOut}
                disabled={signingOut}
                className="flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-medium text-fg-muted hover:bg-sunken"
              >
                <LogOut className="size-4 text-fg-subtle" aria-hidden /> {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
