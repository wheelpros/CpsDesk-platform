import { sql } from "drizzle-orm";
import { boolean, check, integer, jsonb, pgTable, unique, uuid } from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { createdAt, tenantPolicy, updatedAt } from "../core/tenancy";

// What the Director allows. No row means nothing is allowed.
export const connectedAppPolicies = pgTable(
  "connected_app_policies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    // Moves on every change and bulk disconnect, so an older consent screen or save is refused.
    revision: integer("revision").notNull().default(0),
    staffEnabled: boolean("staff_enabled").notNull().default(false),
    applications: jsonb("applications").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("connected_app_policies_agency_key").on(t.agencyId),
    unique("connected_app_policies_agency_id_id_key").on(t.agencyId, t.id),
    check("connected_app_policies_revision", sql`${t.revision} >= 0`),
    tenantPolicy(() => t.agencyId),
  ],
);
