import { ForbiddenException, Injectable } from "@nestjs/common";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../core/permissions/permission.service";
import type { ClientViewer, StaffViewer } from "../projects/project-viewer";

/**
 * Who is looking at the dashboard, in the Projects module's terms so its
 * visibility rules apply unchanged. Unlike the project pages, staff don't
 * need pages.projects here: the old portal listed a person's phases on the
 * dashboard whatever pages they could open.
 */
@Injectable()
export class DashboardViewerService {
  constructor(private readonly permissions: PermissionService) {}

  async staff(agencyId: string, user: UserRow): Promise<StaffViewer> {
    if (user.kind !== "staff") throw new ForbiddenException("You can't do that");
    const holds = new Set(await this.permissions.held(agencyId, user));
    return { kind: "staff", id: user.id, holds };
  }

  client(user: UserRow): ClientViewer {
    if (user.kind !== "client" || !user.clientAccountId) {
      throw new ForbiddenException("You can't do that");
    }
    return { kind: "client", id: user.id, clientAccountId: user.clientAccountId };
  }
}
