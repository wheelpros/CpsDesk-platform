import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";

/**
 * Groups of staff, set in Settings. Activity reports and Tracking group by
 * them. Archived rather than deleted, so a past report keeps its department.
 */
export const departments = pgTable(
  "departments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("departments_agency_id_idx").on(t.agencyId),
    unique("departments_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("departments_agency_name_key").on(t.agencyId, sql`lower(${t.name})`),
    check("departments_name_length", sql`char_length(${t.name}) between 1 and 80`),
    tenantPolicy(() => t.agencyId),
  ],
);
