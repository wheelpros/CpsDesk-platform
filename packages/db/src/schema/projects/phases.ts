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
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy, updatedAt } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { APPROVAL_STATES } from "../core/approvals";
import { users } from "../core/people";
import { PHASE_STATUSES, PHASE_PRIORITIES, projects } from "./projects";

/**
 * A phase of a project. Clients see it once it is published and its date
 * (if any) has come, or once they are asked to approve it. Approval is
 * tracked beside the status and never publishes anything. is_complete is
 * recomputed from the active people's assignments in the same transaction
 * as any change to them.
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
    approval: text("approval", { enum: APPROVAL_STATES }),
    // What approval was before the open ask, so taking the ask back restores it.
    approvalBefore: text("approval_before", { enum: APPROVAL_STATES }),
    // No foreign key: authorship outlives the author.
    createdBy: uuid("created_by"),
    // Claimed once, in the transaction that first makes the phase live for the client.
    clientNotifiedAt: timestamp("client_notified_at", { withTimezone: true }),
    idempotencyKey: text("idempotency_key"),
    // The form that saved last, so its own retry isn't taken for someone else's change.
    lastSaveKey: text("last_save_key"),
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
    check(
      "project_phases_approval_check",
      sql`${t.approval} in ('pending', 'approved', 'changes_requested', 'edited')`,
    ),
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
