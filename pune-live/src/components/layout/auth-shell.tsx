import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { CopyrightYear } from "@/components/layout/copyright-year";
import { Logo } from "@/components/layout/logo";
import { Equaliser } from "@/components/ui/equaliser";

const COPY = {
  artist: {
    label: "Artist account",
    quote: "The stage is set. All that’s missing is you.",
    points: ["Get found by venues across Pune", "Respond to invitations in one tap", "Keep your calendar in your control"],
  },
  venue: {
    label: "Venue account",
    quote: "The right sound for your room, any night of the week.",
    points: ["Browse verified Pune artists", "Check date availability before you invite", "Invite several artists, track every reply"],
  },
} as const;

/** Split-screen auth layout shared by artist and venue login/signup. */
export function AuthShell({
  role,
  children,
}: {
  role: keyof typeof COPY;
  children: React.ReactNode;
}) {
  const c = COPY[role];
  return (
    <div className="flex min-h-screen bg-cream-50">
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-ink-950 p-10 text-cream-50 lg:flex xl:p-14">
        <div className="glow-violet pointer-events-none absolute inset-0" aria-hidden />
        <div className="texture-grain pointer-events-none absolute inset-0" aria-hidden />
        <Logo tone="light" className="relative" />

        <div className="relative">
          <Equaliser className="mb-8 h-14" />
          <blockquote className="font-serif-accent text-3xl italic leading-snug text-cream-100 xl:text-4xl">
            “{c.quote}”
          </blockquote>
          <ul className="mt-8 flex flex-col gap-2.5 text-sm text-ink-300">
            {c.points.map((p) => (
              <li key={p} className="flex items-center gap-2.5">
                <span className="size-1.5 rounded-full bg-violet-400" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-ink-500">
          © <CopyrightYear /> Pune Live · Pune, India
        </p>
      </aside>

      <main className="flex flex-1 flex-col">
        <div className="flex items-center justify-between px-4 py-5 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 transition-colors hover:text-ink-900"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </Link>
          <span className="font-display text-sm font-semibold text-ink-400 lg:hidden">{c.label}</span>
          <span className="hidden lg:block" />
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-12">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
