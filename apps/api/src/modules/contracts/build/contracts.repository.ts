import { Inject, Injectable } from "@nestjs/common";
import {
  PAGE_SIZE,
  type ContractCounts,
  type ContractDetail,
  type ContractsQuery,
  type ContractSummary,
} from "@cpsdesk/contracts";
import {
  and,
  clientAccounts,
  contracts,
  count,
  desc,
  eq,
  ilike,
  or,
  sql,
  withTenant,
  type Db,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf } from "../../../core/http/paging";
import { actionsOn } from "../contract-rules";
import { awaitsSignatureOf, clientInReach, listedFor, withStatus } from "../contract-scope";
import type { StaffContractsViewer } from "../contracts-viewer";
import { cardColumns, cardFields, sidesSigned, type ContractCard } from "../records/contract-cards";
import { documentOf, fileOf, textOf } from "../records/contract-document";
import { peopleOf } from "../records/contract-people.repository";
import { historyOf, signaturesOf } from "../records/contract-records.repository";
import { CONTRACTS_ORDER } from "./contracts-order";

interface StaffCard extends ContractCard {
  inReach: boolean;
  toSign: boolean;
}

/** Reading contracts as staff. Every query runs inside the agency's transaction. */
@Injectable()
export class ContractsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** What waits for the viewer's signature first, then as they sorted it. */
  async page(agencyId: string, viewer: StaffContractsViewer, query: ContractsQuery) {
    const found = and(
      listedFor(viewer),
      query.client ? eq(contracts.clientAccountId, query.client) : undefined,
      query.type ? eq(contracts.type, query.type) : undefined,
      query.q ? matches(query.q) : undefined,
    );
    const where = and(found, query.status ? withStatus(query.status) : undefined);
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await staffCards(tx, viewer)
        .where(where)
        .orderBy(desc(awaitsSignatureOf(viewer)), ...CONTRACTS_ORDER[query.sort])
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      return {
        items: rows.map((row) => toSummary(row, viewer)),
        total: await countWhere(tx, where),
        counts: await countsOf(tx, found),
      };
    });
  }

  /** The contract, if the viewer may open it. */
  async find(
    agencyId: string,
    viewer: StaffContractsViewer,
    id: string,
  ): Promise<ContractDetail | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [card] = await staffCards(tx, viewer).where(
        and(eq(contracts.id, id), listedFor(viewer)),
      );
      if (!card) return null;
      const { contract, ...people } = await peopleOf(tx, id);
      return {
        ...toSummary(card, viewer),
        ...documentOf(contract),
        ...people,
        text: textOf(contract),
        file: fileOf(contract),
        signatures: await signaturesOf(tx, id),
        reminderDays: contract.reminderDays,
        released: contract.releasedAt !== null,
        history: await historyOf(tx, id),
      };
    });
  }

  /** Contracts waiting for this person's signature. */
  async countToSign(agencyId: string, viewer: StaffContractsViewer): Promise<number> {
    return withTenant(this.db, agencyId, (tx) => countWhere(tx, awaitsSignatureOf(viewer)));
  }
}

const staffCards = (tx: TenantTx, viewer: StaffContractsViewer) =>
  tx
    .select({
      ...cardColumns,
      inReach: clientInReach(viewer),
      toSign: awaitsSignatureOf(viewer),
    })
    .from(contracts)
    .innerJoin(clientAccounts, eq(clientAccounts.id, contracts.clientAccountId));

function toSummary(card: StaffCard, viewer: StaffContractsViewer): ContractSummary {
  return {
    ...cardFields(card),
    status: card.ended ? "ended" : card.status,
    client: card.client,
    can: actionsOn({ ...card, signedBy: sidesSigned(card) }, viewer),
  };
}

/** By name, by client, or by reference as people write it: CON-003, or only 3. */
function matches(search: string): SQL | undefined {
  const number = /^(?:con-?)?0*(\d{1,9})$/i.exec(search)?.[1];
  return or(
    ilike(contracts.title, containsPattern(search)),
    ilike(clientAccounts.name, containsPattern(search)),
    number ? eq(contracts.number, Number(number)) : undefined,
  );
}

async function countWhere(tx: TenantTx, where: SQL | undefined): Promise<number> {
  const [total] = await tx
    .select({ n: count() })
    .from(contracts)
    .innerJoin(clientAccounts, eq(clientAccounts.id, contracts.clientAccountId))
    .where(where);
  return total!.n;
}

async function countsOf(tx: TenantTx, found: SQL | undefined): Promise<ContractCounts> {
  const inStatus = (status: keyof ContractCounts) =>
    sql<number>`(count(*) filter (where ${withStatus(status)}))::integer`;
  const [counts] = await tx
    .select({
      waiting: inStatus("waiting"),
      signed: inStatus("signed"),
      ending: inStatus("ending"),
      draft: inStatus("draft"),
    })
    .from(contracts)
    .innerJoin(clientAccounts, eq(clientAccounts.id, contracts.clientAccountId))
    .where(found);
  return counts!;
}
