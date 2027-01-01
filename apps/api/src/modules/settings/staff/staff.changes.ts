import { Injectable } from "@nestjs/common";
import type { SetStaffActive, StaffFields } from "@cpsdesk/contracts";
import { change, requireChange, type ChangeContext } from "../../mcp/changes/change";
import type { RecordNames } from "../../mcp/changes/record-names";
import { PermissionsSettingsService } from "../permissions/permissions-settings.service";
import { StaffLeaving } from "./handover/staff-leaving.service";
import { StaffPeople } from "./staff-people.service";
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

type Placement = Pick<StaffFields, "departmentId" | "reportsToId">;

function placementNames(
  { departmentId, reportsToId }: Placement,
  { department, manager }: { department: string | null; manager: string | null },
): RecordNames {
  return {
    ...(departmentId && department && { [departmentId]: department }),
    ...(reportsToId && manager && { [reportsToId]: manager }),
  };
}

@Injectable()
export class StaffChanges {
  constructor(
    private readonly staff: StaffService,
    private readonly people: StaffPeople,
    private readonly leaving: StaffLeaving,
    private readonly permissions: PermissionsSettingsService,
  ) {}

  // Bind role defaults to invitations and transfers without exposing permissions
  // to a connection approved only for staff.
  private async defaults(agencyId: string, role: StaffFields["role"]) {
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
            names: placementNames(input, placement),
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
        "Activate or deactivate a staff account. Deactivation ends open sessions. Their clients, projects, reviews and meetings stay in their name unless handOverToId names who takes them over.",
        async (ctx, input) => this.setActive(ctx, input),
      ),
    ];
  }

  private async setActive(
    { agency, user, actor }: ChangeContext,
    { id, ...access }: { id: string } & SetStaffActive,
  ) {
    const { active, handOverToId } = access;
    const { row, target } = await this.people.allowed(agency.id, user.id, id, "active");
    requireChange(active === (row.status === "deactivated"));
    requireChange(!active || !handOverToId);
    const work = active ? null : await this.workOf(agency.id, user.id, id, handOverToId);
    return {
      state: [row, target, await this.permissions.person(agency.id, id), work],
      names: { [id]: row.name, ...work?.successor },
      about: { status: row.status, ...(work && { work: work.held }) },
      apply: async () => (await this.leaving.setActive(agency, user, id, access, actor)).id,
    };
  }

  /** How much they hold in each area and how much of it would move, with who it would go to. */
  private async workOf(agencyId: string, viewerId: string, id: string, toId: string | null) {
    const { areas, successors } = await this.leaving.holdings(
      agencyId,
      viewerId,
      id,
      toId ?? undefined,
    );
    const to = successors.find((person) => person.id === toId);
    // Nobody takes over without being named in the summary.
    requireChange(!toId || to);
    return {
      held: Object.fromEntries(
        areas.map(({ area, count, moving }) => [area, { held: count, moving }]),
      ),
      successor: to && { [to.id]: to.name },
    };
  }

  private async update(
    { agency, user, actor }: ChangeContext,
    id: string,
    fields: StaffFields | Pick<StaffFields, "reportsToId">,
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
      names: { ...placementNames(input, placement), [id]: row.name },
      about: current(row),
      apply: async () => (await this.staff.update(agency.id, user.id, id, input, actor)).id,
    };
  }
}
