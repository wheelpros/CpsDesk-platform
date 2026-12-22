import { Inject, Injectable } from "@nestjs/common";
import {
  accountTokens,
  activeAgencyIds,
  and,
  emailCodes,
  eq,
  gt,
  isNull,
  knownDevices,
  lt,
  notExists,
  oauthGrants,
  oauthLogins,
  or,
  pendingSignIns,
  sessions,
  signUpRequests,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../database/database.module";

/** Records that ended before these moments are removed. */
export interface Cutoffs {
  unfinishedSignIns: Date;
  linksAndSessions: Date;
  declinedSignUps: Date;
  unseenBrowsers: Date;
}

/** Sign-in records nobody can use any more. The change history keeps who signed in and when. */
@Injectable()
export class ExpiredRecordsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  agencyIds(): Promise<string[]> {
    return activeAgencyIds(this.db);
  }

  async remove(agencyId: string, before: Cutoffs): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      await tx.delete(oauthLogins).where(lt(oauthLogins.expiresAt, before.unfinishedSignIns));
      await tx.delete(pendingSignIns).where(lt(pendingSignIns.expiresAt, before.unfinishedSignIns));
      await tx.delete(emailCodes).where(lt(emailCodes.expiresAt, before.unfinishedSignIns));
      await tx.delete(accountTokens).where(lt(accountTokens.expiresAt, before.linksAndSessions));
      await tx.delete(knownDevices).where(lt(knownDevices.lastSeenAt, before.unseenBrowsers));
      await tx
        .delete(signUpRequests)
        .where(
          and(
            eq(signUpRequests.status, "declined"),
            lt(signUpRequests.decidedAt, before.declinedSignUps),
          ),
        );
      await tx.delete(sessions).where(
        or(
          lt(sessions.revokedAt, before.linksAndSessions),
          and(
            isNull(sessions.revokedAt),
            lt(sessions.expiresAt, before.linksAndSessions),
            // A connected app works for longer than the session it was approved
            // in, and would be cut off with it.
            notExists(
              tx
                .select({ id: oauthGrants.id })
                .from(oauthGrants)
                .where(
                  and(
                    eq(oauthGrants.agencyId, sessions.agencyId),
                    eq(oauthGrants.sessionId, sessions.id),
                    isNull(oauthGrants.revokedAt),
                    gt(oauthGrants.expiresAt, new Date()),
                  ),
                ),
            ),
          ),
        ),
      );
    });
  }
}
