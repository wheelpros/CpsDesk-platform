import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

/* shadcn/ui Badge, as the original portal's status pills. */

export const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1 rounded-full font-extrabold whitespace-nowrap [&_svg]:size-3",
  {
    variants: {
      variant: {
        success: "bg-success-soft text-success",
        warn: "bg-warn-soft text-warn",
        danger: "bg-danger-soft text-danger",
        neutral: "bg-brand-soft text-ink",
        // A count beside a heading.
        count: "bg-brand-soft px-2 py-0.5 text-ink",
      },
      size: {
        md: "px-2.75 py-1.25 text-[11px]",
        sm: "px-2 py-0.5 text-[11px]",
      },
    },
    defaultVariants: { variant: "neutral", size: "md" },
  },
);

type BadgeProps = ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean };

export function Badge({ className, variant, size, asChild = false, ...props }: BadgeProps) {
  const Component = asChild ? Slot : "span";
  return (
    <Component
      data-slot="badge"
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    />
  );
}
