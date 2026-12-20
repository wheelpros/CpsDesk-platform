import { sql, type Column, type SQL } from "drizzle-orm";
import type { users } from "./schema";

type SignInMethod = "passwordHash" | "googleSubject";

/** Joined: the person has chosen a password or signed in with Google, so an invitation is no longer pending. */
export function hasJoined(user: Pick<typeof users.$inferSelect, SignInMethod>): boolean {
  return user.passwordHash !== null || user.googleSubject !== null;
}

/** The same rule in a query, for users or an alias of it. */
export function joinedSql(table: Record<SignInMethod, Column>): SQL<boolean> {
  return sql<boolean>`(${table.passwordHash} is not null or ${table.googleSubject} is not null)`;
}
