import { Inject, Injectable } from "@nestjs/common";
import { and, auditEvents, desc, eq, sql, users, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";

export type AuditRow = typeof auditEvents.$inferSelect & { actorName: string | null };

export interface AuditCursor {
  createdAt: Date;
  id: string;
}

@Injectable()
export class AuditRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Newest first, strictly older than the cursor when one is given. */
  page(agencyId: string, limit: number, before: AuditCursor | null): Promise<AuditRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ event: auditEvents, actorName: users.name })
        .from(auditEvents)
        .leftJoin(
          users,
          and(eq(users.agencyId, auditEvents.agencyId), eq(users.id, auditEvents.actorUserId)),
        )
        .where(
          before
            ? sql`(${auditEvents.createdAt}, ${auditEvents.id}) < (${before.createdAt.toISOString()}::timestamptz, ${before.id}::uuid)`
            : undefined,
        )
        .orderBy(desc(auditEvents.createdAt), desc(auditEvents.id))
        .limit(limit)
        .then((rows) => rows.map(({ event, actorName }) => ({ ...event, actorName }))),
    );
  }
}
