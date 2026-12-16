import type { ReactNode } from "react";

interface FixedFieldProps {
  label: string;
  hint: string;
  children: ReactNode;
}

/** A value the reader can't change here, as text rather than a box that looks editable. */
export function FixedField({ label, hint, children }: FixedFieldProps) {
  return (
    <dl>
      <dt className="mb-2 text-sm font-semibold text-ink">{label}</dt>
      <dd className="text-start text-sm break-words text-ink">{children}</dd>
      <dd className="mt-1.5 text-xs text-ink-muted">{hint}</dd>
    </dl>
  );
}
