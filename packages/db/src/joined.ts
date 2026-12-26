import { sql, type Column, type SQL } from "drizzle-orm";
import type { users } from "./schema";

type JoinedColumn = "passwordHash" | "googleSubject" | "lastSignInAt";

/**
 * Joined: the person has chosen a password or signed in, so an invitation is
 * no longer pending. The last sign-in counts too, because correcting an email
 * forgets the Google account that belonged to the old one.
 */
export function hasJoined(user: Pick<typeof users.$inferSelect, JoinedColumn>): boolean {
  return user.passwordHash !== null || user.googleSubject !== null || user.lastSignInAt !== null;
}

/** The same rule in a query, for users or an alias of it. */
export function joinedSql(table: Record<JoinedColumn, Column>): SQL<boolean> {
  return sql<boolean>`(${table.passwordHash} is not null
    or ${table.googleSubject} is not null or ${table.lastSignInAt} is not null)`;
}
