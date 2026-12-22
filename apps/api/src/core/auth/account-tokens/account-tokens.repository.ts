import type { AuditAction } from "@cpsdesk/contracts";
import { Inject, Injectable } from "@nestjs/common";
import {
  accountTokens,
  and,
  eq,
  gt,
  isNull,
  recordAudit,
  sessions,
  users,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../database/database.module";
import { forgetDevices } from "../devices/known-devices.repository";
import {
  cancelLinks,
  issueAccountToken,
  type NewAccountToken,
} from "./issue-account-token.repository";
import type { UserRow } from "../sessions/sessions.repository";

export type AccountTokenRow = typeof accountTokens.$inferSelect;
export type TokenPurpose = AccountTokenRow["purpose"];

/** account_tokens, and the password writes that spend them. Scoped to one agency. */
@Injectable()
export class AccountTokensRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Issues a link and records why. Returns its secret for the email. */
  async issue(
    agencyId: string,
    link: NewAccountToken,
    actor: Actor,
    action: AuditAction,
  ): Promise<string> {
    return withTenant(this.db, agencyId, async (tx) => {
      const token = await issueAccountToken(tx, agencyId, link);
      await recordAudit(tx, agencyId, actor, {
        action,
        targetType: "user",
        targetId: link.userId,
        after: { expiresAt: link.expiresAt.toISOString() },
      });
      return token;
    });
  }

  /** When this person was last sent a link of this purpose, to slow down repeats. */
  async lastIssuedAt(
    agencyId: string,
    userId: string,
    purpose: TokenPurpose,
  ): Promise<Date | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ createdAt: accountTokens.createdAt })
        .from(accountTokens)
        .where(and(eq(accountTokens.userId, userId), eq(accountTokens.purpose, purpose))),
    );
    const times = rows.map((row) => row.createdAt.getTime());
    return times.length ? new Date(Math.max(...times)) : null;
  }

  async nameOf(agencyId: string, userId: string): Promise<string | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx.select({ name: users.name }).from(users).where(eq(users.id, userId)),
    );
    return rows[0]?.name ?? null;
  }

  /** An unused, unexpired token and its active owner, or null. */
  async findLive(
    agencyId: string,
    tokenHash: string,
    purpose: TokenPurpose,
  ): Promise<{ token: AccountTokenRow; user: UserRow } | null> {
    const rows = await withTenant(this.db, agencyId, (tx) => liveToken(tx, tokenHash, purpose));
    return rows[0] ?? null;
  }

  /**
   * Spends the token and sets the password in one transaction, and ends every
   * session the person had. Returns null when the token was already spent,
   * so two tabs racing can't both use it.
   */
  async setPasswordWithToken(
    agencyId: string,
    change: { tokenHash: string; purpose: TokenPurpose; passwordHash: string; name?: string },
    actor: Actor,
    action: AuditAction,
  ): Promise<UserRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [found] = await liveToken(tx, change.tokenHash, change.purpose);
      if (!found) return null;
      const spent = await tx
        .update(accountTokens)
        .set({ usedAt: new Date() })
        .where(and(eq(accountTokens.id, found.token.id), isNull(accountTokens.usedAt)))
        .returning({ id: accountTokens.id });
      if (!spent.length) return null;

      const [user] = await tx
        .update(users)
        .set({
          passwordHash: change.passwordHash,
          passwordChangedAt: new Date(),
          ...(change.name && { name: change.name }),
        })
        .where(eq(users.id, found.user.id))
        .returning();
      await tx
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(and(eq(sessions.userId, found.user.id), isNull(sessions.revokedAt)));
      await cancelLinks(tx, found.user.id);
      await forgetDevices(tx, found.user.id);
      await recordAudit(
        tx,
        agencyId,
        { ...actor, userId: found.user.id },
        {
          action,
          targetType: "user",
          targetId: found.user.id,
        },
      );
      return user!;
    });
  }
}

function liveToken(tx: TenantTx, tokenHash: string, purpose: AccountTokenRow["purpose"]) {
  return tx
    .select({ token: accountTokens, user: users })
    .from(accountTokens)
    .innerJoin(
      users,
      and(eq(users.agencyId, accountTokens.agencyId), eq(users.id, accountTokens.userId)),
    )
    .where(
      and(
        eq(accountTokens.tokenHash, tokenHash),
        eq(accountTokens.purpose, purpose),
        isNull(accountTokens.usedAt),
        gt(accountTokens.expiresAt, new Date()),
        eq(users.status, "active"),
      ),
    )
    .for("update", { of: accountTokens });
}
