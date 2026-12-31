import type { PaperContract } from "../paper-contract";
import { PAPER_PAIR } from "../paper-styles";
import { SignatureBox } from "./signature-box";

type Signed = Pick<PaperContract, "firstParty" | "secondParty" | "signatures" | "signers">;

/** Both sides' signatures, the agency's first. */
export function PaperSignatures({ contract }: { contract: Signed }) {
  const { firstParty, secondParty, signatures, signers } = contract;
  const signatureOf = (side: "agency" | "client") =>
    signatures.find((signature) => signature.side === side);
  return (
    <div className={PAPER_PAIR}>
      <SignatureBox
        side="agency"
        party={firstParty}
        signature={signatureOf("agency")}
        signer={signers.agency}
      />
      <SignatureBox
        side="client"
        party={secondParty}
        signature={signatureOf("client")}
        signer={signers.client}
      />
    </div>
  );
}
