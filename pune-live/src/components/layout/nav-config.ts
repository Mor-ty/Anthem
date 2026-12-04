import {
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CalendarSearch,
  LayoutDashboard,
  MailCheck,
  MailOpen,
  Store,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

export type ShellRole = "artist" | "venue";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown as a count badge when > 0. */
  badge?: "invitations";
  /** Appears in the mobile bottom tab bar (the rest live under "More"). */
  primary?: boolean;
  /** Sidebar section heading. */
  group?: string;
}

export const NAV: Record<ShellRole, NavItem[]> = {
  artist: [
    { href: "/artist/dashboard", label: "Overview", icon: LayoutDashboard, primary: true },
    { href: "/artist/dashboard/events", label: "Discover Events", icon: CalendarSearch, primary: true },
    { href: "/artist/dashboard/invitations", label: "Invitations", icon: MailOpen, badge: "invitations", primary: true },
    { href: "/artist/dashboard/availability", label: "Availability", icon: CalendarClock, primary: true },
    { href: "/artist/dashboard/bookings", label: "Bookings", icon: CalendarDays, group: "Career" },
    { href: "/artist/dashboard/profile", label: "Profile", icon: User, group: "Career" },
  ],
  venue: [
    { href: "/venue/dashboard", label: "Overview", icon: LayoutDashboard, primary: true },
    { href: "/venue/dashboard/artists", label: "Discover Artists", icon: Users, primary: true },
    { href: "/venue/dashboard/events", label: "Events", icon: CalendarPlus, primary: true },
    { href: "/venue/dashboard/invitations", label: "Invitations", icon: MailCheck, badge: "invitations", primary: true },
    { href: "/venue/profile", label: "Venue profile", icon: Store, group: "Business" },
  ],
};

export const ROLE_META: Record<
  ShellRole,
  { label: string; product: string; defaultTheme: "light" | "dark"; login: string; notifications: string; home: string }
> = {
  artist: {
    label: "Artist",
    product: "Artist Studio",
    defaultTheme: "dark",
    login: "/artist/login",
    notifications: "/artist/dashboard/notifications",
    home: "/artist/dashboard",
  },
  venue: {
    label: "Venue",
    product: "Venue Console",
    defaultTheme: "light",
    login: "/venue/login",
    notifications: "/venue/dashboard/notifications",
    home: "/venue/dashboard",
  },
};

/**
 * Pages rebuilt on the workspace tokens, so they render correctly in both
 * light and dark. Every other page stays light until it is migrated.
 */
export const THEMED_ROUTES = ["/venue/dashboard"];

export function isThemedRoute(pathname: string): boolean {
  return THEMED_ROUTES.includes(pathname);
}

export function isNavActive(pathname: string, href: string, role: ShellRole): boolean {
  if (href === ROLE_META[role].home) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function activeNavItem(pathname: string, role: ShellRole): NavItem | undefined {
  // Longest matching href wins so /events/[id] maps to Events, not Overview.
  return [...NAV[role]]
    .filter((i) => isNavActive(pathname, i.href, role))
    .sort((a, b) => b.href.length - a.href.length)[0];
}
