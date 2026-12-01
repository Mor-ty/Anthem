import Link from "next/link";

import { Button } from "@/components/ui/button";

export function CtaBand() {
  return (
    <section className="bg-cream-50 py-20 sm:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-ink-900 px-6 py-14 text-center text-cream-50 sm:px-12">
          <div className="glow-violet pointer-events-none absolute inset-0" aria-hidden />
          <div className="texture-grain pointer-events-none absolute inset-0" aria-hidden />
          <div className="relative">
            <h2 className="mx-auto max-w-xl font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to take the stage?
            </h2>
            <p className="mx-auto mt-4 max-w-md text-ink-300">
              Create your artist profile in minutes and start receiving booking
              requests from venues across Pune.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" asChild>
                <Link href="/artist/signup">Get started free</Link>
              </Button>
              <Button size="lg" variant="outline-light" asChild>
                <Link href="/artist/login">I already have an account</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
