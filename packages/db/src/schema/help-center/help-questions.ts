import { sql } from "drizzle-orm";
import { boolean, check, index, integer, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { createdAt, tenantPolicy } from "../core/tenancy";

/** The Help Center: the agency's own answers for its clients, in whatever language it writes them. */
export const helpQuestions = pgTable(
  "help_questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    position: integer("position").notNull(),
    question: text("question").notNull(),
    // Rich text the API sanitised.
    answer: text("answer").notNull(),
    hidden: boolean("hidden").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    index("help_questions_agency_id_idx").on(t.agencyId, t.position),
    unique("help_questions_agency_id_id_key").on(t.agencyId, t.id),
    check("help_questions_question_length", sql`char_length(${t.question}) between 1 and 200`),
    check("help_questions_answer_length", sql`char_length(${t.answer}) between 1 and 40000`),
    tenantPolicy(() => t.agencyId),
  ],
);
