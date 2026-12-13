import { and, eq, sessions, isNull, users, withTenant, type Db } from "@cpsdesk/db";

export async function activeStaff(db: Db, agencyId: string, id: string) {
  const [person] = await withTenant(db, agencyId, (tx) =>
    tx
      .select({ name: users.name })
      .from(users)
      .where(and(eq(users.id, id), eq(users.kind, "staff"), eq(users.status, "active"))),
  );
  return person;
}

export async function sessionStillValid(db: Db, agencyId: string, id: string, userId: string) {
  const [session] = await withTenant(db, agencyId, (tx) =>
    tx
      .select({ id: sessions.id })
      .from(sessions)
      .where(and(eq(sessions.id, id), eq(sessions.userId, userId), isNull(sessions.revokedAt))),
  );
  return !!session;
}
