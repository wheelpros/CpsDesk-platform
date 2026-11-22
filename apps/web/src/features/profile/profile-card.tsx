import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

interface ProfileCardProps {
  title: string;
  hint?: string;
  children: ReactNode;
  className?: string;
  id?: string;
}

/** One card of Profile & Settings, as the original profile.html: a title, a line under it, then the fields. */
export function ProfileCard({ title, hint, children, className, id }: ProfileCardProps) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn(
        "mb-4.5 rounded-panel bg-surface px-4 py-5.5 shadow-card tablet:px-6 dark:border dark:border-line dark:shadow-none",
        className,
      )}
    >
      <h2 id={headingId} className="text-[17px] font-bold">
        {title}
      </h2>
      {hint && <p className="mt-1 mb-4 text-xs text-ink-muted">{hint}</p>}
      {children}
    </section>
  );
}
