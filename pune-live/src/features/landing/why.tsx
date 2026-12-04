import { CalendarCheck2, IndianRupee, LifeBuoy, ShieldCheck } from "lucide-react";

const ITEMS = [
  {
    icon: ShieldCheck,
    title: "Every artist is reviewed",
    body: "Profiles go through admin review before venues can see them. Pending and suspended acts stay hidden.",
  },
  {
    icon: CalendarCheck2,
    title: "Availability, without the guesswork",
    body: "Venues see who has marked a date unavailable before inviting. Artists can still say yes if plans changed.",
  },
  {
    icon: IndianRupee,
    title: "Budget and format up front",
    body: "Every event request lists the budget, set length, genre and sound setup, so artists don't ask twice.",
  },
  {
    icon: LifeBuoy,
    title: "Gig Rescue",
    body: "When a confirmed act cancels, we'll surface available replacements fast.",
    soon: true,
  },
];

export function Why() {
  return (
    <section id="why" className="scroll-mt-20 bg-cream-100 py-16 sm:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-600">Why Pune Live</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
            Less chasing. More music.
          </h2>
        </div>
        <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {ITEMS.map((it, i) => (
            <li key={it.title} className="pl-rise flex gap-4" style={{ ["--i" as string]: i }}>
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <it.icon className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-900">
                  {it.title}
                  {it.soon && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      Coming next
                    </span>
                  )}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-600">{it.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
