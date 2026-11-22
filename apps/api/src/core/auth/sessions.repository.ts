import { Inject, Injectable } from "@nestjs/common";
import { and, eq, isNull, ne, sessions, sql, users, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../database/database.module";

export type SessionRow = typeof sessions.$inferSelect;
export type UserRow = typeof users.$inferSelect;

export interface NewSession {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  userAgent: string | null;
  ipAddress: string | null;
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

  async create(agencyId: string, session: NewSession): Promise<SessionRow> {
    return withTenant(this.db, agencyId, async (tx) => {
      await tx.update(users).set({ lastSignInAt: new Date() }).where(eq(users.id, session.userId));
      const [row] = await tx
        .insert(sessions)
        .values({ agencyId, ...session })
        .returning();
      return row!;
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

  async revoke(agencyId: string, sessionId: string): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(and(eq(sessions.id, sessionId), isNull(sessions.revokedAt))),
    );
  }

  /** Ends every session of a person, optionally keeping the one making the change. */
  async revokeAllForUser(agencyId: string, userId: string, keepSessionId?: string): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(sessions.userId, userId),
            isNull(sessions.revokedAt),
            keepSessionId ? ne(sessions.id, keepSessionId) : undefined,
          ),
        ),
    );
  }

  async setPassword(agencyId: string, userId: string, passwordHash: string): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      tx
        .update(users)
        .set({ passwordHash, passwordChangedAt: new Date() })
        .where(eq(users.id, userId)),
    );
  }
}
