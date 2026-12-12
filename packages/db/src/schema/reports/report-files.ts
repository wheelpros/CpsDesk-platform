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
import { activityReports } from "./reports";

/** Files the author put on a report, kept in S3 and served only through the API. */
export const reportFiles = pgTable(
  "report_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    reportId: uuid("report_id").notNull(),
    name: text("name").notNull(),
    contentType: text("content_type").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    sha256: text("sha256").notNull(),
    storageKey: text("storage_key").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("report_files_agency_id_idx").on(t.agencyId),
    index("report_files_report_idx").on(t.agencyId, t.reportId, t.createdAt),
    unique("report_files_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("report_files_storage_key").on(t.storageKey),
    check("report_files_name_length", sql`char_length(${t.name}) between 1 and 255`),
    check("report_files_size_check", sql`${t.sizeBytes} between 1 and 8388608`),
    foreignKey({
      name: "report_files_report_fk",
      columns: [t.agencyId, t.reportId],
      foreignColumns: [activityReports.agencyId, activityReports.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
