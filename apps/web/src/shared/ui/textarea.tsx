import type { ComponentProps } from "react";
import { placeholderFor } from "@/shared/lib/bidi";
import { cn } from "@/shared/lib/cn";

/* shadcn/ui Textarea, styled like Input. */

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "min-h-24 w-full resize-y rounded-control border border-field-line bg-field px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:ring-3 focus:ring-brand/10 aria-invalid:border-danger read-only:bg-canvas disabled:opacity-60",
        className,
      )}
      {...props}
      placeholder={placeholderFor(props.dir, props.placeholder)}
    />
  );
}
