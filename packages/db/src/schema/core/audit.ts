import { sql } from "drizzle-orm";
import { check, index, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";

/**
 * Who changed what, kept 12 months and shown on Tracking. The API's role may
 * only add rows (see the audit_events migration), so a compromised session
 * can't rewrite history; old rows go through prune_audit_events().
 */
export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    // No foreign keys here: the history outlives the people and records in it.
    actorUserId: uuid("actor_user_id"),
    // Copied in when the row is written, so it still reads right after a rename or removal.
    actorName: text("actor_name"),
    // A staff role, or "client".
    actorRole: text("actor_role"),
    actorCompany: text("actor_company"),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    targetLabel: text("target_label"),
    // The client the change concerns, for Tracking's Client filter.
    clientAccountId: uuid("client_account_id"),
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
    index("audit_events_agency_actor_idx").on(t.agencyId, t.actorUserId, t.createdAt.desc()),
    index("audit_events_agency_client_idx").on(t.agencyId, t.clientAccountId, t.createdAt.desc()),
    index("audit_events_agency_action_idx").on(t.agencyId, t.action, t.createdAt.desc()),
    check("audit_events_via_check", sql`${t.via} in ('browser', 'ai', 'system')`),
    tenantPolicy(() => t.agencyId),
  ],
);
