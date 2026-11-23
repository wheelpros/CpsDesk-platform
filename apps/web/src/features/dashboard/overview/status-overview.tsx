import type { StatusCounts } from "@cpsdesk/contracts";
import { CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { STATUS_DOT, STATUSES } from "../status-tone";
import { StatCards } from "./stat-cards";
import { StatusDonut } from "./status-donut";

export type OverviewScope = "mine" | "team";

interface StatusOverviewProps {
  scope: OverviewScope;
  counts: StatusCounts;
  overdue: number;
  projects: number;
}

/** The figures above a task list: the donut with its legend, and four cards beside it. */
export function StatusOverview({ scope, counts, overdue, projects }: StatusOverviewProps) {
  return (
    <div className="mb-5.5 grid gap-4 wide:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <DonutCard scope={scope} counts={counts} overdue={overdue} />
      <StatCards scope={scope} counts={counts} projects={projects} />
    </div>
  );
}

function DonutCard({ scope, counts, overdue }: Omit<StatusOverviewProps, "projects">) {
  const { t } = useTranslation();
  const legendId = `status-legend-${scope}`;
  return (
    <section
      aria-labelledby={legendId}
      className="flex flex-col items-stretch gap-4.5 rounded-panel bg-surface p-4.5 shadow-card tablet:flex-row tablet:items-center tablet:gap-7 tablet:px-6.5 tablet:py-5.5 dark:border dark:border-line dark:shadow-none"
    >
      <div className="mx-auto tablet:mx-0">
        <StatusDonut
          counts={counts}
          caption={t(scope === "team" ? "dashboard.donut.teamTotal" : "dashboard.donut.total")}
        />
      </div>
      <div className="grid min-w-0 flex-1 gap-2">
        <h2 id={legendId} className="text-[13px] font-bold">
          {t(scope === "team" ? "dashboard.legend.team" : "dashboard.legend.mine")}
        </h2>
        <ul className="grid gap-1">
          {STATUSES.map((status) => (
            <li key={status} className="flex items-center gap-2 py-1 text-[13px] text-ink-muted">
              <span aria-hidden className={cn("size-2.5 rounded-full", STATUS_DOT[status])} />
              <span className="flex-1">{t(`dashboard.status.${status}`)}</span>
              <span className="font-bold text-ink tabular-nums">{counts[status]}</span>
            </li>
          ))}
        </ul>
        {overdue > 0 && (
          <p className="flex items-center gap-1.5 text-[13px] font-bold text-danger">
            <CircleAlert className="size-4 shrink-0" aria-hidden />
            {t("dashboard.overdueCount", { count: overdue })}
          </p>
        )}
      </div>
    </section>
  );
}
