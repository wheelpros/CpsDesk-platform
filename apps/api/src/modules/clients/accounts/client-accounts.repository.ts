import { Inject, Injectable } from "@nestjs/common";
import { CLIENT_NOTE_MAX_LENGTH, CLIENT_TEAMMATE_LIMIT } from "@cpsdesk/contracts";
import { SOLE_TEAM_ROLES } from "@cpsdesk/permissions";
import {
  and,
  asc,
  clientAccounts,
  clientNotes,
  clientStaff,
  count,
  eq,
  forms,
  inArray,
  libraryShares,
  recordAudit,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { seatsTaken } from "../clients.repository";

export type RemoveOutcome = "removed" | "owner" | "gone";
export type OwnerOutcome = "changed" | "gone" | "not_joined" | "already_owner";
export type MergeOutcome = "merged" | "gone" | "too_many";

export interface MergePlan {
  source: { id: string; name: string; ownerEmail: string | null };
  target: { id: string; name: string; ownerEmail: string | null };
  moves: { people: number; staff: number; notes: number };
  namesDiffer: boolean;
  fits: boolean;
}

/**
 * Who is on a client account and who owns it: removing people, handing the
 * account to someone else, and folding a duplicate account into another.
 * Each runs in one transaction with the account rows locked.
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
      return "removed";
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
      if (!person.passwordHash || person.status !== "active") return "not_joined";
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

  async mergePlan(agencyId: string, targetId: string, sourceId: string): Promise<MergePlan | null> {
    return withTenant(this.db, agencyId, (tx) => planMerge(tx, targetId, sourceId));
  }

  /**
   * Moves the source's people, staff team, notes, forms and shared files onto the target and
   * deletes the source. Its owner joins the target as a teammate. A note
   * both accounts have from the same author is joined into one.
   */
  async merge(
    agencyId: string,
    targetId: string,
    sourceId: string,
    actor: Actor,
  ): Promise<MergeOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      // Locked in id order, so two merges of the same pair can't deadlock.
      const locked = await tx
        .select({ id: clientAccounts.id })
        .from(clientAccounts)
        .where(inArray(clientAccounts.id, [targetId, sourceId]))
        .orderBy(asc(clientAccounts.id))
        .for("update");
      if (locked.length !== 2) return "gone";
      const plan = await planMerge(tx, targetId, sourceId);
      if (!plan) return "gone";
      if (!plan.fits) return "too_many";

      await tx
        .update(clientAccounts)
        .set({ ownerUserId: null })
        .where(eq(clientAccounts.id, sourceId));
      await tx
        .update(users)
        .set({ clientAccountId: targetId })
        .where(eq(users.clientAccountId, sourceId));
      await moveStaff(tx, sourceId, targetId);
      await tx.execute(sql`
        insert into ${clientNotes} (agency_id, client_account_id, author_user_id, body, updated_at)
        select agency_id, ${targetId}::uuid, author_user_id, body, updated_at from ${clientNotes}
        where client_account_id = ${sourceId}
        on conflict (agency_id, client_account_id, author_user_id) do update
        set body = left(${clientNotes.body} || E'\n\n' || excluded.body, ${CLIENT_NOTE_MAX_LENGTH}),
            updated_at = now()`);
      await tx.execute(sql`
        insert into ${libraryShares} (agency_id, file_id, client_account_id, shared_at)
        select agency_id, file_id, ${targetId}::uuid, shared_at from ${libraryShares}
        where client_account_id = ${sourceId}
        on conflict do nothing`);
      await tx
        .update(forms)
        .set({ clientAccountId: targetId })
        .where(eq(forms.clientAccountId, sourceId));
      await tx.delete(clientAccounts).where(eq(clientAccounts.id, sourceId));
      await recordAudit(tx, agencyId, actor, {
        action: "client.merged",
        targetType: "client_account",
        targetId,
        before: { source: plan.source },
        after: { moved: plan.moves },
      });
      return "merged";
    });
  }
}

/**
 * The source's staff join the target's team. A sole role such as account
 * manager stays with the target's holder, and only the source's latest holder
 * moves when the target has none.
 */
async function moveStaff(tx: TenantTx, sourceId: string, targetId: string) {
  const soleRoles = sql.join(
    SOLE_TEAM_ROLES.map((role) => sql`${role}`),
    sql`, `,
  );
  await tx.execute(sql`
    insert into ${clientStaff} (agency_id, client_account_id, user_id, added_by, added_at)
    select cs.agency_id, ${targetId}::uuid, cs.user_id, cs.added_by, cs.added_at
    from ${clientStaff} cs join ${users} u on u.id = cs.user_id
    where cs.client_account_id = ${sourceId} and u.role not in (${soleRoles})
    on conflict do nothing`);
  await tx.execute(sql`
    insert into ${clientStaff} (agency_id, client_account_id, user_id, added_by, added_at)
    select distinct on (u.role) cs.agency_id, ${targetId}::uuid, cs.user_id, cs.added_by, cs.added_at
    from ${clientStaff} cs join ${users} u on u.id = cs.user_id
    where cs.client_account_id = ${sourceId} and u.role in (${soleRoles})
      and not exists (select 1 from ${clientStaff} held join ${users} hu on hu.id = held.user_id
                      where held.client_account_id = ${targetId} and hu.role = u.role)
    order by u.role, cs.added_at desc
    on conflict do nothing`);
}

async function lockAccount(tx: TenantTx, accountId: string) {
  const [account] = await tx
    .select()
    .from(clientAccounts)
    .where(eq(clientAccounts.id, accountId))
    .for("update");
  return account ?? null;
}

async function planMerge(
  tx: TenantTx,
  targetId: string,
  sourceId: string,
): Promise<MergePlan | null> {
  const sides = await tx
    .select({ id: clientAccounts.id, name: clientAccounts.name, ownerEmail: users.email })
    .from(clientAccounts)
    .leftJoin(users, eq(users.id, clientAccounts.ownerUserId))
    .where(inArray(clientAccounts.id, [targetId, sourceId]));
  const target = sides.find((s) => s.id === targetId);
  const source = sides.find((s) => s.id === sourceId);
  if (!target || !source) return null;

  const [people] = await tx
    .select({ n: count() })
    .from(users)
    .where(eq(users.clientAccountId, sourceId));
  const [staff] = await tx
    .select({ n: count() })
    .from(clientStaff)
    .where(eq(clientStaff.clientAccountId, sourceId));
  const [notes] = await tx
    .select({ n: count() })
    .from(clientNotes)
    .where(eq(clientNotes.clientAccountId, sourceId));
  const moves = { people: people!.n, staff: staff!.n, notes: notes!.n };
  // The source's owner becomes a teammate, so takes a place too.
  const seats = (await seatsTaken(tx, targetId)) + (await seatsTaken(tx, sourceId)) + 1;
  return {
    source,
    target,
    moves,
    namesDiffer: source.name.trim().toLowerCase() !== target.name.trim().toLowerCase(),
    fits: seats <= CLIENT_TEAMMATE_LIMIT,
  };
}
