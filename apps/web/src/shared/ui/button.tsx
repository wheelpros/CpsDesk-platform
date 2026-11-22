import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control text-sm font-bold transition-colors disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-brand text-brand-ink hover:bg-brand-hover",
        secondary: "border border-field-line bg-surface text-ink hover:bg-canvas",
        ghost: "text-ink hover:bg-brand-soft",
        // The original portal's quiet action: a tinted button beside a primary one.
        soft: "bg-brand-soft text-ink hover:bg-nav-hover",
        success: "bg-success text-on-solid hover:opacity-90",
        danger: "bg-danger text-on-solid hover:opacity-90",
      },
      size: {
        md: "h-10 px-4",
        sm: "h-8 rounded-lg px-3 text-xs font-extrabold",
        icon: "size-10",
        "icon-sm": "size-8 rounded-lg",
        // The sign-in family's full-width action.
        lg: "h-14 px-6 text-[15px] font-extrabold",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
