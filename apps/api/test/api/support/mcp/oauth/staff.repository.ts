import { and, eq, users, withTenant, type Db } from "@cpsdesk/db";

export async function activeStaff(db: Db, agencyId: string, id: string) {
  const [person] = await withTenant(db, agencyId, (tx) =>
    tx
      .select({ name: users.name })
      .from(users)
      .where(and(eq(users.id, id), eq(users.kind, "staff"), eq(users.status, "active"))),
  );
  return person;
}
