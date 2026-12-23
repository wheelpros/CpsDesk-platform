import { Inject, Injectable } from "@nestjs/common";
import type { AnnouncementAudience } from "@cpsdesk/contracts";
import {
  and,
  announcementRecipients,
  asc,
  clientAccounts,
  eq,
  inArray,
  ne,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { DB } from "../../../core/database/database.module";

/** Whoever can be picked: a colleague, or a client company reached through its owner. */
export interface AudienceMember {
  /** What the picker names them by: the person's id, or the company's. */
  id: string;
  name: string;
  user: UserRow;
}

/** Someone it was already sent to, under the same id as in the picker. */
export interface ListedRecipient {
  id: string;
  name: string;
  userId: string;
}

interface AudienceOf {
  audience: AnnouncementAudience;
  /** The sender never gets their own. Null once their account is gone. */
  senderId: string | null;
}

/** The people an announcement can go to, and those it went to. */
@Injectable()
export class AnnouncementAudienceRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Everyone active in the audience by name, or those of them with these ids. */
  members(agencyId: string, of: AudienceOf, ids?: string[]): Promise<AudienceMember[]> {
    return of.audience === "team"
      ? this.staff(agencyId, of.senderId, ids)
      : this.clients(agencyId, ids);
  }

  async listed(
    agencyId: string,
    announcement: { id: string; audience: AnnouncementAudience },
  ): Promise<ListedRecipient[]> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ userId: users.id, name: users.name, company: clientAccounts })
        .from(announcementRecipients)
        .innerJoin(users, eq(users.id, announcementRecipients.userId))
        .leftJoin(clientAccounts, eq(clientAccounts.id, users.clientAccountId))
        .where(eq(announcementRecipients.announcementId, announcement.id))
        .orderBy(asc(clientAccounts.name), asc(users.name)),
    );
    return rows.map(({ userId, name, company }) => ({
      userId,
      id: company?.id ?? userId,
      name: company?.name ?? name,
    }));
  }

  private async staff(agencyId: string, senderId: string | null, ids?: string[]) {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(
          and(
            eq(users.kind, "staff"),
            eq(users.status, "active"),
            senderId ? ne(users.id, senderId) : undefined,
            ids && inArray(users.id, ids),
          ),
        )
        .orderBy(asc(users.name)),
    );
    return rows.map((user) => ({ id: user.id, name: user.name, user }));
  }

  private async clients(agencyId: string, ids?: string[]) {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: clientAccounts.id, name: clientAccounts.name, user: users })
        .from(clientAccounts)
        .innerJoin(users, eq(users.id, clientAccounts.ownerUserId))
        .where(and(eq(users.status, "active"), ids && inArray(clientAccounts.id, ids)))
        .orderBy(asc(clientAccounts.name)),
    );
  }
}
