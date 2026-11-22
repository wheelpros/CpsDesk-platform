import { Injectable } from "@nestjs/common";
import {
  decide,
  effectivePermissions,
  type Permission,
  type Principal,
  type Role,
} from "@cpsdesk/permissions";
import type { UserRow } from "../auth/sessions.repository";
import { PermissionsRepository } from "./permissions.repository";

/**
 * Permissions are read from the database on every check, so a change the
 * Director makes applies on the person's very next request.
 */
@Injectable()
export class PermissionService {
  constructor(private readonly rows: PermissionsRepository) {}

  async can(agencyId: string, user: UserRow, permission: Permission): Promise<boolean> {
    const rows = await this.rows.rowsFor(agencyId, user.id, user.role);
    return decide(principalOf(user), permission, rows).allowed;
  }

  async held(agencyId: string, user: UserRow): Promise<Permission[]> {
    if (user.kind !== "staff") return [];
    return effectivePermissions(
      principalOf(user),
      await this.rows.rowsFor(agencyId, user.id, user.role),
    );
  }
}

function principalOf(user: UserRow): Principal {
  return { kind: user.kind, role: user.role as Role | null };
}
