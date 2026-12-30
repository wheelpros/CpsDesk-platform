import type { ContractDraft } from "@cpsdesk/contracts";
import { PartyFields } from "../parts/party-fields";
import { ClientField } from "../parts/basics/client-field";
import { writeParty } from "../draft/contract-draft";
import type { ChosenClient } from "../draft/contract-form-context";

interface ClientQuestionProps {
  client: ChosenClient | null;
  onPick: (client: ChosenClient) => void;
  locked?: boolean;
  isMissing?: boolean;
  /** Both sides' details, once there is a client. */
  draft: ContractDraft | null;
  edit: (change: (draft: ContractDraft) => ContractDraft) => void;
}

/** Who the contract is with, then how each side is printed in it. */
export function ClientQuestion({ draft, edit, ...field }: ClientQuestionProps) {
  return (
    <>
      <ClientField {...field} />
      {draft &&
        (["firstParty", "secondParty"] as const).map((side) => (
          <PartyFields
            key={side}
            side={side}
            party={draft[side]}
            onChange={(change) => edit(writeParty(side, change))}
          />
        ))}
    </>
  );
}
