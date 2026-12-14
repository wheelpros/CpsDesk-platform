import { and, eq, gt, inArray, isNull, oauthGrants as grants, sessions, sql } from "@cpsdesk/db";

export const originSession = and(
  eq(sessions.agencyId, grants.agencyId),
  eq(sessions.id, grants.sessionId),
);

/** A connection that works right now. Join sessions on originSession. */
export function activeGrant(allowed: string[]) {
  return and(
    inArray(grants.applicationId, allowed),
    isNull(sessions.revokedAt),
    isNull(grants.revokedAt),
    gt(grants.expiresAt, sql`now()`),
  );
}
