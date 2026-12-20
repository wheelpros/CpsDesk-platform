import { Inject, Injectable } from "@nestjs/common";
import { CLIENT_TEAMMATE_LIMIT, type InviteTeammate } from "@cpsdesk/contracts";
import { hasJoined, recordAudit, sql, users, withTenant, type Actor, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { peopleOf, seatsTaken } from "../clients.repository";
import { TEAMMATE_INVITATION_DAYS } from "../../../core/auth/account-tokens/invitation/invitation-lifetimes";
import { issueInvitation } from "../../../core/auth/account-tokens/invitation/issue-invitation.repository";
import { lockAccount } from "./lock-account.repository";

export type InviteOutcome =
  { kind: "invited"; token: string } | { kind: "full" } | { kind: "email_taken" };

export type ResendOutcome =
  { kind: "sent"; token: string; email: string } | { kind: "full" } | { kind: "gone" };

/** Invitations to a client's team: a person on the account who has not joined yet, and a live link. */
@Injectable()
export class ClientTeamInvitesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async invite(
    agencyId: string,
    accountId: string,
    { email, jobTitle = null }: InviteTeammate,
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
          jobTitle,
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
        after: { personId: person!.id, email, jobTitle },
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
        (p) => p.user.id === inviteId && !hasJoined(p.user),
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
}
