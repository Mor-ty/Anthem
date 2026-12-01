import Link from "next/link";
import { ArrowLeft, Music2 } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { CopyrightYear } from "@/components/layout/copyright-year";

export default function ArtistAuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-cream-50">
      {/* Brand panel */}
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-ink-950 p-10 text-cream-50 lg:flex xl:p-14">
        <div className="glow-violet pointer-events-none absolute inset-0" aria-hidden />
        <div className="texture-grain pointer-events-none absolute inset-0" aria-hidden />

        <Logo tone="light" className="relative" />

        <div className="relative">
          <Music2 className="size-10 text-violet-400" />
          <blockquote className="mt-6 font-serif-accent text-3xl italic leading-snug text-cream-100 xl:text-4xl">
            “The stage is set. All that&apos;s missing is you.”
          </blockquote>
          <p className="mt-4 text-sm text-ink-400">
            Join Pune&apos;s home for live music — where artists get booked and
            venues get sound.
          </p>
        </div>

        <p className="relative text-xs text-ink-500">
          © <CopyrightYear /> Pune Live · Pune, India
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex flex-1 flex-col">
        <div className="flex items-center justify-between px-4 py-5 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 transition-colors hover:text-ink-900"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </Link>
          <span className="font-display text-sm font-semibold text-ink-400 lg:hidden">
            Artist account
          </span>
          <span className="hidden lg:block" />
        </div>

        <div className="flex flex-1 items-center justify-center px-4 pb-12">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
