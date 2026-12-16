import { ForbiddenException, Injectable } from "@nestjs/common";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { staffReads } from "../../core/permissions/staff-reads";
import { PermissionService } from "../../core/permissions/permission.service";
import type { ShellViewer } from "../shell/shell-counts";
import { LiveListenerPolicy } from "../../core/realtime/live-listener";

/**
 * Who reads notifications: staff with the Notifications page, and a client
 * company's owner, as for live updates. Their teammates have none.
 */
@Injectable()
export class NotificationReaders {
  constructor(
    private readonly listeners: LiveListenerPolicy,
    private readonly permissions: PermissionService,
  ) {}

  async allows(agencyId: string, user: UserRow): Promise<boolean> {
    if (user.kind === "staff")
      return this.permissions.can(agencyId, user, staffReads.notifications);
    return this.listeners.allows(agencyId, user);
  }

  async forShell({ agencyId, user, holds }: ShellViewer): Promise<boolean> {
    return user.kind === "staff"
      ? holds.has(staffReads.notifications)
      : this.listeners.allows(agencyId, user);
  }

  async assert(agencyId: string, user: UserRow): Promise<void> {
    if (await this.allows(agencyId, user)) return;
    throw new ForbiddenException("You don't have Notifications");
  }
}
