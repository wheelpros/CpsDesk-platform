import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { createdAt, tenantPolicy } from "../core/tenancy";

/** The kinds of company a private demo can be about. */
export const DEMO_BUSINESS_TYPES = [
  "marketing_agency",
  "creative_studio",
  "consultancy",
  "accounting",
  "law_firm",
  "architecture",
] as const;
export type DemoBusinessType = (typeof DEMO_BUSINESS_TYPES)[number];

/**
 * The personal links the main demo's Director makes for visitors. Each opens
 * the visitor's own copy of the demo, which is an agency of its own. The link
 * decides when the copy ends; demo_copies repeats it for the copy's requests.
 */
export const demoLinks = pgTable(
  "demo_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    // The code itself is shown once, to whoever made the link.
    codeHash: text("code_hash").notNull(),
    visitorName: text("visitor_name").notNull(),
    company: text("company").notNull(),
    email: text("email").notNull(),
    businessType: text("business_type", { enum: DEMO_BUSINESS_TYPES }).notNull(),
    /** How long the demo lasts, counted from the first opening. */
    days: integer("days").notNull(),
    copySubdomain: text("copy_subdomain").notNull(),
    // Null until the demo keeper has started on the copy, and again once it has removed it.
    copyAgencyId: uuid("copy_agency_id").references(() => agencies.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    // Null while the copy is still being filled.
    readyAt: timestamp("ready_at", { withTimezone: true }),
    // Set when the copy couldn't be made. The link then only waits to be deleted.
    failedAt: timestamp("failed_at", { withTimezone: true }),
    openedAt: timestamp("opened_at", { withTimezone: true }),
    // Before the first opening, the last day it can be opened on.
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    stoppedAt: timestamp("stopped_at", { withTimezone: true }),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    // Off the list at once; the keeper then removes the copy and this row.
    deleteRequestedAt: timestamp("delete_requested_at", { withTimezone: true }),
  },
  (t) => [
    index("demo_links_agency_id_idx").on(t.agencyId, t.createdAt),
    unique("demo_links_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("demo_links_code_hash_key").on(t.codeHash),
    uniqueIndex("demo_links_copy_subdomain_key").on(t.copySubdomain),
    uniqueIndex("demo_links_copy_agency_id_key").on(t.copyAgencyId),
    check("demo_links_visitor_name_length", sql`char_length(${t.visitorName}) between 1 and 120`),
    check("demo_links_company_length", sql`char_length(${t.company}) between 1 and 80`),
    check("demo_links_email_length", sql`char_length(${t.email}) between 3 and 254`),
    check("demo_links_days_range", sql`${t.days} between 1 and 90`),
    check(
      "demo_links_business_type_check",
      sql`${t.businessType} in ('marketing_agency', 'creative_studio', 'consultancy', 'accounting', 'law_firm', 'architecture')`,
    ),
    // The keeper deletes the agency behind a link, so a link may only ever name a copy.
    check("demo_links_copy_subdomain_format", sql`${t.copySubdomain} ~ '^demo-[a-z0-9]{8}$'`),
    tenantPolicy(() => t.agencyId),
  ],
);
