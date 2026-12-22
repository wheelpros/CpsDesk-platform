import { ConflictException, ForbiddenException, Injectable } from "@nestjs/common";
import type { MyPhaseNote, MyPhaseStatus, Phase } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { ProjectViewerService } from "../../project-viewer";
import { PhasesService } from "../phases.service";
import { OwnAssignmentRepository } from "./own-assignment.repository";
import { OwnPhaseEstimateRepository } from "./own-estimate.repository";

const NOT_ASSIGNED = "You aren't assigned to this phase";

/** A teammate's own part of a phase: only they set it here, nobody sets it for them. */
@Injectable()
export class OwnAssignmentService {
  constructor(
    private readonly viewers: ProjectViewerService,
    private readonly phases: PhasesService,
    private readonly assignments: OwnAssignmentRepository,
    private readonly estimates: OwnPhaseEstimateRepository,
  ) {}

  async set(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    change: MyPhaseStatus | MyPhaseNote,
    actor: Actor,
  ): Promise<Phase> {
    const me = await this.staffOn(agencyId, user, projectId, phaseId);
    const saved =
      "status" in change
        ? await this.assignments.setOwnStatus(agencyId, phaseId, me, change, actor)
        : await this.assignments.setOwnNote(agencyId, phaseId, me, change.workNote, actor);
    if (!saved) throw new ForbiddenException(NOT_ASSIGNED);
    return this.phases.get(agencyId, user, projectId, phaseId);
  }

  async setEstimate(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    estimateMinutes: number,
    actor: Actor,
  ): Promise<Phase> {
    const me = await this.staffOn(agencyId, user, projectId, phaseId);
    const outcome = await this.estimates.set(agencyId, phaseId, me, estimateMinutes, actor);
    if (outcome === "not_on_phase") throw new ForbiddenException(NOT_ASSIGNED);
    if (outcome === "not_in_progress") {
      throw new ConflictException("Your part must be in progress to change its estimate.");
    }
    return this.phases.get(agencyId, user, projectId, phaseId);
  }

  /** The staff member's id, once the phase is one they may see. */
  private async staffOn(agencyId: string, user: UserRow, projectId: string, phaseId: string) {
    const viewer = await this.viewers.staff(agencyId, user);
    await this.phases.visible(agencyId, viewer, projectId, phaseId);
    return viewer.id;
  }
}
