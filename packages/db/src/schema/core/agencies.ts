import { sql } from "drizzle-orm";
import { check, pgPolicy, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { isKnownLocale, LOCALES } from "./locales";
import { createdAt, currentAgency } from "./tenancy";

export const agencies = pgTable(
  "agencies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subdomain: text("subdomain").notNull(),
    name: text("name").notNull(),
    nameAr: text("name_ar"),
    defaultLocale: text("default_locale", { enum: LOCALES }).notNull().default("ar"),
    // An IANA name. Decides which day it is for the agency's projects and due dates.
    timeZone: text("time_zone").notNull().default("Asia/Riyadh"),
    // Null while the zone is still the starting guess.
    timeZoneSetAt: timestamp("time_zone_set_at", { withTimezone: true }),
    status: text("status", { enum: ["active", "suspended"] })
      .notNull()
      .default("active"),
    // #rrggbb, or null for the default theme. The app derives every other shade from it.
    brandColor: text("brand_color"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("agencies_subdomain_key").on(t.subdomain),
    check("agencies_brand_color_format", sql`${t.brandColor} ~ '^#[0-9a-f]{6}$'`),
    check(
      "agencies_subdomain_format",
      sql`${t.subdomain} ~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$'`,
    ),
    check("agencies_default_locale_check", isKnownLocale(t.defaultLocale)),
    check("agencies_time_zone_length", sql`char_length(${t.timeZone}) between 1 and 64`),
    check("agencies_status_check", sql`${t.status} in ('active', 'suspended')`),
    // An agency sees only its own row. Host lookup goes through agency_by_subdomain().
    pgPolicy("tenant_isolation", {
      as: "permissive",
      for: "select",
      using: sql`${t.id} = ${currentAgency}`,
    }),
    // The API may only change the columns granted to it: the time zone.
    pgPolicy("tenant_settings", {
      as: "permissive",
      for: "update",
      using: sql`${t.id} = ${currentAgency}`,
      withCheck: sql`${t.id} = ${currentAgency}`,
    }),
  ],
);
