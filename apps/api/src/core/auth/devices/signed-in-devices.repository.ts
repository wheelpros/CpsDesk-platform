import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  count,
  desc,
  eq,
  gt,
  inArray,
  isNull,
  knownDevices,
  oauthGrants,
  recordAudit,
  sessions,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { PAGE_SIZE } from "@cpsdesk/contracts";
import { DB } from "../../database/database.module";
import { offsetOf } from "../../http/paging";
import { IDLE_TIMEOUT_MS } from "../sessions/session-lifetimes";

const ofPerson = (userId: string) =>
  and(
    eq(sessions.userId, userId),
    isNull(sessions.revokedAt),
    gt(sessions.expiresAt, new Date()),
    gt(sessions.lastSeenAt, new Date(Date.now() - IDLE_TIMEOUT_MS)),
  );

/** How many apps are still connected through each session; ending it cuts them off. */
async function appsBySession(tx: TenantTx, sessionIds: string[]): Promise<Map<string, number>> {
  if (!sessionIds.length) return new Map();
  const rows = await tx
    .select({ sessionId: oauthGrants.sessionId, n: count() })
    .from(oauthGrants)
    .where(
      and(
        inArray(oauthGrants.sessionId, sessionIds),
        isNull(oauthGrants.revokedAt),
        gt(oauthGrants.expiresAt, new Date()),
      ),
    )
    .groupBy(oauthGrants.sessionId);
  return new Map(rows.map((row) => [row.sessionId, row.n]));
}

/** Where a person is signed in right now. Scoped to one agency and one person. */
@Injectable()
export class SignedInDevicesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  page(agencyId: string, userId: string, page: number) {
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select({
          id: sessions.id,
          userAgent: sessions.userAgent,
          signedInAt: sessions.createdAt,
          lastSeenAt: sessions.lastSeenAt,
        })
        .from(sessions)
        .where(ofPerson(userId))
        .orderBy(desc(sessions.lastSeenAt), desc(sessions.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(page));
      const [total] = await tx.select({ n: count() }).from(sessions).where(ofPerson(userId));
      const apps = await appsBySession(
        tx,
        rows.map((row) => row.id),
      );
      return {
        rows: rows.map((row) => ({ ...row, connectedApps: apps.get(row.id) ?? 0 })),
        total: total!.n,
      };
    });
  }

  /**
   * Signs one of the person's devices out and stops recognising its browser.
   * False when it isn't theirs or was signed out already.
   */
  signOut(agencyId: string, userId: string, sessionId: string, actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [ended] = await tx
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(and(eq(sessions.id, sessionId), ofPerson(userId)))
        .returning({ deviceHash: sessions.deviceHash });
      if (!ended) return false;
      if (ended.deviceHash) {
        await tx
          .update(knownDevices)
          .set({ forgottenAt: new Date(), trustedUntil: null })
          .where(
            and(eq(knownDevices.userId, userId), eq(knownDevices.tokenHash, ended.deviceHash)),
          );
      }
      await recordAudit(tx, agencyId, actor, {
        action: "auth.device_signed_out",
        targetType: "session",
        targetId: sessionId,
      });
      return true;
    });
  }
}
