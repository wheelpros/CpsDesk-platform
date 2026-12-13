import { Inject, Injectable } from "@nestjs/common";
import { DB } from "../../core/database/database.module";
import { and, eq, sessions, isNull, users, withTenant, type Db } from "@cpsdesk/db";

@Injectable()
export class StaffRepository {
  constructor(@Inject(DB) private db: Db) {}
  async active(agencyId: string, id: string) {
    const [person] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: users.id, name: users.name, kind: users.kind, role: users.role })
        .from(users)
        .where(and(eq(users.id, id), eq(users.kind, "staff"), eq(users.status, "active"))),
    );
    return person;
  }

  async hasUnrevokedSession(agencyId: string, id: string, userId: string) {
    const [session] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: sessions.id })
        .from(sessions)
        .where(and(eq(sessions.id, id), eq(sessions.userId, userId), isNull(sessions.revokedAt))),
    );
    return !!session;
  }
}
