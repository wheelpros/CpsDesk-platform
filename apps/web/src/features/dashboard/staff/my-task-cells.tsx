import type { MyTaskType, MyWorkItem } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { FolderKanban, Inbox, Newspaper, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { OwnStatusSelect as OwnPostStatus } from "@/features/content/details/own-part";
import { LeadTaskStatus } from "@/features/inquiries/slots/lead-task-status";
import { OwnStatusSelect as OwnPhaseStatus } from "@/features/projects/own-status";
import { Badge } from "@/shared/ui/badge";
import { DASHBOARD } from "../dashboard-queries";
import { PhaseCell } from "../tasks/task-cells";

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

/** The task's title, opening it, with where it belongs under it. */
export function TaskCell({ item }: { item: MyWorkItem }) {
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

/** The viewer's own progress, in the terms of the task's kind. */
export function MyStatusCell({ item, wide }: { item: MyWorkItem; wide?: boolean }) {
  if (item.type === "phase") {
    return (
      <OwnPhaseStatus
        projectId={item.projectId}
        phaseId={item.phaseId}
        status={item.myStatus}
        alsoRefresh={DASHBOARD}
        wide={wide}
      />
    );
  }
  if (item.type === "content") {
    return (
      <OwnPostStatus
        postId={item.postId}
        status={item.myStatus}
        alsoRefresh={DASHBOARD}
        wide={wide}
      />
    );
  }
  return <LeadTaskStatus leadId={item.leadId} alsoRefresh={DASHBOARD} wide={wide} />;
}

export const taskKey = (item: MyWorkItem) =>
  item.type === "phase" ? item.phaseId : item.type === "content" ? item.postId : item.leadId;

export const taskSearchText = (item: MyWorkItem) =>
  [
    item.title,
    item.type === "phase" && `${item.projectTitle} ${item.clientName}`,
    item.type === "content" && item.clientName,
    item.type === "inquiry" && item.inquiryTitle,
  ]
    .filter(Boolean)
    .join(" ");
