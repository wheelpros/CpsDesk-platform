import type { StaffStatus } from "@cpsdesk/contracts";
import { and, eq, isNotNull, isNull, or, sql, users, type SQL } from "@cpsdesk/db";

/** Invited: active, but no password chosen and no Google sign-in yet. */
export const staffStatusSql = sql<StaffStatus>`case
  when ${users.status} = 'deactivated' then 'deactivated'
  when ${users.passwordHash} is null and ${users.googleSubject} is null then 'invited'
  else 'active' end`;

export function staffStatusIs(status: StaffStatus): SQL | undefined {
  if (status === "deactivated") return eq(users.status, "deactivated");
  const signedUp = or(isNotNull(users.passwordHash), isNotNull(users.googleSubject));
  const notSignedUp = and(isNull(users.passwordHash), isNull(users.googleSubject));
  return and(eq(users.status, "active"), status === "active" ? signedUp : notSignedUp);
}
