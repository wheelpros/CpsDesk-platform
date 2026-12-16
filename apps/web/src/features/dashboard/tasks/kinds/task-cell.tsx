import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PhaseCell } from "../task-cells";
import { taskContext, taskLink, type Task } from "./task-details";

/** Said in place of a missing client or author; an inquiry always has its title. */
const NO_CONTEXT = {
  content: "content.public",
  inquiry: "dashboard.type.inquiry",
  report: "reports.formerMember",
} as const;

/** The task's title, opening it, with where it belongs under it. */
export function TaskCell({ item }: { item: Task }) {
  const { t } = useTranslation();
  if (item.type === "phase") return <PhaseCell {...item} />;
  return (
    <span className="grid min-w-0 gap-0.5">
      <Link {...taskLink(item)} className="min-h-6 truncate font-bold leading-6 hover:underline">
        <bdi>{item.title}</bdi>
      </Link>
      <span className="truncate text-xs text-ink-muted">
        <bdi>{taskContext(item) ?? t(NO_CONTEXT[item.type])}</bdi>
      </span>
    </span>
  );
}
