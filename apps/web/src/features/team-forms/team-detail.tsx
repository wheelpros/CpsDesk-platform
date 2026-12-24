import type { TeamFormDetail } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { LoadFailure } from "@/shared/ui/load-failure";
import { BRAND_TINT } from "../forms/common/form-tint";
import { QuestionSheet } from "../forms/reader/question-sheet";
import { AnswerTeamForm } from "./answer/answer-team-form";
import { DeleteTeamFormDialog } from "./manage/delete-team-form-dialog";
import { TeamFormStateDialog } from "./manage/team-form-state-dialog";
import { TeamResults } from "./results/team-results";
import { teamFormQuery } from "./team-api";

export function TeamDetail({ id }: { id: string }) {
  const { t } = useTranslation();
  const date = useFormatDate();
  const { data: form, isPending, error } = useQuery(teamFormQuery(id));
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
            {form.canManage && <ManageButtons form={form} />}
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

function ManageButtons({ form }: { form: TeamFormDetail }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [task, setTask] = useState<"state" | "delete" | null>(null);
  const close = () => setTask(null);
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={() => setTask("state")}>
        {t(form.closed ? "teamForms.reopen" : "teamForms.close")}
      </Button>
      <Button variant="secondary" onClick={() => setTask("delete")}>
        <Trash2 aria-hidden />
        {t("forms.action.delete")}
      </Button>
      {task === "state" && <TeamFormStateDialog form={form} onClose={close} />}
      {task === "delete" && (
        <DeleteTeamFormDialog
          form={form}
          onClose={close}
          onDeleted={() => navigate({ to: "/forms", search: { team: true } })}
        />
      )}
    </div>
  );
}
