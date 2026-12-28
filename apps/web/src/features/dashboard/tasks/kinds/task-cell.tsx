import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PhaseCell } from "../task-cells";
import { MissingInputs } from "./missing-inputs";
import { taskContext, taskLink, type Task } from "./task-details";

/** Said in place of a missing client or author; an inquiry always has its title. */
const NO_CONTEXT = {
  content: "content.public",
  inquiry: "dashboard.type.inquiry",
  report: "reports.formerMember",
} as const;

/** A task, with what is still to add to it. */
export function TaskCell({ item }: { item: Task }) {
  return (
    <span className="grid min-w-0 gap-1">
      <TaskTitle item={item} />
      <MissingInputs item={item} />
    </span>
  );
}

/** The task's title, opening it, with where it belongs under it. */
function TaskTitle({ item }: { item: Task }) {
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
