import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FORM_SECTION_TITLE_MAX_LENGTH } from "@cpsdesk/contracts";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { LineInput } from "../../common/line-field";
import { useBuilderContext } from "../builder-context";
import { CheckedField } from "../checks/checked-field";
import { fieldKey } from "../checks/checks";
import type { DraftSection } from "../draft/draft";
import { moveSection, removeSection, renameSection } from "../draft/draft-edits";
import { DeleteSectionDialog } from "./delete-section-dialog";
import { QuestionList } from "./question-list";

interface SectionCardProps {
  section: DraftSection;
  index: number;
}

/** A section: its questions when open, a line when closed. A simple form is one open card without a header. */
export function SectionCard({ section, index }: SectionCardProps) {
  const builder = useBuilderContext();
  const isOpen = !builder.sectioned || builder.section.key === section.key;
  return (
    <section className="min-w-0 rounded-[1.375rem] border border-line bg-surface">
      {builder.sectioned &&
        (isOpen ? (
          <OpenHeader section={section} index={index} />
        ) : (
          <ClosedHeader section={section} index={index} />
        ))}
      {isOpen && <QuestionList section={section} />}
    </section>
  );
}

function ClosedHeader({ section, index }: SectionCardProps) {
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

function OpenHeader({ section, index }: SectionCardProps) {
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

function SectionTools({ section, index }: SectionCardProps) {
  const { t } = useTranslation();
  const { draft, update, openSection } = useBuilderContext();
  const [isAsking, setIsAsking] = useState(false);

  const remove = (keepQuestions: boolean) => {
    setIsAsking(false);
    const next = removeSection(draft, section.key, keepQuestions);
    update(next);
    openSection(next.sections[Math.max(0, index - 1)]!.key);
    toast.warning(
      t(keepQuestions ? "forms.toast.sectionDeletedKept" : "forms.toast.sectionDeleted"),
    );
  };

  const tools = [
    {
      icon: ArrowUp,
      label: t("forms.builder.sectionUp"),
      off: index === 0,
      run: () => update(moveSection(draft, section.key, -1)),
    },
    {
      icon: ArrowDown,
      label: t("forms.builder.sectionDown"),
      off: index === draft.sections.length - 1,
      run: () => update(moveSection(draft, section.key, 1)),
    },
    {
      icon: Trash2,
      label: t("forms.builder.sectionDelete"),
      off: false,
      run: () => (section.questions.length ? setIsAsking(true) : remove(false)),
    },
  ];
  return (
    <div className="flex shrink-0">
      {tools.map(({ icon: Icon, label, off, run }) => (
        <Button
          key={label}
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label={label}
          title={label}
          disabled={off}
          onClick={run}
        >
          <Icon aria-hidden />
        </Button>
      ))}
      {isAsking && (
        <DeleteSectionDialog
          section={section}
          onClose={() => setIsAsking(false)}
          onKeep={() => remove(true)}
          onDelete={() => remove(false)}
        />
      )}
    </div>
  );
}
