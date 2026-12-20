import type { StaffStatus } from "@cpsdesk/contracts";
import { and, eq, joinedSql, not, sql, users, type SQL } from "@cpsdesk/db";

/** Invited: active, but no password chosen and no Google sign-in yet. */
export const staffStatusSql = sql<StaffStatus>`case
  when ${users.status} = 'deactivated' then 'deactivated'
  when not ${joinedSql(users)} then 'invited'
  else 'active' end`;

export function staffStatusIs(status: StaffStatus): SQL | undefined {
  if (status === "deactivated") return eq(users.status, "deactivated");
  const joined = joinedSql(users);
  return and(eq(users.status, "active"), status === "active" ? joined : not(joined));
}
