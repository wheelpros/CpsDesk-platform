import {
  clientAccounts,
  createDb,
  withTenant,
  mcpConfirmations,
  eq,
  mcpCalls,
  auditEvents,
  sql,
} from "@cpsdesk/db";
import { hashToken } from "../../../../src/core/auth/tokens";
import { agencyIdOf } from "../people";
import type { TestApp } from "../test-app";

export async function inspectProof(portal: TestApp, code: string, expire = false, host = "demo") {
  const id = await agencyIdOf(portal.app, host);
  const { db, pool } = createDb(expire ? portal.database.ownerUrl : portal.database.appUrl, 1);
  try {
    return await withTenant(db, id, async (tx) => {
      const match = eq(mcpConfirmations.codeHash, hashToken(code));
      if (expire)
        await tx
          .update(mcpConfirmations)
          .set({
            createdAt: sql`now()-interval '16 minutes'`,
            expiresAt: sql`now()-interval '1 minute'`,
          })
          .where(match);
      const [row] = await tx.select().from(mcpConfirmations).where(match);
      if (!row) return;
      const calls = await tx.select().from(mcpCalls).where(eq(mcpCalls.confirmationId, row.id));
      const events = await tx
        .select({ requestId: auditEvents.requestId, action: auditEvents.action })
        .from(auditEvents)
        .where(eq(auditEvents.via, "ai"));
      return {
        row,
        calls,
        events: events.filter((event) => calls.some((call) => event.requestId === call.requestId)),
      };
    });
  } finally {
    await pool.end();
  }
}

export async function renameClient(portal: TestApp, clientId: string, name: string) {
  const agencyId = await agencyIdOf(portal.app, "demo");
  const { db, pool } = createDb(portal.database.appUrl, 1);
  try {
    await withTenant(db, agencyId, (tx) =>
      tx.update(clientAccounts).set({ name }).where(eq(clientAccounts.id, clientId)),
    );
  } finally {
    await pool.end();
  }
}

export async function setCompanyOwner(portal: TestApp, accountId: string, ownerUserId: string) {
  const agencyId = await agencyIdOf(portal.app, "demo");
  const { db, pool } = createDb(portal.database.appUrl, 1);
  try {
    await withTenant(db, agencyId, (tx) =>
      tx.update(clientAccounts).set({ ownerUserId }).where(eq(clientAccounts.id, accountId)),
    );
  } finally {
    await pool.end();
  }
}
