import { FORM_OPTION_LIMIT, FORM_OPTION_MAX_LENGTH } from "@cpsdesk/contracts";
import { Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { LineInput } from "../../common/line-field";
import { useBuilderContext } from "../builder-context";
import { CheckNote } from "../checks/check-note";
import { fieldId, fieldKey, optionId, repeatedOption } from "../checks/checks";
import type { DraftQuestion } from "../draft/draft";
import { changeQuestion } from "../draft/draft-edits";

/** A checklist's options. Enter on one goes on to a new one. */
export function OptionEditor({ question }: { question: DraftQuestion }) {
  const { t } = useTranslation();
  const { draft, update, errorOf, fieldHandlers, focus } = useBuilderContext();
  const { options } = question;
  const name = fieldKey.options(question.key);
  const error = errorOf(name);
  const noteId = `${fieldId(name)}-note`;
  const repeated = repeatedOption(options);
  const isFull = options.length >= FORM_OPTION_LIMIT;
  const change = (next: string[]) => update(changeQuestion(draft, question.key, { options: next }));
  const add = () => {
    if (isFull) return;
    change([...options, ""]);
    focus(optionId(question.key, options.length));
  };
  return (
    <div role="group" aria-label={t("forms.builder.options")} className="grid gap-1.5">
      {options.map((option, i) => (
        <div key={i} className="flex items-center gap-0.5">
          <LineInput
            {...fieldHandlers(name)}
            id={optionId(question.key, i)}
            value={option}
            maxLength={FORM_OPTION_MAX_LENGTH}
            placeholder={t("forms.builder.option", { number: i + 1 })}
            aria-label={t("forms.builder.option", { number: i + 1 })}
            aria-invalid={Boolean(error) && (repeated < 0 ? i === 0 : i === repeated)}
            aria-describedby={error ? noteId : undefined}
            onChange={(event) => change(options.with(i, event.target.value))}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              add();
            }}
            className="min-h-11.5 text-base tablet:min-h-10 tablet:text-[15px]"
          />
          <Button
            variant="ghost"
            size="icon"
            className="size-11 shrink-0 tablet:size-10"
            aria-label={t("forms.builder.removeOption", { number: i + 1 })}
            disabled={options.length === 1}
            onClick={() => change(options.toSpliced(i, 1))}
          >
            <X aria-hidden />
          </Button>
        </div>
      ))}
      <CheckNote check={error} id={noteId} />
      {!isFull && (
        <Button variant="ghost" className="h-11 justify-self-start tablet:h-10" onClick={add}>
          <Plus aria-hidden />
          {t("forms.builder.addOption")}
        </Button>
      )}
    </div>
  );
}
