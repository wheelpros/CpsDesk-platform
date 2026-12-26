import type { ClientPhase } from "@cpsdesk/contracts";
import { ApprovalRounds } from "@/features/approvals/approval-rounds";
import { ClientAnswer } from "@/features/approvals/client-answer";
import { projectsApi } from "../projects-api";
import { useRefreshProjects } from "../use-refresh-projects";

/** The client's answer about a phase, over what was asked and answered before. */
export function PhaseAnswer({ phase }: { phase: ClientPhase }) {
  const refresh = useRefreshProjects();
  return (
    <>
      <ClientAnswer
        canAnswer={phase.can.answer}
        waitingFor={phase.waitingFor}
        rounds={phase.rounds}
        onAnswer={(answer) => projectsApi.answer(phase.projectId, phase.id, answer)}
        onChanged={refresh}
      />
      <ApprovalRounds rounds={phase.rounds} />
    </>
  );
}
