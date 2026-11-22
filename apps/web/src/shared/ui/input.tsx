import { cva, type VariantProps } from "class-variance-authority";
import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { placeholderFor } from "@/shared/lib/bidi";
import { cn } from "@/shared/lib/cn";

const inputVariants = cva(
  "w-full rounded-control border border-field-line bg-field px-3.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:ring-3 focus:ring-brand/10 aria-invalid:border-danger read-only:bg-canvas read-only:text-ink-muted",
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

type InputProps = Omit<ComponentProps<"input">, "size"> &
  VariantProps<typeof inputVariants> & {
    /** A decorative icon at the field's start, as on the original Log In page. */
    icon?: LucideIcon;
  };

// Padding on both sides: the field may type in the other direction (dir="ltr" or
// "auto"), which flips its own inline sides away from the icon on the page.
export function Input({ className, size, icon: Icon, ...props }: InputProps) {
  const input = (
    <input
      className={cn(inputVariants({ size }), Icon && "px-11.25", className)}
      {...props}
      placeholder={placeholderFor(props.dir, props.placeholder)}
    />
  );
  if (!Icon) return input;
  return (
    <div className="relative">
      <Icon
        aria-hidden
        className="pointer-events-none absolute start-3.75 top-1/2 size-4.5 -translate-y-1/2 text-ink-faint"
      />
      {input}
    </div>
  );
}
