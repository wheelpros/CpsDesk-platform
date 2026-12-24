import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";
import { LOCALES } from "./locales";
import { departments } from "./departments";

export const USER_ROLES = ["director", "admin", "super_admin", "account_manager"] as const;

/**
 * Staff and client people of one agency. A client person always belongs to
 * one client account (their company); staff never do.
 */
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    kind: text("kind", { enum: ["staff", "client"] }).notNull(),
    // Staff only. Matches ROLES in @cpsdesk/permissions (checked by a test).
    role: text("role", { enum: USER_ROLES }),
    email: text("email").notNull(),
    name: text("name").notNull(),
    locale: text("locale", { enum: LOCALES }),
    status: text("status", { enum: ["active", "deactivated"] })
      .notNull()
      .default("active"),
    // argon2id. Null until the person accepts their invite and sets one.
    passwordHash: text("password_hash"),
    passwordChangedAt: timestamp("password_changed_at", { withTimezone: true }),
    lastSignInAt: timestamp("last_sign_in_at", { withTimezone: true }),
    // Google's stable account id ("sub"), recorded on the first Google sign-in.
    googleSubject: text("google_subject"),
    clientAccountId: uuid("client_account_id"),
    /*
     * Staff only: who this person works under, set in Settings. Its foreign
     * key (ON DELETE SET NULL of this column alone) is in the
     * client_people_rls migration.
     */
    reportsTo: uuid("reports_to"),
    // Client people only: what they do at their company, in their own words. Grants nothing.
    jobTitle: text("job_title"),
    // Staff only: the department their reports and changes are grouped under.
    departmentId: uuid("department_id"),
    // Moves on with every change to their details, so an outdated staff form can't undo one.
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
  },
  // Typed, because users and client_accounts refer to each other and TypeScript needs a place to stop.
  (t): PgTableExtraConfigValue[] => [
    index("users_agency_id_idx").on(t.agencyId),
    unique("users_agency_client_id_key").on(t.agencyId, t.clientAccountId, t.id),
    unique("users_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("users_agency_email_key").on(t.agencyId, sql`lower(${t.email})`),
    uniqueIndex("users_agency_google_subject_key").on(t.agencyId, t.googleSubject),
    check("users_kind_check", sql`${t.kind} in ('staff', 'client')`),
    check(
      "users_role_check",
      sql`(${t.kind} = 'client' and ${t.role} is null) or (${t.kind} = 'staff' and ${t.role} is not null and ${t.role} in ('director', 'admin', 'super_admin', 'account_manager'))`,
    ),
    check("users_status_check", sql`${t.status} in ('active', 'deactivated')`),
    check(
      "users_client_account_check",
      sql`(${t.kind} = 'client') = (${t.clientAccountId} is not null)`,
    ),
    check("users_reports_to_check", sql`${t.reportsTo} is null or ${t.kind} = 'staff'`),
    check("users_department_check", sql`${t.departmentId} is null or ${t.kind} = 'staff'`),
    check("users_job_title_check", sql`${t.jobTitle} is null or ${t.kind} = 'client'`),
    check("users_job_title_length", sql`char_length(${t.jobTitle}) between 1 and 100`),
    check("users_reports_to_self_check", sql`${t.reportsTo} is distinct from ${t.id}`),
    foreignKey({
      name: "users_department_fk",
      columns: [t.agencyId, t.departmentId],
      foreignColumns: [departments.agencyId, departments.id],
    }),
    foreignKey({
      name: "users_client_account_fk",
      columns: [t.agencyId, t.clientAccountId],
      foreignColumns: [clientAccounts.agencyId, clientAccounts.id],
    }).onDelete("cascade"),
    // One Director per agency.
    uniqueIndex("users_one_director_key")
      .on(t.agencyId)
      .where(sql`${t.role} = 'director'`),
    tenantPolicy(() => t.agencyId),
  ],
);

/**
 * A client company. Everything a client owns refers to this by id, never by
 * name. Its people are the users rows that point here; one of them is the
 * owner, who manages the company details and the team.
 */
export const clientAccounts = pgTable(
  "client_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    // Null only inside the transaction that creates the account and then its owner.
    ownerUserId: uuid("owner_user_id"),
    legalName: text("legal_name"),
    phone: text("phone"),
    whatsapp: text("whatsapp"),
    website: text("website"),
    description: text("description"),
    createdAt: createdAt(),
  },
  (t): PgTableExtraConfigValue[] => [
    index("client_accounts_agency_id_idx").on(t.agencyId),
    unique("client_accounts_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("client_accounts_owner_key").on(t.agencyId, t.ownerUserId),
    check("client_accounts_name_length", sql`char_length(${t.name}) between 1 and 150`),
    check("client_accounts_legal_name_length", sql`char_length(${t.legalName}) between 1 and 150`),
    check("client_accounts_phone_length", sql`char_length(${t.phone}) <= 40`),
    check("client_accounts_whatsapp_length", sql`char_length(${t.whatsapp}) <= 40`),
    check("client_accounts_website_length", sql`char_length(${t.website}) <= 300`),
    check("client_accounts_description_length", sql`char_length(${t.description}) <= 2000`),
    foreignKey({
      name: "client_accounts_owner_fk",
      columns: [t.agencyId, t.ownerUserId],
      foreignColumns: [users.agencyId, users.id],
    }),
    tenantPolicy(() => t.agencyId),
  ],
);
