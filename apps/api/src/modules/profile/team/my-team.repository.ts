import { Inject, Injectable } from "@nestjs/common";
import { CLIENT_TEAMMATE_LIMIT } from "@cpsdesk/contracts";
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
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { peopleOf, seatsTaken, type ClientPersonRow } from "../../clients/clients.repository";
import {
  issueInvitation,
  TEAMMATE_INVITATION_DAYS,
} from "../../clients/invitations/invitation-tokens.repository";

export interface TeamSnapshot {
  ownerUserId: string | null;
  people: (ClientPersonRow & { sentAt: Date | null })[];
  seatsUsed: number;
}

export type InviteOutcome =
  { kind: "invited"; token: string } | { kind: "full" } | { kind: "email_taken" };

export type ResendOutcome =
  { kind: "sent"; token: string; email: string } | { kind: "full" } | { kind: "gone" };

/*
 * A client's own team. An invitation is a person on the account with no
 * password yet and a live link; every change locks the account row first, so
 * two requests can't both take the last place.
 */
@Injectable()
export class MyTeamRepository {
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

  async invite(
    agencyId: string,
    accountId: string,
    email: string,
    actor: Actor,
  ): Promise<InviteOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      await lockAccount(tx, accountId);
      if ((await seatsTaken(tx, accountId)) >= CLIENT_TEAMMATE_LIMIT) return { kind: "full" };
      const [taken] = await tx
        .select({ id: users.id })
        .from(users)
        .where(sql`lower(${users.email}) = ${email}`);
      if (taken) return { kind: "email_taken" };
      const [person] = await tx
        .insert(users)
        .values({
          agencyId,
          kind: "client",
          clientAccountId: accountId,
          email,
          // Until they accept and give their own.
          name: email.split("@")[0]!,
        })
        .returning({ id: users.id });
      const token = await issueInvitation(tx, agencyId, {
        userId: person!.id,
        createdBy: actor.userId,
        days: TEAMMATE_INVITATION_DAYS,
      });
      await recordAudit(tx, agencyId, actor, {
        action: "client.teammate_invited",
        targetType: "client_account",
        targetId: accountId,
        after: { personId: person!.id, email },
      });
      return { kind: "invited", token };
    });
  }

  /** A new link and three more days. An expired invitation gave up its place, so it must fit again. */
  async resend(
    agencyId: string,
    accountId: string,
    inviteId: string,
    actor: Actor,
  ): Promise<ResendOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      await lockAccount(tx, accountId);
      const invited = (await peopleOf(tx, accountId)).find(
        (p) => p.user.id === inviteId && !p.user.passwordHash,
      );
      if (!invited) return { kind: "gone" };
      if (
        invited.status === "expired" &&
        (await seatsTaken(tx, accountId)) >= CLIENT_TEAMMATE_LIMIT
      ) {
        return { kind: "full" };
      }
      const token = await issueInvitation(tx, agencyId, {
        userId: inviteId,
        createdBy: actor.userId,
        days: TEAMMATE_INVITATION_DAYS,
      });
      await recordAudit(tx, agencyId, actor, {
        action: "client.teammate_invite_resent",
        targetType: "client_account",
        targetId: accountId,
        after: { personId: inviteId },
      });
      return { kind: "sent", token, email: invited.user.email };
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
    action: string,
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

async function lockAccount(tx: TenantTx, accountId: string) {
  const [account] = await tx
    .select({ ownerUserId: clientAccounts.ownerUserId })
    .from(clientAccounts)
    .where(eq(clientAccounts.id, accountId))
    .for("update");
  return account ?? null;
}
