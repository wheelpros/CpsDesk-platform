import { Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, users, withTenant, type Db } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { DB } from "../../../core/database/database.module";

/** The active staff the report pickers choose from. */
@Injectable()
export class ReportStaffRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  active(agencyId: string): Promise<UserRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(and(eq(users.kind, "staff"), eq(users.status, "active")))
        .orderBy(asc(users.name), asc(users.id)),
    );
  }
}
