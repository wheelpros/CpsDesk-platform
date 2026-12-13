import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  asc,
  clientAccounts,
  eq,
  ne,
  sql,
  userPhotos,
  users,
  withTenant,
  type Db,
  type Column,
  type SQL,
  type Table,
} from "@cpsdesk/db";
import { DIRECTOR_ROLE, SOLE_TEAM_ROLES } from "@cpsdesk/permissions";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { DB } from "../../../core/database/database.module";
import type { ChatPerson } from "./chat-rules";

const [MANAGER_ROLE] = SOLE_TEAM_ROLES;

/**
 * The client's account manager now: the latest added, so an account left
 * with two from before the one-manager rule still has one answer. The column
 * is named with its table, as drizzle leaves it bare inside a subquery.
 */
export function managerIdOf(table: Table, clientAccountId: Column): SQL<string | null> {
  const outer = sql`${table}.${sql.identifier(clientAccountId.name)}`;
  return sql<string | null>`(select cs.user_id from client_staff cs
    join users mu on mu.id = cs.user_id
    where cs.client_account_id = ${outer} and mu.role = ${MANAGER_ROLE}
    order by cs.added_at desc limit 1)`;
}

export const personColumns = {
  id: users.id,
  name: users.name,
  role: users.role,
  active: sql<boolean>`${users.status} = 'active'`,
  photoSha256: userPhotos.sha256,
};

/** The people and companies a chat can be between. */
@Injectable()
export class ChatPartiesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** A reader of a live event, so links can be shown as they may see them. */
  async user(agencyId: string, userId: string): Promise<UserRow | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx.select().from(users).where(eq(users.id, userId)),
    );
    return row ?? null;
  }

  async ownerOf(agencyId: string, clientAccountId: string): Promise<string | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ ownerId: clientAccounts.ownerUserId })
        .from(clientAccounts)
        .where(eq(clientAccounts.id, clientAccountId)),
    );
    return row?.ownerId ?? null;
  }

  async managerOf(agencyId: string, clientAccountId: string): Promise<string | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: managerIdOf(clientAccounts, clientAccounts.id) })
        .from(clientAccounts)
        .where(eq(clientAccounts.id, clientAccountId)),
    );
    return row?.id ?? null;
  }

  /** An active staff member, or null. */
  async activeStaff(agencyId: string, userId: string): Promise<ChatPerson | null> {
    const [person] = await this.staffWhere(agencyId, eq(users.id, userId));
    return person ?? null;
  }

  async colleaguesOf(agencyId: string, userId: string): Promise<ChatPerson[]> {
    return this.staffWhere(agencyId, ne(users.id, userId));
  }

  async director(agencyId: string): Promise<ChatPerson | null> {
    const [person] = await this.staffWhere(agencyId, eq(users.role, DIRECTOR_ROLE));
    return person ?? null;
  }

  /** Every client for the Director; for anyone else, the clients they manage. */
  async clientsAnsweredBy(
    agencyId: string,
    staff: { id: string; isDirector: boolean },
  ): Promise<{ id: string; name: string }[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: clientAccounts.id, name: clientAccounts.name })
        .from(clientAccounts)
        .where(
          staff.isDirector
            ? undefined
            : sql`${managerIdOf(clientAccounts, clientAccounts.id)} = ${staff.id}`,
        )
        .orderBy(asc(sql`lower(${clientAccounts.name})`)),
    );
  }

  async clientName(agencyId: string, clientAccountId: string): Promise<string | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ name: clientAccounts.name })
        .from(clientAccounts)
        .where(eq(clientAccounts.id, clientAccountId)),
    );
    return row?.name ?? null;
  }

  private staffWhere(agencyId: string, condition: SQL | undefined): Promise<ChatPerson[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select(personColumns)
        .from(users)
        .leftJoin(userPhotos, eq(userPhotos.userId, users.id))
        .where(and(eq(users.kind, "staff"), eq(users.status, "active"), condition))
        .orderBy(asc(sql`lower(${users.name})`)),
    );
  }
}
