import type { ContractDetail, MyContract } from "@cpsdesk/contracts";
import type { PaperContract } from "../paper/paper-contract";

/** A sent contract as either side reads it. */
export type ReadableContract = Pick<
  ContractDetail,
  | "id"
  | "reference"
  | "title"
  | "type"
  | "source"
  | "price"
  | "startsOn"
  | "endsOn"
  | "endsSoon"
  | "status"
  | "language"
  | "firstParty"
  | "secondParty"
  | "file"
  | "signatures"
> & {
  /** Null for the client while the agency works on the changes they asked for. */
  text: ContractDetail["text"] | null;
  signers: PaperContract["signers"];
};

export const staffReads = (contract: ContractDetail): ReadableContract => ({
  ...contract,
  signers: {
    agency: contract.staffSigner?.name ?? null,
    client: contract.clientSigner?.name ?? null,
  },
});

/** The client knows who signs for them, not which colleague at the agency was asked. */
export const clientReads = (contract: MyContract): ReadableContract => ({
  ...contract,
  signers: { agency: null, client: contract.signer },
});

export const paperOf = (
  contract: ReadableContract,
  text: ContractDetail["text"],
): PaperContract => ({
  ...contract,
  text,
  isDraft: contract.status === "draft",
});
