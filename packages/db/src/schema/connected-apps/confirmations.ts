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
import { users } from "../core/people";
import { createdAt, tenantPolicy } from "../core/tenancy";
import { oauthGrants } from "./grants";

// A claim destroys the payload. Only the digests and a small receipt survive a retry.
export const mcpConfirmations = pgTable(
  "mcp_confirmations",
  {
    id: uuid("id").primaryKey(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id"),
    grantHash: text("grant_hash"),
    visitorHash: text("visitor_hash"),
    operation: text("operation").notNull(),
    codeHash: text("code_hash").notNull(),
    summaryHash: text("summary_hash").notNull(),
    details: jsonb("details"),
    createdAt: createdAt(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    claimedAt: timestamp("claimed_at", { withTimezone: true }),
    result: jsonb("result"),
  },
  (t) => [
    unique("mcp_confirmations_agency_id_id_key").on(t.agencyId, t.id),
    unique("mcp_confirmations_code").on(t.agencyId, t.codeHash),
    index("mcp_confirmations_expiry").on(t.agencyId, t.expiresAt),
    index("mcp_confirmations_grant").on(t.agencyId, t.grantHash),
    index("mcp_confirmations_user").on(t.agencyId, t.userId),
    foreignKey({
      name: "mcp_confirmations_person_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "mcp_confirmations_grant_fk",
      columns: [t.agencyId, t.grantHash],
      foreignColumns: [oauthGrants.agencyId, oauthGrants.providerHash],
    }).onDelete("cascade"),
    check(
      "mcp_confirmations_identity",
      sql`(${t.visitorHash} is null and ${t.userId} is not null and ${t.grantHash} is not null and ${t.operation} <> 'submit_inquiry_response') or (${t.visitorHash} is not null and ${t.userId} is null and ${t.grantHash} is null and ${t.operation} = 'submit_inquiry_response')`,
    ),
    check(
      "mcp_confirmations_state",
      sql`(${t.claimedAt} is null and ${t.details} is not null and ${t.result} is null) or (${t.claimedAt} is not null and ${t.details} is null)`,
    ),
    check(
      "mcp_confirmations_expiry_check",
      sql`${t.expiresAt} > ${t.createdAt} and ${t.expiresAt} <= ${t.createdAt} + interval '15 minutes'`,
    ),
    tenantPolicy(() => t.agencyId),
  ],
);
