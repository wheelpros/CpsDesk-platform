import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { clientAccounts, users } from "../core/people";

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
