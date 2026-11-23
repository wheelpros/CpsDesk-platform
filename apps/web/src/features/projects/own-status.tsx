import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { ASSIGNMENT_STATUSES, type AssignmentStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Badge } from "@/shared/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { toast } from "@/shared/ui/sonner";
import { projectsApi } from "./projects-api";
import { PROJECTS } from "./projects-queries";

const VARIANT = { todo: "neutral", in_progress: "warn", done: "success" } as const;

/** Someone else's progress on a phase: shown, never set by anyone but them. */
export function StatusPill({ status }: { status: AssignmentStatus }) {
  const { t } = useTranslation();
  return <Badge variant={VARIANT[status]}>{t(`projects.assignment.${status}`)}</Badge>;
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
    <Select
      value={save.isPending && save.variables ? save.variables : status}
      onValueChange={(next) => save.mutate(next as AssignmentStatus)}
      disabled={save.isPending}
    >
      <SelectTrigger
        className={wide ? "h-11 w-full text-[13px]" : "h-8 w-36 text-[13px]"}
        aria-label={t("projects.assignment.mine")}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ASSIGNMENT_STATUSES.map((value) => (
          <SelectItem key={value} value={value}>
            {t(`projects.assignment.${value}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
