import { Injectable } from "@nestjs/common";
import {
  decide,
  effectivePermissions,
  type Permission,
  type PermissionRows,
  type Principal,
  type Role,
} from "@cpsdesk/permissions";
import type { UserRow } from "../auth/sessions/sessions.repository";
import { PermissionsRepository } from "./permissions.repository";

type PermissionSubject = Pick<UserRow, "kind" | "role" | "id"> & {
  approvedPermissions?: ReadonlySet<Permission>;
};

/**
 * Permissions are read from the database on every check, so a change the
 * Director makes applies on the person's very next request.
 */
@Injectable()
export class PermissionService {
  constructor(private readonly rows: PermissionsRepository) {}

  async can(agencyId: string, user: PermissionSubject, permission: Permission): Promise<boolean> {
    if (user.approvedPermissions && !user.approvedPermissions.has(permission)) return false;
    const rows = await this.rows.rowsFor(agencyId, user.id, user.role);
    return decide(principalOf(user), permission, rows).allowed;
  }

  /** Those of these people who hold a permission. */
  async holders<T extends PermissionSubject>(
    agencyId: string,
    users: T[],
    permission: Permission,
  ): Promise<T[]> {
    const { roles, people } = await this.rows.rowsForPermission(agencyId, permission);
    const byRole = new Map<string | null, boolean>(roles.map((row) => [row.role, row.allowed]));
    const byPerson = new Map(people.map((row) => [row.userId, row.allowed]));
    return users.filter((user) => {
      const rows = {
        role: rowOf(permission, byRole.get(user.role)),
        person: rowOf(permission, byPerson.get(user.id)),
      };
      return decide(principalOf(user), permission, rows).allowed;
    });
  }

  async held(agencyId: string, user: PermissionSubject): Promise<Permission[]> {
    if (user.kind !== "staff") return [];
    const current = effectivePermissions(
      principalOf(user),
      await this.rows.rowsFor(agencyId, user.id, user.role),
    );
    return user.approvedPermissions
      ? current.filter((key) => user.approvedPermissions?.has(key))
      : current;
  }
}

function rowOf(permission: Permission, allowed: boolean | undefined): PermissionRows["role"] {
  return allowed === undefined ? {} : { [permission]: allowed };
}

function principalOf(user: PermissionSubject): Principal {
  return { kind: user.kind, role: user.role as Role | null };
}
