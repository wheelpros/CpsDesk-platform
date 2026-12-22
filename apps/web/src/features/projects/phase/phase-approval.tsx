import type { StaffPhase } from "@cpsdesk/contracts";
import { StaffApproval } from "@/features/approvals/staff-approval";
import { projectsApi } from "../projects-api";
import { useRefreshProjects } from "../use-refresh-projects";

/** A phase's approval for staff: ask, take back, and what the client answered. */
export function PhaseApproval({ phase }: { phase: StaffPhase }) {
  const refresh = useRefreshProjects();
  return (
    <StaffApproval
      client={phase.client}
      subject={phase}
      canAsk={phase.can.askApproval}
      onAsk={(ask) => projectsApi.askApproval(phase.projectId, phase.id, ask)}
      onWithdraw={() => projectsApi.withdrawApproval(phase.projectId, phase.id)}
      onChanged={refresh}
    />
  );
}
