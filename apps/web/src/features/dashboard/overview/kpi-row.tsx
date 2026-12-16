import type { StatusCounts, WorkTrend } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Sparkline } from "./sparkline";

export interface KpiFigures {
  counts: StatusCounts;
  overdue: number;
  trend: WorkTrend;
  doneThisWeek: number;
  doneLastWeek: number;
}

interface Kpi {
  key: string;
  label: string;
  value: number;
  caption: string;
  series: readonly number[];
  dot: string;
  danger?: boolean;
  /** A small "+3" beside the label when this week beats the last. */
  rise?: number;
}

/** Open, In progress, Done this week and Overdue: each a number with its last eight weeks. */
export function KpiRow({ counts, overdue, trend, doneThisWeek, doneLastWeek }: KpiFigures) {
  const { t } = useTranslation();
  const change = doneThisWeek - doneLastWeek;
  const kpis: Kpi[] = [
    {
      key: "open",
      label: t("dashboard.kpi.open"),
      value: counts.todo + counts.in_progress,
      caption: t("dashboard.kpi.openCaption"),
      series: trend.open,
      dot: "bg-chart-new",
    },
    {
      key: "in-progress",
      label: t("dashboard.status.in_progress"),
      value: counts.in_progress,
      caption: t("dashboard.kpi.inProgressCaption"),
      series: trend.inProgress,
      dot: "bg-chart-progress",
    },
    {
      key: "done",
      label: t("dashboard.kpi.doneThisWeek"),
      value: doneThisWeek,
      caption:
        change > 0
          ? t("dashboard.kpi.more", { count: change })
          : change < 0
            ? t("dashboard.kpi.fewer", { count: -change })
            : t("dashboard.kpi.same"),
      series: trend.done,
      dot: "bg-chart-done",
      rise: change > 0 ? change : undefined,
    },
    {
      key: "overdue",
      label: t("dashboard.overdue"),
      value: overdue,
      caption: t("dashboard.kpi.overdueCaption"),
      series: trend.overdue,
      dot: "bg-chart-overdue",
      danger: true,
    },
  ];
  return (
    <ul aria-label={t("dashboard.kpi.label")} className="grid grid-cols-2 gap-3 wide:grid-cols-4">
      {kpis.map((kpi) => (
        <li
          key={kpi.key}
          className="row-span-3 grid grid-cols-1 grid-rows-subgrid gap-1.5 rounded-panel bg-surface p-4 shadow-card dark:border dark:border-line dark:shadow-none"
        >
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-xs hyphens-auto wrap-anywhere font-bold text-ink-muted">
              {kpi.label}
            </span>
            {kpi.rise !== undefined && (
              <span className="rounded-full bg-success-soft px-1.5 py-0.5 text-[11px] font-extrabold text-success tabular-nums">
                {t("dashboard.kpi.rise", { count: kpi.rise })}
              </span>
            )}
          </span>
          <span className="flex flex-col gap-2 tablet:flex-row tablet:items-end tablet:justify-between">
            <span
              className={cn(
                "text-[28px] leading-none font-extrabold tabular-nums",
                kpi.danger && "text-danger",
              )}
            >
              {kpi.value}
            </span>
            <Sparkline
              values={kpi.series}
              dotClass={kpi.dot}
              className="w-full tablet:w-24 tablet:shrink-0"
            />
          </span>
          <span className="text-xs hyphens-auto wrap-anywhere text-ink-muted">{kpi.caption}</span>
        </li>
      ))}
    </ul>
  );
}
