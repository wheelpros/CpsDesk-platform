import type { TeamFormDetail } from "@cpsdesk/contracts";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { LoadFailure } from "@/shared/ui/load-failure";
import { toast } from "@/shared/ui/sonner";
import { BRAND_TINT } from "../forms/common/form-tint";
import { QuestionSheet } from "../forms/reader/question-sheet";
import { AnswerTeamForm } from "./answer/answer-team-form";
import { DeleteTeamFormButton } from "./delete-team-form-button";
import { TeamResults } from "./results/team-results";
import { teamApi, useRefreshTeamForms } from "./team-api";

export function TeamDetail({ id }: { id: string }) {
  const { t } = useTranslation();
  const date = useFormatDate();
  const {
    data: form,
    isPending,
    error,
  } = useQuery({ queryKey: ["team-forms", "detail", id], queryFn: () => teamApi.open(id) });
  return (
    <section className="mx-auto grid max-w-3xl gap-5 wrap-anywhere" style={BRAND_TINT}>
      <Button variant="ghost" className="justify-self-start" asChild>
        <Link to="/forms" search={{ team: true }}>
          <ArrowLeft aria-hidden className="rtl:rotate-180" />
          {t("teamForms.title")}
        </Link>
      </Button>
      {isPending ? (
        <p role="status">{t("loading")}</p>
      ) : error ? (
        <LoadFailure error={error} />
      ) : (
        <>
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid min-w-0 gap-2">
              <h1 className="text-2xl font-extrabold">
                <bdi>{form.title}</bdi>
              </h1>
              <p className="text-sm text-ink-muted">
                <bdi>{form.sender}</bdi> · {t(form.closed ? "teamForms.closed" : "teamForms.open")}
                {form.dueDate && (
                  <> · {t("teamForms.dueOn", { date: date(form.dueDate + "T12:00:00") })}</>
                )}
              </p>
            </div>
            {form.canManage && (
              <div className="flex flex-wrap gap-2">
                <StateButton form={form} />
                <DeleteTeamFormButton form={form} />
              </div>
            )}
          </header>
          {form.description && (
            <p className="whitespace-pre-line">
              <bdi>{form.description}</bdi>
            </p>
          )}
          {form.canAnswer ? (
            <AnswerTeamForm form={form} />
          ) : (
            <FormCard
              id="team-questions"
              title={t(form.answered ? "teamForms.mine" : "forms.builder.step.questions")}
            >
              <QuestionSheet sections={form.sections} answers={form.answers ?? undefined} />
            </FormCard>
          )}
          {form.canReadAll && <TeamResults form={form} />}
        </>
      )}
    </section>
  );
}

function StateButton({ form }: { form: TeamFormDetail }) {
  const { t } = useTranslation();
  const [confirm, setConfirm] = useState(false);
  const refresh = useRefreshTeamForms();
  const state = useMutation({
    mutationFn: () => teamApi.state(form.id, !form.closed),
    onSuccess: (changed) => {
      setConfirm(false);
      if (changed.closed) toast.warning(t("teamForms.closed"));
      else toast.success(t("teamForms.open"));
      void refresh(changed);
    },
    onError: (error) => {
      setConfirm(false);
      toast.error(errorMessage(error, t));
      void refresh();
    },
  });
  const label = t(form.closed ? "teamForms.reopen" : "teamForms.close");
  return (
    <>
      <Button variant="secondary" onClick={() => setConfirm(true)}>
        {label}
      </Button>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={label}
        description={t(form.closed ? "teamForms.reopenHint" : "teamForms.closeHint")}
        confirmLabel={label}
        cancelLabel={t("shared.cancel")}
        variant="primary"
        onConfirm={() => state.mutate()}
        pending={state.isPending}
      />
    </>
  );
}
