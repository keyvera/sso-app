import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-all duration-200 ease-in-out disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:outline-2 focus-visible:outline focus-visible:outline-offset-2 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover shadow-[var(--elevation-2)] hover:shadow-[var(--elevation-3)] active:shadow-[var(--elevation-1)] focus-visible:outline-primary",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-[var(--elevation-2)] hover:shadow-[var(--elevation-3)] active:shadow-[var(--elevation-1)] focus-visible:outline-destructive",
        outline:
          "border border-border bg-background hover:bg-accent hover:text-accent-foreground shadow-[var(--elevation-1)] hover:shadow-[var(--elevation-2)] focus-visible:outline-primary",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80 shadow-[var(--elevation-1)] focus-visible:outline-primary",
        ghost:
          "hover:bg-accent hover:text-accent-foreground focus-visible:outline-primary",
        link: "text-primary underline-offset-4 hover:underline shadow-none focus-visible:outline-primary",
      },
      size: {
        default: "h-11 px-5 rounded-md text-sm has-[>svg]:px-4",
        sm: "h-9 rounded-md gap-1.5 px-3.5 text-sm has-[>svg]:px-3",
        lg: "h-12 rounded-md px-6 text-base has-[>svg]:px-5",
        icon: "size-11 rounded-md",
        "icon-sm": "size-9 rounded-md",
        "icon-lg": "size-12 rounded-md",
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
