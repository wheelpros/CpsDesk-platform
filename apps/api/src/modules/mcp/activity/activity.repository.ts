import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  changeAreas,
  changeNames,
  publicInquiryAreas,
  publicInquiryOperations,
  readAreas,
  readNames,
  PAGE_SIZE,
  type ActivityQuery,
  type CallOutcome,
} from "@cpsdesk/contracts";
import { and, inArray, count, desc, eq, ilike, mcpCalls as calls, sql, type Db } from "@cpsdesk/db";
import { withPilotTenant } from "../../oauth/pilot-tenant.repository";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf } from "../../../core/http/paging";
import { hashToken } from "../../../core/auth/tokens";
import type { StaffPrincipal } from "../access/principal";

interface Attempt {
  principal?: StaffPrincipal;
  confirmationId?: string;
  requestId: string;
  operation: string;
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
    q.module === "identity" || q.module === "unknown"
      ? eq(calls.operation, q.module === "identity" ? "whoami" : "unknown")
      : q.module
        ? inArray(calls.operation, [
            ...publicInquiryOperations.filter((name) => publicInquiryAreas[name] === q.module),
            ...readNames.filter((name) => readAreas[name] === q.module),
            ...changeNames.filter((name) => changeAreas[name] === q.module),
          ])
        : undefined,
    q.operation ? eq(calls.operation, q.operation) : undefined,
    q.outcome ? eq(calls.outcome, q.outcome) : undefined,
    q.day
      ? sql`(${calls.createdAt} at time zone (select time_zone from agencies where id = ${calls.agencyId}))::date = ${q.day}::date`
      : undefined,
  );
}

@Injectable()
export class ActivityRepository {
  private readonly logger = new Logger(ActivityRepository.name);
  constructor(@Inject(DB) private readonly db: Db) {}
  async record(agencyId: string, { principal: p, ...attempt }: Attempt) {
    await withPilotTenant(this.db, agencyId, (tx) =>
      tx.insert(calls).values({
        agencyId,
        ...attempt,
        confirmationId: p?.confirmationId ?? attempt.confirmationId,
        actorId: p?.userId,
        actorName: p?.displayName,
        applicationId: p?.applicationId,
        grantHash: p ? hashToken(p.grantId) : null,
      }),
    ).catch((error: unknown) => {
      this.logger.error({ event: "mcp_activity_failed", operation: attempt.operation });
      throw error;
    });
  }
  page(agencyId: string, query: ActivityQuery, owner?: string) {
    const where = filters(query, owner);
    return withPilotTenant(this.db, agencyId, async (tx) => {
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
