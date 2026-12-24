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
import type { PermissionChoiceName } from "@cpsdesk/contracts";
import { isPermission, type Permission, type StaffRole } from "@cpsdesk/permissions";
import { DB } from "../../../core/database/database.module";

export interface RoleChoice {
  role: StaffRole;
  permission: Permission;
  /** Null removes the choice, so the default applies again. */
  allowed: boolean | null;
}
export type PersonChoice = Omit<RoleChoice, "role">;
export interface StoredChoice {
  permission: Permission;
  allowed: boolean;
}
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

  async personChoices(agencyId: string, userId: string): Promise<StoredChoice[]> {
    return withTenant(this.db, agencyId, (tx) => storedForPerson(tx, userId));
  }

  /** One Tracking record for each role, naming every permission that changed. */
  async saveRoleChoices(agencyId: string, choices: RoleChoice[], actor: Actor) {
    await withTenant(this.db, agencyId, async (tx) => {
      for (const role of new Set(choices.map((choice) => choice.role))) {
        const wanted = choices.filter((choice) => choice.role === role);
        const changed = changedFrom(await storedForRole(tx, role), wanted);
        if (!changed) continue;
        for (const choice of wanted) await saveRoleChoice(tx, agencyId, choice, actor);
        await recordAudit(tx, agencyId, actor, {
          action: "permissions.role_changed",
          targetType: "agency",
          targetId: agencyId,
          before: { permissions: changed.before },
          after: { role, permissions: changed.after },
        });
      }
    });
  }

  async savePersonChoices(agencyId: string, userId: string, choices: PersonChoice[], actor: Actor) {
    await withTenant(this.db, agencyId, async (tx) => {
      const changed = changedFrom(await storedForPerson(tx, userId), choices);
      if (!changed) return;
      for (const choice of choices) await savePersonChoice(tx, agencyId, userId, choice, actor);
      await recordAudit(tx, agencyId, actor, {
        action: "permissions.person_changed",
        targetType: "user",
        targetId: userId,
        before: { permissions: changed.before },
        after: { permissions: changed.after },
      });
    });
  }
}

/** Locked, so what Tracking calls the old value is what this change replaced. */
function storedForRole(tx: TenantTx, role: StaffRole): Promise<StoredChoice[]> {
  return tx
    .select({ permission: rolePermissions.permission, allowed: rolePermissions.allowed })
    .from(rolePermissions)
    .where(eq(rolePermissions.role, role))
    .for("update")
    .then(knownOnly);
}

function storedForPerson(tx: TenantTx, userId: string): Promise<StoredChoice[]> {
  return tx
    .select({
      permission: userPermissionOverrides.permission,
      allowed: userPermissionOverrides.allowed,
    })
    .from(userPermissionOverrides)
    .where(eq(userPermissionOverrides.userId, userId))
    .for("update")
    .then(knownOnly);
}

const knownOnly = (rows: { permission: string; allowed: boolean }[]) =>
  rows.filter((row): row is StoredChoice => isPermission(row.permission));

const choiceName = (allowed: boolean | null | undefined): PermissionChoiceName => {
  if (allowed === undefined || allowed === null) return "inherited";
  return allowed ? "allowed" : "denied";
};

/** The old and new choice of each permission that moved, or null when none did. */
function changedFrom(stored: readonly StoredChoice[], wanted: readonly PersonChoice[]) {
  const was = new Map(stored.map((row) => [row.permission, row.allowed]));
  const moved = wanted
    .map(({ permission, allowed }) => ({
      permission,
      before: choiceName(was.get(permission)),
      after: choiceName(allowed),
    }))
    .filter((change) => change.before !== change.after);
  if (!moved.length) return null;
  return {
    before: Object.fromEntries(moved.map((change) => [change.permission, change.before])),
    after: Object.fromEntries(moved.map((change) => [change.permission, change.after])),
  };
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
