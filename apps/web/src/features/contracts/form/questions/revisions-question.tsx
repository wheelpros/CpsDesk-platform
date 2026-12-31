import type { Locale } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { REVISION_ROUNDS, roundsText } from "../../wording/standard-wording";
import { useTextsIn } from "../../wording/use-texts-in";
import { useTextEditor } from "../text/text-editor";
import { addSections, removeSection, writeField } from "../text/text-edits";
import { ChoiceChips } from "../parts/choice-chips";
import { SectionFields } from "../parts/section-fields";

const LEAVE_OUT = 0;

/** How many rounds of changes are included, or that the contract doesn't speak of them. */
export function RevisionsQuestion({ language }: { language: Locale }) {
  const { t } = useTranslation();
  const { text, edit } = useTextEditor();
  const words = useTextsIn(language);
  const isIn = text.sections.includes("revisions");
  const written = text.fields.revisionCount;
  const rounds = words && REVISION_ROUNDS.find((count) => roundsText(words, count) === written);

  function choose(count: number) {
    if (count === LEAVE_OUT) return edit(removeSection("revisions"));
    if (!words) return;
    edit((current) =>
      writeField("revisionCount", roundsText(words, count))(addSections(["revisions"])(current)),
    );
  }

  return (
    <>
      <ChoiceChips
        label={t("contracts.paper.fields.revisionCount")}
        value={isIn ? (rounds ?? null) : LEAVE_OUT}
        onChange={choose}
        chips={[
          ...REVISION_ROUNDS.map((count) => ({ value: count as number, label: count })),
          { value: LEAVE_OUT, label: t("contracts.form.leaveOut") },
        ]}
      />
      {isIn && <SectionFields section="revisions" />}
    </>
  );
}
