import Link from "next/link";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Dependency-free dropdown built on <details>: keyboard accessible, works
 * without JavaScript, closes when another menu opens.
 */
export function HeaderMenu({
  label,
  items,
  primary = false,
  align = "right",
}: {
  label: string;
  items: Array<{ href: string; label: string; hint?: string }>;
  primary?: boolean;
  align?: "left" | "right";
}) {
  return (
    <details className="group relative">
      <summary
        className={cn(
          "flex h-9 cursor-pointer list-none items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm font-medium transition-colors sm:px-4 [&::-webkit-details-marker]:hidden",
          primary
            ? "bg-violet-600 text-cream-50 shadow-sm hover:bg-violet-700"
            : "text-ink-700 hover:bg-cream-200/70"
        )}
      >
        {label}
        <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <ul
        className={cn(
          "pl-rise absolute top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-ink-100 bg-white p-1.5 shadow-[var(--shadow-pop)]",
          align === "right" ? "right-0" : "left-0"
        )}
      >
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="block rounded-xl px-3 py-2.5 transition-colors hover:bg-cream-100">
              <span className="block text-sm font-semibold text-ink-900">{i.label}</span>
              {i.hint && <span className="block text-xs text-ink-500">{i.hint}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
