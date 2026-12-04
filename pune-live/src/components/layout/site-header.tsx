import Link from "next/link";

import { HeaderMenu } from "@/components/layout/header-menu";
import { Logo } from "@/components/layout/logo";

const navLinks = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#why", label: "Why Pune Live" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink-100/70 bg-cream-50/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-ink-600 transition-colors hover:text-ink-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <HeaderMenu
            label="Log in"
            items={[
              { href: "/artist/login", label: "Artist log in", hint: "Find gigs, manage invitations" },
              { href: "/venue/login", label: "Venue log in", hint: "Post events, invite artists" },
            ]}
          />
          <HeaderMenu
            primary
            label="Get started"
            items={[
              { href: "/artist/signup", label: "Join as an artist", hint: "Free to join" },
              { href: "/venue/signup", label: "Register your venue", hint: "Post an event, find talent" },
            ]}
          />
        </div>
      </div>
    </header>
  );
}
