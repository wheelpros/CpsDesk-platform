import type { StatusCounts } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { STATUS_DOT, STATUSES } from "../status-tone";
import { statusSegments } from "./chart-geometry";

/**
 * Tasks by status: one bar split New, In progress, Done, each block naming
 * its count and share on hover or focus, the total at the end and a legend
 * underneath. Blocks run in the reading direction.
 */
export function StatusBar({ counts }: { counts: StatusCounts }) {
  const { t } = useTranslation();
  const total = counts.todo + counts.in_progress + counts.done;
  const segments = statusSegments(counts);
  return (
    <section
      aria-labelledby="status-bar-title"
      className="grid gap-3.5 rounded-panel bg-surface p-4 shadow-card tablet:px-6 tablet:py-5 dark:border dark:border-line dark:shadow-none"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="status-bar-title" className="text-[15px] font-bold">
          {t("dashboard.legend.title")}
        </h2>
        <span className="text-[13px] text-ink-muted tabular-nums">
          {t("dashboard.bar.total", { count: total })}
        </span>
      </div>
      <div
        role="group"
        aria-label={t("dashboard.bar.label", {
          todo: counts.todo,
          inProgress: counts.in_progress,
          done: counts.done,
        })}
        className="flex h-7 gap-0.5 overflow-hidden rounded-[4px] bg-field"
      >
        {segments.map((segment) => {
          const label = t("dashboard.bar.block", {
            status: t(`dashboard.status.${segment.status}`),
            count: segment.value,
            percent: segment.percent,
          });
          return (
            <Tooltip key={segment.status}>
              <TooltipTrigger asChild>
                <div
                  role="img"
                  aria-label={label}
                  tabIndex={0}
                  className={cn(
                    "grid min-w-1 place-items-center rounded-[4px] outline-none focus-visible:ring-3 focus-visible:ring-focus/40",
                    STATUS_DOT[segment.status],
                  )}
                  style={{ flexGrow: segment.value, flexBasis: 0 }}
                >
                  {segment.labelled && (
                    <span className="rounded-sm bg-surface/90 px-1 text-[11px] leading-4 font-bold text-ink tabular-nums">
                      {t("dashboard.bar.percent", { percent: segment.percent })}
                    </span>
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent>{label}</TooltipContent>
            </Tooltip>
          );
        })}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
        {STATUSES.map((status) => (
          <li key={status} className="flex items-center gap-2 text-[13px] text-ink-muted">
            <span aria-hidden className={cn("size-2.5 rounded-full", STATUS_DOT[status])} />
            {t(`dashboard.status.${status}`)}
            <span className="font-bold text-ink tabular-nums">{counts[status]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
