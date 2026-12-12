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
    const unassigned = team.length === 0;
    const candidates = unassigned ? await this.people.activeStaff(agencyId) : team;
    const checked = await Promise.all(
      candidates.map(async (user) => {
        const held = new Set(await this.permissions.held(agencyId, user));
        return held.has("calendar.use") && (!unassigned || held.has("clients.view_all"))
          ? user
          : null;
      }),
    );
    return checked.filter((user): user is UserRow => user !== null);
  }
}
