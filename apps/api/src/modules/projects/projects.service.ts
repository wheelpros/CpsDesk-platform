import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import type {
  ClientProjectPage,
  CreateProject,
  CreatedProject,
  Project,
  ProjectFormOptions,
  ProjectListQuery,
  ProjectStaffMember,
  StaffProject,
  StaffProjectPage,
  UpdateProject,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import type { UserRow } from "../../core/auth/sessions.repository";
import { isUuid, notFound } from "../../core/http/not-found";
import { pageFrom } from "../../core/http/paging";
import { PermissionService } from "../../core/permissions/permission.service";
import { StorageService } from "../../core/storage/storage.service";
import { fileUrlOf } from "./file-url";
import { ProjectPeopleRepository } from "./project-people.repository";
import { canAddPhase, canDeleteProject, canEditProject } from "./project-rules";
import { ProjectViewerService, type ProjectViewer, type StaffViewer } from "./project-viewer";
import { ProjectsRepository, type ProjectRecord, type ProjectRow } from "./projects.repository";
import { ProjectWritesRepository, type ProjectValues } from "./project-writes.repository";

export const STALE_PROJECT = "Someone else changed this project. Reload to see their changes.";

/** Projects for staff and clients: the list, one project, and staff's changes to them. */
@Injectable()
export class ProjectsService {
  constructor(
    private readonly viewers: ProjectViewerService,
    private readonly projects: ProjectsRepository,
    private readonly writes: ProjectWritesRepository,
    private readonly people: ProjectPeopleRepository,
    private readonly permissions: PermissionService,
    private readonly storage: StorageService,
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
      managers: (await this.managersAmong(agencyId, staff)).map(({ id, name }) => ({ id, name })),
      members: staff.map(toMember),
    };
  }

  async create(
    agencyId: string,
    user: UserRow,
    input: CreateProject,
    actor: Actor,
  ): Promise<CreatedProject> {
    const viewer = await this.viewers.staff(agencyId, user);
    if (!viewer.holds.has("projects.create")) {
      throw new ForbiddenException("You don't have permission to do that");
    }
    const memberIds = unique(input.memberIds);
    await this.checkChoices(agencyId, viewer, input, memberIds, null);
    const id = await this.writes.create(
      agencyId,
      valuesOf(input),
      memberIds,
      input.idempotencyKey,
      actor,
    );
    return { id };
  }

  async get(agencyId: string, user: UserRow, id: string): Promise<Project> {
    const viewer = await this.viewers.of(agencyId, user);
    return this.present(agencyId, viewer, await this.visible(agencyId, viewer, id));
  }

  async update(
    agencyId: string,
    user: UserRow,
    id: string,
    input: UpdateProject,
    actor: Actor,
  ): Promise<Project> {
    const viewer = await this.viewers.staff(agencyId, user);
    const record = await this.visible(agencyId, viewer, id);
    if (!canEditProject(viewer, record.project)) {
      throw new ForbiddenException("You can't edit this project");
    }
    const memberIds = unique(input.memberIds);
    await this.checkChoices(agencyId, viewer, input, memberIds, record);
    const outcome = await this.writes.update(
      agencyId,
      id,
      input.version,
      valuesOf(input),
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
    await this.storage.removeQuietly(keys);
  }

  /** The project, if the viewer may see it. Otherwise the same 404 as a missing one. */
  async visible(agencyId: string, viewer: ProjectViewer, id: string): Promise<ProjectRecord> {
    if (!isUuid(id)) throw notFound();
    const record = await this.projects.findVisible(agencyId, viewer, id);
    if (!record) throw notFound();
    return record;
  }

  private async present(
    agencyId: string,
    viewer: ProjectViewer,
    record: ProjectRecord,
  ): Promise<Project> {
    const { project } = record;
    const base = {
      id: project.id,
      title: project.title,
      description: project.description,
      startDate: project.startDate,
      endDate: project.endDate,
      status: project.status,
      progress: project.progress,
      bucket: record.bucket,
      imageUrl: record.image ? fileUrlOf(record.image) : null,
    };
    if (viewer.kind === "client") return { ...base, view: "client" };
    const view: StaffProject = {
      ...base,
      view: "staff",
      client: { id: project.clientAccountId, name: record.clientName },
      manager:
        project.managerUserId && record.managerName
          ? { id: project.managerUserId, name: record.managerName }
          : null,
      managerLostRole:
        project.managerUserId !== null && !(await this.actingManagerId(agencyId, project)),
      members: record.members.map(toMember),
      clientLocked: record.clientLocked,
      phaseCounts: {
        total: record.phaseCounts.total,
        completed: record.phaseCounts.completed,
        inProgress: record.phaseCounts.total - record.phaseCounts.completed,
      },
      can: {
        edit: canEditProject(viewer, project),
        delete: canDeleteProject(viewer, project),
        addPhase: canAddPhase(viewer, record.isMember),
      },
      version: project.version,
    };
    return view;
  }

  /** The manager, while they are active and still hold projects.be_manager; otherwise null. */
  async actingManagerId(agencyId: string, project: ProjectRow): Promise<string | null> {
    if (!project.managerUserId) return null;
    const manager = await this.people.person(agencyId, project.managerUserId);
    if (!manager || manager.status !== "active") return null;
    const allowed = await this.permissions.can(agencyId, manager, "projects.be_manager");
    return allowed ? manager.id : null;
  }

  private async managersAmong(agencyId: string, staff: UserRow[]): Promise<UserRow[]> {
    return this.permissions.holders(agencyId, staff, "projects.be_manager");
  }

  /**
   * The client must be one the viewer reaches, a new manager must hold
   * projects.be_manager, and new members must be active staff. What the
   * project already had may stay, so a save never fails over someone
   * else's role change.
   */
  private async checkChoices(
    agencyId: string,
    viewer: StaffViewer,
    input: CreateProject | UpdateProject,
    memberIds: string[],
    before: ProjectRecord | null,
  ) {
    const keepsClient = before?.project.clientAccountId === input.clientId;
    if (!keepsClient && !(await this.people.clientsFor(agencyId, viewer, input.clientId)).length) {
      throw notFound();
    }
    const keepsManager = before?.project.managerUserId === input.managerId;
    if (input.managerId && !keepsManager) {
      const [candidate] = await this.people.activeStaff(agencyId, [input.managerId]);
      const managers = candidate ? await this.managersAmong(agencyId, [candidate]) : [];
      if (!managers.length) throw new BadRequestException("managerId: can't manage projects");
    }
    const already = new Set(before?.members.map((member) => member.id));
    const newcomers = memberIds.filter((id) => !already.has(id));
    if ((await this.people.activeStaff(agencyId, newcomers)).length !== newcomers.length) {
      throw new BadRequestException("memberIds: only active staff can be members");
    }
  }
}

const unique = (ids: readonly string[]) => [...new Set(ids)];

function valuesOf(input: CreateProject | UpdateProject): ProjectValues {
  return {
    clientAccountId: input.clientId,
    title: input.title,
    description: input.description,
    startDate: input.startDate,
    endDate: input.endDate,
    status: input.status,
    progress: input.progress,
    managerUserId: input.managerId,
  };
}

function toMember(person: { id: string; name: string; role: string | null }): ProjectStaffMember {
  return {
    id: person.id,
    name: person.name,
    role: (person.role ?? "admin") as ProjectStaffMember["role"],
  };
}
