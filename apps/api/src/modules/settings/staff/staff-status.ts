import type { StaffStatus } from "@cpsdesk/contracts";
import { accountTokens, and, eq, joinedSql, not, sql, users, type SQL } from "@cpsdesk/db";

/*
 * Subqueries name the outer table in full: drizzle leaves a single-table
 * query's columns unqualified, and "id" would bind to the subquery's table.
 */

/** An unused invitation link that still works. */
const invitationIsLive = sql`exists (select 1 from account_tokens t
  where t.user_id = "users"."id" and t.purpose = 'invite'
    and t.used_at is null and t.expires_at > now())`;

/**
 * Invited: active, but no password chosen and never signed in. Expired once
 * no link they were sent works any more.
 */
export const staffStatusSql = sql<StaffStatus>`case
  when ${users.status} = 'deactivated' then 'deactivated'
  when ${joinedSql(users)} then 'active'
  when ${invitationIsLive} then 'invited'
  else 'expired' end`;

export function staffStatusIs(status: StaffStatus): SQL | undefined {
  if (status === "deactivated") return eq(users.status, "deactivated");
  const isActive = eq(users.status, "active");
  const joined = joinedSql(users);
  if (status === "active") return and(isActive, joined);
  return and(
    isActive,
    not(joined),
    status === "invited" ? invitationIsLive : not(invitationIsLive),
  );
}

/** When the newest invitation stops working, for someone who hasn't joined. */
export const newestInvitationExpiry = sql<Date | null>`case when not ${joinedSql(users)} then
  (select max(t.expires_at) from account_tokens t
    where t.user_id = "users"."id" and t.purpose = 'invite' and t.used_at is null) end`.mapWith(
  accountTokens.expiresAt,
);

/** The corrected address that waits to be confirmed. */
export const pendingEmail = sql<string | null>`(select t.new_email from account_tokens t
  where t.user_id = "users"."id" and t.purpose = 'email_change'
    and t.used_at is null and t.expires_at > now() limit 1)`;
