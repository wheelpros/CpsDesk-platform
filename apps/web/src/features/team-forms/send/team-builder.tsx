import {
  FORM_TITLE_MAX_LENGTH,
  FORM_DESCRIPTION_MAX_LENGTH,
  type SendTeamForm,
} from "@cpsdesk/contracts";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { useAgencyToday } from "@/shared/agency/agency-context";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { useCloseGuard } from "@/shared/ui/use-close-guard";
import { Input } from "@/shared/ui/input";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { BuilderContext } from "../../forms/builder/builder-context";
import { CheckedField } from "../../forms/builder/checks/checked-field";
import { fieldKey, fieldId } from "../../forms/builder/checks/checks";
import { blankDraft, toInput, type FormDraft } from "../../forms/builder/draft/draft";
import { loadDraft, type DraftSlot } from "../../forms/builder/draft/draft-storage";
import { RestoredNote } from "../../forms/builder/draft/restored-note";
import { useKeepDraft } from "../../forms/builder/draft/use-keep-draft";
import { QuestionsStep } from "../../forms/builder/questions/questions-step";
import { useBuilder } from "../../forms/builder/use-builder";
import { BRAND_TINT } from "../../forms/common/form-tint";
import { teamApi, useRefreshTeamForms } from "../team-api";
import { AudiencePicker, recipients } from "./audience";

interface TeamBuilderProps {
  onBack: () => void;
  onSent: (id: string) => void;
}

/** Writing a form for the team. Unsent questions wait in this browser until it is opened again. */
export function TeamBuilder(props: TeamBuilderProps) {
  const user = useSignedInUser();
  const [slot] = useState<DraftSlot>({ userId: user.id, what: "team", version: null });
  const [origin] = useState(blankDraft);
  const [restored, setRestored] = useState(() => loadDraft(slot));
  return (
    <BuilderWork
      key={restored ? "restored" : "blank"}
      {...props}
      slot={slot}
      origin={origin}
      start={restored ?? origin}
      onStartOver={restored ? () => setRestored(null) : undefined}
    />
  );
}

interface BuilderWorkProps extends TeamBuilderProps {
  slot: DraftSlot;
  origin: FormDraft;
  start: FormDraft;
  /** Given when unsent work was brought back. */
  onStartOver?: () => void;
}

function BuilderWork({ onBack, onSent, slot, origin, start, onStartOver }: BuilderWorkProps) {
  const { t } = useTranslation();
  const today = useAgencyToday();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const builder = useBuilder(start, "team");
  const { draft, update } = builder;
  const { isDirty, release } = useKeepDraft(slot, origin, draft);
  const leaving = { title: t("forms.leave.title"), body: t("forms.leave.body") };
  const guard = useCloseGuard({ changed: isDirty(), close: onBack, ...leaving });
  const [audience, setAudience] = useState<SendTeamForm["audience"]>({
    everyone: false,
    userIds: [],
    roles: [],
  });
  const [date, setDate] = useState("");
  const [confirm, setConfirm] = useState(false);
  const refresh = useRefreshTeamForms();
  const people = useQuery({ queryKey: ["team-forms", "people"], queryFn: teamApi.people });
  const selected = recipients(people.data?.items ?? [], audience);
  const create = useMutation({
    mutationFn: () =>
      teamApi.create({ ...toInput(draft), audience, dueDate: date || null, idempotencyKey }),
    onSuccess: (form) => {
      release();
      toast.success(t("teamForms.sent"));
      void refresh(form);
      onSent(form.id);
    },
    onError: (error) => {
      setConfirm(false);
      toast.error(errorMessage(error, t, { 409: "teamForms.noPeople" }));
    },
  });
  return (
    <BuilderContext.Provider value={builder}>
      <div className="mx-auto max-w-3xl" style={BRAND_TINT}>
        <PageHeader
          title={t("teamForms.new")}
          actions={
            <Button variant="secondary" onClick={guard.requestClose}>
              {t("shared.cancel")}
            </Button>
          }
        />
        {onStartOver && <RestoredNote onStartOver={onStartOver} />}
        <div className="grid gap-6">
          <FormCard>
            <label className="font-bold" htmlFor={fieldId(fieldKey.title)}>
              {t("forms.builder.name")}
            </label>
            <CheckedField name={fieldKey.title}>
              {(control) => (
                <Input
                  {...control}
                  dir="auto"
                  aria-required
                  maxLength={FORM_TITLE_MAX_LENGTH}
                  value={draft.title}
                  onChange={(e) => update({ ...draft, title: e.target.value })}
                />
              )}
            </CheckedField>
            <label className="font-bold" htmlFor="team-description">
              {t("teamForms.description")}
            </label>
            <Textarea
              id="team-description"
              dir="auto"
              maxLength={FORM_DESCRIPTION_MAX_LENGTH}
              value={draft.description}
              onChange={(e) => update({ ...draft, description: e.target.value })}
            />
            <label className="font-bold" htmlFor="team-due">
              {t("teamForms.due")}
            </label>
            <DatePicker
              id="team-due"
              min={today}
              placeholder={t("teamForms.noDue")}
              value={date}
              onChange={setDate}
              clearLabel={t("teamForms.clear")}
            />
          </FormCard>
          {people.isError ? (
            <LoadFailure error={people.error} />
          ) : people.data ? (
            <AudiencePicker people={people.data.items} value={audience} change={setAudience} />
          ) : (
            <p role="status">{t("loading")}</p>
          )}
          <QuestionsStep />
          <Button
            className="justify-self-end"
            disabled={!selected.length || create.isPending}
            onClick={() => {
              if (builder.readyToSend()) setConfirm(true);
            }}
          >
            {t("teamForms.send")}
          </Button>
        </div>
        <ConfirmDialog
          open={confirm}
          onOpenChange={setConfirm}
          title={t("teamForms.send")}
          description={t("teamForms.confirm", { number: selected.length })}
          cancelLabel={t("shared.cancel")}
          confirmLabel={t("teamForms.send")}
          pending={create.isPending}
          variant="primary"
          onConfirm={() => create.mutate()}
        >
          <p className="max-h-32 overflow-auto text-sm wrap-anywhere">
            {selected.map((p, i) => (
              <span key={p.id}>
                {i > 0 && t("forms.listSeparator")}
                <bdi>{p.name}</bdi>
              </span>
            ))}
          </p>
        </ConfirmDialog>
        {guard.question}
        <LeaveDialog when={isDirty} {...leaving} />
      </div>
    </BuilderContext.Provider>
  );
}
