import {
  CONTRACT_SECTIONS,
  isRequiredField,
  type ContractField,
  type ContractSection,
} from "@cpsdesk/contracts";
import { PaperPart } from "./edit/paper-part";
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
        {(["firstParty", "secondParty"] as const).map((side) => (
          <PaperPart key={side} place={{ part: side }}>
            <PaperParty side={side} party={contract[side]} />
          </PaperPart>
        ))}
      </div>
    );
  }
  if (section === "signatures") {
    return (
      <PaperPart place={{ part: "signatures" }}>
        <PaperSignatures contract={contract} />
      </PaperPart>
    );
  }
  if (section === "introduction") {
    return (
      <PaperPart place={{ part: "background" }}>
        <PaperIntroduction contract={contract} />
      </PaperPart>
    );
  }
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
    const missing = startsOn ? "endsOn" : "startsOn";
    return contract.isDraft ? (
      <PaperPart place={{ part: missing }}>
        <p>
          <MissingMark>{t(`contracts.${missing}`)}</MissingMark>
        </p>
      </PaperPart>
    ) : null;
  }
  return (
    <PaperPart place={{ part: "startsOn" }}>
      <p>
        <time dateTime={startsOn}>{day(startsOn)}</time> –{" "}
        <time dateTime={endsOn}>{day(endsOn)}</time>
      </p>
    </PaperPart>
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
      <PaperPart key={field} place={{ part: field }}>
        <div>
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
      </PaperPart>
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
