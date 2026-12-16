import { Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { PermissionService } from "../../../core/permissions/permission.service";
import { MeetingRecipientsRepository } from "../notify/meeting-recipients.repository";

/**
 * Who on the team takes a client's meeting requests: their assigned staff
 * who hold calendar.use, or, for a client nobody is assigned to, the staff
 * who also hold clients.view_all and so see those requests.
 */
@Injectable()
export class ClientHostsService {
  constructor(
    private readonly people: MeetingRecipientsRepository,
    private readonly permissions: PermissionService,
  ) {}

  async of(agencyId: string, clientAccountId: string): Promise<UserRow[]> {
    return this.answerers(agencyId, await this.people.teamOf(agencyId, clientAccountId));
  }

  /** Given a client's team (maybe empty), the people who may answer for it. */
  async answerers(agencyId: string, team: UserRow[]): Promise<UserRow[]> {
    if (team.length) return this.permissions.holders(agencyId, team, "calendar.use");

    const staff = await this.people.activeStaff(agencyId);
    if (!staff.length) return [];
    const hosts = await this.permissions.holders(agencyId, staff, "calendar.use");
    return hosts.length ? this.permissions.holders(agencyId, hosts, "clients.view_all") : [];
  }
}
