import { teamAccess } from "../../notifications/record/newcomers";
import { ProjectNotifier } from "../notify/project-notifier";
import { ConflictException, ForbiddenException, Injectable } from "@nestjs/common";
import type {
  ClientPhasePage,
  CreatePhase,
  CreatedPhase,
  MyPhaseNote,
  MyPhaseStatus,
  Phase,
  PhaseListQuery,
  PhaseTeamOptions,
  StaffPhasePage,
  UpdatePhase,
} from "@cpsdesk/contracts";
import { afterCommit, type Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { StorageService } from "../../../core/storage/storage.service";
import { canAddPhase, canEditNotes, canEditPhase } from "../project-rules";
import { ProjectViewerService, type ProjectViewer } from "../project-viewer";
import { ProjectsService } from "../projects.service";
import type { ProjectRecord } from "../projects.repository";
import { clientPhaseRow, staffPhaseRow } from "./phase-list-view";
import { PhaseTeamService } from "./phase-team.service";
import { presentPhase } from "./phase-view";
import type { TeammateValues } from "./phase-teammates.repository";
import { PhasesRepository, type PhaseRecord } from "./phases.repository";
import { phaseValuesOf } from "./phase-checks";
import { PhaseWritesRepository } from "./phase-writes.repository";
import { OwnAssignmentRepository } from "./own-assignment.repository";

export const STALE_PHASE = "Someone else changed this phase. Reload to see their changes.";

const idsOf = (team: readonly TeammateValues[]) => team.map((teammate) => teammate.userId);

/** A project's phases: the list and calendar, one phase, and staff's changes to them. */
@Injectable()
export class PhasesService {
  constructor(
    private readonly viewers: ProjectViewerService,
    private readonly projects: ProjectsService,
    private readonly phases: PhasesRepository,
    private readonly writes: PhaseWritesRepository,
    private readonly ownAssignments: OwnAssignmentRepository,
    private readonly team: PhaseTeamService,
    private readonly storage: StorageService,
    private readonly notifier: ProjectNotifier,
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
    if (viewer.kind === "client") {
      const items = rows.map(clientPhaseRow);
      return { ...pageFrom(items, total, query.page), view: "client", calendar };
    }
    const items = rows.map(staffPhaseRow(viewer));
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
    return this.team.options(agencyId, project);
  }

  async prepareCreate(agencyId: string, user: UserRow, projectId: string, input: CreatePhase) {
    const viewer = await this.viewers.staff(agencyId, user);
    const project = await this.projects.visible(agencyId, viewer, projectId);
    if (!canAddPhase(viewer, project.isMember)) {
      throw new ForbiddenException("You can't add phases to this project");
    }
    const teammates = await this.team.check(agencyId, project, input.teammates, []);
    return { project: project.project, teammates };
  }
  async prepareUpdate(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    input: Omit<UpdatePhase, "version">,
  ) {
    const { viewer, project, record } = await this.editable(agencyId, user, projectId, phaseId);
    if (input.notes !== record.phase.notes && !canEditNotes(viewer, record.phase)) {
      throw new ForbiddenException("You can't change this phase's notes");
    }
    const already = record.teammates.map((teammate) => teammate.id);
    const teammates = await this.team.check(agencyId, project, input.teammates, already);
    return { project: project.project, record, teammates };
  }
  async create(
    agencyId: string,
    user: UserRow,
    projectId: string,
    input: CreatePhase,
    actor: Actor,
  ): Promise<CreatedPhase> {
    const { project, teammates } = await this.prepareCreate(agencyId, user, projectId, input);
    const values = phaseValuesOf(input);
    const { id, isNew, announced } = await this.writes.create(
      agencyId,
      projectId,
      values,
      teammates,
      input.idempotencyKey,
      actor,
    );
    if (isNew) {
      const after = teamAccess({ createdBy: user.id, status: values.status }, idsOf(teammates));
      const phase = { id, title: values.title, project };
      await this.notifier.phaseAssigned(agencyId, phase, { before: null, after }, user);
    }
    if (announced) await this.notifier.phaseLive(agencyId, id);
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
    const { project, record, teammates } = await this.prepareUpdate(
      agencyId,
      user,
      projectId,
      phaseId,
      input,
    );
    const values = phaseValuesOf(input);
    const outcome = await this.writes.update(
      agencyId,
      phaseId,
      input.version,
      values,
      teammates,
      actor,
    );
    if (outcome === "gone") throw notFound();
    if (outcome === "stale") throw new ConflictException(STALE_PHASE);
    const { createdBy } = record.phase;
    const already = record.teammates.map((teammate) => teammate.id);
    await this.notifier.phaseAssigned(
      agencyId,
      { id: phaseId, title: values.title, project },
      {
        before: teamAccess(record.phase, already),
        after: teamAccess({ createdBy, status: values.status }, idsOf(teammates)),
      },
      user,
    );
    if (outcome === "announced") await this.notifier.phaseLive(agencyId, phaseId);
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
    await this.notifier.phaseGone(agencyId, phaseId);
    await afterCommit(() => this.storage.removeQuietly(keys));
  }

  /** A teammate's own status or note on the phase; only they set it, nobody sets it for them. */
  async setOwn(
    agencyId: string,
    user: UserRow,
    projectId: string,
    phaseId: string,
    change: MyPhaseStatus | MyPhaseNote,
    actor: Actor,
  ): Promise<Phase> {
    const viewer = await this.viewers.staff(agencyId, user);
    await this.visible(agencyId, viewer, projectId, phaseId);
    const saved =
      "status" in change
        ? await this.ownAssignments.setOwnStatus(agencyId, phaseId, viewer.id, change.status, actor)
        : await this.ownAssignments.setOwnNote(
            agencyId,
            phaseId,
            viewer.id,
            change.workNote,
            actor,
          );
    if (!saved) throw new ForbiddenException("You aren't assigned to this phase");
    return this.get(agencyId, user, projectId, phaseId);
  }

  /** Shared edit access for phase details, covers and attachments. Notes have a separate rule. */
  async editable(agencyId: string, user: UserRow, projectId: string, phaseId: string) {
    const viewer = await this.viewers.staff(agencyId, user);
    const { project, record } = await this.visible(agencyId, viewer, projectId, phaseId);
    if (!canEditPhase(viewer, record.phase))
      throw new ForbiddenException("You can't edit this phase");
    return { viewer, project, record };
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
}
