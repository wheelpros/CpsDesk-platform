import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type ActivityQuery, type CallOutcome } from "@cpsdesk/contracts";
import {
  and,
  count,
  desc,
  eq,
  ilike,
  mcpCalls as calls,
  sql,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf } from "../../../core/http/paging";
import { hashToken } from "../../../core/auth/tokens";
import type { StaffPrincipal } from "../access/principal";

interface Attempt {
  principal?: StaffPrincipal;
  operation: "whoami" | "unknown";
  outcome: CallOutcome;
  durationMs: number;
}
const fields = {
  id: calls.id,
  actorName: calls.actorName,
  applicationId: calls.applicationId,
  operation: calls.operation,
  outcome: calls.outcome,
  durationMs: calls.durationMs,
  createdAt: calls.createdAt,
};

function filters(q: ActivityQuery, owner?: string) {
  return and(
    owner ? eq(calls.actorId, owner) : undefined,
    q.actor ? ilike(calls.actorName, containsPattern(q.actor)) : undefined,
    q.applicationId ? eq(calls.applicationId, q.applicationId) : undefined,
    q.module ? eq(calls.operation, q.module === "identity" ? "whoami" : "unknown") : undefined,
    q.operation ? eq(calls.operation, q.operation) : undefined,
    q.outcome ? eq(calls.outcome, q.outcome) : undefined,
    q.day
      ? sql`(${calls.createdAt} at time zone (select time_zone from agencies where id = ${calls.agencyId}))::date = ${q.day}::date`
      : undefined,
  );
}

@Injectable()
export class ActivityRepository {
  constructor(@Inject(DB) private readonly db: Db) {}
  async record(agencyId: string, { principal: p, ...attempt }: Attempt) {
    await withTenant(this.db, agencyId, (tx) =>
      tx.insert(calls).values({
        agencyId,
        ...attempt,
        actorId: p?.userId,
        actorName: p?.displayName,
        applicationId: p?.applicationId,
        grantHash: p ? hashToken(p.grantId) : null,
      }),
    );
  }
  page(agencyId: string, query: ActivityQuery, owner?: string) {
    const where = filters(query, owner);
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select(fields)
        .from(calls)
        .where(where)
        .orderBy(desc(calls.createdAt), desc(calls.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      const [total] = await tx.select({ n: count() }).from(calls).where(where);
      return { rows, total: total!.n };
    });
  }
}
