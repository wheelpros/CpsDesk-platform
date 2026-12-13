import { agencyBySubdomain, connectedAppPolicies, createDb, sql, withTenant } from "@cpsdesk/db";
import type { TestApp } from "../test-app";

export const everyApp = ["cpsdesk-chatgpt", "cpsdesk-claude"];

/** Stands in for the Director's save, for tests that need a connection to exist. */
export async function allowApps(portal: TestApp, applications = everyApp, subdomain = "demo") {
  const { db, pool } = createDb(portal.database.appUrl, 1);
  try {
    const agency = (await agencyBySubdomain(db, subdomain))!;
    const policy = { staffEnabled: true, applications: { version: 1, applications } };
    await withTenant(db, agency.id, (tx) =>
      tx
        .insert(connectedAppPolicies)
        .values({ agencyId: agency.id, ...policy })
        .onConflictDoUpdate({
          target: connectedAppPolicies.agencyId,
          set: { ...policy, revision: sql`${connectedAppPolicies.revision} + 1` },
        }),
    );
  } finally {
    await pool.end();
  }
}
