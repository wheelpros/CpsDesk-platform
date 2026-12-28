import type { ReactNode } from "react";

interface FactProps {
  label: string;
  className?: string;
  children: ReactNode;
}

/** One line of a description list: what it is, and its value. */
export function Fact({ label, className, children }: FactProps) {
  return (
    <div className={className}>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}
