import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  rolePermissions,
  userPermissionOverrides,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { isPermission, isStaffRole, type PermissionRows } from "@cpsdesk/permissions";
import { DB } from "../database/database.module";

/** The Director's stored choices for one person: their role's row and their own overrides. */
@Injectable()
export class PermissionsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async rowsFor(agencyId: string, userId: string, role: string | null): Promise<PermissionRows> {
    return withTenant(this.db, agencyId, async (tx) => {
      const roleRows = isStaffRole(role)
        ? await tx
            .select()
            .from(rolePermissions)
            .where(and(eq(rolePermissions.agencyId, agencyId), eq(rolePermissions.role, role)))
        : [];
      const personRows = await tx
        .select()
        .from(userPermissionOverrides)
        .where(eq(userPermissionOverrides.userId, userId));
      return { role: toMap(roleRows), person: toMap(personRows) };
    });
  }
}

/** Keys the catalog no longer has are ignored, never trusted. */
function toMap(rows: { permission: string; allowed: boolean }[]): PermissionRows["role"] {
  const map: PermissionRows["role"] = {};
  for (const row of rows) if (isPermission(row.permission)) map[row.permission] = row.allowed;
  return map;
}
