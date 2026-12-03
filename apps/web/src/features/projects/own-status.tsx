import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import type { AssignmentStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Badge } from "@/shared/ui/badge";
import { toast } from "@/shared/ui/sonner";
import { AssignmentStatusSelect } from "./assignment-status-select";
import { projectsApi } from "./projects-api";
import { PROJECTS } from "./projects-queries";

const VARIANT = { todo: "neutral", in_progress: "warn", done: "success" } as const;

/** Someone else's progress on a phase: shown, never set by anyone but them. */
export function StatusPill({ status, size }: { status: AssignmentStatus; size?: "sm" | "md" }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANT[status]} size={size}>
      {t(`projects.assignment.${status}`)}
    </Badge>
  );
}

interface OwnStatusSelectProps {
  projectId: string;
  phaseId: string;
  status: AssignmentStatus;
  /** Full width on a phone card; a fixed width in a table row. */
  wide?: boolean;
  /** Other lists showing this status, such as the dashboard's, to refresh after a save. */
  alsoRefresh?: QueryKey;
}

/** The viewer's own progress. Saves the moment it changes. */
export function OwnStatusSelect({
  projectId,
  phaseId,
  status,
  wide,
  alsoRefresh,
}: OwnStatusSelectProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (next: AssignmentStatus) => projectsApi.setMyStatus(projectId, phaseId, next),
    onSuccess: async () => {
      toast.success(t("projects.assignment.saved"));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PROJECTS }),
        alsoRefresh && queryClient.invalidateQueries({ queryKey: alsoRefresh }),
      ]);
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });
  return (
    <AssignmentStatusSelect
      value={save.isPending && save.variables ? save.variables : status}
      onChange={(next) => save.mutate(next)}
      label={t("projects.assignment.mine")}
      wide={wide}
      disabled={save.isPending}
    />
  );
}
