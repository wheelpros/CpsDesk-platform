import type { FormClients, FormDetail } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCan, useSignedInUser } from "@/features/auth/use-session";
import { Button } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/page-header";
import { BRAND_TINT, clientTint } from "../common/form-tint";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { ReviewNote } from "../reader/form-reader";
import { BuilderContext } from "./builder-context";
import { DetailsStep } from "./steps/details-step";
import type { FormDraft } from "./draft/draft";
import { loadDraft, type DraftSlot } from "./draft/draft-storage";
import { FixBar } from "./checks/fix-bar";
import { PreviewStep } from "./preview/preview-step";
import { QuestionsStep } from "./questions/questions-step";
import { ReadinessRing } from "./checks/readiness-ring";
import { StepNav } from "./steps/step-nav";
import { StepTabs } from "./steps/step-tabs";
import { useBuilder } from "./use-builder";
import { useKeepDraft } from "./draft/use-keep-draft";
import { useSendForm } from "./use-send-form";

interface FormBuilderProps {
  clients: FormClients["items"];
  initial: FormDraft;
  /** The form being edited, or nothing for a new one. */
  editing?: FormDetail;
  /** Names this piece of work in the browser's storage. */
  what: string;
}

/** Building a form in three steps: its details, its questions, then a look before sending. */
export function FormBuilder({ clients, initial, editing, what }: FormBuilderProps) {
  const user = useSignedInUser();
  // Set once: a refresh of the form must not change the work in progress.
  const [slot] = useState<DraftSlot>({ userId: user.id, what, version: editing?.version ?? null });
  const [origin] = useState(initial);
  const [restored] = useState(() => loadDraft(slot));
  const [round, setRound] = useState(0);
  const kept = round === 0 ? restored : null;
  return (
    <BuilderWork
      key={round}
      clients={clients}
      origin={origin}
      start={kept ?? origin}
      editing={editing}
      slot={slot}
      onStartOver={kept ? () => setRound(round + 1) : undefined}
    />
  );
}

interface BuilderWorkProps {
  clients: FormClients["items"];
  origin: FormDraft;
  start: FormDraft;
  editing?: FormDetail;
  slot: DraftSlot;
  /** Given when unsent work was brought back. */
  onStartOver?: () => void;
}

function BuilderWork({ clients, origin, start, editing, slot, onStartOver }: BuilderWorkProps) {
  const { t } = useTranslation();
  const reviews = useCan()("forms.review");
  const builder = useBuilder(start);
  const { isDirty, release } = useKeepDraft(slot, origin, builder.draft);
  const send = useSendForm({ draft: builder.draft, version: slot.version, editing, release });
  const { draft, step } = builder;
  return (
    <BuilderContext value={builder}>
      <section className="flex min-h-[calc(100dvh-6rem)] flex-col">
        <PageHeader
          className="flex-nowrap items-center gap-3 tablet:gap-5"
          title={t(editing ? "forms.builder.editTitle" : "forms.builder.newTitle")}
          description={t(reviews ? "forms.builder.direct" : "forms.builder.viaReview")}
          back={{ to: "/forms", label: t("forms.builder.back") }}
          actions={<ReadinessRing percent={builder.readiness} />}
        />
        {onStartOver && <RestoredNote onStartOver={onStartOver} />}
        {editing?.reviewNote && (
          <div className="mx-auto mb-4 w-full max-w-190">
            <ReviewNote note={editing.reviewNote} />
          </div>
        )}
        <div
          className="mx-auto flex w-full max-w-190 flex-1 flex-col gap-4"
          style={draft.clientId ? clientTint(draft.clientId) : BRAND_TINT}
        >
          <StepTabs />
          {step === 1 && (
            <DetailsStep
              clients={clients}
              lockedClient={editing?.released ? editing.client.name : undefined}
            />
          )}
          {step === 2 && <QuestionsStep />}
          {step === 3 && (
            <PreviewStep
              clientName={
                clients.find(({ id }) => id === draft.clientId)?.name ?? editing?.client.name ?? ""
              }
              reviews={reviews}
            />
          )}
          <FixBar />
          <StepNav
            sendLabel={t(reviews ? "forms.builder.send" : "forms.builder.sendForReview")}
            onSend={() => send.mutate()}
            isSending={send.isPending}
          />
        </div>
      </section>
      <LeaveDialog when={isDirty} title={t("forms.leave.title")} body={t("forms.leave.body")} />
    </BuilderContext>
  );
}

function RestoredNote({ onStartOver }: { onStartOver: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto mb-4 flex w-full max-w-190 flex-wrap items-center justify-between gap-2 rounded-control bg-brand-soft py-2 ps-3.5 pe-2 text-[13px]">
      <p role="status">{t("forms.builder.restored")}</p>
      <Button variant="ghost" size="sm" className="h-11 tablet:h-8" onClick={onStartOver}>
        {t("forms.builder.startOver")}
      </Button>
    </div>
  );
}
