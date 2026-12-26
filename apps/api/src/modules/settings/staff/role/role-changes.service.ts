import { Injectable } from "@nestjs/common";
import type { AssignableStaffRole, StaffRoleChange } from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import { ClientManagers, managerConflict } from "../../../clients/managers/client-managers.service";
import { PermissionsSettingsService } from "../../permissions/permissions-settings.service";
import type { StaffRow } from "../staff-list.repository";
import { StaffPeople } from "../staff-people.service";
import type { StaffEdit } from "../staff.service";

/** What giving someone another role does to the clients they work on and to what they may do. */
@Injectable()
export class RoleChanges {
  constructor(
    private readonly people: StaffPeople,
    private readonly managers: ClientManagers,
    private readonly permissions: PermissionsSettingsService,
  ) {}

  async preview(
    agencyId: string,
    viewerId: string,
    id: string,
    role: AssignableStaffRole,
  ): Promise<StaffRoleChange> {
    const { row } = await this.people.allowed(agencyId, viewerId, id, "role");
    const [effects, person, roles] = await Promise.all([
      this.managers.effectsOf(agencyId, row, role),
      this.permissions.person(agencyId, id),
      this.permissions.roles(agencyId),
    ]);
    const allowedByRole = new Map(roles.rows.map((r) => [r.permission, r[role].allowed]));
    const own = person.rows.filter((r) => r.source === "override");
    const byRole = person.rows.filter((r) => r.source !== "override");
    const changing = byRole.filter((r) => allowedByRole.get(r.permission) !== r.allowed);
    return {
      ...effects,
      gains: changing.filter((r) => !r.allowed).map((r) => r.permission),
      loses: changing.filter((r) => r.allowed).map((r) => r.permission),
      exceptions: own.map(({ permission, allowed }) => ({ permission, allowed })),
    };
  }

  /** Every client that would have two Account Managers needs a choice first. */
  async assertSettled(agencyId: string, row: StaffRow, input: StaffEdit): Promise<void> {
    const { conflicts } = await this.managers.effectsOf(agencyId, row, input.role);
    const chosen = new Set(input.managerChoices?.map((choice) => choice.clientId));
    if (conflicts.some(({ client }) => !chosen.has(client.id))) throw managerConflict();
  }

  /** Inside the change that saves the role. */
  async settle(agencyId: string, row: StaffRow, input: StaffEdit, actor: Actor): Promise<void> {
    await this.managers.settle(agencyId, row, input.role, input.managerChoices ?? [], actor);
    if (input.clearExceptions) await this.permissions.clearPerson(agencyId, row.id, actor);
  }
}
