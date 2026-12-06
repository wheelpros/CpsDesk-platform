import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  foreignKey,
  index,
  pgTable,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { projects } from "./projects";
import { projectPhases } from "./phases";

export const FILE_PURPOSES = [
  "project_image",
  "phase_cover",
  "phase_team",
  "phase_client",
  "phase_gallery",
  "phase_client_image",
] as const;
export type FilePurpose = (typeof FILE_PURPOSES)[number];

/**
 * A file kept in S3 under agencies/<agencyId>/..., and only ever served
 * through the API, which checks the viewer may see its owner. The owner is
 * a project (its image) or one of its phases; a row goes with its owner, and
 * the service removes the object once that has committed.
 */
export const storedFiles = pgTable(
  "stored_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    projectId: uuid("project_id").notNull(),
    phaseId: uuid("phase_id"),
    purpose: text("purpose", { enum: FILE_PURPOSES }).notNull(),
    name: text("name").notNull(),
    contentType: text("content_type").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    sha256: text("sha256").notNull(),
    storageKey: text("storage_key").notNull(),
    // No foreign key: who uploaded a file outlives them.
    createdBy: uuid("created_by"),
    createdAt: createdAt(),
  },
  (t) => [
    index("stored_files_agency_id_idx").on(t.agencyId),
    index("stored_files_project_idx").on(t.agencyId, t.projectId),
    index("stored_files_phase_idx").on(t.agencyId, t.phaseId),
    unique("stored_files_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("stored_files_storage_key").on(t.storageKey),
    // One project image per project and one cover per phase.
    uniqueIndex("stored_files_one_project_image")
      .on(t.agencyId, t.projectId)
      .where(sql`${t.purpose} = 'project_image'`),
    uniqueIndex("stored_files_one_phase_cover")
      .on(t.agencyId, t.phaseId)
      .where(sql`${t.purpose} = 'phase_cover'`),
    check(
      "stored_files_purpose_check",
      sql`(${t.purpose} = 'project_image' and ${t.phaseId} is null) or (${t.purpose} in ('phase_cover', 'phase_team', 'phase_client', 'phase_gallery', 'phase_client_image') and ${t.phaseId} is not null)`,
    ),
    check("stored_files_name_length", sql`char_length(${t.name}) between 1 and 255`),
    check("stored_files_size_check", sql`${t.sizeBytes} between 1 and 8388608`),
    foreignKey({
      name: "stored_files_project_fk",
      columns: [t.agencyId, t.projectId],
      foreignColumns: [projects.agencyId, projects.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "stored_files_phase_fk",
      columns: [t.agencyId, t.phaseId],
      foreignColumns: [projectPhases.agencyId, projectPhases.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
