import { withPilotTenant } from "./pilot-tenant.repository";
import { Inject, Injectable } from "@nestjs/common";
import { DB } from "../../core/database/database.module";
import { and, eq, users, type Db } from "@cpsdesk/db";

@Injectable()
export class StaffRepository {
  constructor(@Inject(DB) private db: Db) {}
  async active(agencyId: string, id: string) {
    const [person] = await withPilotTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: users.id, name: users.name, kind: users.kind, role: users.role })
        .from(users)
        .where(and(eq(users.id, id), eq(users.kind, "staff"), eq(users.status, "active"))),
    );
    return person;
  }
}
