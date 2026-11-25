import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";
import { clientAccounts, users } from "./people";

export const FORM_STATUSES = [
  "review",
  "returned",
  "with_client",
  "completed",
  "withdrawn",
] as const;
export const FORM_QUESTION_TYPES = ["text", "paragraph", "file", "checklist"] as const;

/**
 * A form built for one client account and answered once. When the author's
 * account goes, a trigger in the forms_rls migration hands it to the Director.
 */
export const forms = pgTable(
  "forms",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    clientAccountId: uuid("client_account_id").notNull(),
    authorUserId: uuid("author_user_id").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    status: text("status", { enum: FORM_STATUSES }).notNull(),
    // What the reviewer asked to change, while the form is returned.
    reviewNote: text("review_note"),
    // Goes up with every change, so nobody decides on or answers a form they haven't seen.
    version: integer("version").notNull().default(1),
    // The first time the client could see it. From then on the client can't be changed.
    releasedAt: timestamp("released_at", { withTimezone: true }),
    // When the form entered its current status.
    statusSince: timestamp("status_since", { withTimezone: true }).notNull().defaultNow(),
    createdAt: createdAt(),
  },
  (t) => [
    index("forms_agency_id_idx").on(t.agencyId),
    index("forms_status_idx").on(t.agencyId, t.status, t.statusSince),
    index("forms_author_idx").on(t.agencyId, t.authorUserId),
    index("forms_client_idx").on(t.agencyId, t.clientAccountId, t.status),
    unique("forms_agency_id_id_key").on(t.agencyId, t.id),
    check("forms_title_length", sql`char_length(${t.title}) between 1 and 200`),
    check("forms_description_length", sql`char_length(${t.description}) <= 2000`),
    check("forms_review_note_length", sql`char_length(${t.reviewNote}) <= 1000`),
    check(
      "forms_status_check",
      sql`${t.status} in ('review', 'returned', 'with_client', 'completed', 'withdrawn')`,
    ),
    check(
      "forms_released_check",
      sql`${t.status} not in ('with_client', 'completed') or ${t.releasedAt} is not null`,
    ),
    foreignKey({
      name: "forms_client_fk",
      columns: [t.agencyId, t.clientAccountId],
      foreignColumns: [clientAccounts.agencyId, clientAccounts.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "forms_author_fk",
      columns: [t.agencyId, t.authorUserId],
      foreignColumns: [users.agencyId, users.id],
    }),
    tenantPolicy(() => t.agencyId),
  ],
);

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

/** What a client account sent. One per form, whoever on the account sent it. */
export const formResponses = pgTable(
  "form_responses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    formId: uuid("form_id").notNull(),
    // No foreign key: the answers outlive the person, so their name is kept too.
    submittedByUserId: uuid("submitted_by_user_id").notNull(),
    submittedByName: text("submitted_by_name").notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("form_responses_agency_id_idx").on(t.agencyId),
    unique("form_responses_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("form_responses_form_key").on(t.agencyId, t.formId),
    foreignKey({
      name: "form_responses_form_fk",
      columns: [t.agencyId, t.formId],
      foreignColumns: [forms.agencyId, forms.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** A typed or ticked answer. Skipped questions have no row; files are in form_answer_files. */
export const formAnswers = pgTable(
  "form_answers",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    responseId: uuid("response_id").notNull(),
    questionId: uuid("question_id").notNull(),
    text: text("text"),
    choices: jsonb("choices").$type<string[]>(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.responseId, t.questionId] }),
    check("form_answers_one_kind", sql`(${t.text} is null) <> (${t.choices} is null)`),
    check("form_answers_text_length", sql`char_length(${t.text}) <= 10000`),
    foreignKey({
      name: "form_answers_response_fk",
      columns: [t.agencyId, t.responseId],
      foreignColumns: [formResponses.agencyId, formResponses.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "form_answers_question_fk",
      columns: [t.agencyId, t.questionId],
      foreignColumns: [formQuestions.agencyId, formQuestions.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/**
 * A file answering a question, in S3 under agencies/<agencyId>/forms/. Until
 * the answers are sent it belongs to nobody's response and only its uploader
 * can use it.
 */
export const formAnswerFiles = pgTable(
  "form_answer_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    formId: uuid("form_id").notNull(),
    questionId: uuid("question_id").notNull(),
    responseId: uuid("response_id"),
    // No foreign key: a sent file outlives the person who sent it.
    uploadedByUserId: uuid("uploaded_by_user_id").notNull(),
    name: text("name").notNull(),
    contentType: text("content_type").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    sha256: text("sha256").notNull(),
    storageKey: text("storage_key").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("form_answer_files_agency_id_idx").on(t.agencyId),
    index("form_answer_files_form_idx").on(t.agencyId, t.formId),
    unique("form_answer_files_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("form_answer_files_storage_key").on(t.storageKey),
    uniqueIndex("form_answer_files_sent_key")
      .on(t.agencyId, t.responseId, t.questionId)
      .where(sql`${t.responseId} is not null`),
    uniqueIndex("form_answer_files_waiting_key")
      .on(t.agencyId, t.questionId, t.uploadedByUserId)
      .where(sql`${t.responseId} is null`),
    check("form_answer_files_name_length", sql`char_length(${t.name}) between 1 and 255`),
    check("form_answer_files_size_check", sql`${t.sizeBytes} between 1 and 5242880`),
    foreignKey({
      name: "form_answer_files_form_fk",
      columns: [t.agencyId, t.formId],
      foreignColumns: [forms.agencyId, forms.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "form_answer_files_question_fk",
      columns: [t.agencyId, t.questionId],
      foreignColumns: [formQuestions.agencyId, formQuestions.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "form_answer_files_response_fk",
      columns: [t.agencyId, t.responseId],
      foreignColumns: [formResponses.agencyId, formResponses.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** An unfinished answer, kept on the server so the person can go on from another device. */
export const formDrafts = pgTable(
  "form_drafts",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    formId: uuid("form_id").notNull(),
    userId: uuid("user_id").notNull(),
    // Question id to what was typed or ticked.
    answers: jsonb("answers").$type<Record<string, string | string[]>>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.formId, t.userId] }),
    index("form_drafts_user_idx").on(t.agencyId, t.userId),
    foreignKey({
      name: "form_drafts_form_fk",
      columns: [t.agencyId, t.formId],
      foreignColumns: [forms.agencyId, forms.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "form_drafts_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
