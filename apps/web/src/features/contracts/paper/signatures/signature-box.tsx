import type { ContractParty, ContractSide, ContractSignature } from "@cpsdesk/contracts";
import { cn } from "@/shared/lib/cn";
import { PAPER_BOX, PAPER_LABEL } from "../paper-styles";
import { usePaperTexts } from "../paper-texts";

interface SignatureBoxProps {
  side: ContractSide;
  party: ContractParty;
  signature: ContractSignature | undefined;
  /** Who is asked to sign, until they have. */
  signer: string | null;
}

/** Where one side signs: a typed name in handwriting, or an open line. */
export function SignatureBox({ side, party, signature, signer }: SignatureBoxProps) {
  const { t, momentOf } = usePaperTexts();
  const name = signature?.name ?? signer;
  return (
    <div className={PAPER_BOX}>
      <h4 className={PAPER_LABEL}>
        {t(side === "agency" ? "contracts.paper.firstParty" : "contracts.paper.secondParty")}
        {party.name && (
          <>
            {" · "}
            <bdi>{party.name}</bdi>
          </>
        )}
      </h4>
      <p
        className={cn(
          "mb-1 flex min-h-12 items-end border-b-[1.5px] pb-1",
          signature
            ? "border-ink font-signature text-[26px] leading-tight"
            : "border-dashed border-ink-faint text-[13px] font-bold text-warn",
        )}
      >
        {signature ? <bdi>{signature.name}</bdi> : t("contracts.paper.notSigned")}
      </p>
      {name && (
        <b>
          <bdi>{name}</bdi>
        </b>
      )}
      {signature?.jobTitle && (
        <span>
          <bdi>{signature.jobTitle}</bdi>
        </span>
      )}
      {signature && (
        <span>{t("contracts.paper.signedOn", { date: momentOf(signature.signedAt) })}</span>
      )}
    </div>
  );
}
