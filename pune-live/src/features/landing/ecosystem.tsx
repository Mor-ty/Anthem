import { ArrowLeftRight } from "lucide-react";

const ARTIST_STEPS = [
  { title: "Build your profile", body: "Genres, formats, pricing, portfolio. Our team reviews it before you're listed." },
  { title: "Discover events", body: "Browse real requests from Pune venues. Filter by date, genre and budget." },
  { title: "Reply to invitations", body: "Accept or decline in one tap. Your calendar stays under your control." },
];

const VENUE_STEPS = [
  { title: "Post an event", body: "Date, budget, format and sound setup, in a short guided form." },
  { title: "Find artists", body: "Browse verified acts and see who has marked your date unavailable." },
  { title: "Invite and track", body: "Shortlist several artists, send invitations, follow every reply." },
];

function Steps({ steps, dark }: { steps: typeof ARTIST_STEPS; dark?: boolean }) {
  return (
    <ol className="mt-6 flex flex-col gap-5">
      {steps.map((s, i) => (
        <li key={s.title} className="flex gap-4">
          <span
            className={
              "flex size-8 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold " +
              (dark ? "bg-violet-600 text-cream-50" : "bg-ink-900 text-cream-50")
            }
          >
            {i + 1}
          </span>
          <div>
            <p className={"font-semibold " + (dark ? "text-cream-50" : "text-ink-900")}>{s.title}</p>
            <p className={"mt-0.5 text-sm leading-relaxed " + (dark ? "text-ink-300" : "text-ink-500")}>{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Ecosystem() {
  return (
    <section id="how-it-works" className="scroll-mt-20 bg-cream-50 py-16 sm:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-600">How it works</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
            Two sides, one stage.
          </h2>
          <p className="mt-3 text-ink-600">
            Artists discover opportunities. Venues discover talent. They meet through invitations,
            and an accepted invitation is the start of a booking, not a surprise.
          </p>
        </div>

        <div className="relative mt-10 grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl border border-ink-100 bg-white p-6 shadow-[var(--shadow-card)] sm:p-8">
            <p className="text-sm font-semibold text-violet-700">For artists</p>
            <h3 className="mt-1 font-display text-2xl font-semibold text-ink-900">Find your next gig</h3>
            <Steps steps={ARTIST_STEPS} />
          </div>
          <div className="rounded-3xl bg-ink-950 p-6 text-cream-50 shadow-[var(--shadow-pop)] sm:p-8">
            <p className="text-sm font-semibold text-violet-300">For venues</p>
            <h3 className="mt-1 font-display text-2xl font-semibold">Fill the room with the right sound</h3>
            <Steps steps={VENUE_STEPS} dark />
          </div>
          <span
            className="absolute left-1/2 top-1/2 hidden size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-cream-50 bg-violet-600 text-cream-50 shadow-lg md:flex"
            aria-hidden
          >
            <ArrowLeftRight className="size-5" />
          </span>
        </div>
      </div>
    </section>
  );
}
