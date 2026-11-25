import type { FormAnswer, FormQuestion } from "@cpsdesk/contracts";
import { Check, Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { sizeOf } from "@/shared/ui/file-list";

interface AnswerValueProps {
  question: FormQuestion;
  answer?: FormAnswer;
}

/** What was answered, as the question's type reads best. */
export function AnswerValue({ question, answer }: AnswerValueProps) {
  const { t } = useTranslation();
  if (!answer) return <p className="text-sm text-ink-muted">{t("forms.reader.noAnswer")}</p>;
  if (answer.file) return <AnswerFile file={answer.file} />;
  if (answer.choices) return <OptionList options={question.options} chosen={answer.choices} />;
  return (
    <p className="rounded-control bg-field px-3.5 py-2.5 text-sm whitespace-pre-line [overflow-wrap:anywhere]">
      <bdi>{answer.text}</bdi>
    </p>
  );
}

interface OptionListProps {
  options: readonly string[];
  chosen?: readonly string[];
}

export function OptionList({ options, chosen }: OptionListProps) {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-wrap gap-1.5">
      {options.map((option) => {
        const isChosen = chosen?.includes(option);
        return (
          <li
            key={option}
            className={cn(
              "inline-flex max-w-full items-center gap-1.5 rounded-control border border-line px-3 py-1.5 text-[13px] [overflow-wrap:anywhere]",
              isChosen ? "border-brand bg-brand-soft font-bold" : "text-ink-muted",
            )}
          >
            {isChosen && (
              <Check className="size-3.5 shrink-0" aria-label={t("forms.reader.chosen")} />
            )}
            <bdi>{option}</bdi>
          </li>
        );
      })}
    </ul>
  );
}

function AnswerFile({ file }: { file: NonNullable<FormAnswer["file"]> }) {
  const { t } = useTranslation();
  return (
    <a
      href={file.downloadUrl}
      className="inline-flex min-h-11 max-w-full items-center gap-2 justify-self-start rounded-control border border-line px-3.5 text-sm hover:bg-nav-hover"
    >
      <Download className="size-4 shrink-0" aria-hidden />
      <span className="truncate font-bold">
        <bdi>{file.name}</bdi>
      </span>
      <span className="shrink-0 text-xs text-ink-muted">{sizeOf(file.sizeBytes, t)}</span>
    </a>
  );
}
