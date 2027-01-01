import { Injectable } from "@nestjs/common";
import {
  needsEstimate,
  type MyPhaseNote,
  type MyPhasePart,
  type MyPhaseStatus,
  type Phase,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { ownPartError } from "../../../assignments/own-part-refusal";
import { ProjectViewerService } from "../../project-viewer";
import { cleanDescription } from "../phase-checks";
import { PhasesService } from "../phases.service";
import { OwnAssignmentRepository, type PhasePartChange } from "./own-assignment.repository";

type PartTexts = Pick<MyPhasePart, "description" | "link">;

const cleanTexts = ({ description, link }: PartTexts) => ({
  description: description && { from: description.from, to: cleanDescription(description.to) },
  link,
});

/** A teammate's own part of a phase: the inputs they were given, their progress, estimate and note. */
@Injectable()
export class OwnAssignmentService {
  constructor(
    private readonly viewers: ProjectViewerService,
    private readonly phases: PhasesService,
    private readonly assignments: OwnAssignmentRepository,
  ) {}

  /** The whole part at once, as the edit page sends it. */
  savePart(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    { description, link, ...work }: MyPhasePart,
    actor: Actor,
  ): Promise<Phase> {
    const change = { ...work, texts: cleanTexts({ description, link }) };
    return this.save(agencyId, user, projectId, phaseId, change, actor);
  }

  /** Only the inputs they were given, leaving their progress and note as they are. */
  fill(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    texts: PartTexts,
    actor: Actor,
  ): Promise<Phase> {
    const change = { texts: cleanTexts(texts) };
    return this.save(agencyId, user, projectId, phaseId, change, actor);
  }

  /** An estimate sent with a status is kept only when the phase asks for one and has none yet. */
  async set(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    change: MyPhaseStatus | MyPhaseNote,
    actor: Actor,
  ): Promise<Phase> {
    if (!("status" in change)) {
      return this.save(agencyId, user, projectId, phaseId, change, actor);
    }
    const phase = await this.phases.get(agencyId, user, projectId, phaseId);
    const part = phase.view === "staff" && phase.teammates.find((mate) => mate.id === user.id);
    const { status, estimateMinutes } = change;
    const isAsked = part && needsEstimate(part, status);
    const work = isAsked ? { status, estimateMinutes } : { status };
    return this.save(agencyId, user, projectId, phaseId, work, actor);
  }

  setEstimate(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    estimateMinutes: number,
    actor: Actor,
  ): Promise<Phase> {
    return this.save(agencyId, user, projectId, phaseId, { estimateMinutes }, actor);
  }

  private async save(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    change: PhasePartChange,
    actor: Actor,
  ): Promise<Phase> {
    const viewer = await this.viewers.staff(agencyId, user);
    await this.phases.visible(agencyId, viewer, projectId, phaseId);
    const refused = await this.assignments.save(agencyId, phaseId, viewer.id, change, actor);
    if (refused) throw ownPartError(refused, "phase");
    return this.phases.get(agencyId, user, projectId, phaseId);
  }
}
