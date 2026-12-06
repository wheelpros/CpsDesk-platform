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
import { FORM_QUESTION_TYPES, forms } from "./forms";

/** One page of a long form. A simple form has none. */
export const formSections = pgTable(
  "form_sections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    formId: uuid("form_id").notNull(),
    position: integer("position").notNull(),
    title: text("title").notNull(),
  },
  (t) => [
    index("form_sections_agency_id_idx").on(t.agencyId),
    index("form_sections_form_idx").on(t.agencyId, t.formId, t.position),
    unique("form_sections_agency_id_id_key").on(t.agencyId, t.id),
    check("form_sections_title_length", sql`char_length(${t.title}) between 1 and 150`),
    foreignKey({
      name: "form_sections_form_fk",
      columns: [t.agencyId, t.formId],
      foreignColumns: [forms.agencyId, forms.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** A question. Its id outlives edits, so drafts still match. */
export const formQuestions = pgTable(
  "form_questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    formId: uuid("form_id").notNull(),
    sectionId: uuid("section_id"),
    position: integer("position").notNull(),
    type: text("type", { enum: FORM_QUESTION_TYPES }).notNull(),
    prompt: text("prompt").notNull(),
    required: boolean("required").notNull().default(true),
    // Checklists only: what can be ticked, and whether only one may be.
    options: jsonb("options").$type<string[]>().notNull().default([]),
    single: boolean("single").notNull().default(false),
  },
  (t) => [
    index("form_questions_agency_id_idx").on(t.agencyId),
    index("form_questions_form_idx").on(t.agencyId, t.formId, t.position),
    unique("form_questions_agency_id_id_key").on(t.agencyId, t.id),
    check("form_questions_prompt_length", sql`char_length(${t.prompt}) between 1 and 500`),
    check(
      "form_questions_type_check",
      sql`${t.type} in ('text', 'paragraph', 'file', 'checklist')`,
    ),
    check(
      "form_questions_options_check",
      sql`(${t.type} = 'checklist') = (jsonb_array_length(${t.options}) > 0)`,
    ),
    check("form_questions_single_check", sql`not ${t.single} or ${t.type} = 'checklist'`),
    foreignKey({
      name: "form_questions_form_fk",
      columns: [t.agencyId, t.formId],
      foreignColumns: [forms.agencyId, forms.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "form_questions_section_fk",
      columns: [t.agencyId, t.sectionId],
      foreignColumns: [formSections.agencyId, formSections.id],
    }),
    tenantPolicy(() => t.agencyId),
  ],
);
