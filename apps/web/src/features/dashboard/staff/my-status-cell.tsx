import type { MyWorkItem } from "@cpsdesk/contracts";
import { OwnStatusSelect as OwnPostStatus } from "@/features/content/details/own-part/own-status-select";
import { LeadTaskStatus } from "@/features/inquiries/slots/lead-task-status";
import { OwnStatusSelect as OwnPhaseStatus } from "@/features/projects/own-status";
import { StageBadge } from "@/features/reports/common/badges/stage-badge";
import { DASHBOARD } from "../dashboard-queries";

/** The viewer's own progress, in the terms of the task's kind. A report moves on its own page. */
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
        requireEstimate={item.requireEstimate}
        minutes={item.estimateMinutes}
        postId={item.postId}
        status={item.myStatus}
        alsoRefresh={DASHBOARD}
        wide={wide}
      />
    );
  }
  if (item.type === "report") return <StageBadge stage={item.stage} />;
  return <LeadTaskStatus leadId={item.leadId} alsoRefresh={DASHBOARD} wide={wide} />;
}
