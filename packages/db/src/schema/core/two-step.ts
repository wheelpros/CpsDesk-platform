import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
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
import { users } from "./people";

const agencyId = () =>
  uuid("agency_id")
    .notNull()
    .references(() => agencies.id, { onDelete: "restrict" });

/** How a person gives their second step. No row: they set it up at their next sign-in. */
export const twoStepSettings = pgTable(
  "two_step_settings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: agencyId(),
    userId: uuid("user_id").notNull(),
    method: text("method", { enum: ["app", "email"] }).notNull(),
    // The authenticator app's secret, encrypted with the server's own key. Null for email.
    sealedSecret: text("sealed_secret"),
    // The 30-second step of the last code accepted, so no code works twice.
    lastUsedStep: bigint("last_used_step", { mode: "number" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("two_step_settings_agency_id_idx").on(t.agencyId),
    unique("two_step_settings_agency_id_id_key").on(t.agencyId, t.id),
    unique("two_step_settings_user_key").on(t.agencyId, t.userId),
    check("two_step_settings_method_check", sql`${t.method} in ('app', 'email')`),
    check(
      "two_step_settings_secret_check",
      sql`(${t.method} = 'app') = (${t.sealedSecret} is not null)`,
    ),
    foreignKey({
      name: "two_step_settings_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** One-time codes for a lost phone. A used one is deleted; only a keyed hash is stored. */
export const recoveryCodes = pgTable(
  "recovery_codes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: agencyId(),
    userId: uuid("user_id").notNull(),
    codeHash: text("code_hash").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("recovery_codes_agency_id_idx").on(t.agencyId),
    unique("recovery_codes_agency_id_id_key").on(t.agencyId, t.id),
    unique("recovery_codes_user_code_key").on(t.agencyId, t.userId, t.codeHash),
    foreignKey({
      name: "recovery_codes_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** The last six-digit code emailed to a person, until it is used or runs out. */
export const emailCodes = pgTable(
  "email_codes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: agencyId(),
    userId: uuid("user_id").notNull(),
    codeHash: text("code_hash").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("email_codes_agency_id_idx").on(t.agencyId),
    unique("email_codes_agency_id_id_key").on(t.agencyId, t.id),
    unique("email_codes_user_key").on(t.agencyId, t.userId),
    foreignKey({
      name: "email_codes_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/**
 * A sign-in that got the password right and waits for its code. It opens
 * nothing by itself: the session starts only once the code is right.
 */
export const pendingSignIns = pgTable(
  "pending_sign_ins",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: agencyId(),
    userId: uuid("user_id").notNull(),
    tokenHash: text("token_hash").notNull(),
    // The app secret being set up, encrypted, until its first code proves the app has it.
    sealedSecret: text("sealed_secret"),
    // Someone signed in, who gave a code, setting up another phone or method.
    isReplacing: boolean("is_replacing").notNull().default(false),
    createdAt: createdAt(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("pending_sign_ins_agency_id_idx").on(t.agencyId),
    unique("pending_sign_ins_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("pending_sign_ins_token_hash_key").on(t.tokenHash),
    foreignKey({
      name: "pending_sign_ins_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
