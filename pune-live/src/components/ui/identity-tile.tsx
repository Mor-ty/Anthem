import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";

const PALETTE = [
  "bg-violet-600 text-cream-50",
  "bg-ink-800 text-violet-200",
  "bg-violet-900 text-cream-100",
  "bg-cream-200 text-ink-800",
] as const;

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * Deterministic monogram tile for venues and artists without imagery.
 * An honest placeholder: it shows the name, never a fake photo.
 */
export function IdentityTile({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl font-display font-bold",
        PALETTE[hash(name) % PALETTE.length],
        className ?? "size-11 text-sm"
      )}
    >
      {initials(name)}
    </span>
  );
}
