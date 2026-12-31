import type { ContractParty } from "@cpsdesk/contracts";
import type { PartySide } from "../form/draft/contract-draft";
import { MissingMark } from "./missing-mark";
import { PAPER_BOX, PAPER_LABEL } from "./paper-styles";
import { usePaperTexts } from "./paper-texts";

/** One side's details, leaving out the lines nobody filled in. */
export function PaperParty({ side, party }: { side: PartySide; party: ContractParty }) {
  const { t } = usePaperTexts();
  const { name, legalStatus, address, registration, email, phone } = party;
  const free = [legalStatus, address].filter(Boolean);
  const latin = [email, phone].filter(Boolean);
  return (
    <div className={PAPER_BOX}>
      <h4 className={PAPER_LABEL}>{t(`contracts.paper.${side}`)}</h4>
      <b>
        {name ? <bdi>{name}</bdi> : <MissingMark>{t("contracts.paper.party.name")}</MissingMark>}
      </b>
      {free.map((line) => (
        <span key={line}>
          <bdi>{line}</bdi>
        </span>
      ))}
      {registration && (
        <span>
          {t("contracts.paper.party.registration")}: <span dir="ltr">{registration}</span>
        </span>
      )}
      {latin.map((line) => (
        <span key={line}>
          <span dir="ltr">{line}</span>
        </span>
      ))}
    </div>
  );
}
