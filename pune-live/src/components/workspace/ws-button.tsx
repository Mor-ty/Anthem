import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Workspace buttons: 8px radius, 32/36px heights, surface-aware colours.
 * (The marketing site keeps its pill-shaped Button.)
 */
const wsButton = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-[13px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-accent text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.15)] hover:bg-accent-hover",
        secondary: "border border-line-strong bg-panel text-fg shadow-panel hover:bg-sunken",
        ghost: "text-fg-muted hover:bg-sunken hover:text-fg",
      },
      size: { sm: "h-8 px-2.5", md: "h-9 px-3.5" },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  }
);

export function WsButton({
  className,
  variant,
  size,
  asChild,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof wsButton> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(wsButton({ variant, size }), className)} {...props} />;
}
