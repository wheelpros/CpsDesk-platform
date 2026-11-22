/*
 * The schema. Policies apply to every role (with FORCE, the owner too), so
 * seeds and migrations obey them as well. Rules every agency-owned table follows (checked by
 * test/rls-catalog.test.ts, so a new table can't skip them):
 *   - agency_id uuid NOT NULL, a foreign key to agencies, and an index
 *   - row-level security on and forced, with the tenantIsolation policy
 *   - UNIQUE (agency_id, id), so child tables can reference (agency_id, id)
 *     and a row can never point at another agency's row
 */
import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgPolicy,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

/** The agency set on the current transaction by withTenant(), or NULL. */
export const currentAgency = sql`nullif(current_setting('app.agency_id', true), '')::uuid`;

const tenantPolicy = (agencyId: () => AnyPgColumn) =>
  pgPolicy("tenant_isolation", {
    as: "permissive",
    for: "all",
    using: sql`${agencyId()} = ${currentAgency}`,
    withCheck: sql`${agencyId()} = ${currentAgency}`,
  });

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const agencies = pgTable(
  "agencies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subdomain: text("subdomain").notNull(),
    name: text("name").notNull(),
    nameAr: text("name_ar"),
    defaultLocale: text("default_locale", { enum: ["ar", "en"] })
      .notNull()
      .default("ar"),
    status: text("status", { enum: ["active", "suspended"] })
      .notNull()
      .default("active"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("agencies_subdomain_key").on(t.subdomain),
    check(
      "agencies_subdomain_format",
      sql`${t.subdomain} ~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$'`,
    ),
    check("agencies_default_locale_check", sql`${t.defaultLocale} in ('ar', 'en')`),
    check("agencies_status_check", sql`${t.status} in ('active', 'suspended')`),
    // An agency sees only its own row. Host lookup goes through agency_by_subdomain().
    pgPolicy("tenant_isolation", {
      as: "permissive",
      for: "select",
      using: sql`${t.id} = ${currentAgency}`,
    }),
  ],
);

/** Staff and client people of one agency. */
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    kind: text("kind", { enum: ["staff", "client"] }).notNull(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    locale: text("locale", { enum: ["ar", "en"] }),
    status: text("status", { enum: ["active", "deactivated"] })
      .notNull()
      .default("active"),
    createdAt: createdAt(),
  },
  (t) => [
    index("users_agency_id_idx").on(t.agencyId),
    unique("users_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("users_agency_email_key").on(t.agencyId, sql`lower(${t.email})`),
    check("users_kind_check", sql`${t.kind} in ('staff', 'client')`),
    check("users_status_check", sql`${t.status} in ('active', 'deactivated')`),
    tenantPolicy(() => t.agencyId),
  ],
);

/** A client company. Everything a client owns refers to this by id, never by name. */
export const clientAccounts = pgTable(
  "client_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("client_accounts_agency_id_idx").on(t.agencyId),
    unique("client_accounts_agency_id_id_key").on(t.agencyId, t.id),
    tenantPolicy(() => t.agencyId),
  ],
);
