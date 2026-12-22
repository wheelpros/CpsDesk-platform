import { ForbiddenException, Injectable } from "@nestjs/common";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { staffReads } from "../../core/permissions/staff-reads";
import { PermissionService } from "../../core/permissions/permission.service";
import type { ShellViewer } from "../shell/shell-counts";

/**
 * Who reads notifications: staff with the Notifications page, and everyone on
 * a client's account, who each see only what was addressed to them.
 */
@Injectable()
export class NotificationReaders {
  constructor(private readonly permissions: PermissionService) {}

  async allows(agencyId: string, user: UserRow): Promise<boolean> {
    if (user.kind === "client") return true;
    return this.permissions.can(agencyId, user, staffReads.notifications);
  }

  forShell({ user, holds }: ShellViewer): boolean {
    return user.kind === "client" || holds.has(staffReads.notifications);
  }

  async assert(agencyId: string, user: UserRow): Promise<void> {
    if (await this.allows(agencyId, user)) return;
    throw new ForbiddenException("You don't have Notifications");
  }
}
