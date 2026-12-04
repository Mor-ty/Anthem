import { cn } from "@/lib/utils";
import { TONE_DOT, type Tone } from "@/components/workspace/stage-badge";

export interface PipelineStage {
  key: string;
  label: string;
  count: number;
  tone: Tone;
  description?: string;
}

/** Segmented bar + legend. Shows where every event sits in the booking flow. */
export function Pipeline({ stages, unit = "events" }: { stages: PipelineStage[]; unit?: string }) {
  const total = stages.reduce((n, s) => n + s.count, 0);
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-baseline gap-2">
        <span className="tabular text-2xl font-semibold tracking-tight text-fg">{total}</span>
        <span className="text-xs text-fg-subtle">{unit} in the pipeline</span>
      </div>
      <div
        className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-sunken"
        role="img"
        aria-label={stages.map((s) => `${s.label}: ${s.count}`).join(", ")}
      >
        {total > 0 &&
          stages
            .filter((s) => s.count > 0)
            .map((s) => (
              <span
                key={s.key}
                className={cn("h-full first:rounded-l-full last:rounded-r-full", TONE_DOT[s.tone])}
                style={{ width: `${(s.count / total) * 100}%` }}
              />
            ))}
      </div>
      <ul className="flex flex-col">
        {stages.map((s) => (
          <li key={s.key} className="flex items-center gap-3 border-t border-line py-2.5 first:border-t-0 first:pt-0">
            <span className={cn("size-2 shrink-0 rounded-sm", TONE_DOT[s.tone])} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-fg">{s.label}</p>
              {s.description && <p className="truncate text-xs text-fg-subtle">{s.description}</p>}
            </div>
            <span className="tabular text-[13px] font-semibold text-fg">{s.count}</span>
            <span className="tabular w-10 text-right text-xs text-fg-subtle">
              {total ? Math.round((s.count / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
