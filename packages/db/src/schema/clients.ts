import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";
import { clientAccounts, users } from "./people";

/**
 * The staff who work on a client: its Account Managers, Super Admins and
 * Admins. Being on the team is what shows the client to someone without
 * clients.view_all.
 */
export const clientStaff = pgTable(
  "client_staff",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    clientAccountId: uuid("client_account_id").notNull(),
    userId: uuid("user_id").notNull(),
    // No foreign key: who added someone outlives the person who did it.
    addedBy: uuid("added_by"),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.clientAccountId, t.userId] }),
    index("client_staff_user_idx").on(t.agencyId, t.userId),
    foreignKey({
      name: "client_staff_client_fk",
      columns: [t.agencyId, t.clientAccountId],
      foreignColumns: [clientAccounts.agencyId, clientAccounts.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "client_staff_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

export const CLIENT_NOTE_MAX_LENGTH = 5000;

/** A staff member's private note about a client. Nobody else reads it, the client least of all. */
export const clientNotes = pgTable(
  "client_notes",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    clientAccountId: uuid("client_account_id").notNull(),
    authorUserId: uuid("author_user_id").notNull(),
    body: text("body").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.clientAccountId, t.authorUserId] }),
    check("client_notes_body_length", sql`char_length(${t.body}) <= 5000`),
    foreignKey({
      name: "client_notes_client_fk",
      columns: [t.agencyId, t.clientAccountId],
      foreignColumns: [clientAccounts.agencyId, clientAccounts.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "client_notes_author_fk",
      columns: [t.agencyId, t.authorUserId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
