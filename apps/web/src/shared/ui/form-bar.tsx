import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

interface FormBarProps {
  className?: string;
  /** Back or Cancel, at the start. */
  start: ReactNode;
  /** What saves, sends or moves on, at the end. */
  children: ReactNode;
}

/** A form's buttons, pinned to the bottom on phones. */
export function FormBar({ start, children, className }: FormBarProps) {
  return (
    <div
      data-slot="form-bar"
      className={cn(
        "flex items-center gap-2 border-t border-line bg-canvas py-3 max-tablet:fixed max-tablet:inset-x-0 max-tablet:bottom-0 max-tablet:z-20 max-tablet:px-4 max-[22.5rem]:px-2",
        className,
      )}
    >
      {start}
      <div className="ms-auto flex items-center gap-2">{children}</div>
    </div>
  );
}
