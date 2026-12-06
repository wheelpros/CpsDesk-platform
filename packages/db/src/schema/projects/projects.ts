import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy, updatedAt } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { clientAccounts, users } from "../core/people";

export const PROJECT_STATUSES = ["planning", "active", "review", "completed"] as const;
export const PHASE_STATUSES = ["draft", "published"] as const;
export const PHASE_PRIORITIES = ["low", "medium", "high"] as const;
export const ASSIGNMENT_STATUSES = ["todo", "in_progress", "done"] as const;

/**
 * A project for one client account, so the whole client team sees it. Its
 * image is the project_image row in stored_files. The manager's foreign key
 * (SET NULL of that column alone) is in the projects_rls migration.
 */
export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    clientAccountId: uuid("client_account_id").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }).notNull(),
    status: text("status", { enum: PROJECT_STATUSES }).notNull().default("planning"),
    progress: integer("progress").notNull().default(0),
    managerUserId: uuid("manager_user_id"),
    // No foreign key: who created a project outlives them.
    createdBy: uuid("created_by"),
    // A retried create with the same key finds the first one instead of making another.
    idempotencyKey: text("idempotency_key"),
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t): PgTableExtraConfigValue[] => [
    index("projects_agency_id_idx").on(t.agencyId),
    index("projects_client_idx").on(t.agencyId, t.clientAccountId),
    unique("projects_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("projects_idempotency_key").on(t.agencyId, t.createdBy, t.idempotencyKey),
    check("projects_title_length", sql`char_length(${t.title}) between 1 and 200`),
    check("projects_description_length", sql`char_length(${t.description}) <= 5000`),
    check("projects_dates_check", sql`${t.endDate} >= ${t.startDate}`),
    check(
      "projects_status_check",
      sql`${t.status} in ('planning', 'active', 'review', 'completed')`,
    ),
    check("projects_progress_check", sql`${t.progress} between 0 and 100`),
    foreignKey({
      name: "projects_client_fk",
      columns: [t.agencyId, t.clientAccountId],
      foreignColumns: [clientAccounts.agencyId, clientAccounts.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** Staff added to a project: each one sees it and may add phases to it. */
export const projectMembers = pgTable(
  "project_members",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    projectId: uuid("project_id").notNull(),
    userId: uuid("user_id").notNull(),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.projectId, t.userId] }),
    index("project_members_user_idx").on(t.agencyId, t.userId),
    foreignKey({
      name: "project_members_project_fk",
      columns: [t.agencyId, t.projectId],
      foreignColumns: [projects.agencyId, projects.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "project_members_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
