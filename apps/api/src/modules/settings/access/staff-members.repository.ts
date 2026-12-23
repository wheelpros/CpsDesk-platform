import { Inject, Injectable } from "@nestjs/common";
import { and, eq, inArray, users, withTenant, type Db } from "@cpsdesk/db";
import type { Role, StaffMember } from "@cpsdesk/permissions";
import { DB } from "../../../core/database/database.module";

/** Staff as the staff rules see them. Clients are never found here. */
export type Staffer = StaffMember & { name: string; status: "active" | "deactivated" };

@Injectable()
export class StaffMembersRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async find(agencyId: string, userId: string): Promise<Staffer | null> {
    return (await this.findMany(agencyId, [userId])).get(userId) ?? null;
  }

  async findMany(agencyId: string, ids: string[]): Promise<Map<string, Staffer>> {
    if (!ids.length) return new Map();
    const people = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: users.id, name: users.name, role: users.role, status: users.status })
        .from(users)
        .where(and(inArray(users.id, ids), eq(users.kind, "staff"))),
    );
    return new Map(people.map((person) => [person.id, { ...person, role: person.role as Role }]));
  }
}
