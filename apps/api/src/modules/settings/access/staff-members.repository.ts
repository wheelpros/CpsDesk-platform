import { Inject, Injectable } from "@nestjs/common";
import { and, eq, inArray, userPermissionOverrides, users, withTenant, type Db } from "@cpsdesk/db";
import {
  isAssignable,
  isDirectorOnly,
  isPermission,
  type Permission,
  type Role,
  type StaffMember,
} from "@cpsdesk/permissions";
import { DB } from "../../../core/database/database.module";

/**
 * Staff as the staff rules see them: a role, and any Director-only key a
 * one-person grant handed them. Clients are never found here.
 */
export type Staffer = StaffMember & { name: string; status: "active" | "deactivated" };

@Injectable()
export class StaffMembersRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async find(agencyId: string, userId: string): Promise<Staffer | null> {
    return (await this.findMany(agencyId, [userId])).get(userId) ?? null;
  }

  async findMany(agencyId: string, ids: string[]): Promise<Map<string, Staffer>> {
    if (!ids.length) return new Map();
    return withTenant(this.db, agencyId, async (tx) => {
      const people = await tx
        .select({ id: users.id, name: users.name, role: users.role, status: users.status })
        .from(users)
        .where(and(inArray(users.id, ids), eq(users.kind, "staff")));
      const grants = await tx
        .select({
          userId: userPermissionOverrides.userId,
          permission: userPermissionOverrides.permission,
        })
        .from(userPermissionOverrides)
        .where(
          and(
            inArray(userPermissionOverrides.userId, ids),
            eq(userPermissionOverrides.allowed, true),
          ),
        );
      return new Map(
        people.map((person) => [
          person.id,
          {
            ...person,
            role: person.role as Role,
            directorPermissions: directorKeysOf(grants, person.id),
          },
        ]),
      );
    });
  }
}

function directorKeysOf(
  grants: { userId: string; permission: string }[],
  userId: string,
): Permission[] {
  return grants
    .filter((grant) => grant.userId === userId)
    .map((grant) => grant.permission)
    .filter(isPermission)
    .filter(isAssignable)
    .filter(isDirectorOnly)
    .sort();
}
