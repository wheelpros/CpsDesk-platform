import { BadRequestException, Injectable } from "@nestjs/common";
import type {
  PersonPermissionChanges,
  PersonPermissions,
  RolePermissionChanges,
  RolePermissions,
  StaffOption,
} from "@cpsdesk/contracts";
import type { Actor } from "@cpsdesk/db";
import {
  decide,
  isAssignable,
  isPermission,
  permissionChangeRefusal,
  PERMISSION_KEYS,
  staffActionRefusal,
  STAFF_ROLES,
  type Permission,
  type PermissionRows,
  type StaffRole,
} from "@cpsdesk/permissions";
import { isUuid, notFound } from "../../../core/http/not-found";
import { PermissionsRepository } from "../../../core/permissions/permissions.repository";
import { staffRefusal } from "../access/staff-refusal";
import { StaffMembersRepository, type Staffer } from "../access/staff-members.repository";
import { StaffListRepository } from "../staff/staff-list.repository";
import { PermissionChoicesRepository, type RoleChoiceRow } from "./permission-choices.repository";

const editablePermissions = PERMISSION_KEYS.filter(isAssignable);

/** Settings > Roles & permissions: who may do what, by role and for one person. */
@Injectable()
export class PermissionsSettingsService {
  constructor(
    private readonly choices: PermissionChoicesRepository,
    private readonly stored: PermissionsRepository,
    private readonly staff: StaffMembersRepository,
    private readonly list: StaffListRepository,
  ) {}

  async roles(agencyId: string): Promise<RolePermissions> {
    const saved = await this.choices.roleChoices(agencyId);
    return { rows: editablePermissions.map((permission) => roleRow(permission, saved)) };
  }

  async prepareRoles(agencyId: string, actorId: string, input: RolePermissionChanges) {
    const changes = input.changes.map((change) => ({
      ...change,
      permission: known(change.permission),
    }));
    if (changes.some((change) => !isAssignable(change.permission))) {
      throw new BadRequestException("permission: Only the Director holds this");
    }
    const acting = await this.actingStaffer(agencyId, actorId);
    for (const role of new Set(changes.map((change) => change.role))) {
      const keys = changes
        .filter((change) => change.role === role)
        .map((change) => change.permission);
      const refusal = permissionChangeRefusal(acting, keys, role);
      if (refusal) throw staffRefusal(refusal);
    }
    return changes;
  }

  async saveRoles(agencyId: string, actorId: string, input: RolePermissionChanges, actor: Actor) {
    const changes = await this.prepareRoles(agencyId, actorId, input);
    await this.choices.saveRoleChoices(agencyId, changes, actor);
    return this.roles(agencyId);
  }

  /** The person picker only needs names and roles. */
  async people(agencyId: string): Promise<StaffOption[]> {
    const people = await this.list.activePeople(agencyId);
    return people.filter((person) => person.role !== "director");
  }

  async person(agencyId: string, userId: string): Promise<PersonPermissions> {
    const person = isUuid(userId) ? await this.staff.find(agencyId, userId) : null;
    if (!person) throw notFound();
    const rows = await this.stored.rowsFor(agencyId, person.id, person.role);
    return {
      person: { id: person.id, name: person.name, role: person.role },
      rows: editablePermissions.map((permission) => personRow(person, permission, rows)),
    };
  }

  async preparePerson(
    agencyId: string,
    actorId: string,
    userId: string,
    input: PersonPermissionChanges,
  ) {
    const target = isUuid(userId) ? await this.staff.find(agencyId, userId) : null;
    if (!target) throw notFound();
    const changes = input.changes.map((change) => ({
      ...change,
      permission: known(change.permission),
    }));
    const acting = await this.actingStaffer(agencyId, actorId);
    const refusal =
      staffActionRefusal(acting, target, "permissions") ??
      permissionChangeRefusal(
        acting,
        changes.map((change) => change.permission),
        null,
      );
    if (refusal) throw staffRefusal(refusal);
    return { changes, status: target.status };
  }

  async savePerson(
    agencyId: string,
    actorId: string,
    userId: string,
    input: PersonPermissionChanges,
    actor: Actor,
  ): Promise<PersonPermissions> {
    const { changes } = await this.preparePerson(agencyId, actorId, userId, input);
    await this.choices.savePersonChoices(agencyId, userId, changes, actor);
    return this.person(agencyId, userId);
  }

  /** Drops their own exceptions, so their role alone decides. */
  async clearPerson(agencyId: string, userId: string, actor: Actor): Promise<void> {
    const own = await this.choices.personChoices(agencyId, userId);
    const cleared = own.map(({ permission }) => ({ permission, allowed: null }));
    await this.choices.savePersonChoices(agencyId, userId, cleared, actor);
  }

  private async actingStaffer(agencyId: string, actorId: string): Promise<Staffer> {
    const acting = await this.staff.find(agencyId, actorId);
    if (!acting) throw notFound();
    return acting;
  }
}

function known(permission: string): Permission {
  if (!isPermission(permission))
    throw new BadRequestException(`permission: Unknown key ${permission}`);
  return permission;
}

function roleRow(permission: Permission, saved: RoleChoiceRow[]): RolePermissions["rows"][number] {
  const cell = (role: StaffRole) => {
    const choice = saved.find((row) => row.role === role && row.permission === permission);
    const rows: PermissionRows = {
      role: choice ? { [permission]: choice.allowed } : {},
      person: {},
    };
    const decision = decide({ kind: "staff", role }, permission, rows);
    return { allowed: decision.allowed, changed: decision.source === "role" };
  };
  const cells = Object.fromEntries(STAFF_ROLES.map((role) => [role, cell(role)]));
  return { permission, ...(cells as Record<StaffRole, ReturnType<typeof cell>>) };
}

function personRow(person: Staffer, permission: Permission, rows: PermissionRows) {
  const principal = { kind: "staff" as const, role: person.role };
  const decision = decide(principal, permission, rows);
  const byRole = decide(principal, permission, { role: rows.role, person: {} });
  return {
    permission,
    allowed: decision.allowed,
    source: decision.source === "system" ? ("default" as const) : decision.source,
    roleAllows: byRole.allowed,
  };
}
