import { sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

/** Matches LOCALES in @cpsdesk/contracts (checked by a test in the API). */
export const LOCALES = ["en", "ar", "fr", "de", "es", "it"] as const;
export type DbLocale = (typeof LOCALES)[number];

/** The check every locale column carries, so the database refuses a language the app can't read. */
export const isKnownLocale = (column: AnyPgColumn): SQL =>
  sql`${column} in (${sql.join(
    LOCALES.map((locale) => sql.raw(`'${locale}'`)),
    sql.raw(", "),
  )})`;
