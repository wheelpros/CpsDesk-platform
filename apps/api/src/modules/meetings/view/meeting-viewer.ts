import type { Permission } from "@cpsdesk/permissions";
import { ForbiddenException, Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { staffReads } from "../../../core/permissions/staff-reads";
import { PermissionService } from "../../../core/permissions/permission.service";

/**
 * A staff member looking at meetings. Every staff role sees the same ones;
 * canUse (calendar.use) decides whether they may book, answer and move them,
 * and seesUnassigned (clients.view_all) adds requests nobody is assigned to.
 */
export interface StaffMeetingViewer {
  kind: "staff";
  id: string;
  canUse: boolean;
  seesUnassigned: boolean;
}

/** A client person. The account's owner answers what the team sends to nobody in particular. */
export interface ClientMeetingViewer {
  kind: "client";
  id: string;
  clientAccountId: string;
  isOwner: boolean;
}

export type MeetingViewer = StaffMeetingViewer | ClientMeetingViewer;

export function staffMeetingViewer(id: string, holds: ReadonlySet<Permission>): StaffMeetingViewer {
  return {
    kind: "staff",
    id,
    canUse: holds.has(staffReads.meetings),
    seesUnassigned: holds.has("clients.view_all"),
  };
}
@Injectable()
export class MeetingViewerService {
  constructor(private readonly permissions: PermissionService) {}

  async staff(agencyId: string, user: UserRow): Promise<StaffMeetingViewer> {
    if (user.kind !== "staff") throw new ForbiddenException("You can't do that");
    const holds = new Set(await this.permissions.held(agencyId, user));
    return staffMeetingViewer(user.id, holds);
  }

  /** Staff who will book or answer: the Appointments page needs calendar.use. */
  async booker(agencyId: string, user: UserRow): Promise<StaffMeetingViewer> {
    const viewer = await this.staff(agencyId, user);
    if (!viewer.canUse) throw new ForbiddenException("You don't have permission to do that");
    return viewer;
  }

  client(user: UserRow, ownerUserId: string | null): ClientMeetingViewer {
    if (user.kind !== "client" || !user.clientAccountId) {
      throw new ForbiddenException("You can't do that");
    }
    return {
      kind: "client",
      id: user.id,
      clientAccountId: user.clientAccountId,
      isOwner: ownerUserId === user.id,
    };
  }
}
