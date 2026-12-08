import { foreignKey, index, jsonb, pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";
import { tenantPolicy, updatedAt } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { forms } from "./forms";
import { users } from "../core/people";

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
