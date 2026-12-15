import { sql } from "drizzle-orm";
import { check, pgPolicy, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { isKnownLocale, LOCALES } from "./locales";
import { createdAt, currentAgency } from "./tenancy";

/** Only an active agency's address answers. An archived one is kept, and can only come back as suspended. */
export const AGENCY_STATUSES = ["active", "suspended", "archived"] as const;
export type AgencyStatus = (typeof AGENCY_STATUSES)[number];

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
    status: text("status", { enum: AGENCY_STATUSES }).notNull().default("active"),
    // #rrggbb, or null for the default theme. The app derives every other shade from it.
    brandColor: text("brand_color"),
    // Shown in the footer, on reports and on the sign-in page; the Director's to set.
    legalName: text("legal_name"),
    websiteUrl: text("website_url"),
    supportEmail: text("support_email"),
    // Starts with the country code, as wa.me needs.
    supportWhatsapp: text("support_whatsapp"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("agencies_subdomain_key").on(t.subdomain),
    check("agencies_brand_color_format", sql`${t.brandColor} ~ '^#[0-9a-f]{6}$'`),
    check("agencies_name_length", sql`char_length(${t.name}) between 1 and 80`),
    check("agencies_name_ar_length", sql`char_length(${t.nameAr}) between 1 and 80`),
    check("agencies_legal_name_length", sql`char_length(${t.legalName}) <= 150`),
    check("agencies_website_url_length", sql`char_length(${t.websiteUrl}) <= 300`),
    check("agencies_support_email_length", sql`char_length(${t.supportEmail}) <= 254`),
    check("agencies_support_whatsapp_length", sql`char_length(${t.supportWhatsapp}) <= 40`),
    check(
      "agencies_subdomain_format",
      sql`${t.subdomain} ~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$'`,
    ),
    check("agencies_default_locale_check", isKnownLocale(t.defaultLocale)),
    check("agencies_time_zone_length", sql`char_length(${t.timeZone}) between 1 and 64`),
    check("agencies_status_check", sql`${t.status} in ('active', 'suspended', 'archived')`),
    // An agency sees only its own row. Host lookup goes through agency_by_subdomain().
    pgPolicy("tenant_isolation", {
      as: "permissive",
      for: "select",
      using: sql`${t.id} = ${currentAgency}`,
    }),
    // The API may only change the columns granted to it: the Director's settings.
    pgPolicy("tenant_settings", {
      as: "permissive",
      for: "update",
      using: sql`${t.id} = ${currentAgency}`,
      withCheck: sql`${t.id} = ${currentAgency}`,
    }),
  ],
);
