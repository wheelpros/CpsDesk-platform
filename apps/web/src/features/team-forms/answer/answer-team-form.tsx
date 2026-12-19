import type { TeamFormDetail } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { toast } from "@/shared/ui/sonner";
import { AnswerControl } from "../../forms/answer/controls/answer-control";
import { AnswerNote } from "../../forms/answer/controls/answer-note";
import { isMissing, questionsOf, type Answers } from "../../forms/answer/answers";
import { answerId } from "../../forms/answer/use-answer-flow";
import { QuestionKind } from "../../forms/common/question-kind";
import { teamApi, useRefreshTeamForms } from "../team-api";

export function AnswerTeamForm({ form }: { form: TeamFormDetail }) {
  const { t } = useTranslation();
  const refresh = useRefreshTeamForms();
  const [answers, setAnswers] = useState<Answers>({});
  const [confirm, setConfirm] = useState(false);
  const [tried, setTried] = useState(false);
  const submit = useMutation({
    mutationFn: () => teamApi.submit(form.id, answers),
    onSuccess: async () => {
      toast.success(t("teamForms.submitted"));
      await refresh();
      setConfirm(false);
    },
    onError: (error) => {
      setConfirm(false);
      toast.error(
        errorMessage(error, t, {
          409: "teamForms.conflict",
          413: "forms.answer.fileTooBig",
          415: "forms.answer.fileType",
        }),
      );
      if (error instanceof ApiRequestError && [403, 404, 409].includes(error.status))
        void refresh();
    },
  });
  const check = () => {
    setTried(true);
    const missing = questionsOf(form).find((q) => isMissing(q, answers));
    if (missing) document.getElementById(answerId(missing.id))?.focus();
    else setConfirm(true);
  };
  return (
    <>
      {form.sections.map((section, i) => (
        <FormCard key={i}>
          {section.title && (
            <h2 className="text-lg font-bold">
              <bdi>{section.title}</bdi>
            </h2>
          )}
          {section.questions.map((question) => {
            const { id } = question;
            const invalid = tried && isMissing(question, answers);
            return (
              <div key={id} className="grid min-w-0 gap-2">
                <p className="font-bold" id={"prompt-" + id}>
                  <bdi>{question.prompt}</bdi>
                </p>
                <QuestionKind question={question}>
                  <span>
                    {t(question.required ? "forms.question.required" : "forms.question.optional")}
                  </span>
                </QuestionKind>
                <AnswerControl
                  question={question}
                  value={answers[id]}
                  size="small"
                  labelledBy={"prompt-" + id}
                  invalid={invalid}
                  onProblem={(text) => toast.error(text)}
                  onChange={(value) => {
                    const next = { ...answers };
                    if (value === undefined) delete next[id];
                    else next[id] = value;
                    setAnswers(next);
                  }}
                />
                <AnswerNote questionId={id} text={invalid ? t("forms.answer.needed") : null} />
              </div>
            );
          })}
        </FormCard>
      ))}
      <Button className="justify-self-end" onClick={check} disabled={submit.isPending}>
        {t("teamForms.submit")}
      </Button>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t("teamForms.submit")}
        description={t("teamForms.submitHint")}
        confirmLabel={t("teamForms.submit")}
        cancelLabel={t("shared.cancel")}
        pending={submit.isPending}
        onConfirm={() => submit.mutate()}
        variant="primary"
      />
    </>
  );
}
