import type { ReactNode } from "react";

/** A titled part of the lead sheet. */
export function LeadSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-2.5">
      <h3 className="text-xs font-extrabold tracking-wide text-ink-muted uppercase">{title}</h3>
      {children}
    </section>
  );
}
