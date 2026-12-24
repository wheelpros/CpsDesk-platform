import { ForbiddenException, Injectable } from "@nestjs/common";
import type { AnswerApproval, AskApproval, Phase } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { ALREADY_ANSWERED, notTheOneAsked, settle } from "../../../approvals/approval-outcome";
import { mayAnswer } from "../../../approvals/approval-round";
import { ClientsService } from "../../../clients/clients.service";
import { PhaseApprovalNotifier } from "../../notify/phase-approval-notifier";
import { canAskPhaseApproval } from "../../project-rules";
import { ProjectViewerService } from "../../project-viewer";
import { PhasesService } from "../phases.service";
import { PhaseApprovalRepository } from "./phase-approval.repository";

/**
 * A client's approval of a phase, asked for by whoever may edit it and holds
 * tasks.ask_approval. It is tracked beside the phase's status and never moves
 * it: an approved draft still has to be published.
 */
@Injectable()
export class PhaseApprovalService {
  constructor(
    private readonly viewers: ProjectViewerService,
    private readonly phases: PhasesService,
    private readonly clients: ClientsService,
    private readonly approvals: PhaseApprovalRepository,
    private readonly notifier: PhaseApprovalNotifier,
  ) {}

  /** The phase, if the viewer may ask for its approval and take an ask back. */
  async askable(agencyId: string, user: UserRow, projectId: string, phaseId: string) {
    const found = await this.phases.editable(agencyId, user, projectId, phaseId);
    if (!canAskPhaseApproval(found.viewer, found.record.phase)) {
      throw new ForbiddenException("You can't ask for approval on this phase");
    }
    return found;
  }

  async ask(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    { note, memberId }: AskApproval,
    actor: Actor,
  ): Promise<Phase> {
    const { project } = await this.askable(agencyId, user, projectId, phaseId);
    const { clientAccountId } = project.project;
    const askedUserId = await this.clients.approver(agencyId, clientAccountId, memberId);
    settle(
      await this.approvals.ask(agencyId, phaseId, { note, askedUserId }, actor),
      "This phase is already waiting for the client",
    );
    await this.notifier.asked(agencyId, phaseId, user);
    return this.phases.get(agencyId, user, projectId, phaseId);
  }

  async withdraw(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    actor: Actor,
  ): Promise<Phase> {
    await this.askable(agencyId, user, projectId, phaseId);
    settle(
      await this.approvals.withdraw(agencyId, phaseId, actor),
      "This phase isn't waiting for the client",
    );
    return this.phases.get(agencyId, user, projectId, phaseId);
  }

  async answer(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    input: AnswerApproval,
    actor: Actor,
  ): Promise<Phase> {
    const viewer = await this.viewers.of(agencyId, user);
    const { record } = await this.phases.visible(agencyId, viewer, projectId, phaseId);
    if (viewer.kind !== "client") throw new ForbiddenException("Only the client can answer");
    if (record.phase.approval === "pending" && !mayAnswer(viewer.id, record.rounds)) {
      throw notTheOneAsked();
    }
    settle(await this.approvals.answer(agencyId, phaseId, input, actor), ALREADY_ANSWERED);
    await this.notifier.answered(agencyId, phaseId, input.answer, user);
    return this.phases.get(agencyId, user, projectId, phaseId);
  }
}
