import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { withTenant } from "../../src/client";
import { oauthGrants, sessions, users } from "../../src/schema";
import type { seededDatabase } from "./seeded-database";

type Seeded = ReturnType<typeof seededDatabase>;

/** A live session for one of the agency's staff. */
export function sessionIn(db: Seeded, agencyId: string) {
  return withTenant(db.app.db, agencyId, async (tx) => {
    const [staff] = await tx.select().from(users).where(eq(users.kind, "staff")).limit(1);
    const [row] = await tx
      .insert(sessions)
      .values({
        agencyId,
        userId: staff!.id,
        tokenHash: randomUUID(),
        expiresAt: new Date(Date.now() + 60000),
      })
      .returning();
    return row!.id;
  });
}

export function insertGrant(db: Seeded, agencyId: string, sessionId: string, providerHash: string) {
  return withTenant(db.app.db, agencyId, (tx) =>
    tx
      .insert(oauthGrants)
      .values({
        agencyId,
        sessionId,
        providerHash,
        applicationId: "cpsdesk-claude",
        consent: { version: 1, approved: { whoami: [] } },
        expiresAt: new Date(Date.now() + 60000),
      })
      .returning(),
  );
}
