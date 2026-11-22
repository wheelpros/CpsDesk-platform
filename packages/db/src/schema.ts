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
  boolean,
  check,
  customType,
  foreignKey,
  index,
  jsonb,
  pgPolicy,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
  type PgTableExtraConfigValue,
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

export const USER_ROLES = ["director", "admin", "super_admin", "account_manager"] as const;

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
    locale: text("locale", { enum: ["ar", "en"] }),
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
    phone: text("phone"),
    // Starts with the country code, as wa.me needs.
    whatsapp: text("whatsapp"),
    /*
     * Staff only: who this person works under, for the Settings hierarchy that
     * will narrow the team pickers. Not read yet. Its foreign key (ON DELETE
     * SET NULL of this column alone) is in the client_people_rls migration.
     */
    reportsTo: uuid("reports_to"),
    createdAt: createdAt(),
  },
  // Typed, because users and client_accounts refer to each other and TypeScript needs a place to stop.
  (t): PgTableExtraConfigValue[] => [
    index("users_agency_id_idx").on(t.agencyId),
    index("users_client_account_idx").on(t.agencyId, t.clientAccountId),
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
    check("users_phone_length", sql`char_length(${t.phone}) <= 40`),
    check("users_whatsapp_length", sql`char_length(${t.whatsapp}) <= 40`),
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
 * A signed-in browser. The cookie holds a random token; only its SHA-256
 * is stored, so a database leak can't be replayed as sessions.
 */
export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    tokenHash: text("token_hash").notNull(),
    createdAt: createdAt(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    userAgent: text("user_agent"),
    ipAddress: text("ip_address"),
  },
  (t) => [
    index("sessions_agency_id_idx").on(t.agencyId),
    index("sessions_user_idx").on(t.agencyId, t.userId),
    uniqueIndex("sessions_token_hash_key").on(t.tokenHash),
    unique("sessions_agency_id_id_key").on(t.agencyId, t.id),
    foreignKey({
      name: "sessions_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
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
    website: text("website"),
    description: text("description"),
    createdAt: createdAt(),
  },
  (t): PgTableExtraConfigValue[] => [
    index("client_accounts_agency_id_idx").on(t.agencyId),
    unique("client_accounts_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("client_accounts_owner_key").on(t.agencyId, t.ownerUserId),
    check("client_accounts_name_length", sql`char_length(${t.name}) between 1 and 150`),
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

/**
 * The staff who work on a client: its Account Managers, Super Admins and
 * Admins. Being on the team is what shows the client to someone without
 * clients.view_all.
 */
export const clientStaff = pgTable(
  "client_staff",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    clientAccountId: uuid("client_account_id").notNull(),
    userId: uuid("user_id").notNull(),
    // No foreign key: who added someone outlives the person who did it.
    addedBy: uuid("added_by"),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.clientAccountId, t.userId] }),
    index("client_staff_user_idx").on(t.agencyId, t.userId),
    foreignKey({
      name: "client_staff_client_fk",
      columns: [t.agencyId, t.clientAccountId],
      foreignColumns: [clientAccounts.agencyId, clientAccounts.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "client_staff_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

export const CLIENT_NOTE_MAX_LENGTH = 5000;

/** A staff member's private note about a client. Nobody else reads it, the client least of all. */
export const clientNotes = pgTable(
  "client_notes",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    clientAccountId: uuid("client_account_id").notNull(),
    authorUserId: uuid("author_user_id").notNull(),
    body: text("body").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.clientAccountId, t.authorUserId] }),
    check("client_notes_body_length", sql`char_length(${t.body}) <= 5000`),
    foreignKey({
      name: "client_notes_client_fk",
      columns: [t.agencyId, t.clientAccountId],
      foreignColumns: [clientAccounts.agencyId, clientAccounts.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "client_notes_author_fk",
      columns: [t.agencyId, t.authorUserId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/*
 * The Director's permission choices. Only changed keys are stored, so an
 * agency with no rows behaves exactly as the catalog defaults say.
 */
const permissionChoice = {
  permission: text("permission").notNull(),
  allowed: boolean("allowed").notNull(),
  updatedBy: uuid("updated_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

/** Per role, for everyone in it. */
export const rolePermissions = pgTable(
  "role_permissions",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    role: text("role", { enum: ["admin", "super_admin", "account_manager"] }).notNull(),
    ...permissionChoice,
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.role, t.permission] }),
    index("role_permissions_agency_id_idx").on(t.agencyId),
    check(
      "role_permissions_role_check",
      sql`${t.role} in ('admin', 'super_admin', 'account_manager')`,
    ),
    tenantPolicy(() => t.agencyId),
  ],
);

/** Per person, beating their role. */
export const userPermissionOverrides = pgTable(
  "user_permission_overrides",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    ...permissionChoice,
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.userId, t.permission] }),
    index("user_permission_overrides_agency_id_idx").on(t.agencyId),
    foreignKey({
      name: "user_permission_overrides_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/**
 * Who changed what, kept 12 months and shown to the agency's Director. The
 * API's role may only add rows (see the audit_events migration), so a
 * compromised session can't rewrite history.
 */
export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    // No foreign key: the history outlives the people in it.
    actorUserId: uuid("actor_user_id"),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    before: jsonb("before"),
    after: jsonb("after"),
    via: text("via", { enum: ["browser", "ai", "system"] }).notNull(),
    ipAddress: text("ip_address"),
    requestId: text("request_id"),
    createdAt: createdAt(),
  },
  (t) => [
    index("audit_events_agency_id_idx").on(t.agencyId),
    index("audit_events_agency_created_idx").on(t.agencyId, t.createdAt.desc(), t.id.desc()),
    check("audit_events_via_check", sql`${t.via} in ('browser', 'ai', 'system')`),
    tenantPolicy(() => t.agencyId),
  ],
);

/**
 * One "Sign in with Google" attempt, from leaving the agency's page to
 * coming back to it. Every secret is stored as a SHA-256 only. The browser
 * binding is a cookie on the agency's host, so a code handed back can only
 * finish in the browser that started.
 */
export const oauthLogins = pgTable(
  "oauth_logins",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    provider: text("provider", { enum: ["google"] }).notNull(),
    stateHash: text("state_hash").notNull(),
    browserHash: text("browser_hash").notNull(),
    codeVerifier: text("code_verifier").notNull(),
    nonce: text("nonce").notNull(),
    returnOrigin: text("return_origin").notNull(),
    redirectPath: text("redirect_path").notNull(),
    userId: uuid("user_id"),
    handoffHash: text("handoff_hash"),
    createdAt: createdAt(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
  },
  (t) => [
    index("oauth_logins_agency_id_idx").on(t.agencyId),
    uniqueIndex("oauth_logins_state_hash_key").on(t.stateHash),
    uniqueIndex("oauth_logins_handoff_hash_key").on(t.handoffHash),
    check("oauth_logins_provider_check", sql`${t.provider} in ('google')`),
    foreignKey({
      name: "oauth_logins_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

/**
 * The agency's logo, one per theme. Small enough to keep in the database
 * until file storage arrives; served by GET /api/agency/logo. SVG is not
 * accepted, because an SVG can carry script.
 */
export const agencyLogos = pgTable(
  "agency_logos",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    variant: text("variant", { enum: ["light", "dark"] }).notNull(),
    contentType: text("content_type", { enum: LOGO_TYPES }).notNull(),
    content: bytea("content").notNull(),
    // SHA-256 of the content, hex: the ETag, and the cache-busting part of the URL.
    sha256: text("sha256").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.variant] }),
    check("agency_logos_variant_check", sql`${t.variant} in ('light', 'dark')`),
    check(
      "agency_logos_content_type_check",
      sql`${t.contentType} in ('image/png', 'image/jpeg', 'image/webp')`,
    ),
    check("agency_logos_size_check", sql`octet_length(${t.content}) <= 524288`),
    tenantPolicy(() => t.agencyId),
  ],
);

export const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const PHOTO_MAX_BYTES = 1024 * 1024;

/**
 * A person's profile photo, re-encoded by the API so only pixels are kept,
 * and stored here until file storage arrives, as agency logos are.
 */
export const userPhotos = pgTable(
  "user_photos",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    contentType: text("content_type", { enum: PHOTO_TYPES }).notNull(),
    content: bytea("content").notNull(),
    // SHA-256 of the content, hex: the ETag, and the cache-busting part of the URL.
    sha256: text("sha256").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.userId] }),
    check(
      "user_photos_content_type_check",
      sql`${t.contentType} in ('image/png', 'image/jpeg', 'image/webp')`,
    ),
    check("user_photos_size_check", sql`octet_length(${t.content}) <= 1048576`),
    foreignKey({
      name: "user_photos_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

export const ACCOUNT_TOKEN_PURPOSES = ["password_reset", "invite"] as const;

/**
 * One-time links sent by email: a password reset, or an invitation to set a
 * first password. Only the SHA-256 of the token is stored, and a token works
 * once, until it expires.
 */
export const accountTokens = pgTable(
  "account_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    purpose: text("purpose", { enum: ACCOUNT_TOKEN_PURPOSES }).notNull(),
    tokenHash: text("token_hash").notNull(),
    // Who sent an invitation; null for a reset the person asked for themselves.
    createdBy: uuid("created_by"),
    createdAt: createdAt(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
  },
  (t) => [
    index("account_tokens_agency_id_idx").on(t.agencyId),
    index("account_tokens_user_idx").on(t.agencyId, t.userId, t.purpose),
    uniqueIndex("account_tokens_token_hash_key").on(t.tokenHash),
    unique("account_tokens_agency_id_id_key").on(t.agencyId, t.id),
    check("account_tokens_purpose_check", sql`${t.purpose} in ('password_reset', 'invite')`),
    foreignKey({
      name: "account_tokens_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/**
 * Someone asking for a client account from the sign-in page, as the original
 * portal's Register tab did. Nothing can sign in with it: staff approve it
 * (clients.approve) into a client account and a person, or decline it.
 */
export const signUpRequests = pgTable(
  "sign_up_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    companyName: text("company_name").notNull(),
    locale: text("locale", { enum: ["ar", "en"] }).notNull(),
    // argon2id, so approval can turn it into the person's password without asking again.
    passwordHash: text("password_hash").notNull(),
    status: text("status", { enum: ["pending", "approved", "declined"] })
      .notNull()
      .default("pending"),
    createdAt: createdAt(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decidedBy: uuid("decided_by"),
  },
  (t) => [
    index("sign_up_requests_agency_id_idx").on(t.agencyId),
    unique("sign_up_requests_agency_id_id_key").on(t.agencyId, t.id),
    // One open request per address.
    uniqueIndex("sign_up_requests_pending_email_key")
      .on(t.agencyId, sql`lower(${t.email})`)
      .where(sql`${t.status} = 'pending'`),
    check("sign_up_requests_status_check", sql`${t.status} in ('pending', 'approved', 'declined')`),
    check("sign_up_requests_locale_check", sql`${t.locale} in ('ar', 'en')`),
    tenantPolicy(() => t.agencyId),
  ],
);
