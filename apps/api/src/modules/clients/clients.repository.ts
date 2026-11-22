import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE } from "@cpsdesk/contracts";
import {
  and,
  asc,
  clientAccounts,
  count,
  eq,
  ilike,
  or,
  recordAudit,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";
import { containsPattern, offsetOf, type PageRequest } from "../../core/http/paging";
import type { ClientScope } from "./client-scope";

export type ClientAccountRow = typeof clientAccounts.$inferSelect;
export type ClientUserRow = typeof users.$inferSelect;
export type PersonStatus = "active" | "invited" | "expired";

export interface ClientListRow {
  id: string;
  name: string;
  createdAt: Date;
  ownerName: string | null;
  ownerEmail: string | null;
}

export interface ClientPersonRow {
  user: ClientUserRow;
  status: PersonStatus;
}

export interface ClientRecord {
  account: ClientAccountRow;
  owner: ClientUserRow | null;
  people: ClientPersonRow[];
}

/*
 * The raw SQL below names its outer table in full: drizzle leaves columns of
 * a single-table query unqualified, and inside a subquery an unqualified "id"
 * would bind to the subquery's own table.
 */

/** Only clients the scope lets the viewer see. */
export function visibleTo(scope: ClientScope) {
  if (scope.seesAll) return undefined;
  return sql`exists (select 1 from client_staff cs
    where cs.client_account_id = "client_accounts"."id" and cs.user_id = ${scope.viewerId})`;
}

/** Has a password: joined. Otherwise invited while a link still works, then expired. */
export const personStatus = sql<PersonStatus>`case
  when "users"."password_hash" is not null then 'active'
  when exists (
    select 1 from account_tokens t
    where t.user_id = "users"."id" and t.purpose = 'invite'
      and t.used_at is null and t.expires_at > now()
  ) then 'invited'
  else 'expired' end`;

/** client_accounts and the people on them. Every query runs inside the agency's transaction. */
@Injectable()
export class ClientsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(
    agencyId: string,
    scope: ClientScope,
    request: PageRequest,
  ): Promise<{ rows: ClientListRow[]; total: number }> {
    const where = and(visibleTo(scope), request.search ? matches(request.search) : undefined);
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select({
          id: clientAccounts.id,
          name: clientAccounts.name,
          createdAt: clientAccounts.createdAt,
          ownerName: users.name,
          ownerEmail: users.email,
        })
        .from(clientAccounts)
        .leftJoin(users, eq(users.id, clientAccounts.ownerUserId))
        .where(where)
        .orderBy(asc(sql`lower(${clientAccounts.name})`), asc(clientAccounts.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(request.page));
      const [total] = await tx.select({ n: count() }).from(clientAccounts).where(where);
      return { rows, total: total!.n };
    });
  }

  /** The account, its owner and its people, or null when the scope doesn't reach it. */
  async findVisible(
    agencyId: string,
    id: string,
    scope: ClientScope,
  ): Promise<ClientRecord | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [account] = await tx
        .select()
        .from(clientAccounts)
        .where(and(eq(clientAccounts.id, id), visibleTo(scope)));
      if (!account) return null;
      const people = await peopleOf(tx, account.id);
      const owner = people.find((p) => p.user.id === account.ownerUserId)?.user ?? null;
      return { account, owner, people };
    });
  }

  /** Until staff can invite clients, staff add a bare account by name. */
  async create(agencyId: string, name: string, actor: Actor): Promise<ClientAccountRow> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx.insert(clientAccounts).values({ agencyId, name }).returning();
      await recordAudit(tx, agencyId, actor, {
        action: "client.created",
        targetType: "client_account",
        targetId: row!.id,
        after: { name: row!.name },
      });
      return row!;
    });
  }
}

/** Company name, or the name or email of anyone on the account. */
function matches(search: string) {
  const pattern = containsPattern(search);
  return or(
    ilike(clientAccounts.name, pattern),
    sql`exists (select 1 from users p where p.client_account_id = "client_accounts"."id"
      and (p.name ilike ${pattern} or p.email ilike ${pattern}))`,
  );
}

/** Teammates plus live invitations: the places used besides the owner. */
export async function seatsTaken(tx: TenantTx, accountId: string): Promise<number> {
  const [row] = await tx
    .select({ n: count() })
    .from(users)
    .innerJoin(clientAccounts, eq(clientAccounts.id, users.clientAccountId))
    .where(
      and(
        eq(users.clientAccountId, accountId),
        sql`${users.id} is distinct from ${clientAccounts.ownerUserId}`,
        sql`${personStatus} <> 'expired'`,
      ),
    );
  return row!.n;
}

export async function peopleOf(tx: TenantTx, accountId: string): Promise<ClientPersonRow[]> {
  return tx
    .select({ user: users, status: personStatus })
    .from(users)
    .where(eq(users.clientAccountId, accountId))
    .orderBy(asc(users.createdAt), asc(users.id));
}
