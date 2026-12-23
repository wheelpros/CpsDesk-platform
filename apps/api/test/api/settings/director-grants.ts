import { createDb, userPermissionOverrides, withTenant } from "@cpsdesk/db";
import type { Permission } from "@cpsdesk/permissions";
import { agencyIdOf } from "../support/people";
import type { TestApp } from "../support/test-app";

export const DIRECTOR_KEYS = [
  "settings.manage",
  "staff.manage",
  "permissions.manage",
] as const satisfies readonly Permission[];

/** One-person grants an older version could save, before the keys became the Director's alone. */
export async function storeOldGrants(testApp: TestApp, subdomain: string, userId: string) {
  const owner = createDb(testApp.database.ownerUrl, 1);
  const agencyId = await agencyIdOf(testApp.app, subdomain);
  await withTenant(owner.db, agencyId, (tx) =>
    tx
      .insert(userPermissionOverrides)
      .values(DIRECTOR_KEYS.map((permission) => ({ agencyId, userId, permission, allowed: true }))),
  );
  await owner.pool.end();
}
