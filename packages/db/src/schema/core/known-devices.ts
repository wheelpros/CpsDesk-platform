import { foreignKey, index, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";
import { users } from "./people";

/**
 * A browser a person has signed in on. Its cookie holds a random token, of
 * which only the SHA-256 is stored. It signs nobody in: it tells the person's
 * own browser from a stranger's. People sharing a browser have a row each.
 */
export const knownDevices = pgTable(
  "known_devices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    tokenHash: text("token_hash").notNull(),
    createdAt: createdAt(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    // Set when the password changes: the browser is a stranger again until its next sign-in.
    forgottenAt: timestamp("forgotten_at", { withTimezone: true }),
    // Two-step sign-in asks for no code on this browser until then.
    trustedUntil: timestamp("trusted_until", { withTimezone: true }),
  },
  (t) => [
    index("known_devices_agency_id_idx").on(t.agencyId),
    unique("known_devices_agency_id_id_key").on(t.agencyId, t.id),
    unique("known_devices_user_token_key").on(t.agencyId, t.userId, t.tokenHash),
    foreignKey({
      name: "known_devices_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
