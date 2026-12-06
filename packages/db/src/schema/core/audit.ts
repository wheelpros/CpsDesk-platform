import { sql } from "drizzle-orm";
import { check, index, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";

/**
 * Who changed what, kept 12 months and shown to the agency's Director. The
 * API's role may only add rows (see the audit_events migration), so a
 * compromised session can't rewrite history.
 */
export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    // No foreign key: the history outlives the people in it.
    actorUserId: uuid("actor_user_id"),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    before: jsonb("before"),
    after: jsonb("after"),
    via: text("via", { enum: ["browser", "ai", "system"] }).notNull(),
    ipAddress: text("ip_address"),
    requestId: text("request_id"),
    createdAt: createdAt(),
  },
  (t) => [
    index("audit_events_agency_id_idx").on(t.agencyId),
    index("audit_events_agency_created_idx").on(t.agencyId, t.createdAt.desc(), t.id.desc()),
    check("audit_events_via_check", sql`${t.via} in ('browser', 'ai', 'system')`),
    tenantPolicy(() => t.agencyId),
  ],
);
