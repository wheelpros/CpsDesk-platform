import { FORM_QUESTION_TYPES } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { QUESTION_ICON } from "../../common/question-types";
import { useBuilderContext } from "../builder-context";

/** The four kinds of answer, for a question that goes in at `index`. */
export function KindPicker({ index }: { index: number }) {
  const { t } = useTranslation();
  const { audience, insertQuestion } = useBuilderContext();
  return (
    <div className="grid gap-2 tablet:grid-cols-4 tablet:gap-2.5">
      {FORM_QUESTION_TYPES.map((type) => {
        const Icon = QUESTION_ICON[type];
        return (
          <button
            key={type}
            type="button"
            onClick={() => insertQuestion(type, index)}
            className="grid min-h-15 grid-cols-[2.125rem_minmax(0,1fr)] items-center gap-x-3 rounded-2xl bg-[color-mix(in_srgb,var(--tint)_9%,var(--surface))] px-3.5 py-3 text-start hover:bg-[color-mix(in_srgb,var(--tint)_12%,var(--surface))] tablet:grid-cols-1 tablet:justify-items-center tablet:gap-y-1.5 tablet:px-2.5 tablet:py-5 tablet:text-center"
          >
            <Icon className="row-span-2 size-6 text-(--tint) tablet:row-span-1" aria-hidden />
            <span className="text-sm font-bold">{t(`forms.type.${type}`)}</span>
            <span className="text-[13px] text-ink/80">
              {t(
                type === "file" && audience === "team"
                  ? "teamForms.file"
                  : `forms.typeHint.${type}`,
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
