import { BadRequestException, Injectable } from "@nestjs/common";
import type { CreateProject, UpdateProject } from "@cpsdesk/contracts";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { notFound } from "../../core/http/not-found";
import { PermissionService } from "../../core/permissions/permission.service";
import { ProjectPeopleRepository } from "./project-people.repository";
import type { StaffViewer } from "./project-viewer";
import type { ProjectRecord } from "./projects.repository";
import type { ProjectValues } from "./project-writes.repository";

/** The client, manager and members a project form may choose. */
@Injectable()
export class ProjectChoicesService {
  constructor(
    private readonly people: ProjectPeopleRepository,
    private readonly permissions: PermissionService,
  ) {}

  managersAmong(agencyId: string, staff: UserRow[]): Promise<UserRow[]> {
    return this.permissions.holders(agencyId, staff, "projects.be_manager");
  }

  /**
   * The client must be one the viewer reaches, a new manager must hold
   * projects.be_manager, and new members must be active staff. What the
   * project already had may stay, so a save never fails over someone
   * else's role change.
   */
  async check(
    agencyId: string,
    viewer: StaffViewer,
    input: CreateProject | UpdateProject,
    memberIds: string[],
    before: ProjectRecord | null,
  ): Promise<void> {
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

export const uniqueIds = (ids: readonly string[]) => [...new Set(ids)];

export function projectValuesOf(input: CreateProject | UpdateProject): ProjectValues {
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
