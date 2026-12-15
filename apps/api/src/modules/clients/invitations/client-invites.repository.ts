import { Inject, Injectable } from "@nestjs/common";
import type { InviteClient } from "@cpsdesk/contracts";
import {
  clientAccounts,
  eq,
  recordAudit,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { CLIENT_INVITATION_DAYS } from "../../../core/auth/account-tokens/invitation/invitation-lifetimes";
import { issueInvitation } from "../../../core/auth/account-tokens/invitation/issue-invitation.repository";

export type InviteClientOutcome =
  { kind: "invited"; clientId: string; token: string } | { kind: "email_taken" };

/** A client staff bring in themselves: the account, its owner without a password, and their link. */
@Injectable()
export class ClientInvitesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async create(agencyId: string, input: InviteClient, actor: Actor): Promise<InviteClientOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [taken] = await tx
        .select({ id: users.id })
        .from(users)
        .where(sql`lower(${users.email}) = ${input.ownerEmail}`);
      if (taken) return { kind: "email_taken" };

      const [account] = await tx
        .insert(clientAccounts)
        .values({ agencyId, name: input.company })
        .returning({ id: clientAccounts.id });
      const [owner] = await tx
        .insert(users)
        .values({
          agencyId,
          kind: "client",
          clientAccountId: account!.id,
          email: input.ownerEmail,
          name: input.ownerName,
        })
        .returning({ id: users.id });
      await tx
        .update(clientAccounts)
        .set({ ownerUserId: owner!.id })
        .where(eq(clientAccounts.id, account!.id));
      const token = await issueInvitation(tx, agencyId, {
        userId: owner!.id,
        createdBy: actor.userId,
        days: CLIENT_INVITATION_DAYS,
      });
      await recordAudit(tx, agencyId, actor, {
        action: "client.invited",
        targetType: "client_account",
        targetId: account!.id,
        after: { company: input.company, owner: input.ownerEmail },
      });
      return { kind: "invited", clientId: account!.id, token };
    });
  }
}
