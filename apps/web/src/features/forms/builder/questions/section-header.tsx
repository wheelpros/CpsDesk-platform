import { useTranslation } from "react-i18next";
import { FORM_SECTION_TITLE_MAX_LENGTH } from "@cpsdesk/contracts";
import { LineInput } from "../../common/line-field";
import { useBuilderContext } from "../builder-context";
import { CheckedField } from "../checks/checked-field";
import { fieldKey } from "../checks/checks";
import type { DraftSection } from "../draft/draft";
import { renameSection } from "../draft/draft-edits";
import { SectionTools } from "./section-tools";

export interface SectionHeaderProps {
  section: DraftSection;
  index: number;
}

/* A section's header: a line that opens it, or its title and tools once open. */

export function ClosedHeader({ section, index }: SectionHeaderProps) {
  const { t } = useTranslation();
  const { openSection, outstanding } = useBuilderContext();
  const needsFix = outstanding.some((check) => check.sectionKey === section.key);
  return (
    <h2>
      <button
        type="button"
        aria-expanded={false}
        onClick={() => openSection(section.key)}
        className="flex min-h-16 w-full items-center gap-3 rounded-[1.375rem] px-3.5 py-2 text-start hover:bg-nav-hover"
      >
        <SectionNumber index={index} />
        <span
          className="min-w-0 flex-1 truncate text-[15px] font-bold"
          title={section.title || undefined}
        >
          <bdi>{section.title || t("forms.builder.untitledSection")}</bdi>
        </span>
        <span className="shrink-0 text-[13px] text-ink-muted">
          {t("forms.questionCount", { count: section.questions.length })}
        </span>
        {needsFix && (
          <span className="shrink-0 text-[13px] text-danger">
            {t("forms.builder.steps.needsFix")}
          </span>
        )}
      </button>
    </h2>
  );
}

export function OpenHeader({ section, index }: SectionHeaderProps) {
  const { t } = useTranslation();
  const { draft, update } = useBuilderContext();
  return (
    <header className="flex items-start gap-1.5 px-3.5 pt-3">
      <span className="grid h-11.5 place-items-center">
        <SectionNumber index={index} />
      </span>
      <CheckedField name={fieldKey.section(section.key)} className="flex-1">
        {(control) => (
          <LineInput
            {...control}
            value={section.title}
            maxLength={FORM_SECTION_TITLE_MAX_LENGTH}
            placeholder={t("forms.builder.nameSection")}
            aria-label={t("forms.builder.sectionTitle")}
            onChange={(event) => update(renameSection(draft, section.key, event.target.value))}
            className="min-h-11.5 text-lg font-bold"
          />
        )}
      </CheckedField>
      <SectionTools section={section} index={index} />
    </header>
  );
}

function SectionNumber({ index }: { index: number }) {
  return (
    <span className="grid size-7.5 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--tint)_14%,var(--surface))] text-[13px] font-bold tabular-nums">
      {index + 1}
    </span>
  );
}
