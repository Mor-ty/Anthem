import Link from "next/link";
import { AudioLines } from "lucide-react";

import { cn } from "@/lib/utils";

export function Logo({
  className,
  tone = "dark",
}: {
  className?: string;
  tone?: "dark" | "light";
}) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight",
        tone === "dark" ? "text-ink-900" : "text-cream-50",
        className
      )}
    >
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-lg",
          tone === "dark" ? "bg-violet-600 text-cream-50" : "bg-violet-500 text-cream-50"
        )}
      >
        <AudioLines className="size-4.5" strokeWidth={2.2} />
      </span>
      Pune<span className="text-violet-600">Live</span>
    </Link>
  );
}
