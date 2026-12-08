import type { AssignmentStatus } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { useFormatDate } from "@/shared/lib/time/dates";
import { STATUS_DOT } from "../status-tone";

interface PhaseCellProps {
  projectId: string;
  phaseId: string;
  title: string;
  projectTitle: string;
  clientName: string;
}

/** The phase's title, opening its page, with its project and client under it. */
export function PhaseCell({ projectId, phaseId, title, projectTitle, clientName }: PhaseCellProps) {
  return (
    <span className="grid min-w-0 gap-0.5">
      <Link
        to="/projects/$id/phases/$phaseId"
        params={{ id: projectId, phaseId }}
        className="truncate font-bold hover:underline"
      >
        <bdi>{title}</bdi>
      </Link>
      <span className="truncate text-xs text-ink-muted">
        <bdi>{projectTitle}</bdi> · <bdi>{clientName}</bdi>
      </span>
    </span>
  );
}

/** When it is due, in red with "Overdue" once that day has passed. */
export function DueCell({ dueDate, overdue }: { dueDate: string | null; overdue: boolean }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  if (!dueDate) return <span className="text-ink-muted">{t("dashboard.noDue")}</span>;
  if (!overdue) return <span className="whitespace-nowrap">{formatDate(dueDate)}</span>;
  return (
    <span className="grid gap-0.5 font-bold text-danger">
      <span className="whitespace-nowrap">{formatDate(dueDate)}</span>
      <span className="flex items-center gap-1 text-xs">
        <CircleAlert className="size-3.5 shrink-0" aria-hidden />
        {t("dashboard.overdue")}
      </span>
    </span>
  );
}

/** A status group's heading: its key dot, its name and how many it holds. */
export function GroupLabel({ status, count }: { status: AssignmentStatus; count: number }) {
  const { t } = useTranslation();
  return (
    <span className="flex items-center gap-2 text-[11px] font-extrabold tracking-wide text-ink-muted uppercase">
      <span aria-hidden className={cn("size-2 rounded-full", STATUS_DOT[status])} />
      {t(`dashboard.status.${status}`)}
      <span className="tabular-nums">{count}</span>
    </span>
  );
}

/** Shown in place of a list with nothing to show. */
export function EmptyTasks({ text }: { text: string }) {
  return <p className="px-4 py-10 text-center text-[13px] text-ink-muted tablet:px-6">{text}</p>;
}
