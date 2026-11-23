import type { StatusCounts } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import type { OverviewScope } from "./status-overview";

interface StatCard {
  key: string;
  label: string;
  value: number;
  hint: string;
  dot: string;
}

/** New, In progress, Done and Projects, two by two as the original portal's cards. */
export function StatCards({
  scope,
  counts,
  projects,
}: {
  scope: OverviewScope;
  counts: StatusCounts;
  projects: number;
}) {
  const { t } = useTranslation();
  const cards: StatCard[] = [
    {
      key: "todo",
      label: t("dashboard.cards.newTasks"),
      value: counts.todo,
      hint: t("dashboard.cards.newHint"),
      dot: "bg-chart-new",
    },
    {
      key: "in_progress",
      label: t("dashboard.status.in_progress"),
      value: counts.in_progress,
      hint: t("dashboard.cards.inProgressHint"),
      dot: "bg-chart-progress",
    },
    {
      key: "done",
      label: t("dashboard.status.done"),
      value: counts.done,
      hint: t("dashboard.cards.doneHint"),
      dot: "bg-chart-done",
    },
    {
      key: "projects",
      label: t("dashboard.cards.projects"),
      value: projects,
      hint: t(scope === "team" ? "dashboard.cards.projectsTeam" : "dashboard.cards.projectsMine"),
      dot: "bg-chart-projects",
    },
  ];
  return (
    <ul aria-label={t("dashboard.cards.label")} className="grid grid-cols-2 gap-3">
      {cards.map((card) => (
        <li
          key={card.key}
          className="grid content-start gap-1.5 rounded-panel bg-surface p-4 shadow-card dark:border dark:border-line dark:shadow-none"
        >
          <span className="flex items-center gap-1.75 text-[11px] font-extrabold tracking-wide text-ink-muted uppercase">
            <span aria-hidden className={cn("size-2 shrink-0 rounded-full", card.dot)} />
            {card.label}
          </span>
          <span className="text-[26px] leading-tight font-extrabold tabular-nums">
            {card.value}
          </span>
          <span className="text-xs text-ink-muted">{card.hint}</span>
        </li>
      ))}
    </ul>
  );
}
