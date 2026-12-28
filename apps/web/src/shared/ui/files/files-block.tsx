import type { ReactNode } from "react";

interface FilesBlockProps {
  title: string;
  hint?: string;
  /** Beside the title. */
  aside?: ReactNode;
  children: ReactNode;
}

/** A titled group of uploads, with an optional line about them. */
export function FilesBlock({ title, hint, aside, children }: FilesBlockProps) {
  return (
    <div className="grid gap-3">
      <div className="grid gap-1">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h3 className="text-[13px] font-bold">{title}</h3>
          {aside}
        </div>
        {hint && <p className="text-xs text-ink-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
