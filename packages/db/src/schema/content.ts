import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";
import { clientAccounts, users } from "./people";

export const CONTENT_TYPES = [
  "social",
  "videos",
  "articles",
  "campaign",
  "photos",
  "events",
  "reports",
  "design",
  "training",
  "newsletter",
] as const;
export const CONTENT_SHAPES = ["square", "portrait", "story", "landscape"] as const;
export const CONTENT_STATUSES = ["draft", "published"] as const;
export const CONTENT_PRIORITIES = ["low", "medium", "high"] as const;
export const CONTENT_APPROVAL_STATES = [
  "pending",
  "approved",
  "changes_requested",
  "edited",
] as const;
export const CONTENT_ROUND_OUTCOMES = ["approved", "changes_requested", "withdrawn"] as const;
export const CONTENT_FILE_PURPOSES = ["image", "team", "team_image", "client"] as const;
export const CONTENT_WORK_STATUSES = ["todo", "in_progress", "done"] as const;

const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

/**
 * A social post or other piece of content, for one client or (with no
 * client) public to every client. Clients see it once it is published and
 * its date, if any, has come, and while it waits for their approval.
 * Approval is tracked beside the status and never publishes anything.
 */
export const contentPosts = pgTable(
  "content_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    clientAccountId: uuid("client_account_id"),
    title: text("title").notNull(),
    // Sanitised HTML; its text is limited by the API.
    caption: text("caption").notNull().default(""),
    link: text("link"),
    type: text("type", { enum: CONTENT_TYPES }).notNull(),
    platform: text("platform"),
    shape: text("shape", { enum: CONTENT_SHAPES }).notNull().default("square"),
    date: date("date", { mode: "string" }),
    time: time("time"),
    status: text("status", { enum: CONTENT_STATUSES }).notNull().default("draft"),
    priority: text("priority", { enum: CONTENT_PRIORITIES }).notNull().default("medium"),
    dueDate: date("due_date", { mode: "string" }),
    notes: text("notes"),
    approval: text("approval", { enum: CONTENT_APPROVAL_STATES }),
    // What approval was before the open ask, so taking the ask back restores it.
    approvalBefore: text("approval_before", { enum: CONTENT_APPROVAL_STATES }),
    // No foreign key: authorship outlives the author.
    createdBy: uuid("created_by"),
    clientNotifiedAt: timestamp("client_notified_at", { withTimezone: true }),
    idempotencyKey: text("idempotency_key"),
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t): PgTableExtraConfigValue[] => [
    index("content_posts_agency_id_idx").on(t.agencyId),
    index("content_posts_client_idx").on(t.agencyId, t.clientAccountId),
    unique("content_posts_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("content_posts_idempotency_key").on(t.agencyId, t.createdBy, t.idempotencyKey),
    check("content_posts_title_length", sql`char_length(${t.title}) between 1 and 200`),
    check("content_posts_caption_length", sql`char_length(${t.caption}) <= 30000`),
    check(
      "content_posts_link_check",
      sql`${t.link} is null or (char_length(${t.link}) <= 500 and ${t.link} ~* '^https?://')`,
    ),
    check("content_posts_platform_length", sql`char_length(${t.platform}) between 1 and 60`),
    check("content_posts_notes_length", sql`char_length(${t.notes}) <= 5000`),
    check(
      "content_posts_type_check",
      sql`${t.type} in ('social', 'videos', 'articles', 'campaign', 'photos', 'events', 'reports', 'design', 'training', 'newsletter')`,
    ),
    check(
      "content_posts_shape_check",
      sql`${t.shape} in ('square', 'portrait', 'story', 'landscape')`,
    ),
    check("content_posts_status_check", sql`${t.status} in ('draft', 'published')`),
    check("content_posts_priority_check", sql`${t.priority} in ('low', 'medium', 'high')`),
    check(
      "content_posts_approval_check",
      sql`${t.approval} in ('pending', 'approved', 'changes_requested', 'edited')
        and (${t.approval} is distinct from 'pending' or ${t.clientAccountId} is not null)`,
    ),
    foreignKey({
      name: "content_posts_client_fk",
      columns: [t.agencyId, t.clientAccountId],
      foreignColumns: [clientAccounts.agencyId, clientAccounts.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** The staff working on a post: what each does and how far they are. */
export const contentTeammates = pgTable(
  "content_teammates",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    postId: uuid("post_id").notNull(),
    userId: uuid("user_id").notNull(),
    workNote: text("work_note"),
    status: text("status", { enum: CONTENT_WORK_STATUSES }).notNull().default("todo"),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.postId, t.userId] }),
    index("content_teammates_user_idx").on(t.agencyId, t.userId),
    check("content_teammates_work_note_length", sql`char_length(${t.workNote}) <= 2000`),
    check("content_teammates_status_check", sql`${t.status} in ('todo', 'in_progress', 'done')`),
    foreignKey({
      name: "content_teammates_post_fk",
      columns: [t.agencyId, t.postId],
      foreignColumns: [contentPosts.agencyId, contentPosts.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "content_teammates_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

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

/**
 * Each time the team asks the client to approve a post: what was asked, the
 * post as it stood, and how it ended. Rounds are kept as the post's history.
 */
export const contentApprovalRounds = pgTable(
  "content_approval_rounds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    postId: uuid("post_id").notNull(),
    askedBy: uuid("asked_by"),
    note: text("note"),
    postVersion: integer("post_version").notNull(),
    snapshot: jsonb("snapshot").$type<ContentSnapshot>().notNull(),
    askedAt: timestamp("asked_at", { withTimezone: true }).notNull().defaultNow(),
    outcome: text("outcome", { enum: CONTENT_ROUND_OUTCOMES }),
    answeredBy: uuid("answered_by"),
    comment: text("comment"),
    answeredAt: timestamp("answered_at", { withTimezone: true }),
  },
  (t) => [
    index("content_approval_rounds_agency_id_idx").on(t.agencyId),
    index("content_approval_rounds_post_idx").on(t.agencyId, t.postId, t.askedAt),
    unique("content_approval_rounds_agency_id_id_key").on(t.agencyId, t.id),
    // At most one open ask per post.
    uniqueIndex("content_approval_rounds_one_open")
      .on(t.agencyId, t.postId)
      .where(sql`${t.outcome} is null`),
    check("content_approval_rounds_note_length", sql`char_length(${t.note}) <= 2000`),
    check("content_approval_rounds_comment_length", sql`char_length(${t.comment}) <= 2000`),
    check(
      "content_approval_rounds_outcome_check",
      sql`${t.outcome} in ('approved', 'changes_requested', 'withdrawn')`,
    ),
    check(
      "content_approval_rounds_changes_need_comment",
      sql`${t.outcome} is distinct from 'changes_requested' or char_length(${t.comment}) > 0`,
    ),
    foreignKey({
      name: "content_approval_rounds_post_fk",
      columns: [t.agencyId, t.postId],
      foreignColumns: [contentPosts.agencyId, contentPosts.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
