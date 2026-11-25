import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  foreignKey,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";
import { clientAccounts } from "./clients";
import { users } from "./people";

export const LIBRARY_KINDS = ["pdf", "document", "sheet", "image", "media", "archive"] as const;
export const LIBRARY_TEAM_ACCESS = ["none", "everyone", "people"] as const;

/** A staff member's own folder. One level, and nobody else sees it. */
export const libraryFolders = pgTable(
  "library_folders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    ownerUserId: uuid("owner_user_id").notNull(),
    name: text("name").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("library_folders_agency_id_idx").on(t.agencyId),
    index("library_folders_owner_idx").on(t.agencyId, t.ownerUserId),
    unique("library_folders_agency_id_id_key").on(t.agencyId, t.id),
    check("library_folders_name_length", sql`char_length(${t.name}) between 1 and 80`),
    foreignKey({
      name: "library_folders_owner_fk",
      columns: [t.agencyId, t.ownerUserId],
      foreignColumns: [users.agencyId, users.id],
    }),
    tenantPolicy(() => t.agencyId),
  ],
);

/**
 * A file in the Files library, kept in S3 under agencies/<agencyId>/library/.
 * Private to its owner until team_access or a share says otherwise. When the
 * owner's account goes, a trigger in the library_rls migration hands the
 * files to the Director. The folder's foreign key (SET NULL of that column
 * alone) is there too.
 */
export const libraryFiles = pgTable(
  "library_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    ownerUserId: uuid("owner_user_id").notNull(),
    folderId: uuid("folder_id"),
    name: text("name").notNull(),
    kind: text("kind", { enum: LIBRARY_KINDS }).notNull(),
    contentType: text("content_type").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    sha256: text("sha256").notNull(),
    storageKey: text("storage_key").notNull(),
    // The re-encoded picture the grid and the preview show; null when there is none.
    previewKey: text("preview_key"),
    teamAccess: text("team_access", { enum: LIBRARY_TEAM_ACCESS }).notNull().default("none"),
    createdAt: createdAt(),
  },
  (t): PgTableExtraConfigValue[] => [
    index("library_files_agency_id_idx").on(t.agencyId),
    index("library_files_owner_idx").on(t.agencyId, t.ownerUserId, t.createdAt.desc()),
    index("library_files_folder_idx").on(t.agencyId, t.folderId),
    index("library_files_everyone_idx")
      .on(t.agencyId, t.createdAt.desc())
      .where(sql`${t.teamAccess} = 'everyone'`),
    unique("library_files_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("library_files_storage_key").on(t.storageKey),
    check("library_files_name_length", sql`char_length(${t.name}) between 1 and 255`),
    check("library_files_size_check", sql`${t.sizeBytes} between 1 and 52428800`),
    check(
      "library_files_kind_check",
      sql`${t.kind} in ('pdf', 'document', 'sheet', 'image', 'media', 'archive')`,
    ),
    check(
      "library_files_team_access_check",
      sql`${t.teamAccess} in ('none', 'everyone', 'people')`,
    ),
    foreignKey({
      name: "library_files_owner_fk",
      columns: [t.agencyId, t.ownerUserId],
      foreignColumns: [users.agencyId, users.id],
    }),
    tenantPolicy(() => t.agencyId),
  ],
);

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
