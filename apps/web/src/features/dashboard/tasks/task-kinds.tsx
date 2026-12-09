import {
  MY_TASK_TYPES,
  type MyTaskType,
  type MyWorkItem,
  type TeamWorkItem,
} from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { FolderKanban, Inbox, Newspaper, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { FilterSelect } from "@/shared/ui/filter-select";
import { PhaseCell } from "./task-cells";

/** A task on either list: mine or the team's. */
type Task = MyWorkItem | TeamWorkItem;

const TYPE_ICON: Record<MyTaskType, LucideIcon> = {
  phase: FolderKanban,
  content: Newspaper,
  inquiry: Inbox,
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

/** Phase, Content or Inquiry, beside the status filter. */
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

/** The task's title, opening it, with where it belongs under it. */
export function TaskCell({ item }: { item: Task }) {
  const { t } = useTranslation();
  if (item.type === "phase") return <PhaseCell {...item} />;
  const link =
    item.type === "content"
      ? ({ to: "/content/$id", params: { id: item.postId } } as const)
      : ({ to: "/inquiries", search: { tab: "leads", lead: item.leadId } } as const);
  const context =
    item.type === "content" ? (item.clientName ?? t("content.public")) : item.inquiryTitle;
  return (
    <span className="grid min-w-0 gap-0.5">
      <Link {...link} className="truncate font-bold hover:underline">
        <bdi>{item.title}</bdi>
      </Link>
      <span className="truncate text-xs text-ink-muted">
        <bdi>{context}</bdi>
      </span>
    </span>
  );
}

export const taskKey = (item: Task) =>
  item.type === "phase" ? item.phaseId : item.type === "content" ? item.postId : item.leadId;

export const taskTypeOf = (item: Task) => item.type;

export const taskSearchText = (item: Task) =>
  [
    item.title,
    item.type === "phase" && `${item.projectTitle} ${item.clientName}`,
    item.type === "content" && item.clientName,
    item.type === "inquiry" && item.inquiryTitle,
  ]
    .filter(Boolean)
    .join(" ");
