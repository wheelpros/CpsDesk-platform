import { Inject, Injectable } from "@nestjs/common";
import {
  PAGE_SIZE,
  type ClientContractStatus,
  type MyContract,
  type MyContractsQuery,
  type MyContractSummary,
} from "@cpsdesk/contracts";
import {
  and,
  clientAccounts,
  contracts,
  count,
  desc,
  eq,
  ilike,
  isNull,
  withTenant,
  type Db,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf } from "../../../core/http/paging";
import { CONTRACTS_ORDER } from "../build/contracts-order";
import { awaitsSignatureOf, sentTo, withStatus } from "../contract-scope";
import type { ClientContractsViewer } from "../contracts-viewer";
import { cardColumns, cardFields, type ContractCard } from "../records/contract-cards";
import { documentOf, fileOf, printedTextOf } from "../records/contract-document";
import { peopleOf } from "../records/contract-people.repository";
import { addEvent, signaturesOf } from "../records/contract-records.repository";

/** Contracts as the client they were sent to reads them. */
@Injectable()
export class MyContractsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** What waits for the viewer's signature first, then as they sorted it. */
  async page(agencyId: string, viewer: ClientContractsViewer, query: MyContractsQuery) {
    const where = and(
      sentTo(viewer),
      query.status ? withStatus(query.status) : undefined,
      query.type ? eq(contracts.type, query.type) : undefined,
      query.q ? ilike(contracts.title, containsPattern(query.q)) : undefined,
    );
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await clientCards(tx, viewer)
        .where(where)
        .orderBy(desc(awaitsSignatureOf(viewer)), ...CONTRACTS_ORDER[query.sort])
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      return { items: rows.map(toMySummary), total: await countWhere(tx, where) };
    });
  }

  /** The contract, if it was sent to the viewer's company. */
  async find(
    agencyId: string,
    viewer: ClientContractsViewer,
    id: string,
  ): Promise<MyContract | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [card] = await clientCards(tx, viewer).where(and(eq(contracts.id, id), sentTo(viewer)));
      if (!card) return null;
      const { contract, clientSigner } = await peopleOf(tx, id);
      // The team is rewriting it, and the client reads it once it is sent again.
      const isBeingChanged = contract.status === "changes";
      return {
        ...toMySummary(card),
        ...documentOf(contract),
        text: isBeingChanged ? null : printedTextOf(contract),
        file: isBeingChanged ? null : fileOf(contract),
        signatures: await signaturesOf(tx, id),
        signer: clientSigner?.name ?? null,
      };
    });
  }

  /** The first time anyone at the client opens it after it was sent, for the team to see. */
  async markOpened(agencyId: string, id: string, by: UserRow): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      const [opened] = await tx
        .update(contracts)
        .set({ openedAt: new Date() })
        .where(
          and(eq(contracts.id, id), eq(contracts.status, "waiting"), isNull(contracts.openedAt)),
        )
        .returning({ id: contracts.id, agencyId: contracts.agencyId });
      if (opened) await addEvent(tx, opened, { kind: "opened", by });
    });
  }

  /** Contracts waiting for this person's signature. */
  async countToSign(agencyId: string, viewer: ClientContractsViewer): Promise<number> {
    return withTenant(this.db, agencyId, (tx) => countWhere(tx, awaitsSignatureOf(viewer)));
  }
}

const clientCards = (tx: TenantTx, viewer: ClientContractsViewer) =>
  tx
    .select({ ...cardColumns, toSign: awaitsSignatureOf(viewer) })
    .from(contracts)
    .innerJoin(clientAccounts, eq(clientAccounts.id, contracts.clientAccountId));

const toMySummary = (card: ContractCard & { toSign: boolean }): MyContractSummary => ({
  ...cardFields(card),
  status: card.ended ? "ended" : (card.status as ClientContractStatus),
  toSign: card.toSign,
});

async function countWhere(tx: TenantTx, where: SQL | undefined): Promise<number> {
  const [total] = await tx
    .select({ n: count() })
    .from(contracts)
    .innerJoin(clientAccounts, eq(clientAccounts.id, contracts.clientAccountId))
    .where(where);
  return total!.n;
}
