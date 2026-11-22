import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

/** A grey block where content is loading. Decorative: the region says aria-busy. */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn("animate-pulse rounded-md bg-field", className)}
      {...props}
    />
  );
}
