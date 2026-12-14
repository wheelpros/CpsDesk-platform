import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { inquiries } from "./inquiries";

export const LEAD_STATUSES = ["new", "contacted", "client", "archived"] as const;
export const LEAD_SOURCES = ["web", "ai"] as const;

/**
 * One answer to an inquiry, from someone outside the agency. Once it becomes
 * a client it points at the account; the inquiries_rls migration clears that
 * link if the account is deleted.
 */
export const inquiryLeads = pgTable(
  "inquiry_leads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    inquiryId: uuid("inquiry_id").notNull(),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    status: text("status", { enum: LEAD_STATUSES }).notNull().default("new"),
    readBy: uuid("read_by").array().notNull().default([]),
    statusSince: timestamp("status_since", { withTimezone: true }).notNull().defaultNow(),
    clientAccountId: uuid("client_account_id"),
    source: text("source", { enum: LEAD_SOURCES }).notNull().default("web"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("inquiry_leads_agency_id_idx").on(t.agencyId),
    index("inquiry_leads_status_idx").on(t.agencyId, t.status, t.submittedAt),
    index("inquiry_leads_inquiry_idx").on(t.agencyId, t.inquiryId, t.submittedAt),
    unique("inquiry_leads_agency_id_id_key").on(t.agencyId, t.id),
    check("inquiry_leads_name_length", sql`char_length(${t.name}) between 1 and 120`),
    check("inquiry_leads_email_length", sql`char_length(${t.email}) <= 254`),
    check("inquiry_leads_phone_length", sql`char_length(${t.phone}) <= 40`),
    check(
      "inquiry_leads_status_check",
      sql`${t.status} in ('new', 'contacted', 'client', 'archived')`,
    ),
    check("inquiry_leads_source_check", sql`${t.source} in ('web', 'ai')`),
    foreignKey({
      name: "inquiry_leads_inquiry_fk",
      columns: [t.agencyId, t.inquiryId],
      foreignColumns: [inquiries.agencyId, inquiries.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
