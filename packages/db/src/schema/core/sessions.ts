import {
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
    // The browser it was opened in (known_devices.token_hash); null before those were kept.
    deviceHash: text("device_hash"),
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
