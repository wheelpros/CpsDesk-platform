import { sql } from "drizzle-orm";
import { check, jsonb, pgTable, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { createdAt, tenantPolicy } from "../core/tenancy";

/** How many times something was done, by the page it was done on. */
export type DemoCounts = Record<string, number>;

/**
 * Marks an agency as a visitor's copy of the demo, and holds what its limits
 * need. One row, made with the agency by the demo keeper: only its role can
 * add or remove one, so the API can neither make a copy nor free one of its limits.
 */
export const demoCopies = pgTable(
  "demo_copies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    // From its link. Past it, nothing in the copy answers.
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    // Never go down when something is deleted, so deleting gives no additions back.
    added: jsonb("added").$type<DemoCounts>().notNull().default({}),
    deleted: jsonb("deleted").$type<DemoCounts>().notNull().default({}),
    createdAt: createdAt(),
  },
  (t) => [
    unique("demo_copies_agency_id_key").on(t.agencyId),
    unique("demo_copies_agency_id_id_key").on(t.agencyId, t.id),
    check("demo_copies_added_object", sql`jsonb_typeof(${t.added}) = 'object'`),
    check("demo_copies_deleted_object", sql`jsonb_typeof(${t.deleted}) = 'object'`),
    tenantPolicy(() => t.agencyId),
  ],
);
