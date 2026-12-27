import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";
import { isKnownLocale, LOCALES } from "./locales";
import { users } from "./people";

/**
 * One "Sign in with Google" attempt, from leaving the agency's page to
 * coming back to it. Every secret is stored as a SHA-256 only. The browser
 * binding is a cookie on the agency's host, so a code handed back can only
 * finish in the browser that started. A newcomer's row then waits, under a new
 * browser secret, for the rest of their sign-up request.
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
    // Set when it began on an invitation page: only this person may finish it.
    invitedUserId: uuid("invited_user_id"),
    // Who Google said it was: someone with an account here, or a newcomer who may ask for one.
    userId: uuid("user_id"),
    newcomerEmail: text("newcomer_email"),
    newcomerName: text("newcomer_name"),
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
    foreignKey({
      name: "oauth_logins_invited_user_fk",
      columns: [t.agencyId, t.invitedUserId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    check("oauth_logins_one_person_check", sql`${t.userId} is null or ${t.newcomerEmail} is null`),
    tenantPolicy(() => t.agencyId),
  ],
);

export const ACCOUNT_TOKEN_PURPOSES = [
  "password_reset",
  "invite",
  "email_change",
  "demo_entry",
] as const;

/**
 * One-time links sent by email: a password reset, an invitation to set a first
 * password, or proof that a corrected address reaches its person. A demo_entry
 * isn't emailed: it carries a visitor from their link to their own demo. Only
 * the SHA-256 of the token is stored, and a token works once, until it expires.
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
    // The address an email change waits to have confirmed.
    newEmail: text("new_email"),
    // Who sent an invitation; null for a reset the person asked for themselves.
    createdBy: uuid("created_by"),
    createdAt: createdAt(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    // Set while its email hasn't gone out; cleared when a later try gets through.
    undeliveredAt: timestamp("undelivered_at", { withTimezone: true }),
  },
  (t) => [
    index("account_tokens_agency_id_idx").on(t.agencyId),
    index("account_tokens_user_idx").on(t.agencyId, t.userId, t.purpose),
    uniqueIndex("account_tokens_token_hash_key").on(t.tokenHash),
    unique("account_tokens_agency_id_id_key").on(t.agencyId, t.id),
    check(
      "account_tokens_purpose_check",
      sql`${t.purpose} in ('password_reset', 'invite', 'email_change', 'demo_entry')`,
    ),
    check(
      "account_tokens_new_email_check",
      sql`(${t.purpose} = 'email_change') = (${t.newEmail} is not null)`,
    ),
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
 * (clients.approve) into a client account whose owner is emailed an invitation,
 * or decline it. The address is unproven until that link is used.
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
    locale: text("locale", { enum: LOCALES }).notNull(),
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
    check("sign_up_requests_locale_check", isKnownLocale(t.locale)),
    tenantPolicy(() => t.agencyId),
  ],
);
