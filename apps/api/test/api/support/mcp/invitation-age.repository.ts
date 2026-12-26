import { accountTokens, and, eq, sql, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../../src/core/database/database.module";
import { agencyIdOf } from "../people";
import type { TestApp } from "../test-app";

/** Makes a demo person's invitation look this many minutes older. */
export async function ageInvitation(portal: TestApp, userId: string, minutes: number) {
  const agency = await agencyIdOf(portal.app, "demo");
  const rows = await withTenant(portal.app.get<Db>(DB), agency, (tx) =>
    tx
      .update(accountTokens)
      .set({
        createdAt: sql`${accountTokens.createdAt} - make_interval(mins => ${minutes})`,
        expiresAt: sql`${accountTokens.expiresAt} - make_interval(mins => ${minutes})`,
      })
      .where(and(eq(accountTokens.userId, userId), eq(accountTokens.purpose, "invite")))
      .returning({ id: accountTokens.id }),
  );
  if (!rows.length) throw new Error("Expected an invitation");
}
