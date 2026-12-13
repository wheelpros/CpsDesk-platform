import { Inject, Injectable } from "@nestjs/common";
import { and, eq, users, withTenant, type Db } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { DB } from "../../../core/database/database.module";

/** Groups of people a module can address a notice to. */
@Injectable()
export class AudienceRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async activeStaff(agencyId: string): Promise<UserRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(and(eq(users.kind, "staff"), eq(users.status, "active"))),
    );
  }
}
