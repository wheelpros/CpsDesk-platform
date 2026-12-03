import type { ReactNode } from "react";

interface FilesBlockProps {
  title: string;
  hint?: string;
  children: ReactNode;
}

/** A titled group of uploads, with an optional line about them. */
export function FilesBlock({ title, hint, children }: FilesBlockProps) {
  return (
    <div className="grid gap-3">
      <div className="grid gap-1">
        <h3 className="text-[13px] font-bold">{title}</h3>
        {hint && <p className="text-xs text-ink-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
