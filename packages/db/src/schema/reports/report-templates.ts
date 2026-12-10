import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy, updatedAt } from "../core/tenancy";
import { agencies } from "../core/agencies";

export interface ReportTemplateActivity {
  title: string;
  details: string | null;
}

/** Activities that repeat, loaded into a report as its starting plan. */
export const reportTemplates = pgTable(
  "report_templates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    // Read and replaced whole, and checked by the API on the way in.
    activities: jsonb("activities").$type<ReportTemplateActivity[]>().notNull(),
    // No foreign key: a template outlives whoever wrote it.
    createdBy: uuid("created_by").notNull(),
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("report_templates_agency_id_idx").on(t.agencyId),
    unique("report_templates_agency_id_id_key").on(t.agencyId, t.id),
    check("report_templates_name_length", sql`char_length(${t.name}) between 1 and 200`),
    check(
      "report_templates_activities_check",
      sql`jsonb_typeof(${t.activities}) = 'array' and jsonb_array_length(${t.activities}) between 1 and 30`,
    ),
    tenantPolicy(() => t.agencyId),
  ],
);
