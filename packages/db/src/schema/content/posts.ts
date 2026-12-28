import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  index,
  boolean,
  integer,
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
import { createdAt, tenantPolicy, updatedAt } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { APPROVAL_STATES } from "../core/approvals";
import { clientAccounts, users } from "../core/people";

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
export const CONTENT_WORK_STATUSES = ["todo", "in_progress", "done"] as const;
/** What a teammate can be asked to fill in on a post: its words, its link, or one of its file lists. */
export const POST_INPUTS = ["caption", "link", "image", "client", "team_image", "team"] as const;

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
    approval: text("approval", { enum: APPROVAL_STATES }),
    // What approval was before the open ask, so taking the ask back restores it.
    approvalBefore: text("approval_before", { enum: APPROVAL_STATES }),
    // No foreign key: authorship outlives the author.
    createdBy: uuid("created_by"),
    clientNotifiedAt: timestamp("client_notified_at", { withTimezone: true }),
    idempotencyKey: text("idempotency_key"),
    // The form that saved last, so its own retry isn't taken for someone else's change.
    lastSaveKey: text("last_save_key"),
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
    /** What they fill in here, and all they may change. */
    inputs: text("inputs", { enum: POST_INPUTS }).array().notNull().default([]),
    assignmentNote: text("assignment_note"),
    requireEstimate: boolean("require_estimate").notNull().default(false),
    estimateMinutes: integer("estimate_minutes"),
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
    check(
      "content_teammates_inputs_check",
      sql`${t.inputs} <@ array['caption', 'link', 'image', 'client', 'team_image', 'team']`,
    ),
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
