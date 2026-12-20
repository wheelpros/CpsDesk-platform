import { ForbiddenException, Injectable } from "@nestjs/common";
import { SessionsRepository, type UserRow } from "../../core/auth/sessions/sessions.repository";
import { staffReads } from "../../core/permissions/staff-reads";
import { PermissionService } from "../../core/permissions/permission.service";
import type { ShellViewer } from "../shell/shell-counts";

/**
 * Who reads notifications: staff with the Notifications page, and a client
 * company's owner. Their teammates have none.
 */
@Injectable()
export class NotificationReaders {
  constructor(
    private readonly sessions: SessionsRepository,
    private readonly permissions: PermissionService,
  ) {}

  async allows(agencyId: string, user: UserRow): Promise<boolean> {
    if (user.kind === "staff")
      return this.permissions.can(agencyId, user, staffReads.notifications);
    return this.sessions.ownsCompany(agencyId, user);
  }

  async forShell({ agencyId, user, holds }: ShellViewer): Promise<boolean> {
    return user.kind === "staff"
      ? holds.has(staffReads.notifications)
      : this.sessions.ownsCompany(agencyId, user);
  }

  async assert(agencyId: string, user: UserRow): Promise<void> {
    if (await this.allows(agencyId, user)) return;
    throw new ForbiddenException("You don't have Notifications");
  }
}
