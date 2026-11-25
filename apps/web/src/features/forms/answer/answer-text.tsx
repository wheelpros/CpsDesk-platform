import { useTranslation } from "react-i18next";
import { isFilled, type Answer } from "./answers";

/** An answer in one run of text, or that there is none yet. */
export function AnswerText({ answer }: { answer: Answer | undefined }) {
  const { t } = useTranslation();
  if (answer === undefined || !isFilled(answer)) {
    return <span className="text-ink/80">{t("forms.answer.notYet")}</span>;
  }
  if (answer instanceof File) return <bdi>{answer.name}</bdi>;
  if (typeof answer === "string") return <bdi>{answer}</bdi>;
  return answer.map((choice, i) => (
    <span key={choice}>
      {i > 0 && t("forms.listSeparator")}
      <bdi>{choice}</bdi>
    </span>
  ));
}
