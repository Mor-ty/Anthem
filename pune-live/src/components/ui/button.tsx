import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-cream-50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-violet-600 text-cream-50 shadow-sm hover:bg-violet-700 active:bg-violet-800",
        secondary:
          "bg-ink-800 text-cream-100 hover:bg-ink-700",
        outline:
          "border border-ink-200 bg-transparent text-ink-800 hover:border-ink-400 hover:bg-cream-100",
        ghost: "text-ink-700 hover:bg-cream-200/60 hover:text-ink-900",
        link: "text-violet-700 underline-offset-4 hover:underline",
        "outline-light":
          "border border-ink-600 bg-transparent text-ink-100 hover:border-ink-400 hover:bg-ink-800",
        "ghost-light": "text-ink-200 hover:bg-ink-800 hover:text-cream-50",
      },
      size: {
        default: "h-10 px-5",
        sm: "h-8 px-3.5 text-xs",
        lg: "h-12 px-7 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
