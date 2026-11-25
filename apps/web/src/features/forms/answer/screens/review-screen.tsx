import { Send } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { PAPER } from "@/features/forms/builder/paper";
import { AnswerLine } from "../answer-line";
import { LivePaper } from "../live-paper";
import { missingIn } from "../journey/progress";
import { useSectionState } from "../journey/section-map";
import type { AnswerFlow } from "../use-answer-flow";

/** More than this and the rest are only counted. */
const LISTED_MISSING = 5;

interface ReviewScreenProps {
  flow: AnswerFlow;
  onSend: () => void;
  isSending: boolean;
}

/** Everything once more before it is sent for good. */
export function ReviewScreen({ flow, onSend, isSending }: ReviewScreenProps) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto grid w-full max-w-170 content-start gap-4 pb-6">
      <div className="grid gap-1">
        <h2 className="text-[27px] font-bold tablet:text-[34px]">{t("forms.review.title")}</h2>
        <p className="text-ink/80">{t("forms.review.warning")}</p>
      </div>
      <StillNeeded flow={flow} />
      <div className={cn(PAPER, "p-2 tablet:p-4")}>
        {flow.sectioned ? <FoldedSections flow={flow} /> : <LivePaper flow={flow} />}
      </div>
      <div className="grid gap-2.5 tablet:flex">
        <Button
          className="h-13.5 rounded-2xl px-8 text-base tablet:order-2"
          disabled={isSending}
          aria-busy={isSending}
          onClick={onSend}
        >
          <Send className="rtl:-scale-x-100" aria-hidden />
          {t(isSending ? "forms.review.sending" : "forms.review.send")}
        </Button>
        <Button
          variant="secondary"
          className="h-13.5 rounded-2xl tablet:order-1"
          disabled={isSending}
          onClick={flow.back}
        >
          {t("forms.answer.back")}
        </Button>
      </div>
    </div>
  );
}

function StillNeeded({ flow }: { flow: AnswerFlow }) {
  const { t } = useTranslation();
  const missing = missingIn(flow.form, flow.answers);
  if (!missing.length) return null;
  const more = missing.length - LISTED_MISSING;
  return (
    <section className={cn(PAPER, "border-warn p-2 tablet:p-4")}>
      <h3 className="px-3 pt-2 pb-1 font-bold">
        {t("forms.review.needed", { count: missing.length })}
      </h3>
      <ul>
        {missing.slice(0, LISTED_MISSING).map((question) => (
          <li key={question.id}>
            <AnswerLine flow={flow} question={question} />
          </li>
        ))}
      </ul>
      {more > 0 && (
        <p className="px-3 pb-2 text-[13px] text-ink/80">{t("forms.more", { count: more })}</p>
      )}
    </section>
  );
}

function FoldedSections({ flow }: { flow: AnswerFlow }) {
  const stateOf = useSectionState();
  return flow.form.sections.map((section, i) => (
    <details key={i} className="border-b border-line last:border-0">
      <summary className="flex min-h-13 items-center justify-between gap-3 rounded-control px-3 hover:bg-nav-hover">
        <span className="min-w-0 truncate font-bold">
          <bdi>{section.title}</bdi>
        </span>
        <span className="shrink-0 text-[13px] text-ink/80">{stateOf(section, flow.answers)}</span>
      </summary>
      <ul className="pb-2">
        {section.questions.map((question) => (
          <li key={question.id}>
            <AnswerLine flow={flow} question={question} />
          </li>
        ))}
      </ul>
    </details>
  ));
}
