import Link from "next/link";
import { ArrowRight, CalendarDays, Guitar, Store, Users } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function Audiences() {
  return (
    <section id="for-artists" className="bg-cream-100 py-20 sm:py-28">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
          {/* For artists */}
          <div id="artists" className="scroll-mt-24">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-violet-600 text-cream-50">
                <Guitar className="size-5" />
              </span>
              <h2 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
                For artists
              </h2>
            </div>
            <p className="mt-4 text-ink-500">
              Whether you&apos;re a solo singer, a duo or a full band — Pune Live
              puts your act in front of venues that are actively booking.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                "A profile venues actually want to browse",
                "Direct booking requests with clear dates & fees",
                "Gig Rescue when a confirmed show falls through",
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm text-ink-700">
                  <CalendarDays className="mt-0.5 size-4 shrink-0 text-violet-600" />
                  {point}
                </li>
              ))}
            </ul>
            <Button className="mt-7" asChild>
              <Link href="/artist/signup">
                Create artist profile
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>

          {/* For venues */}
          <div id="for-venues" className="scroll-mt-24">
            <Card className="h-full border-ink-800 bg-ink-950 text-cream-50">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-violet-600 text-cream-50">
                    <Store className="size-5" />
                  </span>
                  <CardTitle className="text-cream-50">For venues</CardTitle>
                </div>
                <p className="text-sm leading-relaxed text-ink-300">
                  Restaurants, cafes and event spaces find the right act for
                  their room — and keep the calendar full.
                </p>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                <ul className="space-y-3">
                  {[
                    "Filter artists by genre, budget and availability",
                    "Send booking requests and confirm in one thread",
                    "Gig Rescue finds a replacement if an act cancels",
                  ].map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm text-ink-200">
                      <Users className="mt-0.5 size-4 shrink-0 text-violet-400" />
                      {point}
                    </li>
                  ))}
                </ul>
                <Button variant="outline-light" size="sm" asChild>
                  <Link href="/venue/signup">
                    Register your venue
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
