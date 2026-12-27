import { Inject, Injectable } from "@nestjs/common";
import { and, eq, gt, isNotNull, oauthLogins, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../database/database.module";
import { hashToken, newToken } from "../tokens";

/** Time to fill in the rest of the request. */
export const NEWCOMER_SECONDS = 15 * 60;

export interface Newcomer {
  id: string;
  email: string;
  name: string | null;
}

/**
 * People Google vouched for who have no account in the agency. Their finished
 * Google attempt is kept until they send a sign-up request, or it expires.
 */
@Injectable()
export class GoogleNewcomersRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Starts the wait, under a new secret for the browser's cookie. */
  async admit(agencyId: string, loginId: string): Promise<string> {
    const token = newToken();
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(oauthLogins)
        .set({
          browserHash: hashToken(token),
          expiresAt: new Date(Date.now() + NEWCOMER_SECONDS * 1000),
        })
        .where(eq(oauthLogins.id, loginId)),
    );
    return token;
  }

  /** Only after the round trip finished in this browser, which is when it got the secret. */
  async find(agencyId: string, token: string): Promise<Newcomer | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          id: oauthLogins.id,
          email: oauthLogins.newcomerEmail,
          name: oauthLogins.newcomerName,
        })
        .from(oauthLogins)
        .where(
          and(
            eq(oauthLogins.browserHash, hashToken(token)),
            isNotNull(oauthLogins.newcomerEmail),
            isNotNull(oauthLogins.usedAt),
            gt(oauthLogins.expiresAt, new Date()),
          ),
        ),
    );
    return row?.email ? { ...row, email: row.email } : null;
  }

  async forget(agencyId: string, loginId: string): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx.delete(oauthLogins).where(eq(oauthLogins.id, loginId)),
    );
  }
}
