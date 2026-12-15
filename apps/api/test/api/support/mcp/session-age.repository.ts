import { eq, sessions, sql, withTenant, type Db } from "@cpsdesk/db";
import { hashToken } from "../../../../src/core/auth/tokens";
import { DB } from "../../../../src/core/database/database.module";
import { agencyIdOf } from "../people";
import type { TestApp } from "../test-app";

// Move just the disposable session's clock. The grant, token and other sessions remain current.
export async function ageSession(portal: TestApp, cookie: string, mode: "idle" | "absolute") {
  const agency = await agencyIdOf(portal.app, "demo");
  const hash = hashToken(cookie.split("=")[1]!);
  const rows = await withTenant(portal.app.get<Db>(DB), agency, (tx) =>
    tx
      .update(sessions)
      .set(
        mode === "idle"
          ? {
              createdAt: sql`now() - interval '14 hours'`,
              lastSeenAt: sql`now() - interval '13 hours'`,
            }
          : {
              createdAt: sql`now() - interval '8 days'`,
              expiresAt: sql`now() - interval '1 minute'`,
              lastSeenAt: sql`now() - interval '2 minutes'`,
            },
      )
      .where(eq(sessions.tokenHash, hash))
      .returning({ id: sessions.id }),
  );
  if (rows.length !== 1) throw new Error("Expected one fixture session");
}
