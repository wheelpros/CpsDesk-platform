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
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf, type PageRequest } from "../../../core/http/paging";
import { PAGE_SIZE } from "@cpsdesk/contracts";
import { openClient } from "../invitations/open-client.repository";

export type SignUpRequestRow = typeof signUpRequests.$inferSelect;

export type ApproveOutcome =
  | { kind: "approved"; clientId: string; token: string; request: SignUpRequestRow }
  | { kind: "gone" }
  | { kind: "email_taken" };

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
   * Turns a waiting request into a client account whose owner chooses a
   * password from the emailed link, all in one transaction.
   */
  async approve(agencyId: string, id: string, actor: Actor): Promise<ApproveOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [request] = await tx
        .select()
        .from(signUpRequests)
        .where(and(eq(signUpRequests.id, id), eq(signUpRequests.status, "pending")))
        .for("update");
      if (!request) return { kind: "gone" };
      const outcome = await openClient(tx, agencyId, {
        company: request.companyName.slice(0, 150),
        owner: { email: request.email, name: request.name, locale: request.locale },
        invitedBy: actor.userId,
      });
      if (outcome.kind === "email_taken") return outcome;
      await tx
        .update(signUpRequests)
        .set({ status: "approved", decidedAt: new Date(), decidedBy: actor.userId })
        .where(eq(signUpRequests.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: "client.sign_up_approved",
        targetType: "client_account",
        targetId: outcome.clientId,
        after: { company: request.companyName, owner: request.email, signUpRequestId: id },
      });
      return { kind: "approved", clientId: outcome.clientId, token: outcome.token, request };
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
