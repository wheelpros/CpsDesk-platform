import { sql } from "drizzle-orm";
import { check, foreignKey, index, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { users } from "../core/people";

/** A browser that asked for push notifications, as the Push API describes it. */
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("push_subscriptions_agency_id_idx").on(t.agencyId),
    index("push_subscriptions_user_idx").on(t.agencyId, t.userId),
    unique("push_subscriptions_agency_id_id_key").on(t.agencyId, t.id),
    unique("push_subscriptions_endpoint_key").on(t.agencyId, t.endpoint),
    check("push_subscriptions_endpoint_length", sql`char_length(${t.endpoint}) between 1 and 1000`),
    check(
      "push_subscriptions_keys_length",
      sql`char_length(${t.p256dh}) between 1 and 200 and char_length(${t.auth}) between 1 and 100`,
    ),
    foreignKey({
      name: "push_subscriptions_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
