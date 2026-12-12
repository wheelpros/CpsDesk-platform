import { cn } from "@/shared/lib/cn";

interface HeldCountProps {
  held: number;
  total: number;
  /** Read out in place of the figures, e.g. "Admin: 3 of 5 allowed". */
  label: string;
}

/** "3/5" at a glance; green when everything in the area is allowed. */
export function HeldCount({ held, total, label }: HeldCountProps) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border border-line bg-surface px-2 text-xs font-medium",
        held === total ? "text-success" : "text-ink-muted",
      )}
    >
      <span aria-hidden dir="ltr">
        {held}/{total}
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
