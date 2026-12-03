import type { ReactNode } from "react";

/** A form-level problem, announced as soon as it shows. */
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-control bg-danger-soft px-4 py-3 text-[13px] text-danger">
      {children}
    </p>
  );
}
