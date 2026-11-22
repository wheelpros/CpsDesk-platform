import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

/*
 * shadcn/ui Card, restyled as the original portal's panel: a white sheet with
 * a soft shadow (a hairline border in the dark theme), header rows divided
 * by a line.
 */

export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      data-slot="card"
      className={cn(
        "overflow-hidden rounded-panel bg-surface text-ink shadow-card dark:border dark:border-line dark:shadow-none",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-5 tablet:px-6",
        className,
      )}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2
      data-slot="card-title"
      className={cn("flex items-center gap-2 text-[17px] font-bold", className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      data-slot="card-description"
      className={cn("mt-1 text-[13px] text-ink-muted", className)}
      {...props}
    />
  );
}

/** The header's end: actions such as Edit or Delete. */
export function CardAction({ className, ...props }: ComponentProps<"div">) {
  return (
    <div data-slot="card-action" className={cn("flex flex-wrap gap-2", className)} {...props} />
  );
}

export function CardContent({ className, ...props }: ComponentProps<"div">) {
  return (
    <div data-slot="card-content" className={cn("px-4 py-5 tablet:px-6", className)} {...props} />
  );
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex flex-wrap items-center gap-3 border-t border-line px-4 py-3.5 tablet:px-6",
        className,
      )}
      {...props}
    />
  );
}
