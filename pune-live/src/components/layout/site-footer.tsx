import Link from "next/link";
import { MapPin } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { CopyrightYear } from "@/components/layout/copyright-year";

const columns = [
  {
    title: "Artists",
    links: [
      { href: "/artist/signup", label: "Join Pune Live" },
      { href: "/artist/login", label: "Artist login" },
    ],
  },
  {
    title: "Venues",
    links: [
      { href: "/venue/signup", label: "Register your venue" },
      { href: "/venue/login", label: "Venue login" },
    ],
  },
  {
    title: "Product",
    links: [
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#why", label: "Why Pune Live" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-ink-800 bg-ink-950 text-ink-300">
      <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="flex flex-col gap-4">
            <Logo tone="light" />
            <p className="max-w-xs text-sm leading-relaxed text-ink-400">
              The live music booking platform for Pune — artists, venues and the
              crowds in between.
            </p>
            <p className="inline-flex items-center gap-1.5 text-xs text-ink-500">
              <MapPin className="size-3.5" /> Made for Pune, India
            </p>
          </div>
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-ink-500">
                {col.title}
              </h3>
              {col.links.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="text-sm text-ink-300 transition-colors hover:text-cream-50"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-ink-800 pt-6 text-xs text-ink-500 sm:flex-row sm:items-center">
          <p>© <CopyrightYear /> Pune Live. All rights reserved.</p>
          <p>Built in Pune for the live music scene.</p>
        </div>
      </div>
    </footer>
  );
}
