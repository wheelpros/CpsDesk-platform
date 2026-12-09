import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { users } from "../core/people";

export const INQUIRY_STATUSES = ["open", "closed"] as const;
/** Whether the public form asks for an email or a phone number. The name is always asked. */
export const CONTACT_RULES = ["required", "optional", "off"] as const;

/**
 * A consultation form shared as one public link on the agency's address.
 * When the account manager's account goes, a trigger in the inquiries_rls
 * migration hands it to the Director.
 */
export const inquiries = pgTable(
  "inquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    ownerUserId: uuid("owner_user_id").notNull(),
    title: text("title").notNull(),
    intro: text("intro"),
    thankYou: text("thank_you"),
    // Set once from the title and changed only on purpose, so a shared link keeps working.
    slug: text("slug").notNull(),
    reference: text("reference"),
    status: text("status", { enum: INQUIRY_STATUSES }).notNull().default("open"),
    // The last day it takes answers, in the agency's time zone.
    closesOn: date("closes_on"),
    emailRule: text("email_rule", { enum: CONTACT_RULES }).notNull().default("required"),
    phoneRule: text("phone_rule", { enum: CONTACT_RULES }).notNull().default("optional"),
    // Goes up with every edit, so two people editing can't overwrite each other unseen.
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("inquiries_agency_id_idx").on(t.agencyId),
    index("inquiries_owner_idx").on(t.agencyId, t.ownerUserId),
    unique("inquiries_agency_id_id_key").on(t.agencyId, t.id),
    unique("inquiries_slug_key").on(t.agencyId, t.slug),
    check("inquiries_title_length", sql`char_length(${t.title}) between 1 and 200`),
    check("inquiries_intro_length", sql`char_length(${t.intro}) <= 2000`),
    check("inquiries_thank_you_length", sql`char_length(${t.thankYou}) <= 1000`),
    check("inquiries_reference_length", sql`char_length(${t.reference}) <= 60`),
    check(
      "inquiries_slug_check",
      sql`char_length(${t.slug}) <= 60 and ${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`,
    ),
    check("inquiries_status_check", sql`${t.status} in ('open', 'closed')`),
    check(
      "inquiries_contact_check",
      sql`${t.emailRule} in ('required', 'optional', 'off')
        and ${t.phoneRule} in ('required', 'optional', 'off')
        and not (${t.emailRule} = 'off' and ${t.phoneRule} = 'off')`,
    ),
    foreignKey({
      name: "inquiries_owner_fk",
      columns: [t.agencyId, t.ownerUserId],
      foreignColumns: [users.agencyId, users.id],
    }),
    tenantPolicy(() => t.agencyId),
  ],
);
