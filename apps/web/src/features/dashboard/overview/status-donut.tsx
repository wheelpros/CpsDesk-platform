import type { StatusCounts } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { STATUS_STROKE, STATUSES } from "../status-tone";
import {
  DONUT_CENTRE,
  DONUT_RADIUS,
  DONUT_STROKE,
  DONUT_VIEWBOX,
  donutArcs,
  gapUnits,
} from "./donut-arcs";

const SIZE_PX = 150;

interface StatusDonutProps {
  counts: StatusCounts;
  /** Under the total in the middle: "Total tasks" or "Team tasks". */
  caption: string;
}

/**
 * The share of tasks in each status, as the original portal's donut: the
 * total in the middle, one slice per status with a 2px gap, each naming its
 * count and share on hover or focus. In Arabic it runs the other way round,
 * as the page does.
 */
export function StatusDonut({ counts, caption }: StatusDonutProps) {
  const { t } = useTranslation();
  const total = counts.todo + counts.in_progress + counts.done;
  const arcs = donutArcs(
    STATUSES.map((key) => ({ key, value: counts[key] })),
    gapUnits(SIZE_PX),
  );
  return (
    <div
      role="group"
      aria-label={t("dashboard.donut.label", {
        total,
        todo: counts.todo,
        inProgress: counts.in_progress,
        done: counts.done,
      })}
      className="relative size-37.5 shrink-0"
    >
      <svg
        viewBox={`0 0 ${DONUT_VIEWBOX} ${DONUT_VIEWBOX}`}
        className="size-full overflow-visible rtl:-scale-x-100"
      >
        <g transform={`rotate(-90 ${DONUT_CENTRE} ${DONUT_CENTRE})`}>
          <circle
            cx={DONUT_CENTRE}
            cy={DONUT_CENTRE}
            r={DONUT_RADIUS}
            fill="none"
            strokeWidth={DONUT_STROKE}
            className="stroke-chart-track"
          />
          {arcs.map((arc) => {
            const label = t("dashboard.donut.slice", {
              status: t(`dashboard.status.${arc.key}`),
              count: arc.value,
              percent: arc.percent,
            });
            return (
              <Tooltip key={arc.key}>
                <TooltipTrigger asChild>
                  <circle
                    role="img"
                    aria-label={label}
                    tabIndex={0}
                    cx={DONUT_CENTRE}
                    cy={DONUT_CENTRE}
                    r={DONUT_RADIUS}
                    fill="none"
                    strokeWidth={DONUT_STROKE}
                    strokeDasharray={arc.dashArray}
                    strokeDashoffset={arc.dashOffset}
                    className={cn(
                      STATUS_STROKE[arc.key],
                      "outline-none transition-[stroke-width] hover:[stroke-width:6.5] focus-visible:[stroke-width:6.5]",
                    )}
                  />
                </TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
              </Tooltip>
            );
          })}
        </g>
      </svg>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 grid place-content-center text-center"
      >
        <strong className="text-[28px] leading-none font-extrabold tabular-nums">{total}</strong>
        <span className="mt-1 text-[11px] text-ink-muted">{caption}</span>
      </div>
    </div>
  );
}
