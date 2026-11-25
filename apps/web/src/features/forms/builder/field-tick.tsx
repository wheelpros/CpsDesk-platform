import { cn } from "@/shared/lib/cn";

/** A tick that draws itself when its field is complete. */
export function FieldTick({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("draw-tick size-5 shrink-0 stroke-success", className)}
      aria-hidden
    >
      <path pathLength="1" d="M5 12l5 5 9-10" />
    </svg>
  );
}
