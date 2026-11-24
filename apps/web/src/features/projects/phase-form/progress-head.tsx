import type { AssignmentStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";

/** A status's fill in the bar and the ring round a person's photo. */
export const STATUS_FILL: Record<AssignmentStatus, string> = {
  done: "bg-success",
  in_progress: "bg-warn",
  todo: "bg-ink-faint",
};

export const STATUS_RING: Record<AssignmentStatus, string> = {
  done: "ring-success",
  in_progress: "ring-warn",
  todo: "ring-ink-faint",
};

/** "2 of 3 done", and a bar split by how far everyone is. */
export function ProgressHead({ statuses }: { statuses: readonly AssignmentStatus[] }) {
  const { t } = useTranslation();
  const done = statuses.filter((status) => status === "done").length;
  return (
    <div className="flex items-center gap-3 text-xs font-bold text-ink-muted">
      <span className="tabular-nums">
        {t("projects.phaseForm.doneCount", { count: done, total: statuses.length })}
      </span>
      <span
        aria-hidden
        className="flex h-2 max-w-64 flex-1 gap-0.5 overflow-hidden rounded-full bg-field"
      >
        {(["done", "in_progress", "todo"] as const).map((status) => {
          const count = statuses.filter((s) => s === status).length;
          return count ? (
            <span
              key={status}
              className={cn("h-full", STATUS_FILL[status])}
              style={{ flexGrow: count }}
            />
          ) : null;
        })}
      </span>
    </div>
  );
}
