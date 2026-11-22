import * as LabelPrimitive from "@radix-ui/react-label";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

/* shadcn/ui Label: the small muted heading over a field, as on the original profile pages. */

export function Label({ className, ...props }: ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "block text-xs font-bold text-ink-muted select-none peer-disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}
