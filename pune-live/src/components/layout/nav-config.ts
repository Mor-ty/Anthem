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
}

export const NAV: Record<ShellRole, NavItem[]> = {
  artist: [
    { href: "/artist/dashboard", label: "Overview", icon: LayoutDashboard, primary: true },
    { href: "/artist/dashboard/events", label: "Discover Events", icon: CalendarSearch, primary: true },
    { href: "/artist/dashboard/invitations", label: "Invitations", icon: MailOpen, badge: "invitations", primary: true },
    { href: "/artist/dashboard/availability", label: "Availability", icon: CalendarClock, primary: true },
    { href: "/artist/dashboard/bookings", label: "Bookings", icon: CalendarDays },
    { href: "/artist/dashboard/profile", label: "Profile", icon: User },
  ],
  venue: [
    { href: "/venue/dashboard", label: "Overview", icon: LayoutDashboard, primary: true },
    { href: "/venue/dashboard/artists", label: "Discover Artists", icon: Users, primary: true },
    { href: "/venue/dashboard/events", label: "Events", icon: CalendarPlus, primary: true },
    { href: "/venue/dashboard/invitations", label: "Invitations", icon: MailCheck, badge: "invitations", primary: true },
    { href: "/venue/profile", label: "Venue profile", icon: Store },
  ],
};

export const ROLE_META: Record<ShellRole, { label: string; login: string; notifications: string; home: string }> = {
  artist: {
    label: "Artist",
    login: "/artist/login",
    notifications: "/artist/dashboard/notifications",
    home: "/artist/dashboard",
  },
  venue: {
    label: "Venue",
    login: "/venue/login",
    notifications: "/venue/dashboard/notifications",
    home: "/venue/dashboard",
  },
};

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
