import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  asc,
  clientAccounts,
  eq,
  isNotNull,
  sql,
  users,
  userPhotos,
  withTenant,
  type Db,
  type SQL,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { managerIdOf, personColumns } from "./chat-parties.repository";
import type { StaffMessagingViewer } from "./messaging-viewer";

@Injectable()
export class ClientMembersRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async activeMember(agencyId: string, accountId: string, userId: string) {
    const [member] = await this.membersOf(agencyId, accountId, userId);
    return member ?? null;
  }

  membersOf(agencyId: string, accountId: string, userId?: string) {
    return this.matching(
      agencyId,
      and(eq(clientAccounts.id, accountId), userId ? eq(users.id, userId) : undefined),
    );
  }

  answeredBy(agencyId: string, staff: StaffMessagingViewer) {
    return this.matching(
      agencyId,
      staff.isDirector ? undefined : eq(managerIdOf(clientAccounts, clientAccounts.id), staff.id),
    );
  }

  private matching(agencyId: string, condition?: SQL) {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          ...personColumns,
          jobTitle: users.jobTitle,
          isOwner: eq(users.id, clientAccounts.ownerUserId).mapWith(Boolean),
          company: { id: clientAccounts.id, name: clientAccounts.name },
        })
        .from(users)
        .innerJoin(clientAccounts, eq(clientAccounts.id, users.clientAccountId))
        .leftJoin(userPhotos, eq(userPhotos.userId, users.id))
        .where(
          and(
            eq(users.kind, "client"),
            eq(users.status, "active"),
            isNotNull(users.passwordHash),
            condition,
          ),
        )
        .orderBy(
          asc(sql`lower(${clientAccounts.name})`),
          asc(sql`lower(${users.name})`),
          asc(users.id),
        ),
    );
  }
}
