import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { APPROVAL_OUTCOMES } from "../core/approvals";
import { projectPhases } from "./phases";

/** What the client was shown when they were asked. */
export interface PhaseSnapshot {
  title: string;
  description: string | null;
  link: string | null;
  fileIds: string[];
}

/**
 * Each time the team asks the client to approve a phase: what was asked, the
 * phase as it stood, and how it ended. Rounds are kept as the phase's history.
 */
export const phaseApprovalRounds = pgTable(
  "phase_approval_rounds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    phaseId: uuid("phase_id").notNull(),
    askedBy: uuid("asked_by"),
    /** The one person at the client who may answer; none lets anyone on the account. */
    askedUserId: uuid("asked_user_id"),
    note: text("note"),
    phaseVersion: integer("phase_version").notNull(),
    snapshot: jsonb("snapshot").$type<PhaseSnapshot>().notNull(),
    askedAt: timestamp("asked_at", { withTimezone: true }).notNull().defaultNow(),
    // Goes up each time what the client reviews changes while the ask is open.
    revision: integer("revision").notNull().default(1),
    revisedAt: timestamp("revised_at", { withTimezone: true }),
    outcome: text("outcome", { enum: APPROVAL_OUTCOMES }),
    answeredBy: uuid("answered_by"),
    comment: text("comment"),
    answeredAt: timestamp("answered_at", { withTimezone: true }),
  },
  (t) => [
    index("phase_approval_rounds_agency_id_idx").on(t.agencyId),
    index("phase_approval_rounds_phase_idx").on(t.agencyId, t.phaseId, t.askedAt),
    unique("phase_approval_rounds_agency_id_id_key").on(t.agencyId, t.id),
    // At most one open ask per phase.
    uniqueIndex("phase_approval_rounds_one_open")
      .on(t.agencyId, t.phaseId)
      .where(sql`${t.outcome} is null`),
    check("phase_approval_rounds_note_length", sql`char_length(${t.note}) <= 2000`),
    check("phase_approval_rounds_comment_length", sql`char_length(${t.comment}) <= 2000`),
    check(
      "phase_approval_rounds_outcome_check",
      sql`${t.outcome} in ('approved', 'changes_requested', 'withdrawn')`,
    ),
    check(
      "phase_approval_rounds_changes_need_comment",
      sql`${t.outcome} is distinct from 'changes_requested' or char_length(${t.comment}) > 0`,
    ),
    foreignKey({
      name: "phase_approval_rounds_phase_fk",
      columns: [t.agencyId, t.phaseId],
      foreignColumns: [projectPhases.agencyId, projectPhases.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
