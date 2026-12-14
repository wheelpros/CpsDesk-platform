import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { sessions } from "../core/sessions";
import { createdAt, tenantPolicy } from "../core/tenancy";
import { oauthClients } from "./clients";

// The originating session identifies the owner. The public UUID is independent of the provider id.
export const oauthGrants = pgTable(
  "oauth_grants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    sessionId: uuid("session_id").notNull(),
    providerHash: text("provider_hash").notNull(),
    applicationId: text("application_id").notNull(),
    registrationId: uuid("registration_id"),
    consent: jsonb("consent").notNull(),
    createdAt: createdAt(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [
    unique("oauth_grants_agency_id_id_key").on(t.agencyId, t.id),
    unique("oauth_grants_provider_key").on(t.agencyId, t.providerHash),
    index("oauth_grants_session_idx").on(t.agencyId, t.sessionId),
    foreignKey({
      name: "oauth_grants_session_fk",
      columns: [t.agencyId, t.sessionId],
      foreignColumns: [sessions.agencyId, sessions.id],
    }).onDelete("cascade"),
    index("oauth_grants_registration_idx").on(t.agencyId, t.registrationId),
    foreignKey({
      name: "oauth_grants_registration_fk",
      columns: [t.agencyId, t.registrationId, t.applicationId],
      foreignColumns: [oauthClients.agencyId, oauthClients.id, oauthClients.applicationId],
    }).onDelete("restrict"),
    check(
      "oauth_grants_static_only",
      sql`${t.registrationId} is not null or ${t.applicationId} in ('cpsdesk-chatgpt', 'cpsdesk-claude')`,
    ),
    check("oauth_grants_digest", sql`${t.providerHash} ~ '^[0-9a-f]{64}$'`),
    check("oauth_grants_expiry", sql`${t.expiresAt} > ${t.createdAt}`),
    tenantPolicy(() => t.agencyId),
  ],
);
