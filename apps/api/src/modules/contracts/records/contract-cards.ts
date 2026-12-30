import type { ContractSide } from "@cpsdesk/contracts";
import { clientAccounts, contracts, sql } from "@cpsdesk/db";
import { endsSoon, hasEnded } from "../contract-scope";
import { referenceOf } from "../contract-rules";

/** What a list shows of a contract. The wording stays behind, as it can be long. */
export const cardColumns = {
  id: contracts.id,
  number: contracts.number,
  title: contracts.title,
  type: contracts.type,
  source: contracts.source,
  status: contracts.status,
  startsOn: contracts.startsOn,
  endsOn: contracts.endsOn,
  version: contracts.version,
  price: sql<string>`coalesce("contracts"."wording" -> 'fields' ->> 'price', '')`,
  client: { id: clientAccounts.id, name: clientAccounts.name },
  ended: hasEnded,
  endsSoon,
  signatures: sql<ContractSide[]>`array(select cs.side from contract_signatures cs
    where cs.contract_id = "contracts"."id" order by cs.side)`,
};

type ContractRow = typeof contracts.$inferSelect;

/** A row of cardColumns. */
export interface ContractCard extends Pick<
  ContractRow,
  "id" | "number" | "title" | "type" | "source" | "status" | "startsOn" | "endsOn" | "version"
> {
  price: string;
  client: { id: string; name: string };
  ended: boolean;
  endsSoon: boolean;
  signatures: ContractSide[];
}

/** Paper came here signed by both sides, so nobody signed it in the portal. */
export const sidesSigned = ({ source, signatures }: Pick<ContractCard, "source" | "signatures">) =>
  source === "paper" ? (["agency", "client"] satisfies ContractSide[]) : signatures;

/** The fields every viewer's reply shares. */
export function cardFields(card: ContractCard) {
  return {
    id: card.id,
    reference: referenceOf(card.number),
    title: card.title,
    type: card.type,
    source: card.source,
    price: card.price,
    startsOn: card.startsOn,
    endsOn: card.endsOn,
    endsSoon: card.endsSoon,
    signedBy: sidesSigned(card),
    version: card.version,
  };
}
