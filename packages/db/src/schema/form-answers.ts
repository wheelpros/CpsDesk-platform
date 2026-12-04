import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  foreignKey,
  index,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy, updatedAt } from "./tenancy";
import { agencies } from "./agencies";
import { formQuestions, forms } from "./forms";
import { users } from "./people";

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
    updatedAt: updatedAt(),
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
