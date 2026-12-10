import { MY_TASK_TYPES, type MyTaskType } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { ClipboardCheck, FolderKanban, Inbox, Newspaper, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { FilterSelect } from "@/shared/ui/filter-select";
import { PhaseCell } from "./task-cells";
import { taskContext, taskLink, type Task } from "./task-details";

const TYPE_ICON: Record<MyTaskType, LucideIcon> = {
  phase: FolderKanban,
  content: Newspaper,
  inquiry: Inbox,
  report: ClipboardCheck,
};

/** What kind of work a task is. */
export function TaskTypeBadge({ type }: { type: MyTaskType }) {
  const { t } = useTranslation();
  const Icon = TYPE_ICON[type];
  return (
    <Badge variant="neutral" size="sm">
      <Icon className="size-3.5" aria-hidden />
      {t(`dashboard.type.${type}`)}
    </Badge>
  );
}

interface TaskTypeFilterProps {
  value: MyTaskType | null;
  onChange: (type: MyTaskType | null) => void;
}

/** The kinds of work, beside the status filter. */
export function TaskTypeFilter({ value, onChange }: TaskTypeFilterProps) {
  const { t } = useTranslation();
  return (
    <FilterSelect
      label={t("dashboard.filters.type")}
      allLabel={t("dashboard.filters.anyType")}
      value={value}
      onChange={onChange}
      options={MY_TASK_TYPES.map((type) => ({ value: type, label: t(`dashboard.type.${type}`) }))}
    />
  );
}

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
      <Link {...taskLink(item)} className="truncate font-bold hover:underline">
        <bdi>{item.title}</bdi>
      </Link>
      <span className="truncate text-xs text-ink-muted">
        <bdi>{taskContext(item) ?? t(NO_CONTEXT[item.type])}</bdi>
      </span>
    </span>
  );
}
