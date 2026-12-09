import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { inquiryLeads } from "./inquiry-leads";

/**
 * An answer, with the question as it was asked, so editing the inquiry later
 * never rewrites what a lead sent. question_id is cleared when the question
 * goes (in the inquiries_rls migration).
 */
export const inquiryLeadAnswers = pgTable(
  "inquiry_lead_answers",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    leadId: uuid("lead_id").notNull(),
    position: integer("position").notNull(),
    questionId: uuid("question_id"),
    prompt: text("prompt").notNull(),
    text: text("text"),
    choices: jsonb("choices").$type<string[]>(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.leadId, t.position] }),
    check("inquiry_lead_answers_one_kind", sql`(${t.text} is null) <> (${t.choices} is null)`),
    check("inquiry_lead_answers_text_length", sql`char_length(${t.text}) <= 2000`),
    foreignKey({
      name: "inquiry_lead_answers_lead_fk",
      columns: [t.agencyId, t.leadId],
      foreignColumns: [inquiryLeads.agencyId, inquiryLeads.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** Follow-up written by staff. The author's name is kept, so a note outlives their account. */
export const inquiryLeadNotes = pgTable(
  "inquiry_lead_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    leadId: uuid("lead_id").notNull(),
    authorUserId: uuid("author_user_id").notNull(),
    authorName: text("author_name").notNull(),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("inquiry_lead_notes_agency_id_idx").on(t.agencyId),
    index("inquiry_lead_notes_lead_idx").on(t.agencyId, t.leadId, t.createdAt),
    unique("inquiry_lead_notes_agency_id_id_key").on(t.agencyId, t.id),
    check("inquiry_lead_notes_body_length", sql`char_length(${t.body}) between 1 and 2000`),
    foreignKey({
      name: "inquiry_lead_notes_lead_fk",
      columns: [t.agencyId, t.leadId],
      foreignColumns: [inquiryLeads.agencyId, inquiryLeads.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
