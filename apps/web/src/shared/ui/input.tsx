import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-control border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-muted aria-invalid:border-danger",
        className,
      )}
      {...props}
    />
  );
}
