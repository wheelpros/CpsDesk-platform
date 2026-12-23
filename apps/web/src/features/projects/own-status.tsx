import type { AssignmentStatus, EstimatedPart } from "@cpsdesk/contracts";
import type { QueryKey } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useOwnStatus } from "@/shared/estimates/use-own-status";
import { ProgressSelect } from "@/shared/team/progress-select";
import { projectsApi } from "./projects-api";
import { useRefreshProjects } from "./use-refresh-projects";

interface OwnStatusSelectProps {
  projectId: string;
  phaseId: string;
  part: EstimatedPart & { status: AssignmentStatus };
  /** Full width on a phone card; a fixed width in a table row. */
  wide?: boolean;
  /** Other lists showing this status, such as the dashboard's, to refresh after a save. */
  alsoRefresh?: QueryKey;
}

/** The viewer's own progress. Saves the moment it changes. */
export function OwnStatusSelect({
  projectId,
  phaseId,
  part,
  wide,
  alsoRefresh,
}: OwnStatusSelectProps) {
  const { t } = useTranslation();
  const own = useOwnStatus({
    part,
    save: (status, minutes) => projectsApi.setMyStatus(projectId, phaseId, status, minutes),
    refresh: useRefreshProjects(alsoRefresh),
    savedMessage: t("projects.assignment.saved"),
  });
  return (
    <>
      <ProgressSelect
        value={own.status}
        onChange={own.setStatus}
        triggerRef={own.trigger}
        label={t("projects.assignment.mine")}
        wide={wide}
        disabled={own.pending}
      />
      {own.dialog}
    </>
  );
}
