import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

interface FactTileProps {
  label: string;
  className?: string;
  children: ReactNode;
}

/** One fact of the strip across the top of a record's page. Sits in a dl. */
export function FactTile({ label, className, children }: FactTileProps) {
  return (
    <div
      className={cn(
        "grid content-start gap-1.5 rounded-panel bg-surface px-4 py-3 shadow-card dark:border dark:border-line dark:shadow-none",
        className,
      )}
    >
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="text-[14px] font-bold">{children}</dd>
    </div>
  );
}
