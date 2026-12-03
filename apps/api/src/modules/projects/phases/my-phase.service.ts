import { ForbiddenException, Injectable } from "@nestjs/common";
import type { MyPhaseNote, MyPhaseStatus, Phase } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { ProjectViewerService } from "../project-viewer";
import { OwnAssignmentRepository } from "./own-assignment.repository";
import { PhasesService } from "./phases.service";

/**
 * A teammate's own part of a phase: how far they are and what they do on it.
 * Only the person themself sets these; nobody sets them for them.
 */
@Injectable()
export class MyPhaseService {
  constructor(
    private readonly viewers: ProjectViewerService,
    private readonly phases: PhasesService,
    private readonly ownAssignments: OwnAssignmentRepository,
  ) {}

  async setStatus(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    input: MyPhaseStatus,
    actor: Actor,
  ): Promise<Phase> {
    const viewer = await this.viewers.staff(agencyId, user);
    await this.phases.visible(agencyId, viewer, projectId, phaseId);
    const saved = await this.ownAssignments.setOwnStatus(
      agencyId,
      phaseId,
      viewer.id,
      input.status,
      actor,
    );
    if (!saved) throw new ForbiddenException("You aren't assigned to this phase");
    return this.phases.get(agencyId, user, projectId, phaseId);
  }

  async setNote(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    input: MyPhaseNote,
    actor: Actor,
  ): Promise<Phase> {
    const viewer = await this.viewers.staff(agencyId, user);
    await this.phases.visible(agencyId, viewer, projectId, phaseId);
    const saved = await this.ownAssignments.setOwnNote(
      agencyId,
      phaseId,
      viewer.id,
      input.workNote,
      actor,
    );
    if (!saved) throw new ForbiddenException("You aren't assigned to this phase");
    return this.phases.get(agencyId, user, projectId, phaseId);
  }
}
