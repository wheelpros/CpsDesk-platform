import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  unique,
  uuid,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { tenantPolicy, updatedAt } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { users } from "../core/people";
import type { WeeklyHours } from "./meetings";

/** When one staff member can be booked. One row each, made the first time they save it. */
export const staffAvailability = pgTable(
  "staff_availability",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    timeZone: text("time_zone").notNull(),
    slotMinutes: integer("slot_minutes").notNull().default(30),
    bufferMinutes: integer("buffer_minutes").notNull().default(0),
    noticeHours: integer("notice_hours").notNull().default(24),
    horizonDays: integer("horizon_days").notNull().default(30),
    weekly: jsonb("weekly").$type<WeeklyHours>().notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.userId] }),
    check("staff_availability_slot_check", sql`${t.slotMinutes} in (15, 30, 45, 60)`),
    check("staff_availability_buffer_check", sql`${t.bufferMinutes} between 0 and 60`),
    check("staff_availability_notice_check", sql`${t.noticeHours} between 0 and 168`),
    check("staff_availability_horizon_check", sql`${t.horizonDays} between 1 and 90`),
    check("staff_availability_time_zone_length", sql`char_length(${t.timeZone}) between 1 and 64`),
    foreignKey({
      name: "staff_availability_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** Days a staff member can't be booked, both ends included. */
export const staffTimeOff = pgTable(
  "staff_time_off",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    dateFrom: date("date_from", { mode: "string" }).notNull(),
    dateTo: date("date_to", { mode: "string" }).notNull(),
    label: text("label"),
  },
  (t): PgTableExtraConfigValue[] => [
    index("staff_time_off_agency_id_idx").on(t.agencyId),
    index("staff_time_off_user_idx").on(t.agencyId, t.userId, t.dateFrom),
    unique("staff_time_off_agency_id_id_key").on(t.agencyId, t.id),
    check("staff_time_off_dates_check", sql`${t.dateTo} >= ${t.dateFrom}`),
    check("staff_time_off_label_length", sql`char_length(${t.label}) <= 120`),
    foreignKey({
      name: "staff_time_off_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
