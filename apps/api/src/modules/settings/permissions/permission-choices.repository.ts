import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  recordAudit,
  rolePermissions,
  userPermissionOverrides,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { isPermission, type Permission, type StaffRole } from "@cpsdesk/permissions";
import { DB } from "../../../core/database/database.module";

export interface RoleChoice {
  role: StaffRole;
  permission: Permission;
  /** Null removes the choice, so the default applies again. */
  allowed: boolean | null;
}
export type PersonChoice = Omit<RoleChoice, "role">;
export type RoleChoiceRow = Omit<RoleChoice, "allowed"> & { allowed: boolean };

/** The Director's stored permission choices, as Settings reads and saves them. */
@Injectable()
export class PermissionChoicesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async roleChoices(agencyId: string): Promise<RoleChoiceRow[]> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          role: rolePermissions.role,
          permission: rolePermissions.permission,
          allowed: rolePermissions.allowed,
        })
        .from(rolePermissions),
    );
    return rows.filter((row): row is RoleChoiceRow => isPermission(row.permission));
  }

  async saveRoleChoices(agencyId: string, choices: RoleChoice[], actor: Actor) {
    await withTenant(this.db, agencyId, async (tx) => {
      for (const choice of choices) await saveRoleChoice(tx, agencyId, choice, actor);
      await recordAudit(tx, agencyId, actor, {
        action: "permissions.role_changed",
        targetType: "agency",
        targetId: agencyId,
        after: { changes: choices.length },
      });
    });
  }

  async savePersonChoices(agencyId: string, userId: string, choices: PersonChoice[], actor: Actor) {
    await withTenant(this.db, agencyId, async (tx) => {
      for (const choice of choices) await savePersonChoice(tx, agencyId, userId, choice, actor);
      await recordAudit(tx, agencyId, actor, {
        action: "permissions.person_changed",
        targetType: "user",
        targetId: userId,
        after: { changes: choices.length },
      });
    });
  }
}

async function saveRoleChoice(tx: TenantTx, agencyId: string, choice: RoleChoice, actor: Actor) {
  const { role, permission, allowed } = choice;
  if (allowed === null) {
    await tx
      .delete(rolePermissions)
      .where(and(eq(rolePermissions.role, role), eq(rolePermissions.permission, permission)));
    return;
  }
  const set = { allowed, updatedBy: actor.userId, updatedAt: new Date() };
  await tx
    .insert(rolePermissions)
    .values({ agencyId, role, permission, ...set })
    .onConflictDoUpdate({
      target: [rolePermissions.agencyId, rolePermissions.role, rolePermissions.permission],
      set,
    });
}

async function savePersonChoice(
  tx: TenantTx,
  agencyId: string,
  userId: string,
  choice: PersonChoice,
  actor: Actor,
) {
  const { permission, allowed } = choice;
  if (allowed === null) {
    await tx
      .delete(userPermissionOverrides)
      .where(
        and(
          eq(userPermissionOverrides.userId, userId),
          eq(userPermissionOverrides.permission, permission),
        ),
      );
    return;
  }
  const set = { allowed, updatedBy: actor.userId, updatedAt: new Date() };
  await tx
    .insert(userPermissionOverrides)
    .values({ agencyId, userId, permission, ...set })
    .onConflictDoUpdate({
      target: [
        userPermissionOverrides.agencyId,
        userPermissionOverrides.userId,
        userPermissionOverrides.permission,
      ],
      set,
    });
}
