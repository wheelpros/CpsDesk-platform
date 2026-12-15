import { sql } from "drizzle-orm";
import { check, index, pgSchema, text, uuid } from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { createdAt } from "../core/tenancy";

/** What the platform keeps about agencies. The API's role has no access to it. */
export const platform = pgSchema("platform");

/**
 * Every name an agency has ever had, its present one included. A trigger on
 * agencies writes it, so a name given up in a rename never goes to another
 * agency, where it would receive the first one's old links.
 */
export const agencyNames = platform.table(
  "agency_names",
  {
    subdomain: text("subdomain").primaryKey(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("agency_names_agency_id_idx").on(t.agencyId),
    check("agency_names_lowercase", sql`${t.subdomain} = lower(${t.subdomain})`),
  ],
);
