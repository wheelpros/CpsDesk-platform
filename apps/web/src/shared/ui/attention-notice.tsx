import type { LucideIcon } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

interface AttentionNoticeProps {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  /** A small button to where it is dealt with. */
  action: ReactNode;
  className?: string;
}

/** On a dashboard: something that waits for this person, with the way to it. */
export function AttentionNotice(props: AttentionNoticeProps) {
  const { icon: Icon, title, children, action, className } = props;
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-card border border-warn/40 bg-warn-soft/40 px-4 py-3.5 tablet:px-6",
        className,
      )}
    >
      <Icon className="size-5 text-warn" aria-hidden />
      <div className="grid min-w-0 flex-1 gap-0.5">
        <h2 id={titleId} className="font-bold">
          {title}
        </h2>
        <p className="text-[13px] wrap-anywhere text-ink-muted">{children}</p>
      </div>
      {action}
    </section>
  );
}
