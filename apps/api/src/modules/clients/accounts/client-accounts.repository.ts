import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  clientAccounts,
  eq,
  hasJoined,
  recordAudit,
  users,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { PersonRemoved } from "../team/approval-handover.notifier";
import { handOverApprovals } from "../team/approval-handover.repository";

export type RemoveOutcome = PersonRemoved | "owner" | "gone";
export type OwnerOutcome = "changed" | "gone" | "not_joined" | "already_owner";

/**
 * Who is on a client account and who owns it: removing people and handing
 * the account to someone else. Each runs in one transaction with the
 * account row locked.
 */
@Injectable()
export class ClientAccountsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async removePerson(
    agencyId: string,
    accountId: string,
    personId: string,
    actor: Actor,
  ): Promise<RemoveOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const account = await lockAccount(tx, accountId);
      if (!account) return "gone";
      if (account.ownerUserId === personId) return "owner";
      const ownerId = account.ownerUserId;
      const handed = await handOverApprovals(tx, { accountId, from: personId, to: ownerId });
      const [removed] = await tx
        .delete(users)
        .where(and(eq(users.id, personId), eq(users.clientAccountId, accountId)))
        .returning({ name: users.name, email: users.email });
      if (!removed) return "gone";
      await recordAudit(tx, agencyId, actor, {
        action: "client.person_removed",
        targetType: "client_account",
        targetId: accountId,
        before: { personId, name: removed.name, email: removed.email },
      });
      return { ownerId, handed };
    });
  }

  /** The old owner stays on as a teammate; both keep their own sign-in. */
  async changeOwner(
    agencyId: string,
    accountId: string,
    personId: string,
    actor: Actor,
  ): Promise<OwnerOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const account = await lockAccount(tx, accountId);
      if (!account) return "gone";
      if (account.ownerUserId === personId) return "already_owner";
      const [person] = await tx
        .select()
        .from(users)
        .where(and(eq(users.id, personId), eq(users.clientAccountId, accountId)));
      if (!person) return "gone";
      if (!hasJoined(person) || person.status !== "active") return "not_joined";
      await tx
        .update(clientAccounts)
        .set({ ownerUserId: personId })
        .where(eq(clientAccounts.id, accountId));
      await recordAudit(tx, agencyId, actor, {
        action: "client.owner_changed",
        targetType: "client_account",
        targetId: accountId,
        before: { ownerUserId: account.ownerUserId },
        after: { ownerUserId: personId },
      });
      return "changed";
    });
  }
}

async function lockAccount(tx: TenantTx, accountId: string) {
  const [account] = await tx
    .select()
    .from(clientAccounts)
    .where(eq(clientAccounts.id, accountId))
    .for("update");
  return account ?? null;
}
