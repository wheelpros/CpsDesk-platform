import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  clientAccounts,
  eq,
  isNull,
  ne,
  recordAudit,
  sessions,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../database/database.module";
import { cancelLinks } from "../account-tokens/issue-account-token.repository";
import {
  forgetDevices,
  rememberDevice,
  type DeviceStanding,
} from "../devices/known-devices.repository";

export type SessionRow = typeof sessions.$inferSelect;
export type UserRow = typeof users.$inferSelect;

export interface NewSession {
  userId: string;
  tokenHash: string;
  deviceHash: string;
  expiresAt: Date;
  userAgent: string | null;
}

/** sessions and the user fields sign-in needs. Every query is scoped to one agency. */
@Injectable()
export class SessionsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async findUserByEmail(agencyId: string, email: string): Promise<UserRow | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(sql`lower(${users.email}) = ${email.toLowerCase()}`),
    );
    return rows[0] ?? null;
  }

  async findActiveUser(agencyId: string, userId: string): Promise<UserRow | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(and(eq(users.id, userId), eq(users.status, "active"))),
    );
    return rows[0] ?? null;
  }

  async ownsCompany(agencyId: string, user: UserRow): Promise<boolean> {
    if (!user.clientAccountId) return false;
    const [account] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: clientAccounts.id })
        .from(clientAccounts)
        .where(
          and(
            eq(clientAccounts.id, user.clientAccountId!),
            eq(clientAccounts.ownerUserId, user.id),
          ),
        ),
    );
    return account !== undefined;
  }

  async recordFailedSignIn(agencyId: string, userId: string, actor: Actor): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      recordAudit(tx, agencyId, actor, {
        action: "auth.sign_in_failed",
        targetType: "user",
        targetId: userId,
      }),
    );
  }

  /** Opens the session, and says whether the person had used this browser before. */
  async create(agencyId: string, session: NewSession, actor: Actor): Promise<DeviceStanding> {
    return withTenant(this.db, agencyId, async (tx) => {
      await tx.update(users).set({ lastSignInAt: new Date() }).where(eq(users.id, session.userId));
      const [row] = await tx
        .insert(sessions)
        .values({ agencyId, ...session, ipAddress: actor.ipAddress })
        .returning();
      const device = await rememberDevice(tx, agencyId, {
        userId: session.userId,
        tokenHash: session.deviceHash,
      });
      await recordAudit(
        tx,
        agencyId,
        { ...actor, userId: session.userId },
        { action: "auth.signed_in", targetType: "session", targetId: row!.id },
      );
      return device;
    });
  }

  async findLiveByTokenHash(
    agencyId: string,
    tokenHash: string,
  ): Promise<{ session: SessionRow; user: UserRow } | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ session: sessions, user: users })
        .from(sessions)
        .innerJoin(users, and(eq(users.agencyId, sessions.agencyId), eq(users.id, sessions.userId)))
        .where(and(eq(sessions.tokenHash, tokenHash), isNull(sessions.revokedAt))),
    );
    return rows[0] ?? null;
  }

  async touch(agencyId: string, sessionId: string): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx.update(sessions).set({ lastSeenAt: new Date() }).where(eq(sessions.id, sessionId)),
    );
  }

  /** Ends one session. With an actor it was a sign-out and is audited; without, the person is no longer active. */
  async revoke(agencyId: string, sessionId: string, actor?: Actor): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      await tx
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(and(eq(sessions.id, sessionId), isNull(sessions.revokedAt)));
      if (!actor) return;
      await recordAudit(tx, agencyId, actor, {
        action: "auth.signed_out",
        targetType: "session",
        targetId: sessionId,
      });
    });
  }

  /** Sets a new password and ends every other session of that person, in one transaction. */
  async changePassword(
    agencyId: string,
    change: { userId: string; passwordHash: string; keep: SessionRow },
    actor: Actor,
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      await tx
        .update(users)
        .set({ passwordHash: change.passwordHash, passwordChangedAt: new Date() })
        .where(eq(users.id, change.userId));
      await tx
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(sessions.userId, change.userId),
            isNull(sessions.revokedAt),
            ne(sessions.id, change.keep.id),
          ),
        );
      await cancelLinks(tx, change.userId);
      await forgetDevices(tx, change.userId, change.keep.deviceHash);
      await recordAudit(tx, agencyId, actor, {
        action: "auth.password_changed",
        targetType: "user",
        targetId: change.userId,
      });
    });
  }
}
