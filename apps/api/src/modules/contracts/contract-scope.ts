import { CONTRACT_ENDING_DAYS, type ContractsQuery, type ContractSide } from "@cpsdesk/contracts";
import { agencyToday, sql, type SQL } from "@cpsdesk/db";
import type { ClientContractsViewer, StaffContractsViewer } from "./contracts-viewer";

/*
 * The SQL side of who sees which contract and where it stands, used by every
 * query. Columns are named in full: inside a subquery an unqualified name
 * would bind to the subquery's own table.
 */

/** A client the viewer may make contracts for. */
export const clientInReach = (viewer: StaffContractsViewer): SQL<boolean> =>
  viewer.seesAllClients
    ? sql<boolean>`true`
    : sql<boolean>`exists (select 1 from client_staff cs
        where cs.client_account_id = "client_accounts"."id" and cs.user_id = ${viewer.id})`;

/** On the page: contracts of clients in reach, and those the viewer wrote or is asked to sign. */
export const listedFor = (viewer: StaffContractsViewer): SQL<boolean> =>
  sql<boolean>`(${clientInReach(viewer)}
    or "contracts"."author_user_id" = ${viewer.id}
    or "contracts"."staff_signer_user_id" = ${viewer.id})`;

/** Never a draft, one that was taken back included. */
export const sentTo = (viewer: ClientContractsViewer): SQL<boolean> =>
  sql<boolean>`("contracts"."client_account_id" = ${viewer.clientAccountId}
    and "contracts"."status" <> 'draft')`;

export const signedBySide = (side: ContractSide): SQL<boolean> =>
  sql<boolean>`exists (select 1 from contract_signatures cs
    where cs.contract_id = "contracts"."id" and cs.side = ${side})`;

const isTheirsToSign = (viewer: StaffContractsViewer) =>
  viewer.isDirector
    ? sql`("contracts"."staff_signer_user_id" = ${viewer.id} or exists (select 1 from users signer
        where signer.id = "contracts"."staff_signer_user_id" and signer.status <> 'active'))`
    : sql`"contracts"."staff_signer_user_id" = ${viewer.id}`;

/** Someone else at the client signs for a person who has left: their owner. */
const clientSigner = sql`coalesce("contracts"."client_signer_user_id", "client_accounts"."owner_user_id")`;

/** Waiting for the signature of the person looking. Joins client_accounts. */
export const awaitsSignatureOf = (
  viewer: StaffContractsViewer | ClientContractsViewer,
): SQL<boolean> =>
  viewer.kind === "staff"
    ? sql<boolean>`("contracts"."status" = 'waiting'
        and ${isTheirsToSign(viewer)}
        and not ${signedBySide("agency")})`
    : sql<boolean>`("contracts"."status" = 'waiting'
        and "contracts"."client_account_id" = ${viewer.clientAccountId}
        and ${clientSigner} = ${viewer.id}
        and not ${signedBySide("client")})`;

export const hasEnded = sql<boolean>`("contracts"."status" = 'signed'
  and "contracts"."ends_on" < ${agencyToday})`;

export const endsSoon = sql<boolean>`("contracts"."status" = 'signed'
  and "contracts"."ends_on" between ${agencyToday}
    and ${agencyToday} + ${CONTRACT_ENDING_DAYS}::integer)`;

/** "signed" is signed and still running, which the ending ones are too. */
export function withStatus(status: NonNullable<ContractsQuery["status"]>): SQL<boolean> {
  switch (status) {
    case "ended":
      return hasEnded;
    case "ending":
      return endsSoon;
    case "signed":
      return sql<boolean>`("contracts"."status" = 'signed' and not ${hasEnded})`;
    default:
      return sql<boolean>`"contracts"."status" = ${status}`;
  }
}
