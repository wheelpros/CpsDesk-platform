import { foreignKey, index, pgTable, primaryKey, timestamp, uuid } from "drizzle-orm/pg-core";
import { tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { clientAccounts, users } from "../core/people";
import { libraryFiles } from "./library";

/** The colleagues a file with team_access 'people' is shared with. */
export const libraryTeamShares = pgTable(
  "library_team_shares",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    fileId: uuid("file_id").notNull(),
    userId: uuid("user_id").notNull(),
    sharedAt: timestamp("shared_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.fileId, t.userId] }),
    index("library_team_shares_user_idx").on(t.agencyId, t.userId),
    foreignKey({
      name: "library_team_shares_file_fk",
      columns: [t.agencyId, t.fileId],
      foreignColumns: [libraryFiles.agencyId, libraryFiles.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "library_team_shares_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** A client account a file is shared with, so its whole team sees the file. */
export const libraryShares = pgTable(
  "library_shares",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    fileId: uuid("file_id").notNull(),
    clientAccountId: uuid("client_account_id").notNull(),
    sharedAt: timestamp("shared_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.fileId, t.clientAccountId] }),
    index("library_shares_client_idx").on(t.agencyId, t.clientAccountId, t.sharedAt.desc()),
    foreignKey({
      name: "library_shares_file_fk",
      columns: [t.agencyId, t.fileId],
      foreignColumns: [libraryFiles.agencyId, libraryFiles.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "library_shares_client_fk",
      columns: [t.agencyId, t.clientAccountId],
      foreignColumns: [clientAccounts.agencyId, clientAccounts.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** A client person who has opened a file, only for their own New badge. Staff never read it. */
export const libraryViews = pgTable(
  "library_views",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    fileId: uuid("file_id").notNull(),
    userId: uuid("user_id").notNull(),
    viewedAt: timestamp("viewed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.fileId, t.userId] }),
    index("library_views_user_idx").on(t.agencyId, t.userId),
    foreignKey({
      name: "library_views_file_fk",
      columns: [t.agencyId, t.fileId],
      foreignColumns: [libraryFiles.agencyId, libraryFiles.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "library_views_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
