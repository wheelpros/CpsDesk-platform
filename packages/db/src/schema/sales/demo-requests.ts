import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { tenantPolicy } from "../core/tenancy";
import { DEMO_BUSINESS_TYPES } from "../demo/demo-links";

export const DEMO_REQUEST_STATUSES = ["new", "contacted", "demo_sent", "closed"] as const;

/**
 * Someone who wants to see the demo, and how far the sales desk is with them.
 * Everything we know about them stays here: the demo site is only ever told
 * the name and company its welcome page shows.
 */
export const demoRequests = pgTable(
  "demo_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    company: text("company").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    // Null when none of the kinds fits.
    businessType: text("business_type", { enum: DEMO_BUSINESS_TYPES }),
    message: text("message"),
    status: text("status", { enum: DEMO_REQUEST_STATUSES }).notNull().default("new"),
    note: text("note"),
    // A link in the demo site's database, so nothing here can reference it.
    demoLinkId: uuid("demo_link_id"),
    // The whole address, so it can be shown and emailed again. The demo site keeps only a hash.
    demoLinkUrl: text("demo_link_url"),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("demo_requests_status_idx").on(t.agencyId, t.status, t.receivedAt),
    index("demo_requests_received_idx").on(t.agencyId, t.receivedAt),
    unique("demo_requests_agency_id_id_key").on(t.agencyId, t.id),
    unique("demo_requests_demo_link_key").on(t.agencyId, t.demoLinkId),
    check("demo_requests_name_length", sql`char_length(${t.name}) between 1 and 120`),
    check("demo_requests_company_length", sql`char_length(${t.company}) between 1 and 80`),
    check("demo_requests_email_length", sql`char_length(${t.email}) between 3 and 254`),
    check("demo_requests_phone_length", sql`char_length(${t.phone}) <= 40`),
    check("demo_requests_message_length", sql`char_length(${t.message}) <= 2000`),
    check("demo_requests_note_length", sql`char_length(${t.note}) <= 2000`),
    check("demo_requests_demo_link_url_length", sql`char_length(${t.demoLinkUrl}) <= 300`),
    check(
      "demo_requests_status_check",
      sql`${t.status} in ('new', 'contacted', 'demo_sent', 'closed')`,
    ),
    check(
      "demo_requests_business_type_check",
      sql`${t.businessType} in ('marketing_agency', 'creative_studio', 'consultancy', 'accounting', 'law_firm', 'architecture')`,
    ),
    tenantPolicy(() => t.agencyId),
  ],
);
