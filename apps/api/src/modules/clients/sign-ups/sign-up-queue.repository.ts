import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  asc,
  clientAccounts,
  count,
  eq,
  ilike,
  or,
  recordAudit,
  signUpRequests,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf, type PageRequest } from "../../../core/http/paging";
import { PAGE_SIZE } from "@cpsdesk/contracts";

export type SignUpRequestRow = typeof signUpRequests.$inferSelect;

export type ApproveOutcome =
  { kind: "approved"; clientId: string } | { kind: "gone" } | { kind: "email_taken" };

/** The waiting sign-ups of one agency, and the decisions on them. */
@Injectable()
export class SignUpQueueRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async pendingPage(
    agencyId: string,
    request: PageRequest,
  ): Promise<{ rows: SignUpRequestRow[]; total: number }> {
    const where = and(
      eq(signUpRequests.status, "pending"),
      request.search
        ? or(
            ilike(signUpRequests.companyName, containsPattern(request.search)),
            ilike(signUpRequests.name, containsPattern(request.search)),
            ilike(signUpRequests.email, containsPattern(request.search)),
          )
        : undefined,
    );
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select()
        .from(signUpRequests)
        .where(where)
        .orderBy(asc(signUpRequests.createdAt), asc(signUpRequests.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(request.page));
      const [total] = await tx.select({ n: count() }).from(signUpRequests).where(where);
      return { rows, total: total!.n };
    });
  }

  async findPending(
    agencyId: string,
    id: string,
  ): Promise<{ request: SignUpRequestRow; companyTaken: boolean } | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [request] = await tx
        .select()
        .from(signUpRequests)
        .where(and(eq(signUpRequests.id, id), eq(signUpRequests.status, "pending")));
      if (!request) return null;
      const [taken] = await tx
        .select({ id: clientAccounts.id })
        .from(clientAccounts)
        .where(sql`lower(trim(${clientAccounts.name})) = lower(trim(${request.companyName}))`)
        .limit(1);
      return { request, companyTaken: Boolean(taken) };
    });
  }

  /**
   * Turns a waiting request into a client account and its owner, who signs
   * in with the password they chose, all in one transaction.
   */
  async approve(agencyId: string, id: string, actor: Actor): Promise<ApproveOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [request] = await tx
        .select()
        .from(signUpRequests)
        .where(and(eq(signUpRequests.id, id), eq(signUpRequests.status, "pending")))
        .for("update");
      if (!request) return { kind: "gone" };
      const [existing] = await tx
        .select({ id: users.id })
        .from(users)
        .where(sql`lower(${users.email}) = lower(${request.email})`);
      if (existing) return { kind: "email_taken" };

      const [account] = await tx
        .insert(clientAccounts)
        .values({ agencyId, name: request.companyName.slice(0, 150) })
        .returning({ id: clientAccounts.id });
      const [owner] = await tx
        .insert(users)
        .values({
          agencyId,
          kind: "client",
          clientAccountId: account!.id,
          email: request.email,
          name: request.name,
          locale: request.locale,
          passwordHash: request.passwordHash,
          passwordChangedAt: new Date(),
        })
        .returning({ id: users.id });
      await tx
        .update(clientAccounts)
        .set({ ownerUserId: owner!.id })
        .where(eq(clientAccounts.id, account!.id));
      await tx
        .update(signUpRequests)
        .set({ status: "approved", decidedAt: new Date(), decidedBy: actor.userId })
        .where(eq(signUpRequests.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: "client.sign_up_approved",
        targetType: "client_account",
        targetId: account!.id,
        after: { company: request.companyName, owner: request.email, signUpRequestId: id },
      });
      return { kind: "approved", clientId: account!.id };
    });
  }

  /** False when the request was no longer waiting. */
  async reject(agencyId: string, id: string, actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [declined] = await tx
        .update(signUpRequests)
        .set({ status: "declined", decidedAt: new Date(), decidedBy: actor.userId })
        .where(and(eq(signUpRequests.id, id), eq(signUpRequests.status, "pending")))
        .returning();
      if (!declined) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "client.sign_up_rejected",
        targetType: "sign_up_request",
        targetId: id,
        before: { name: declined.name, email: declined.email, company: declined.companyName },
      });
      return true;
    });
  }
}
