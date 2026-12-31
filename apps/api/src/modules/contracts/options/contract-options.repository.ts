import { Inject, Injectable } from "@nestjs/common";
import { CONTRACT_CLIENT_OPTIONS, type ContractParty } from "@cpsdesk/contracts";
import {
  agencies,
  and,
  asc,
  clientAccounts,
  contracts,
  desc,
  eq,
  ilike,
  joinedSql,
  or,
  sql,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { DB } from "../../../core/database/database.module";
import { containsPattern } from "../../../core/http/paging";
import { clientInReach } from "../contract-scope";
import type { StaffContractsViewer } from "../contracts-viewer";

const canSignIn = and(eq(users.status, "active"), joinedSql(users));

/** What a contract can be filled in with: clients, both sides' details and people who can sign. */
@Injectable()
export class ContractOptionsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Clients in reach, found by their name or by anyone's name or email there. */
  async clients(agencyId: string, viewer: StaffContractsViewer, search: string | undefined) {
    const pattern = search ? containsPattern(search) : null;
    const person = sql`exists (select 1 from users people
      where people.client_account_id = "client_accounts"."id"
        and (people.email ilike ${pattern} or people.name ilike ${pattern}))`;
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: clientAccounts.id, name: clientAccounts.name, email: users.email })
        .from(clientAccounts)
        .leftJoin(users, eq(users.id, clientAccounts.ownerUserId))
        .where(
          and(
            clientInReach(viewer),
            pattern ? or(ilike(clientAccounts.name, pattern), person) : undefined,
          ),
        )
        .orderBy(asc(sql`lower(${clientAccounts.name})`), asc(clientAccounts.id))
        .limit(CONTRACT_CLIENT_OPTIONS),
    );
  }

  /** The client with its owner's email, if the viewer may make contracts for it. */
  async client(agencyId: string, viewer: StaffContractsViewer, id: string) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [client] = await tx
        .select({ account: clientAccounts, email: users.email })
        .from(clientAccounts)
        .leftJoin(users, eq(users.id, clientAccounts.ownerUserId))
        .where(and(eq(clientAccounts.id, id), clientInReach(viewer)));
      return client ?? null;
    });
  }

  /** Each side's details as they were last written in a contract. */
  async lastParties(
    agencyId: string,
    clientId: string,
  ): Promise<{ first: ContractParty | null; second: ContractParty | null }> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [any] = await tx
        .select({ party: contracts.firstParty })
        .from(contracts)
        .where(eq(contracts.source, "written"))
        .orderBy(desc(contracts.updatedAt), desc(contracts.id))
        .limit(1);
      const [theirs] = await tx
        .select({ party: contracts.secondParty })
        .from(contracts)
        .where(and(eq(contracts.source, "written"), eq(contracts.clientAccountId, clientId)))
        .orderBy(desc(contracts.updatedAt), desc(contracts.id))
        .limit(1);
      return { first: any?.party ?? null, second: theirs?.party ?? null };
    });
  }

  /** How the agency presents itself, set in Settings. */
  async company(agencyId: string) {
    const [company] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          name: sql<string>`coalesce(${agencies.legalName}, ${agencies.name})`,
          email: agencies.supportEmail,
        })
        .from(agencies)
        .where(eq(agencies.id, agencyId)),
    );
    return company!;
  }

  /** Staff who can sign in, by name. */
  async activeStaff(agencyId: string): Promise<UserRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(and(eq(users.kind, "staff"), canSignIn))
        .orderBy(asc(sql`lower(${users.name})`), asc(users.id)),
    );
  }

  /** The client's people who can sign in, their owner first. */
  async clientPeople(agencyId: string, clientId: string): Promise<UserRow[]> {
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select({ user: users })
        .from(users)
        .innerJoin(clientAccounts, eq(clientAccounts.id, users.clientAccountId))
        .where(and(eq(users.clientAccountId, clientId), canSignIn))
        .orderBy(
          desc(sql`${users.id} = ${clientAccounts.ownerUserId}`),
          asc(sql`lower(${users.name})`),
          asc(users.id),
        );
      return rows.map((row) => row.user);
    });
  }
}
