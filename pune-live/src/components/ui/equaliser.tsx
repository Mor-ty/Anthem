import { cn } from "@/lib/utils";

const HEIGHTS = [38, 62, 90, 54, 100, 72, 46, 84, 58, 34, 70, 48];

/** Decorative animated equaliser bars: the brand's one piece of musical motion. */
export function Equaliser({
  className,
  bars = 12,
}: {
  className?: string;
  bars?: number;
}) {
  return (
    <div className={cn("pl-eq flex items-end gap-1.5", className)} aria-hidden>
      {HEIGHTS.slice(0, bars).map((h, i) => (
        <span
          key={i}
          style={{ height: `${h}%`, ["--i" as string]: i }}
          className="w-1.5 rounded-full bg-gradient-to-t from-violet-700 to-violet-300"
        />
      ))}
    </div>
  );
}
