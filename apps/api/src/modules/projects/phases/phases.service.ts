import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import {
  PHASE_DESCRIPTION_TEXT_MAX_LENGTH,
  type ClientPhasePage,
  type CreatePhase,
  type CreatedPhase,
  type MyPhaseNote,
  type MyPhaseStatus,
  type Phase,
  type PhaseListQuery,
  type PhaseTeamOptions,
  type StaffPhasePage,
  type UpdatePhase,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { sanitizeRichText } from "../../../core/html/rich-text";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { StorageService } from "../../../core/storage/storage.service";
import { fileUrlOf } from "../file-url";
import { ProjectPeopleRepository } from "../project-people.repository";
import { canAddPhase, canEditNotes, canEditPhase } from "../project-rules";
import { ProjectViewerService, type ProjectViewer } from "../project-viewer";
import { ProjectsService } from "../projects.service";
import type { ProjectRecord } from "../projects.repository";
import { presentPhase, shortTime } from "./phase-view";
import { PhasesRepository, type PhaseRecord } from "./phases.repository";
import { PhaseWritesRepository, type PhaseValues } from "./phase-writes.repository";
import type { TeammateValues } from "./phase-teammates.repository";
import { OwnAssignmentRepository } from "./own-assignment.repository";

export const STALE_PHASE = "Someone else changed this phase. Reload to see their changes.";

/** A project's phases: the list and calendar, one phase, and staff's changes to them. */
@Injectable()
export class PhasesService {
  constructor(
    private readonly viewers: ProjectViewerService,
    private readonly projects: ProjectsService,
    private readonly phases: PhasesRepository,
    private readonly writes: PhaseWritesRepository,
    private readonly ownAssignments: OwnAssignmentRepository,
    private readonly people: ProjectPeopleRepository,
    private readonly storage: StorageService,
  ) {}

  async page(
    agencyId: string,
    user: UserRow,
    projectId: string,
    query: PhaseListQuery,
  ): Promise<StaffPhasePage | ClientPhasePage> {
    const viewer = await this.viewers.of(agencyId, user);
    await this.projects.visible(agencyId, viewer, projectId);
    const { rows, total, calendar } = await this.phases.page(agencyId, viewer, projectId, query);
    const coverUrl = (cover: { id: string | null; sha256: string | null } | null) =>
      cover?.id && cover.sha256 ? fileUrlOf({ id: cover.id, sha256: cover.sha256 }) : null;
    if (viewer.kind === "client") {
      const items = rows.map(({ phase, cover }) => ({
        id: phase.id,
        title: phase.title,
        date: phase.date,
        isComplete: phase.isComplete,
        coverUrl: coverUrl(cover),
      }));
      return { ...pageFrom(items, total, query.page), view: "client", calendar };
    }
    const items = rows.map(({ phase, visibility, cover }) => ({
      id: phase.id,
      title: phase.title,
      date: phase.date,
      time: shortTime(phase.time),
      visibility,
      isComplete: phase.isComplete,
      coverUrl: coverUrl(cover),
      canEdit: canEditPhase(viewer, phase),
    }));
    return { ...pageFrom(items, total, query.page), view: "staff", calendar };
  }

  async get(agencyId: string, user: UserRow, projectId: string, phaseId: string): Promise<Phase> {
    const viewer = await this.viewers.of(agencyId, user);
    const { project, record } = await this.visible(agencyId, viewer, projectId, phaseId);
    return presentPhase(viewer, project, record);
  }

  async teamOptions(agencyId: string, user: UserRow, projectId: string): Promise<PhaseTeamOptions> {
    const viewer = await this.viewers.staff(agencyId, user);
    const project = await this.projects.visible(agencyId, viewer, projectId);
    if (!canAddPhase(viewer, project.isMember) && !viewer.holds.has("tasks.edit_any")) {
      throw new ForbiddenException("You can't add phases to this project");
    }
    const pool = await this.pool(agencyId, project);
    return {
      people: pool.map((person) => ({
        id: person.id,
        name: person.name,
        role: (person.role ?? "admin") as PhaseTeamOptions["people"][number]["role"],
      })),
    };
  }

  async create(
    agencyId: string,
    user: UserRow,
    projectId: string,
    input: CreatePhase,
    actor: Actor,
  ): Promise<CreatedPhase> {
    const viewer = await this.viewers.staff(agencyId, user);
    const project = await this.projects.visible(agencyId, viewer, projectId);
    if (!canAddPhase(viewer, project.isMember)) {
      throw new ForbiddenException("You can't add phases to this project");
    }
    const teammates = await this.checkTeam(agencyId, project, input.teammates, []);
    const id = await this.writes.create(
      agencyId,
      projectId,
      valuesOf(input),
      teammates,
      input.idempotencyKey,
      actor,
    );
    return { id };
  }

  async update(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    input: UpdatePhase,
    actor: Actor,
  ): Promise<Phase> {
    const viewer = await this.viewers.staff(agencyId, user);
    const { project, record } = await this.visible(agencyId, viewer, projectId, phaseId);
    if (!canEditPhase(viewer, record.phase))
      throw new ForbiddenException("You can't edit this phase");
    if (input.notes !== record.phase.notes && !canEditNotes(viewer, record.phase)) {
      throw new ForbiddenException("You can't change this phase's notes");
    }
    const already = record.teammates.map((teammate) => teammate.id);
    const teammates = await this.checkTeam(agencyId, project, input.teammates, already);
    const outcome = await this.writes.update(
      agencyId,
      phaseId,
      input.version,
      valuesOf(input),
      teammates,
      actor,
    );
    if (outcome === "gone") throw notFound();
    if (outcome === "stale") throw new ConflictException(STALE_PHASE);
    return this.get(agencyId, user, projectId, phaseId);
  }

  async delete(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    actor: Actor,
  ): Promise<void> {
    const viewer = await this.viewers.staff(agencyId, user);
    const { record } = await this.visible(agencyId, viewer, projectId, phaseId);
    if (!canEditPhase(viewer, record.phase)) {
      throw new ForbiddenException("You can't delete this phase");
    }
    const keys = await this.writes.delete(agencyId, phaseId, actor);
    if (!keys) throw notFound();
    await this.storage.removeQuietly(keys);
  }

  /** Only the person themself sets how far they are; nobody sets it for them. */
  async setMyStatus(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    input: MyPhaseStatus,
    actor: Actor,
  ): Promise<Phase> {
    const viewer = await this.viewers.staff(agencyId, user);
    await this.visible(agencyId, viewer, projectId, phaseId);
    const saved = await this.ownAssignments.setOwnStatus(
      agencyId,
      phaseId,
      viewer.id,
      input.status,
      actor,
    );
    if (!saved) throw new ForbiddenException("You aren't assigned to this phase");
    return this.get(agencyId, user, projectId, phaseId);
  }

  /** What the person does on the phase is theirs to say, as their status is. */
  async setMyNote(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    input: MyPhaseNote,
    actor: Actor,
  ): Promise<Phase> {
    const viewer = await this.viewers.staff(agencyId, user);
    await this.visible(agencyId, viewer, projectId, phaseId);
    const saved = await this.ownAssignments.setOwnNote(
      agencyId,
      phaseId,
      viewer.id,
      input.workNote,
      actor,
    );
    if (!saved) throw new ForbiddenException("You aren't assigned to this phase");
    return this.get(agencyId, user, projectId, phaseId);
  }

  /** The project and the phase, if the viewer may see both. Otherwise the same 404. */
  async visible(
    agencyId: string,
    viewer: ProjectViewer,
    projectId: string,
    phaseId: string,
  ): Promise<{ project: ProjectRecord; record: PhaseRecord }> {
    const project = await this.projects.visible(agencyId, viewer, projectId);
    if (!isUuid(phaseId)) throw notFound();
    const record = await this.phases.find(agencyId, viewer, projectId, phaseId);
    if (!record) throw notFound();
    return { project, record };
  }

  private async pool(agencyId: string, project: ProjectRecord) {
    const manager = await this.projects.actingManagerId(agencyId, project.project);
    return this.people.phasePool(agencyId, project.project, manager);
  }

  /**
   * Teammates come from the project's people: anyone else would be
   * told about a phase they can't open, and it could never complete. Who is
   * already on the phase may stay.
   */
  private async checkTeam(
    agencyId: string,
    project: ProjectRecord,
    wanted: readonly TeammateValues[],
    already: readonly string[],
  ): Promise<TeammateValues[]> {
    const unique = [...new Map(wanted.map((t) => [t.userId, t])).values()];
    const newcomers = unique.filter((t) => !already.includes(t.userId));
    if (!newcomers.length) return unique;
    const pool = new Set((await this.pool(agencyId, project)).map((person) => person.id));
    if (newcomers.some((t) => !pool.has(t.userId))) {
      throw new BadRequestException("teammates: only the project's people can work on its phases");
    }
    return unique;
  }
}

function valuesOf(input: CreatePhase | UpdatePhase): PhaseValues {
  const description = sanitizeRichText(input.description);
  if (description.textLength > PHASE_DESCRIPTION_TEXT_MAX_LENGTH) {
    throw new BadRequestException(
      `description: keep it to ${PHASE_DESCRIPTION_TEXT_MAX_LENGTH} characters`,
    );
  }
  return {
    title: input.title,
    link: input.link,
    description: description.html,
    date: input.date,
    time: input.time,
    dueDate: input.dueDate,
    priority: input.priority,
    notes: input.notes,
    status: input.publishNow || input.date ? "published" : "draft",
  };
}
