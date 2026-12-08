import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { contentPosts } from "./posts";

export const CONTENT_FILE_PURPOSES = ["image", "team", "team_image", "client"] as const;

/**
 * A post's images (in order, the first is the cover), the team's files and
 * the files for the client, kept in S3 and served only through the API.
 */
export const contentFiles = pgTable(
  "content_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    postId: uuid("post_id").notNull(),
    purpose: text("purpose", { enum: CONTENT_FILE_PURPOSES }).notNull(),
    position: integer("position").notNull().default(0),
    name: text("name").notNull(),
    contentType: text("content_type").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    sha256: text("sha256").notNull(),
    storageKey: text("storage_key").notNull(),
    createdBy: uuid("created_by"),
    createdAt: createdAt(),
  },
  (t) => [
    index("content_files_agency_id_idx").on(t.agencyId),
    index("content_files_post_idx").on(t.agencyId, t.postId, t.purpose, t.position),
    unique("content_files_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("content_files_storage_key").on(t.storageKey),
    check(
      "content_files_purpose_check",
      sql`${t.purpose} in ('image', 'team', 'team_image', 'client')`,
    ),
    check("content_files_name_length", sql`char_length(${t.name}) between 1 and 255`),
    check("content_files_size_check", sql`${t.sizeBytes} between 1 and 10485760`),
    foreignKey({
      name: "content_files_post_fk",
      columns: [t.agencyId, t.postId],
      foreignColumns: [contentPosts.agencyId, contentPosts.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

export interface ContentSnapshot {
  title: string;
  caption: string;
  link: string | null;
  imageIds: string[];
}
