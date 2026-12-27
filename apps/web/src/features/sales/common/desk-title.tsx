import type { ReactNode } from "react";

/** A page's title as the website draws its headings, with how things stand under it. */
export function DeskTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="grid gap-1.5">
      <h1 className="flex items-center gap-3 font-heading text-[28px] leading-tight text-balance tablet:gap-4 tablet:text-[40px]">
        <span aria-hidden className="size-3.5 shrink-0 bg-accent tablet:size-4.5" />
        {title}
      </h1>
      <p aria-live="polite" className="min-h-6 text-base text-ink-muted">
        {children}
      </p>
    </header>
  );
}
