import type { AuditAction } from "@cpsdesk/contracts";
import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  clientAccounts,
  eq,
  isNotNull,
  isNull,
  recordAudit,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { peopleOf, seatsTaken, type ClientPersonRow } from "../clients.repository";
import { lockAccount } from "./lock-account.repository";

export interface TeamSnapshot {
  ownerUserId: string | null;
  people: (ClientPersonRow & { sentAt: Date | null })[];
  seatsUsed: number;
}

/** Who is on a client account's team, and taking people off it. */
@Injectable()
export class ClientTeamRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async snapshot(agencyId: string, accountId: string): Promise<TeamSnapshot> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [account] = await tx
        .select({ ownerUserId: clientAccounts.ownerUserId })
        .from(clientAccounts)
        .where(eq(clientAccounts.id, accountId));
      const people = await peopleOf(tx, accountId);
      const sent = await tx
        .select({ userId: users.id, sentAt: sql<Date>`max(t.created_at)` })
        .from(users)
        .innerJoin(sql`account_tokens t`, sql`t.user_id = "users"."id" and t.purpose = 'invite'`)
        .where(and(eq(users.clientAccountId, accountId), isNull(users.passwordHash)))
        .groupBy(users.id);
      const sentAt = new Map(sent.map((row) => [row.userId, new Date(row.sentAt)]));
      return {
        ownerUserId: account?.ownerUserId ?? null,
        people: people.map((p) => ({ ...p, sentAt: sentAt.get(p.user.id) ?? null })),
        seatsUsed: await seatsTaken(tx, accountId),
      };
    });
  }

  /** Revoking removes the not-yet-person, and their link with them. */
  async revoke(
    agencyId: string,
    accountId: string,
    inviteId: string,
    actor: Actor,
  ): Promise<boolean> {
    return this.removeWhere(
      agencyId,
      accountId,
      inviteId,
      actor,
      "client.teammate_invite_revoked",
      false,
    );
  }

  async removeTeammate(
    agencyId: string,
    accountId: string,
    personId: string,
    actor: Actor,
  ): Promise<boolean> {
    return this.removeWhere(agencyId, accountId, personId, actor, "client.teammate_removed", true);
  }

  private async removeWhere(
    agencyId: string,
    accountId: string,
    personId: string,
    actor: Actor,
    action: AuditAction,
    joined: boolean,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const account = await lockAccount(tx, accountId);
      if (!account || account.ownerUserId === personId) return false;
      const [removed] = await tx
        .delete(users)
        .where(
          and(
            eq(users.id, personId),
            eq(users.clientAccountId, accountId),
            joined ? isNotNull(users.passwordHash) : isNull(users.passwordHash),
          ),
        )
        .returning({ email: users.email });
      if (!removed) return false;
      await recordAudit(tx, agencyId, actor, {
        action,
        targetType: "client_account",
        targetId: accountId,
        before: { personId, email: removed.email },
      });
      return true;
    });
  }
}
