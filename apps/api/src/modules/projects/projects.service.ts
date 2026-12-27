import { ProjectNotifier } from "./notify/project-notifier";
import { ConflictException, ForbiddenException, Injectable } from "@nestjs/common";
import type {
  ClientProjectPage,
  CreateProject,
  CreatedProject,
  Project,
  ProjectFormOptions,
  ProjectListQuery,
  StaffProjectPage,
  UpdateProject,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../core/http/not-found";
import { pageFrom } from "../../core/http/paging";
import { PermissionService } from "../../core/permissions/permission.service";
import { StorageService } from "../../core/storage/storage.service";
import { ProjectChoicesService, projectValuesOf, uniqueIds } from "./project-choices.service";
import { ProjectPeopleRepository } from "./project-people.repository";
import { canDeleteProject, canEditProject } from "./project-rules";
import { presentProject, toMember } from "./project-view";
import { ProjectViewerService, type ProjectViewer } from "./project-viewer";
import { ProjectsRepository, type ProjectRecord, type ProjectRow } from "./projects.repository";
import { ProjectWritesRepository } from "./project-writes.repository";

export const STALE_PROJECT = "Someone else changed this project. Reload to see their changes.";

/** Projects for staff and clients: the list, one project, and staff's changes to them. */
@Injectable()
export class ProjectsService {
  constructor(
    private readonly viewers: ProjectViewerService,
    private readonly projects: ProjectsRepository,
    private readonly writes: ProjectWritesRepository,
    private readonly people: ProjectPeopleRepository,
    private readonly choices: ProjectChoicesService,
    private readonly permissions: PermissionService,
    private readonly storage: StorageService,
    private readonly notifier: ProjectNotifier,
  ) {}

  async page(
    agencyId: string,
    user: UserRow,
    query: ProjectListQuery,
  ): Promise<StaffProjectPage | ClientProjectPage> {
    const viewer = await this.viewers.of(agencyId, user);
    const { rows, total, stats } = await this.projects.page(agencyId, viewer, query);
    const base = rows.map((row) => ({
      id: row.id,
      title: row.title,
      startDate: row.startDate,
      endDate: row.endDate,
      status: row.status,
      progress: row.progress,
      bucket: row.bucket,
    }));
    if (viewer.kind === "client") return { ...pageFrom(base, total, query.page), stats };
    const items = rows.map((row, i) => ({
      ...base[i]!,
      client: { id: row.clientId, name: row.clientName },
      canEdit: canEditProject(viewer, row),
      canDelete: canDeleteProject(viewer, row),
    }));
    return {
      ...pageFrom(items, total, query.page),
      stats,
      canCreate: viewer.holds.has("projects.create"),
    };
  }

  async formOptions(agencyId: string, user: UserRow): Promise<ProjectFormOptions> {
    const viewer = await this.viewers.staff(agencyId, user);
    const staff = await this.people.activeStaff(agencyId);
    return {
      clients: await this.people.clientsFor(agencyId, viewer),
      managers: (await this.choices.managersAmong(agencyId, staff)).map(({ id, name }) => ({
        id,
        name,
      })),
      members: staff.map(toMember),
    };
  }

  /** Who joins the new project, once the person may create it with these choices. */
  async prepareCreate(agencyId: string, user: UserRow, input: CreateProject): Promise<string[]> {
    const viewer = await this.viewers.staff(agencyId, user);
    if (!viewer.holds.has("projects.create")) {
      throw new ForbiddenException("You don't have permission to do that");
    }
    const memberIds = uniqueIds(input.memberIds);
    await this.choices.check(agencyId, viewer, input, memberIds, null);
    return memberIds;
  }

  async create(
    agencyId: string,
    user: UserRow,
    input: CreateProject,
    actor: Actor,
  ): Promise<CreatedProject> {
    const memberIds = await this.prepareCreate(agencyId, user, input);
    const { id, isNew } = await this.writes.create(
      agencyId,
      projectValuesOf(input),
      memberIds,
      input.idempotencyKey,
      actor,
    );
    if (isNew) {
      const project = { id, title: input.title };
      await this.notifier.membersAdded(agencyId, project, memberIds, user.id);
      await this.notifier.managerAssigned(agencyId, project, input.managerId, user);
    }
    return { id };
  }

  async get(agencyId: string, user: UserRow, id: string): Promise<Project> {
    const viewer = await this.viewers.of(agencyId, user);
    const record = await this.visible(agencyId, viewer, id);
    const managerLostRole =
      viewer.kind === "staff" &&
      record.project.managerUserId !== null &&
      !(await this.actingManagerId(agencyId, record.project));
    return presentProject(viewer, record, managerLostRole);
  }

  async prepareUpdate(agencyId: string, user: UserRow, id: string, input: UpdateProject) {
    const { viewer, record } = await this.editable(agencyId, user, id);
    const memberIds = uniqueIds(input.memberIds);
    await this.choices.check(agencyId, viewer, input, memberIds, record);
    return { record, memberIds };
  }

  async update(
    agencyId: string,
    user: UserRow,
    id: string,
    input: UpdateProject,
    actor: Actor,
  ): Promise<Project> {
    const { record, memberIds } = await this.prepareUpdate(agencyId, user, id, input);
    const outcome = await this.writes.update(
      agencyId,
      id,
      input.version,
      projectValuesOf(input),
      memberIds,
      actor,
    );
    if (outcome === "gone") throw notFound();
    if (outcome === "stale") throw new ConflictException(STALE_PROJECT);
    if (outcome === "client_locked") {
      throw new ConflictException(
        "The client can't change: this project already has published phases or files for the client.",
      );
    }
    const before = new Set(record.members.map((member) => member.id));
    const added = memberIds.filter((memberId) => !before.has(memberId));
    const project = { id, title: input.title };
    await this.notifier.membersAdded(agencyId, project, added, user.id);
    if (input.managerId !== record.project.managerUserId) {
      await this.notifier.managerAssigned(agencyId, project, input.managerId, user);
    }
    return this.get(agencyId, user, id);
  }

  async delete(agencyId: string, user: UserRow, id: string, actor: Actor): Promise<void> {
    const viewer = await this.viewers.staff(agencyId, user);
    const record = await this.visible(agencyId, viewer, id);
    if (!canDeleteProject(viewer, record.project)) {
      throw new ForbiddenException("You can't delete this project");
    }
    const keys = await this.writes.delete(agencyId, id, actor);
    if (!keys) throw notFound();
    await this.notifier.projectGone(agencyId, id);
    await this.storage.removeQuietly(keys);
  }

  /** Project updates and image changes require the same edit access. */
  async editable(agencyId: string, user: UserRow, id: string) {
    const viewer = await this.viewers.staff(agencyId, user);
    const record = await this.visible(agencyId, viewer, id);
    if (!canEditProject(viewer, record.project)) {
      throw new ForbiddenException("You can't edit this project");
    }
    return { viewer, record };
  }

  /** The project, if the viewer may see it. Otherwise the same 404 as a missing one. */
  async visible(agencyId: string, viewer: ProjectViewer, id: string): Promise<ProjectRecord> {
    if (!isUuid(id)) throw notFound();
    const record = await this.projects.findVisible(agencyId, viewer, id);
    if (!record) throw notFound();
    return record;
  }

  /** The manager, while they are active and still hold projects.be_manager; otherwise null. */
  async actingManagerId(agencyId: string, project: ProjectRow): Promise<string | null> {
    if (!project.managerUserId) return null;
    const manager = await this.people.person(agencyId, project.managerUserId);
    if (!manager || manager.status !== "active") return null;
    const allowed = await this.permissions.can(agencyId, manager, "projects.be_manager");
    return allowed ? manager.id : null;
  }
}
