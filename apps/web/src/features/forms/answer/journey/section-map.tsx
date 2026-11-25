import type { FormSection } from "@cpsdesk/contracts";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { isFilled, isMissing, type Answers } from "../answers";
import type { AnswerFlow } from "../use-answer-flow";

interface SectionLineProps {
  section: FormSection;
  index: number;
  answers: Answers;
}

export function useSectionState() {
  const { t } = useTranslation();
  return ({ questions }: FormSection, answers: Answers) =>
    questions.some((question) => isMissing(question, answers))
      ? t("forms.progress.of", {
          done: questions.filter(({ id }) => isFilled(answers[id])).length,
          total: questions.length,
        })
      : t("forms.progress.done");
}

/** A section's number, name and how much of it is answered. */
export function SectionLine({ section, index, answers }: SectionLineProps) {
  const stateOf = useSectionState();
  const isDone = !section.questions.some((question) => isMissing(question, answers));
  return (
    <span className="flex min-w-0 items-center gap-2.5 text-start">
      <span
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-[13px] font-bold tabular-nums",
          isDone && "bg-success text-on-solid",
        )}
      >
        {isDone ? <Check className="size-4" aria-hidden /> : index + 1}
      </span>
      <span className="min-w-0 flex-1 truncate font-bold" title={section.title ?? undefined}>
        <bdi>{section.title}</bdi>
      </span>
      <span className="shrink-0 text-[13px] text-ink/80">{stateOf(section, answers)}</span>
    </span>
  );
}

interface SectionMapProps {
  flow: AnswerFlow;
  onPick?: () => void;
}

/** Every section, with the questions of the one being answered. */
export function SectionMap({ flow, onPick }: SectionMapProps) {
  return (
    <ol className="grid gap-1">
      {flow.form.sections.map((section, i) => {
        const isHere = flow.stage === "ask" && flow.step === i;
        return (
          <li key={i}>
            <button
              type="button"
              aria-current={isHere ? "step" : undefined}
              onClick={() => {
                onPick?.();
                flow.goTo(i);
              }}
              className="min-h-13 w-full rounded-control px-2.5 py-2 hover:bg-nav-hover aria-[current=step]:bg-brand-soft"
            >
              <SectionLine section={section} index={i} answers={flow.answers} />
            </button>
            {isHere && <QuestionLinks flow={flow} section={section} onPick={onPick} />}
          </li>
        );
      })}
    </ol>
  );
}

function QuestionLinks({ flow, section, onPick }: SectionMapProps & { section: FormSection }) {
  return (
    <ul className="my-1 ms-6 border-s-2 border-line ps-2">
      {section.questions.map(({ id, prompt }) => (
        <li key={id}>
          <button
            type="button"
            title={prompt}
            onClick={() => {
              onPick?.();
              flow.goToQuestion(id);
            }}
            className="flex min-h-11 w-full min-w-0 items-center gap-2 rounded-control px-2.5 text-start text-sm hover:bg-nav-hover tablet:min-h-9"
          >
            <span className="min-w-0 flex-1 truncate">
              <bdi>{prompt}</bdi>
            </span>
            {isFilled(flow.answers[id]) && (
              <Check className="size-4 shrink-0 text-success" aria-hidden />
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
