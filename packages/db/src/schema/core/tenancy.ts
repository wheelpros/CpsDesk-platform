/* What every agency-owned table shares: the current agency, its policy, and common columns. */

import { sql, type SQL } from "drizzle-orm";
import { customType, pgPolicy, timestamp, type AnyPgColumn } from "drizzle-orm/pg-core";

/** The agency set on the current transaction by withTenant(), or NULL. */
export const currentAgency = sql`nullif(current_setting('app.agency_id', true), '')::uuid`;

/** The calendar day it is now where the current agency is. */
export const agencyToday = sql`(now() at time zone
  (select a.time_zone from agencies a where a.id = ${currentAgency}))::date`;

/** The moment a day and time come where the current agency is; with no time, as the day starts. */
export const agencyMoment = (day: SQL, time: SQL) => sql`((${day} + coalesce(${time}, time '00:00'))
  at time zone (select a.time_zone from agencies a where a.id = ${currentAgency}))`;

export const tenantPolicy = (agencyId: () => AnyPgColumn) =>
  pgPolicy("tenant_isolation", {
    as: "permissive",
    for: "all",
    using: sql`${agencyId()} = ${currentAgency}`,
    withCheck: sql`${agencyId()} = ${currentAgency}`,
  });

export const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
