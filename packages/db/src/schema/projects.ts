import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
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
import { createdAt, tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";
import { clientAccounts } from "./clients";
import { users } from "./people";

export const PROJECT_STATUSES = ["planning", "active", "review", "completed"] as const;
export const PHASE_STATUSES = ["draft", "published"] as const;
export const PHASE_PRIORITIES = ["low", "medium", "high"] as const;
export const ASSIGNMENT_STATUSES = ["todo", "in_progress", "done"] as const;

const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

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

/**
 * A phase of a project. Clients see it once it is published and its date
 * (if any) has come. is_complete is recomputed from the active people's
 * assignments in the same transaction as any change to them.
 */
export const projectPhases = pgTable(
  "project_phases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    projectId: uuid("project_id").notNull(),
    title: text("title").notNull(),
    link: text("link"),
    // Sanitised HTML; its text is limited to 2,000 characters by the API.
    description: text("description"),
    date: date("date", { mode: "string" }),
    time: time("time"),
    dueDate: date("due_date", { mode: "string" }),
    priority: text("priority", { enum: PHASE_PRIORITIES }).notNull().default("medium"),
    notes: text("notes"),
    status: text("status", { enum: PHASE_STATUSES }).notNull().default("draft"),
    isComplete: boolean("is_complete").notNull().default(false),
    // No foreign key: authorship outlives the author.
    createdBy: uuid("created_by"),
    // Claimed once, in the transaction that first makes the phase live for the client.
    clientNotifiedAt: timestamp("client_notified_at", { withTimezone: true }),
    idempotencyKey: text("idempotency_key"),
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("project_phases_agency_id_idx").on(t.agencyId),
    index("project_phases_project_idx").on(t.agencyId, t.projectId),
    unique("project_phases_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("project_phases_idempotency_key").on(
      t.agencyId,
      t.projectId,
      t.createdBy,
      t.idempotencyKey,
    ),
    check("project_phases_title_length", sql`char_length(${t.title}) between 1 and 200`),
    check(
      "project_phases_link_check",
      sql`${t.link} is null or (char_length(${t.link}) <= 500 and ${t.link} ~* '^https?://')`,
    ),
    check("project_phases_description_length", sql`char_length(${t.description}) <= 20000`),
    check("project_phases_notes_length", sql`char_length(${t.notes}) <= 5000`),
    check("project_phases_priority_check", sql`${t.priority} in ('low', 'medium', 'high')`),
    check("project_phases_status_check", sql`${t.status} in ('draft', 'published')`),
    foreignKey({
      name: "project_phases_project_fk",
      columns: [t.agencyId, t.projectId],
      foreignColumns: [projects.agencyId, projects.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** The staff working on a phase. Each has one assignment row. */
export const phaseTeammates = pgTable(
  "phase_teammates",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    phaseId: uuid("phase_id").notNull(),
    userId: uuid("user_id").notNull(),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.phaseId, t.userId] }),
    index("phase_teammates_user_idx").on(t.agencyId, t.userId),
    foreignKey({
      name: "phase_teammates_phase_fk",
      columns: [t.agencyId, t.phaseId],
      foreignColumns: [projectPhases.agencyId, projectPhases.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "phase_teammates_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** What one teammate does on a phase, and how far they are. Goes with the teammate. */
export const phaseAssignments = pgTable(
  "phase_assignments",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    phaseId: uuid("phase_id").notNull(),
    userId: uuid("user_id").notNull(),
    workNote: text("work_note"),
    status: text("status", { enum: ASSIGNMENT_STATUSES }).notNull().default("todo"),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.phaseId, t.userId] }),
    index("phase_assignments_user_idx").on(t.agencyId, t.userId),
    check("phase_assignments_work_note_length", sql`char_length(${t.workNote}) <= 2000`),
    check("phase_assignments_status_check", sql`${t.status} in ('todo', 'in_progress', 'done')`),
    foreignKey({
      name: "phase_assignments_teammate_fk",
      columns: [t.agencyId, t.phaseId, t.userId],
      foreignColumns: [phaseTeammates.agencyId, phaseTeammates.phaseId, phaseTeammates.userId],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/**
 * Every status a teammate's part of a phase has had, written in the same
 * transaction as the change, so the dashboard can rebuild any past week.
 * Goes with the phase; the person's id outlives them.
 */
export const phaseAssignmentEvents = pgTable(
  "phase_assignment_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    phaseId: uuid("phase_id").notNull(),
    userId: uuid("user_id").notNull(),
    status: text("status", { enum: ASSIGNMENT_STATUSES }).notNull(),
    changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("phase_assignment_events_agency_id_idx").on(t.agencyId),
    index("phase_assignment_events_phase_idx").on(t.agencyId, t.phaseId, t.changedAt),
    unique("phase_assignment_events_agency_id_id_key").on(t.agencyId, t.id),
    check(
      "phase_assignment_events_status_check",
      sql`${t.status} in ('todo', 'in_progress', 'done')`,
    ),
    foreignKey({
      name: "phase_assignment_events_phase_fk",
      columns: [t.agencyId, t.phaseId],
      foreignColumns: [projectPhases.agencyId, projectPhases.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
