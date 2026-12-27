import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  recordAudit,
  signUpRequests,
  sql,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";

export type NewSignUpRequest = Omit<
  typeof signUpRequests.$inferInsert,
  "id" | "agencyId" | "status" | "createdAt" | "decidedAt" | "decidedBy"
>;

/** sign_up_requests, scoped to one agency. */
@Injectable()
export class SignUpRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * Adds a pending request and answers its id; an address that already has
   * one is left as it is, and answers null.
   */
  async addPending(
    agencyId: string,
    request: NewSignUpRequest,
    actor: Actor,
  ): Promise<string | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .insert(signUpRequests)
        .values({ agencyId, ...request })
        .onConflictDoNothing()
        .returning({ id: signUpRequests.id });
      if (!row) return null;
      await recordAudit(tx, agencyId, actor, {
        action: "auth.sign_up_requested",
        targetType: "sign_up_request",
        targetId: row.id,
        after: { name: request.name, email: request.email, company: request.companyName },
      });
      return row.id;
    });
  }

  async hasPending(agencyId: string, email: string): Promise<boolean> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: signUpRequests.id })
        .from(signUpRequests)
        .where(
          and(
            eq(signUpRequests.status, "pending"),
            sql`lower(${signUpRequests.email}) = ${email.toLowerCase()}`,
          ),
        ),
    );
    return rows.length > 0;
  }
}
