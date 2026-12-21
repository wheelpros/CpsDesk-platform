import { sql } from "drizzle-orm";
import { check, index, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { createdAt, tenantPolicy } from "../core/tenancy";

// Store only the variable, approved OAuth properties. The issuer supplies the fixed protocol defaults.
export const oauthClients = pgTable(
  "oauth_clients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    clientId: text("client_id").notNull(),
    applicationId: text("application_id").notNull(),
    method: text("method", { enum: ["dcr", "cimd"] }).notNull(),
    label: text("label").notNull(),
    metadata: jsonb("metadata").notNull(),
    digest: text("digest").notNull(),
    status: text("status", { enum: ["active", "suspended", "revoked"] })
      .notNull()
      .default("active"),
    createdAt: createdAt(),
    validatedAt: timestamp("validated_at", { withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [
    unique("oauth_clients_agency_id_id_key").on(t.agencyId, t.id),
    unique("oauth_clients_identity_key").on(t.agencyId, t.clientId),
    unique("oauth_clients_profile_key").on(t.agencyId, t.id, t.applicationId),
    index("oauth_clients_profile_status").on(t.agencyId, t.applicationId, t.status),
    index("oauth_clients_age").on(t.agencyId, sql`coalesce(${t.lastUsedAt}, ${t.createdAt})`),
    check(
      "oauth_clients_identity",
      sql`
      ${t.clientId} not in ('cpsdesk-chatgpt', 'cpsdesk-claude', 'gateway-claude', 'gateway-chatgpt') and (
        (${t.method} = 'dcr' and ${t.applicationId} in ('cpsdesk-chatgpt', 'cpsdesk-claude') and ${t.clientId} ~ '^[A-Za-z0-9_-]{1,128}$') or
        (${t.method} = 'cimd' and ${t.clientId} = case ${t.applicationId}
          when 'cpsdesk-chatgpt' then 'https://chatgpt.com/oauth/client.json'
          when 'cpsdesk-claude' then 'https://claude.ai/oauth/mcp-oauth-client-metadata'
          when 'gateway-claude' then 'https://mcp.cpsdesk.com/oauth/claude.json'
          when 'gateway-chatgpt' then 'https://mcp.cpsdesk.com/oauth/chatgpt.json'
          else '' end))`,
    ),
    check(
      "oauth_clients_metadata",
      sql`
      ${t.label} = 'OAuth client' and ${t.digest} ~ '^[0-9a-f]{64}$'
      and ${t.applicationId} in ('cpsdesk-chatgpt', 'cpsdesk-claude', 'gateway-claude', 'gateway-chatgpt')
      and jsonb_typeof(${t.metadata}->'refresh') = 'boolean'
      and ${t.metadata} = jsonb_build_object(
        'refresh', ${t.metadata}->'refresh',
        'redirectUri', case ${t.applicationId}
          when 'cpsdesk-chatgpt' then 'https://chatgpt.com/connector_platform_oauth_redirect'
          when 'cpsdesk-claude' then 'https://claude.ai/api/mcp/auth_callback'
          when 'gateway-claude' then 'https://mcp.cpsdesk.com/oauth/callback/claude'
          when 'gateway-chatgpt' then 'https://mcp.cpsdesk.com/oauth/callback/chatgpt' end)`,
    ),
    check(
      "oauth_clients_lifecycle",
      sql`
      ${t.status} in ('active', 'suspended', 'revoked')
      and (${t.status} = 'revoked') = (${t.revokedAt} is not null)
      and ${t.validatedAt} >= ${t.createdAt}
      and (${t.lastUsedAt} is null or ${t.lastUsedAt} >= ${t.createdAt})
      and (${t.revokedAt} is null or ${t.revokedAt} >= ${t.createdAt})`,
    ),
    tenantPolicy(() => t.agencyId),
  ],
);
