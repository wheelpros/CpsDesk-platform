import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { users } from "../core/people";
import { createdAt, tenantPolicy } from "../core/tenancy";

const identity = () => ({
  id: uuid("id").primaryKey().defaultRandom(),
  agencyId: uuid("agency_id")
    .notNull()
    .references(() => agencies.id, { onDelete: "restrict" }),
});

export const teamForms = pgTable(
  "team_forms",
  {
    ...identity(),
    senderId: uuid("sender_id").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    dueDate: date("due_date"),
    closed: boolean("closed").notNull().default(false),
    idempotencyKey: text("idempotency_key"),
    createdAt: createdAt(),
  },
  (t) => [
    unique().on(t.agencyId, t.id),
    index().on(t.agencyId, t.createdAt, t.id),
    uniqueIndex("team_forms_idempotency_key").on(t.agencyId, t.senderId, t.idempotencyKey),
    foreignKey({ columns: [t.agencyId, t.senderId], foreignColumns: [users.agencyId, users.id] }),
    check("team_form_title", sql`char_length(${t.title}) between 1 and 200`),
    tenantPolicy(() => t.agencyId),
  ],
);

export const teamQuestions = pgTable(
  "team_form_questions",
  {
    ...identity(),
    formId: uuid("form_id").notNull(),
    position: integer("position").notNull(),
    section: integer("section").notNull(),
    sectionTitle: text("section_title"),
    type: text("type", { enum: ["text", "paragraph", "checklist", "file"] }).notNull(),
    prompt: text("prompt").notNull(),
    required: boolean("required").notNull(),
    options: jsonb("options").$type<string[]>().notNull(),
    single: boolean("single").notNull(),
  },
  (t) => [
    unique().on(t.agencyId, t.id),
    unique().on(t.agencyId, t.formId, t.id),
    unique().on(t.agencyId, t.formId, t.position),
    foreignKey({
      columns: [t.agencyId, t.formId],
      foreignColumns: [teamForms.agencyId, teamForms.id],
    }).onDelete("cascade"),
    check("team_question_position", sql`${t.position} between 0 and 99`),
    check("team_question_type", sql`${t.type} in ('text','paragraph','checklist','file')`),
    tenantPolicy(() => t.agencyId),
  ],
);

// Freeze the audience at send time. A submission can be empty when all questions are optional.
export const teamRecipients = pgTable(
  "team_form_recipients",
  {
    ...identity(),
    formId: uuid("form_id").notNull(),
    userId: uuid("user_id").notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
  },
  (t) => [
    unique().on(t.agencyId, t.id),
    unique().on(t.agencyId, t.formId, t.userId),
    index().on(t.agencyId, t.userId, t.submittedAt),
    foreignKey({
      columns: [t.agencyId, t.formId],
      foreignColumns: [teamForms.agencyId, teamForms.id],
    }).onDelete("cascade"),
    foreignKey({ columns: [t.agencyId, t.userId], foreignColumns: [users.agencyId, users.id] }),
    tenantPolicy(() => t.agencyId),
  ],
);

// Only files can be staged. Readers require a submitted recipient. The two foreign
// keys keep both the question and the recipient on this exact form.
export const teamAnswers = pgTable(
  "team_form_answers",
  {
    ...identity(),
    formId: uuid("form_id").notNull(),
    userId: uuid("user_id").notNull(),
    questionId: uuid("question_id").notNull(),
    text: text("text"),
    choices: jsonb("choices").$type<string[]>(),
    storageKey: text("storage_key"),
    name: text("name"),
    sizeBytes: integer("size_bytes"),
    contentType: text("content_type"),
    sha256: text("sha256"),
  },
  (t) => [
    unique().on(t.agencyId, t.id),
    unique().on(t.agencyId, t.formId, t.userId, t.questionId),
    foreignKey({
      name: "team_answers_recipient_fk",
      columns: [t.agencyId, t.formId, t.userId],
      foreignColumns: [teamRecipients.agencyId, teamRecipients.formId, teamRecipients.userId],
    }).onDelete("cascade"),
    foreignKey({
      name: "team_answers_question_fk",
      columns: [t.agencyId, t.formId, t.questionId],
      foreignColumns: [teamQuestions.agencyId, teamQuestions.formId, teamQuestions.id],
    }).onDelete("cascade"),
    check("team_answer_kind", sql`num_nonnulls(${t.text},${t.choices},${t.storageKey}) = 1`),
    check(
      "team_answer_file",
      sql`${t.storageKey} is null or (${t.sizeBytes} is not null and ${t.sizeBytes} between 1 and 5242880 and ${t.name} is not null)`,
    ),
    tenantPolicy(() => t.agencyId),
  ],
);
