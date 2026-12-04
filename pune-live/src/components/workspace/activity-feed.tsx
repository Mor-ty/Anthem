import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";
import { TONE_DOT, type Tone } from "@/components/workspace/stage-badge";

export interface ActivityItem {
  id: string;
  actor: string;
  /** Sentence after the actor's name, e.g. "accepted Friday Unplugged". */
  text: string;
  when: string;
  tone: Tone;
}

/** Chronological feed with a connecting rail. */
export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <ol className="flex flex-col px-4 py-3">
      {items.map((a, i) => (
        <li key={a.id} className="relative flex gap-3 pb-4 last:pb-0">
          {i < items.length - 1 && (
            <span className="absolute left-[13px] top-8 bottom-0 w-px bg-line" aria-hidden />
          )}
          <span className="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-sunken text-[10.5px] font-semibold text-fg-muted ring-1 ring-line">
            {initials(a.actor)}
            <span
              className={cn("absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-panel", TONE_DOT[a.tone])}
              aria-hidden
            />
          </span>
          <div className="min-w-0 pt-0.5">
            <p className="text-[13px] leading-snug text-fg-muted">
              <span className="font-medium text-fg">{a.actor}</span> {a.text}
            </p>
            <p className="mt-0.5 text-xs text-fg-subtle">{a.when}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
