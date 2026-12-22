import type { StatusCounts } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";

export interface KpiFigures {
  counts: StatusCounts;
  overdue: number;
  doneThisWeek: number;
  doneLastWeek: number;
}

interface Kpi {
  key: string;
  label: string;
  value: number;
  caption: string;
  danger?: boolean;
  /** A small "+3" beside the label when this week beats the last. */
  rise?: number;
}

/** Open, In progress, Done this week and Overdue: each a number with a line on what it counts. */
export function KpiRow({ counts, overdue, doneThisWeek, doneLastWeek }: KpiFigures) {
  const { t } = useTranslation();
  const change = doneThisWeek - doneLastWeek;
  const kpis: Kpi[] = [
    {
      key: "open",
      label: t("dashboard.kpi.open"),
      value: counts.todo + counts.in_progress,
      caption: t("dashboard.kpi.openCaption"),
    },
    {
      key: "in-progress",
      label: t("dashboard.status.in_progress"),
      value: counts.in_progress,
      caption: t("dashboard.kpi.inProgressCaption"),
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
      rise: change > 0 ? change : undefined,
    },
    {
      key: "overdue",
      label: t("dashboard.overdue"),
      value: overdue,
      caption: t("dashboard.kpi.overdueCaption"),
      danger: true,
    },
  ];
  return (
    <ul aria-label={t("dashboard.kpi.label")} className="grid auto-rows-fr grid-cols-2 gap-3">
      {kpis.map((kpi) => (
        <li
          key={kpi.key}
          className="flex min-w-0 flex-col items-center justify-center gap-2 rounded-panel bg-surface p-4 text-center shadow-card dark:border dark:border-line dark:shadow-none"
        >
          <span className="flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span className="text-xs hyphens-auto wrap-anywhere font-bold text-ink-muted">
              {kpi.label}
            </span>
            {kpi.rise !== undefined && (
              <span className="rounded-full bg-success-soft px-1.5 py-0.5 text-[11px] font-extrabold text-success tabular-nums">
                {t("dashboard.kpi.rise", { count: kpi.rise })}
              </span>
            )}
          </span>
          <span
            className={cn(
              "text-[28px] leading-none font-extrabold tabular-nums",
              kpi.danger && "text-danger",
            )}
          >
            {kpi.value}
          </span>
          <span className="max-w-full text-xs hyphens-auto wrap-anywhere text-ink-muted">
            {kpi.caption}
          </span>
        </li>
      ))}
    </ul>
  );
}
