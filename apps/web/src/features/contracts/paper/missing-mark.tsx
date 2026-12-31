import type { ReactNode } from "react";

/** A gap in a draft, where something still has to be written. */
export function MissingMark({ children }: { children: ReactNode }) {
  return <mark className="rounded-sm bg-warn-soft px-1.5 text-warn">{children}</mark>;
}
