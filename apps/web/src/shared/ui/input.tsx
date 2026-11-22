import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

const inputVariants = cva(
  "w-full rounded-control border border-field-line bg-field px-3.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:ring-3 focus:ring-brand/10 aria-invalid:border-danger read-only:text-ink-muted",
  {
    variants: {
      size: {
        md: "h-10",
        lg: "h-13.5",
      },
    },
    defaultVariants: { size: "md" },
  },
);

type InputProps = Omit<ComponentProps<"input">, "size"> & VariantProps<typeof inputVariants>;

export function Input({ className, size, ...props }: InputProps) {
  return <input className={cn(inputVariants({ size }), className)} {...props} />;
}
