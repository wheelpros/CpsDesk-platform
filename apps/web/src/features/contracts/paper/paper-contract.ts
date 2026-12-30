import type {
  ContractParty,
  ContractSignature,
  ContractText,
  ContractType,
  Locale,
} from "@cpsdesk/contracts";

/** What the printed contract shows, from a draft being written or one that was sent. */
export interface PaperContract {
  reference: string | null;
  title: string;
  type: ContractType;
  language: Locale;
  startsOn: string | null;
  endsOn: string | null;
  firstParty: ContractParty;
  secondParty: ContractParty;
  text: ContractText;
  signatures: readonly ContractSignature[];
  /** Who is asked to sign for each side, until they have. */
  signers: Record<ContractSignature["side"], string | null>;
  /** Marks what is still missing. Only its writer sees that. */
  isDraft: boolean;
}
