import { Inject, Injectable } from "@nestjs/common";
import {
  agencies,
  and,
  clientAccounts,
  contracts,
  eq,
  inArray,
  joinedSql,
  sql,
  users,
  withTenant,
  type AgencyRow,
  type Db,
} from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { DB } from "../../../core/database/database.module";

/** Who a contract concerns. Null for someone who can't sign in, or was never asked. */
export interface ContractPeople {
  title: string;
  endsOn: string | null;
  author: UserRow | null;
  staffSigner: UserRow | null;
  clientSigner: UserRow | null;
}

/** Who could be told about a contract. */
@Injectable()
export class ContractRecipientsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async peopleOf(agencyId: string, contractId: string): Promise<ContractPeople | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [contract] = await tx
        .select({
          title: contracts.title,
          endsOn: contracts.endsOn,
          authorId: contracts.authorUserId,
          staffSignerId: contracts.staffSignerUserId,
          clientSignerId: sql<
            string | null
          >`coalesce(${contracts.clientSignerUserId}, ${clientAccounts.ownerUserId})`,
        })
        .from(contracts)
        .innerJoin(clientAccounts, eq(clientAccounts.id, contracts.clientAccountId))
        .where(eq(contracts.id, contractId));
      if (!contract) return null;
      const { title, endsOn, authorId, staffSignerId, clientSignerId } = contract;
      const ids = [authorId, staffSignerId, clientSignerId].filter((id) => id !== null);
      const people = await tx
        .select()
        .from(users)
        .where(and(inArray(users.id, ids), eq(users.status, "active"), joinedSql(users)));
      const person = (id: string | null) => people.find((each) => each.id === id) ?? null;
      return {
        title,
        endsOn,
        author: person(authorId),
        staffSigner: person(staffSignerId),
        clientSigner: person(clientSignerId),
      };
    });
  }

  /** For work that no request started. */
  async agency(agencyId: string): Promise<AgencyRow> {
    const [agency] = await withTenant(this.db, agencyId, (tx) =>
      tx.select().from(agencies).where(eq(agencies.id, agencyId)),
    );
    return agency!;
  }
}
