import { ForbiddenException, Injectable } from "@nestjs/common";
import type { Permission } from "@cpsdesk/permissions";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { staffReads } from "../../core/permissions/staff-reads";
import { PermissionService } from "../../core/permissions/permission.service";

/** A staff member looking at projects, with the permissions they hold right now. */
export interface StaffViewer {
  kind: "staff";
  id: string;
  holds: ReadonlySet<Permission>;
}

/** A client person: they see their own company's projects, read-only. */
export interface ClientViewer {
  kind: "client";
  id: string;
  clientAccountId: string;
}

export type ProjectViewer = StaffViewer | ClientViewer;

/**
 * Who is asking, decided once per request. Staff and clients share the
 * project routes, so the page permission is checked here rather than on the
 * route: staff need pages.projects, clients need nothing more than a session.
 */
@Injectable()
export class ProjectViewerService {
  constructor(private readonly permissions: PermissionService) {}

  async of(agencyId: string, user: UserRow): Promise<ProjectViewer> {
    if (user.kind === "client") {
      if (!user.clientAccountId) throw new ForbiddenException("You can't do that");
      return { kind: "client", id: user.id, clientAccountId: user.clientAccountId };
    }
    const holds = new Set(await this.permissions.held(agencyId, user));
    if (!holds.has(staffReads.projects)) {
      throw new ForbiddenException("You don't have permission to do that");
    }
    return { kind: "staff", id: user.id, holds };
  }

  /** As of(), for routes only staff may use. */
  async staff(agencyId: string, user: UserRow): Promise<StaffViewer> {
    const viewer = await this.of(agencyId, user);
    if (viewer.kind !== "staff") throw new ForbiddenException("You can't do that");
    return viewer;
  }
}
