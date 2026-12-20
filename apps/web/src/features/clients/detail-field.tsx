import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

interface DetailFieldProps {
  label: ReactNode;
  children: ReactNode;
  wide?: boolean;
}

/** One read-only field of a details panel: its label over its value, or a dash when empty. */
export function DetailField({ label, children, wide }: DetailFieldProps) {
  return (
    <div className={cn("min-w-0", wide && "tablet:col-span-2")}>
      <dt className="mb-1.5 text-xs font-bold text-ink-muted">{label}</dt>
      <dd className="m-0 break-words">{children ?? <span className="text-ink-muted">—</span>}</dd>
    </div>
  );
}

/** The two-column grid details sit in; one column on a phone. */
export function DetailGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <dl
      className={cn("grid gap-x-7 gap-y-4.5 px-4 py-5 tablet:grid-cols-2 tablet:px-6", className)}
    >
      {children}
    </dl>
  );
}
