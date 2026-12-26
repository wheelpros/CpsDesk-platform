import { Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../../core/permissions/permission.service";
import type { Handover, HeldWork, StaffWork } from "../../../core/staff-work/staff-work";
import { ProjectNotifier } from "../notify/project-notifier";
import { ProjectWorkRepository } from "./project-work.repository";

/** The projects a staff member manages; whoever takes over must be able to manage projects. */
@Injectable()
export class ProjectWork implements StaffWork {
  readonly area = "projects";

  constructor(
    private readonly work: ProjectWorkRepository,
    private readonly permissions: PermissionService,
    private readonly notifier: ProjectNotifier,
  ) {}

  async heldBy(agencyId: string, from: UserRow, to: UserRow | null): Promise<HeldWork[]> {
    const managed = await this.work.managedBy(agencyId, from.id);
    const moves = !!to && (await this.canManage(agencyId, to));
    return managed.map(({ id, title }) => ({ id, title, at: null, moves, clashes: false }));
  }

  async handOver({ agency, from, to, by, actor }: Handover): Promise<void> {
    if (!(await this.canManage(agency.id, to))) return;
    const moved = await this.work.replace(agency.id, from.id, to.id, actor);
    for (const project of moved) {
      await this.notifier.managerAssigned(agency.id, project, to.id, by);
    }
  }

  private canManage(agencyId: string, person: UserRow): Promise<boolean> {
    return this.permissions.can(agencyId, person, "projects.be_manager");
  }
}
