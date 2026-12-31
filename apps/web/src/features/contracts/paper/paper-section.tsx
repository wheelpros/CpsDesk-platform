import {
  CONTRACT_SECTIONS,
  isRequiredField,
  type ContractField,
  type ContractSection,
} from "@cpsdesk/contracts";
import { MissingMark } from "./missing-mark";
import type { PaperContract } from "./paper-contract";
import { PaperParty } from "./paper-party";
import { PaperSignatures } from "./signatures/paper-signatures";
import { PAPER_LABEL, PAPER_PAIR } from "./paper-styles";
import { usePaperTexts } from "./paper-texts";

interface PaperSectionProps {
  section: ContractSection;
  number: number;
  contract: PaperContract;
}

/** A section's own content, under the heading the paper gives it. */
export function PaperSection({ section, number, contract }: PaperSectionProps) {
  if (section === "parties") {
    return (
      <div className={PAPER_PAIR}>
        <PaperParty side="firstParty" party={contract.firstParty} />
        <PaperParty side="secondParty" party={contract.secondParty} />
      </div>
    );
  }
  if (section === "signatures") return <PaperSignatures contract={contract} />;
  if (section === "introduction") return <PaperIntroduction contract={contract} />;
  return (
    <>
      {section === "duration" && <PaperDates contract={contract} />}
      <PaperFields section={section} number={number} contract={contract} />
    </>
  );
}

/** What a contract opens with: its background, or else simply what it is. */
function PaperIntroduction({ contract }: { contract: PaperContract }) {
  const { t } = usePaperTexts();
  const background = contract.text.fields.background?.trim();
  if (background) return <Written>{background}</Written>;
  return (
    <p>
      {t(`contracts.type.${contract.type}`)}: <bdi>{contract.title || t("contracts.untitled")}</bdi>
    </p>
  );
}

/** The dates say how long it lasts, whatever else is written about that. */
export function PaperDates({ contract }: { contract: PaperContract }) {
  const { t, day } = usePaperTexts();
  const { startsOn, endsOn } = contract;
  if (!startsOn || !endsOn) {
    return contract.isDraft ? (
      <p>
        <MissingMark>{t(startsOn ? "contracts.endsOn" : "contracts.startsOn")}</MissingMark>
      </p>
    ) : null;
  }
  return (
    <p>
      <time dateTime={startsOn}>{day(startsOn)}</time> –{" "}
      <time dateTime={endsOn}>{day(endsOn)}</time>
    </p>
  );
}

function PaperFields({ section, number, contract }: PaperSectionProps) {
  const { t } = usePaperTexts();
  const { text, isDraft } = contract;
  const shown = [...CONTRACT_SECTIONS[section].fields].filter(
    (field: ContractField) =>
      text.fields[field]?.trim() || (isDraft && isRequiredField(section, field)),
  );
  return shown.map((field, index) => {
    const label = t(`contracts.paper.fields.${field}`);
    const value = text.fields[field]?.trim();
    return (
      <div key={field}>
        <h4 className={PAPER_LABEL}>
          {number}.{index + 1} {label}
        </h4>
        {value ? (
          <Written>{value}</Written>
        ) : (
          <p>
            <MissingMark>{label}</MissingMark>
          </p>
        )}
      </div>
    );
  });
}

/** Text as it was typed, with its line breaks. */
export function Written({ children }: { children: string }) {
  return (
    <p className="whitespace-pre-line">
      <bdi>{children}</bdi>
    </p>
  );
}
