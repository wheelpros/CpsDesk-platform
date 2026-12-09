import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { inquiries } from "./inquiries";

export const INQUIRY_QUESTION_TYPES = ["text", "paragraph", "checklist"] as const;

/** A question on an inquiry. Its id outlives edits, so answers still point at it. */
export const inquiryQuestions = pgTable(
  "inquiry_questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    inquiryId: uuid("inquiry_id").notNull(),
    position: integer("position").notNull(),
    type: text("type", { enum: INQUIRY_QUESTION_TYPES }).notNull(),
    prompt: text("prompt").notNull(),
    required: boolean("required").notNull().default(true),
    // Checklists only: what can be ticked, and whether only one may be.
    options: jsonb("options").$type<string[]>().notNull().default([]),
    single: boolean("single").notNull().default(false),
  },
  (t) => [
    index("inquiry_questions_agency_id_idx").on(t.agencyId),
    index("inquiry_questions_inquiry_idx").on(t.agencyId, t.inquiryId, t.position),
    unique("inquiry_questions_agency_id_id_key").on(t.agencyId, t.id),
    check("inquiry_questions_prompt_length", sql`char_length(${t.prompt}) between 1 and 500`),
    check("inquiry_questions_type_check", sql`${t.type} in ('text', 'paragraph', 'checklist')`),
    check(
      "inquiry_questions_options_check",
      sql`(${t.type} = 'checklist') = (jsonb_array_length(${t.options}) > 0)`,
    ),
    check("inquiry_questions_single_check", sql`not ${t.single} or ${t.type} = 'checklist'`),
    foreignKey({
      name: "inquiry_questions_inquiry_fk",
      columns: [t.agencyId, t.inquiryId],
      foreignColumns: [inquiries.agencyId, inquiries.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
