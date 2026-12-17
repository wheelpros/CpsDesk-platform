import { index, integer, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { createdAt, tenantPolicy } from "../core/tenancy";

// Snapshots survive deletion of the session and its grants. No token or tool arguments.
export const mcpCalls = pgTable(
  "mcp_tool_calls",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    actorId: uuid("actor_id"),
    actorName: text("actor_name"),
    applicationId: text("application_id"),
    grantHash: text("grant_hash"),
    operation: text("operation").notNull(),
    outcome: text("outcome").notNull(),
    durationMs: integer("duration_ms").notNull(),
    // Ties the call to the audit entries it caused. Null on calls made before it was kept.
    requestId: text("request_id"),
    confirmationId: uuid("confirmation_id"),
    createdAt: createdAt(),
  },
  (t) => [
    unique("mcp_calls_agency_id_id_key").on(t.agencyId, t.id),
    index("mcp_calls_timeline").on(t.agencyId, t.createdAt, t.id),
    index("mcp_calls_grant").on(t.agencyId, t.grantHash, t.outcome, t.createdAt),
    index("mcp_calls_actor").on(t.agencyId, t.actorId, t.createdAt),
    tenantPolicy(() => t.agencyId),
  ],
);
