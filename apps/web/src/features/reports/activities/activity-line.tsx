import { Check, ChevronDown } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

interface ActivityLineProps {
  number: number;
  title: ReactNode;
  /** One line under the title while closed, such as the outcome so far. */
  summary?: string | null;
  /** What to fix, shown while closed. */
  problem?: string;
  badge?: ReactNode;
  done?: boolean;
  open: boolean;
  onToggle: () => void;
  /** Icon buttons at the top end corner. */
  tools?: ReactNode;
  children: ReactNode;
}

/**
 * One numbered activity that opens in place. The body stays mounted while
 * closed, so what was typed in it is never lost.
 */
export function ActivityLine(props: ActivityLineProps) {
  const { number, title, summary, problem, badge, done, open, onToggle, tools, children } = props;
  const bodyId = useId();
  return (
    <li className="rounded-control border border-line bg-canvas">
      <div className="flex items-start gap-2 p-3.5">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={onToggle}
          className="flex min-w-0 flex-1 items-start gap-3 rounded-lg text-start outline-none focus-visible:ring-3 focus-visible:ring-focus/30"
        >
          <ActivityNumber number={number} done={done} failed={Boolean(problem)} />
          <span className="grid min-w-0 flex-1 gap-0.5 pt-0.5">
            <span className={cn("text-sm font-bold", !open && "truncate")}>{title}</span>
            {!open && summary && (
              <span className="truncate text-[13px] text-ink-muted">
                <bdi>{summary}</bdi>
              </span>
            )}
            {!open && problem && <span className="text-[13px] text-danger">{problem}</span>}
          </span>
          {badge}
          <ChevronDown
            aria-hidden
            className={cn("mt-1 size-4 shrink-0 transition-transform", open && "rotate-180")}
          />
        </button>
        {tools}
      </div>
      <div id={bodyId} hidden={!open} className="grid gap-4 px-3.5 pb-4">
        {children}
      </div>
    </li>
  );
}

interface ActivityNumberProps {
  number: number;
  done?: boolean;
  failed?: boolean;
}

export function ActivityNumber({ number, done, failed }: ActivityNumberProps) {
  return (
    <span
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-full bg-field text-[13px] font-extrabold tabular-nums",
        done && "bg-success-soft text-success",
        failed && "bg-danger-soft text-danger",
      )}
    >
      {done && !failed ? (
        <>
          <Check aria-hidden className="size-4" />
          <span className="sr-only">{number}</span>
        </>
      ) : (
        number
      )}
    </span>
  );
}
