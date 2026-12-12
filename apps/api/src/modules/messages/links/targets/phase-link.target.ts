import { Injectable } from "@nestjs/common";
import type { LinkOption, MessageLinkCard } from "@cpsdesk/contracts";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { PhasesService } from "../../../projects/phases/phases.service";
import { unlessHidden, type LinkTarget } from "../link-target";
import { PhaseProjectsRepository } from "./phase-projects.repository";

/**
 * Phases are linked from their own page ("Message your account manager"),
 * not picked with #: there is no search across every project's phases.
 */
@Injectable()
export class PhaseLinkTarget implements LinkTarget {
  readonly type = "phase";

  constructor(
    private readonly phases: PhasesService,
    private readonly projects: PhaseProjectsRepository,
  ) {}

  async card(agencyId: string, user: UserRow, id: string): Promise<MessageLinkCard | null> {
    const projectId = await this.projects.projectOf(agencyId, id);
    if (!projectId) return null;
    const phase = await unlessHidden(this.phases.get(agencyId, user, projectId, id));
    return phase && { type: this.type, id, projectId, title: phase.title };
  }

  async options(): Promise<LinkOption[]> {
    return [];
  }
}
