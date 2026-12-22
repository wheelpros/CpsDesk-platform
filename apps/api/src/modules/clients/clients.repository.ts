import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE } from "@cpsdesk/contracts";
import {
  and,
  asc,
  clientAccounts,
  clientLogos,
  count,
  eq,
  ilike,
  joinedSql,
  or,
  sql,
  userPhotos,
  users,
  withTenant,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { hasTwoStepSql } from "../../core/auth/two-step/two-step-set-up.sql";
import { invitationUndeliveredSql } from "../../core/auth/account-tokens/invitation/invitation-delivery.repository";
import { DB } from "../../core/database/database.module";
import { containsPattern, offsetOf, type PageRequest } from "../../core/http/paging";
import { visibleTo, type ClientScope } from "./client-scope";

type ClientAccountRow = typeof clientAccounts.$inferSelect;
type ClientUserRow = typeof users.$inferSelect;
type PersonStatus = "active" | "invited" | "expired";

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
  emailFailed: boolean;
  hasTwoStep: boolean;
  photoSha256: string | null;
}

export interface ClientRecord {
  account: ClientAccountRow;
  logoSha256: string | null;
  owner: ClientPersonRow | null;
  people: ClientPersonRow[];
}

/*
 * The raw SQL below names its outer table in full: drizzle leaves columns of
 * a single-table query unqualified, and inside a subquery an unqualified "id"
 * would bind to the subquery's own table.
 */

/** Joined, otherwise invited while a link still works, then expired. */
const personStatus = sql<PersonStatus>`case
  when ${joinedSql(users)} then 'active'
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
      const [found] = await tx
        .select({ account: clientAccounts, logoSha256: clientLogos.sha256 })
        .from(clientAccounts)
        .leftJoin(clientLogos, eq(clientLogos.clientAccountId, clientAccounts.id))
        .where(and(eq(clientAccounts.id, id), visibleTo(scope)));
      if (!found) return null;
      const { account, logoSha256 } = found;
      const people = await peopleOf(tx, account.id);
      const owner = people.find((p) => p.user.id === account.ownerUserId) ?? null;
      return { account, logoSha256, owner, people };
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
    .select({
      user: users,
      status: personStatus,
      emailFailed: invitationUndeliveredSql,
      hasTwoStep: hasTwoStepSql,
      photoSha256: userPhotos.sha256,
    })
    .from(users)
    .leftJoin(userPhotos, eq(userPhotos.userId, users.id))
    .where(eq(users.clientAccountId, accountId))
    .orderBy(asc(users.createdAt), asc(users.id));
}
