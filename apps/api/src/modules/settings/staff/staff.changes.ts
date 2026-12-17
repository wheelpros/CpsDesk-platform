import { Injectable } from "@nestjs/common";
import type { UpdateStaff } from "@cpsdesk/contracts";
import { change, requireChange, type ChangeContext } from "../../mcp/changes/change";
import { PermissionsSettingsService } from "../permissions/permissions-settings.service";
import { StaffService } from "./staff.service";
import type { StaffRow } from "./staff-list.repository";

function current(row: StaffRow) {
  return {
    name: row.name,
    role: row.role,
    department: row.departmentName,
    manager: row.managerName,
    status: row.status,
  };
}

@Injectable()
export class StaffChanges {
  constructor(
    private readonly staff: StaffService,
    private readonly permissions: PermissionsSettingsService,
  ) {}

  // Bind role defaults to invitations and transfers without exposing permissions
  // to a connection approved only for staff.
  private async defaults(agencyId: string, role: UpdateStaff["role"]) {
    const { rows } = await this.permissions.roles(agencyId);
    return rows.map((row) => [row.permission, row[role]]);
  }

  tools() {
    return [
      change(
        "add_staff",
        "Invite a new staff member by email. They choose their own password.",
        async ({ agency, user, actor }, input) => {
          const placement = await this.staff.prepareInvite(agency.id, input);
          return {
            state: [placement, await this.defaults(agency.id, input.role)],
            review: placement,
            apply: async () => (await this.staff.invite(agency, user, input, actor)).id,
          };
        },
      ),
      change(
        "update_staff",
        "Replace a staff member's name, role, department and manager.",
        async (ctx, { id, ...input }) => this.update(ctx, id, input),
      ),
      change(
        "assign_staff_to_manager",
        "Change a staff member's manager. Use null to clear the manager.",
        async (ctx, { id, reportsToId }) => this.update(ctx, id, { reportsToId }),
      ),
      change(
        "set_staff_active",
        "Activate or deactivate a staff account. Deactivation ends open sessions.",
        async ({ agency, user, actor }, { id, active }) => {
          const { row, target } = await this.staff.prepareActive(agency.id, user.id, id);
          requireChange(active === (row.status === "deactivated"));
          return {
            state: [row, target, await this.permissions.person(agency.id, id)],
            review: { person: row.name, currentStatus: row.status },
            apply: async () =>
              (await this.staff.setActive(agency.id, user.id, id, active, actor)).id,
          };
        },
      ),
    ];
  }

  private async update(
    { agency, user, actor }: ChangeContext,
    id: string,
    fields: UpdateStaff | Pick<UpdateStaff, "reportsToId">,
  ) {
    const { row, target, input, placement } = await this.staff.prepareUpdate(
      agency.id,
      user.id,
      id,
      fields,
    );
    return {
      state: [
        row,
        target,
        placement,
        await this.permissions.person(agency.id, id),
        ...(row.role === input.role ? [] : [await this.defaults(agency.id, input.role)]),
      ],
      review: { before: current(row), after: { name: input.name, role: input.role, ...placement } },
      apply: async () => (await this.staff.update(agency.id, user.id, id, input, actor)).id,
    };
  }
}
