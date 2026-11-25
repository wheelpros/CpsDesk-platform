import type { FormQuestion } from "@cpsdesk/contracts";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import type { Answer } from "../answers";
import { answerId } from "../use-answer-flow";
import type { AnswerControlProps } from "./answer-control";
import { noteIdOf } from "./answer-note";

const chosenIn = (answer: Answer | undefined) => (Array.isArray(answer) ? answer : []);

/** The choices after picking one, in the order the form lists them. */
export function toggleChoice(
  question: Pick<FormQuestion, "single" | "options">,
  answer: Answer | undefined,
  option: string,
): string[] {
  if (question.single) return [option];
  const chosen = chosenIn(answer);
  return question.options.filter((item) =>
    item === option ? !chosen.includes(option) : chosen.includes(item),
  );
}

/** A checklist as tiles: radio buttons when only one may be chosen. */
export function ChoiceTiles({
  question,
  value,
  onChange,
  labelledBy,
  invalid,
  size,
}: AnswerControlProps) {
  const { t } = useTranslation();
  const chosen = chosenIn(value);
  const id = answerId(question.id);
  return (
    <div className="grid gap-2.5">
      <div
        role={question.single ? "radiogroup" : "group"}
        aria-labelledby={labelledBy}
        aria-describedby={noteIdOf(question.id)}
        {...(question.single
          ? { "aria-required": question.required, "aria-invalid": invalid }
          : {})}
        className="grid gap-2.5 tablet:grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] tablet:gap-3"
      >
        {question.options.map((option, i) => (
          <label
            key={option}
            className={cn(
              "group relative flex min-h-14 items-center gap-3.5 rounded-2xl border-2 border-transparent px-4 py-3.5 text-base [overflow-wrap:anywhere] hover:border-[color-mix(in_srgb,var(--tint)_35%,var(--surface))] has-checked:border-(--tint) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus",
              size === "large" ? "bg-surface tablet:rounded-[1.25rem] tablet:p-4.5" : "bg-field",
            )}
          >
            <input
              // The first one carries the question's id, so it can be focused like any other field.
              id={i === 0 ? id : `${id}-${i}`}
              type={question.single ? "radio" : "checkbox"}
              name={id}
              checked={chosen.includes(option)}
              onChange={() => onChange(toggleChoice(question, value, option))}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
            {size === "large" && i < 26 && (
              <kbd
                aria-hidden
                className={cn(
                  "hidden size-7.5 shrink-0 place-items-center rounded-nav bg-field font-sans text-[13px] font-bold text-ink/80 group-has-checked:bg-brand group-has-checked:text-brand-ink tablet:grid",
                  question.single && "rounded-full",
                )}
              >
                {String.fromCharCode(65 + i)}
              </kbd>
            )}
            <span className="min-w-0 flex-1">
              <bdi>{option}</bdi>
            </span>
            <Check
              className="size-5 shrink-0 text-(--tint) opacity-0 group-has-checked:opacity-100"
              aria-hidden
            />
          </label>
        ))}
      </div>
      {question.single && !question.required && chosen.length > 0 && (
        <Button
          type="button"
          variant="ghost"
          className="h-11 justify-self-start"
          onClick={() => onChange(undefined)}
        >
          {t("forms.answer.clearChoice")}
        </Button>
      )}
    </div>
  );
}
