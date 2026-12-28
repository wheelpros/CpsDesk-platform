import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { tenantPolicy, updatedAt } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { ASSIGNMENT_STATUSES } from "./projects";
import { projectPhases, phaseTeammates } from "./phases";

/** What a teammate can be asked to fill in on a phase: its words, its link, its cover or one of its file lists. */
export const PHASE_INPUTS = [
  "description",
  "link",
  "cover",
  "client_images",
  "client",
  "gallery",
  "team",
] as const;

/** What one teammate does on a phase, and how far they are. Goes with the teammate. */
export const phaseAssignments = pgTable(
  "phase_assignments",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    phaseId: uuid("phase_id").notNull(),
    userId: uuid("user_id").notNull(),
    /** What they fill in here, and all they may change. */
    inputs: text("inputs", { enum: PHASE_INPUTS }).array().notNull().default([]),
    /** What the phase's editor asks of them. */
    assignmentNote: text("assignment_note"),
    /** What they say they do, in their own words. */
    workNote: text("work_note"),
    status: text("status", { enum: ASSIGNMENT_STATUSES }).notNull().default("todo"),
    /** Whether they must say how long it will take before starting. */
    requireEstimate: boolean("require_estimate").notNull().default(false),
    estimateMinutes: integer("estimate_minutes"),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.phaseId, t.userId] }),
    index("phase_assignments_user_idx").on(t.agencyId, t.userId),
    check(
      "phase_assignments_assignment_note_length",
      sql`char_length(${t.assignmentNote}) <= 2000`,
    ),
    check("phase_assignments_work_note_length", sql`char_length(${t.workNote}) <= 2000`),
    check("phase_assignments_status_check", sql`${t.status} in ('todo', 'in_progress', 'done')`),
    check(
      "phase_assignments_inputs_check",
      sql`${t.inputs} <@ array['description', 'link', 'cover', 'client_images', 'client', 'gallery', 'team']`,
    ),
    check(
      "phase_assignments_estimate_positive",
      sql`${t.estimateMinutes} is null or ${t.estimateMinutes} > 0`,
    ),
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
