import { ForbiddenException, Injectable } from "@nestjs/common";
import type { ClientStaffTeam } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import {
  isSoleTeamRole,
  isTeamRole,
  teamColumnsFor,
  TEAM_ROLES,
  type Role,
} from "@cpsdesk/permissions";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { ClientStaffRepository } from "./client-staff.repository";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import { ClientsService } from "../clients.service";

/*
 * Pickers offer every active staff member of the column's role for now. The
 * original portal narrowed them to the people under the viewer (Settings ›
 * Owner Assignments); users.reports_to is there for when Settings arrives.
 */
@Injectable()
export class ClientStaffService {
  constructor(
    private readonly clients: ClientsService,
    private readonly staff: ClientStaffRepository,
    private readonly notifications: NotificationRecorder,
  ) {}

  async team(agencyId: string, viewer: UserRow, clientId: string): Promise<ClientStaffTeam> {
    const { account } = await this.clients.visible(agencyId, viewer, clientId);
    return this.teamOf(agencyId, viewer, account.id);
  }

  async add(
    agencyId: string,
    viewer: UserRow,
    clientId: string,
    userId: string,
    actor: Actor,
  ): Promise<ClientStaffTeam> {
    const { account, role } = await this.prepareAdd(agencyId, viewer, clientId, userId);
    const isNew = await this.staff.add(
      agencyId,
      account.id,
      { userId, role, replacing: isSoleTeamRole(role) },
      actor,
    );
    if (isNew) await this.tellNewcomer(agencyId, account, { userId, role }, viewer);
    return this.teamOf(agencyId, viewer, account.id);
  }

  async remove(
    agencyId: string,
    viewer: UserRow,
    clientId: string,
    userId: string,
    actor: Actor,
  ): Promise<ClientStaffTeam> {
    const { account } = await this.prepareRemove(agencyId, viewer, clientId, userId);
    await this.staff.remove(agencyId, account.id, userId, actor);
    return this.teamOf(agencyId, viewer, account.id);
  }

  /** Who would join, and who they would replace, if the viewer may make the change. */
  async prepareAdd(agencyId: string, viewer: UserRow, clientId: string, userId: string) {
    const { account } = await this.clients.visible(agencyId, viewer, clientId);
    const role = isUuid(userId) ? await this.staff.activeStaffRole(agencyId, userId) : null;
    if (!isTeamRole(role)) throw notFound();
    this.assertManages(viewer, role);
    const team = await this.staff.team(agencyId, account.id);
    const replaced = isSoleTeamRole(role)
      ? team.filter((member) => member.role === role && member.id !== userId)
      : [];
    return { account, role, replaced, isMember: team.some((member) => member.id === userId) };
  }

  async prepareRemove(agencyId: string, viewer: UserRow, clientId: string, userId: string) {
    const { account } = await this.clients.visible(agencyId, viewer, clientId);
    const team = await this.staff.team(agencyId, account.id);
    const member = team.find((staff) => staff.id === userId);
    if (!member) throw notFound();
    this.assertManages(viewer, member.role);
    return { account, member };
  }

  private async tellNewcomer(
    agencyId: string,
    client: { id: string; name: string },
    newcomer: { userId: string; role: (typeof TEAM_ROLES)[number] },
    by: UserRow,
  ) {
    const notice = { targetId: client.id, recipientIds: [newcomer.userId], actorUserId: by.id };
    if (newcomer.role === "account_manager") {
      await this.notifications.notify(agencyId, {
        ...notice,
        type: "clients.manager_assigned",
        params: { client: client.name },
      });
      return;
    }
    await this.notifications.notify(agencyId, {
      ...notice,
      type: "clients.team_added",
      params: { client: client.name, actor: by.name },
    });
  }

  private assertManages(viewer: UserRow, role: (typeof TEAM_ROLES)[number]) {
    if (!teamColumnsFor(viewer.role as Role | null).includes(role)) {
      throw new ForbiddenException("You can't change that part of the team");
    }
  }

  private async teamOf(
    agencyId: string,
    viewer: UserRow,
    accountId: string,
  ): Promise<ClientStaffTeam> {
    const editable = teamColumnsFor(viewer.role as Role | null);
    const [members, candidates] = await Promise.all([
      this.staff.team(agencyId, accountId),
      this.staff.candidates(agencyId, accountId, editable),
    ]);
    return {
      columns: TEAM_ROLES.map((role) => ({
        role,
        members: members
          .filter((m) => m.role === role)
          .map((m) => ({ ...m, addedAt: m.addedAt.toISOString() })),
        editable: editable.includes(role),
        single: isSoleTeamRole(role),
        candidates: candidates.filter((c) => c.role === role).map(({ id, name }) => ({ id, name })),
      })),
    };
  }
}
