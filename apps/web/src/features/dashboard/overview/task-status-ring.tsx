import type { AssignmentStatus, StatusCounts } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { ringTotal, type RingPart } from "@/shared/ui/status-ring/ring-geometry";
import { StatusRing } from "@/shared/ui/status-ring/status-ring";
import { STATUS_COLOUR, STATUSES } from "../status-tone";

export interface TaskStatusRingProps {
  counts: StatusCounts;
  status: AssignmentStatus | null;
  onStatus: (status: AssignmentStatus | null) => void;
}

/** Tasks by status, as a ring that filters the list under it. */
export function TaskStatusRing({ counts, status, onStatus }: TaskStatusRingProps) {
  const { t } = useTranslation();
  const parts = STATUSES.map((value): RingPart<AssignmentStatus> => ({
    status: value,
    label: t(`dashboard.status.${value}`),
    colour: STATUS_COLOUR[value],
    count: counts[value],
  }));
  return (
    <section
      aria-label={t("dashboard.ring.title")}
      className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-3.5 rounded-panel bg-surface p-4 shadow-card tablet:grid-cols-[min(11.875rem,40%)_minmax(0,1fr)] tablet:gap-7 tablet:p-6.5 dark:border dark:border-line dark:shadow-none"
    >
      <StatusRing
        title={t("dashboard.ring.title")}
        parts={parts}
        unit={t("dashboard.ring.tasks", { count: ringTotal(parts) })}
        status={status}
        onStatus={onStatus}
      />
    </section>
  );
}
