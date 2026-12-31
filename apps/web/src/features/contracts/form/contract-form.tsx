import { contractBlanks, type ContractDetail } from "@cpsdesk/contracts";
import { Send } from "lucide-react";
import { useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { nextStep } from "@/shared/ui/form-steps/steps";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { useContractTitle } from "../look/use-contract-title";
import { CloseLink } from "./close-link";
import { ContractFormProvider } from "./draft/contract-form-context";
import { DraftProblem, DraftStatus } from "./draft/draft-status";
import { TextEditorProvider } from "./text/text-editor";
import type { TextEdit } from "./text/text-edits";
import { useContractDraft } from "./draft/use-contract-draft";
import { usePickClient } from "./draft/use-pick-client";
import { FormHeading } from "./form-heading";
import type { ContractPlace } from "./parts/contract-place";
import { FormPart } from "./parts/form-part";
import { PreviewButton } from "./preview-button";
import { ClientQuestion } from "./questions/client-question";
import { StepAnswers } from "./questions/step-answers";
import { DeliveryCard } from "./send/delivery-card";
import { MissingList } from "./send/missing-list";
import { useDelivery } from "./send/use-delivery";
import { CONTRACT_STEPS, stepOf, type ContractStep } from "./steps/contract-steps";
import { StepButtons } from "./steps/step-buttons";
import { StepLayout } from "./steps/step-layout";
import { StepQuestion } from "./steps/step-question";
import { useMarkedBlanks } from "./steps/use-marked-blanks";

interface ContractFormProps {
  contract: ContractDetail;
  step: ContractStep;
  onStep: (step: ContractStep) => void;
  /** Starts again from what is saved now. */
  onReload: () => void;
}

/** A contract written one question at a time, saved as it is typed. */
export function ContractForm({ contract, step, onStep, onReload }: ContractFormProps) {
  const { t } = useTranslation();
  const titleOf = useContractTitle();
  const work = useContractDraft(contract);
  const { draft, edit } = work;
  const { client, pick } = usePickClient(contract.client, edit);
  const delivery = useDelivery(contract, work);
  const blanks = useMemo(() => contractBlanks("written", draft), [draft]);
  const marks = useMarkedBlanks(step, blanks);
  const missing = useRef<HTMLDivElement>(null);

  const editText = (change: TextEdit) =>
    edit((current) => ({ ...current, text: change(current.text) }));

  function goTo(next: ContractStep) {
    marks.clear();
    onStep(next);
  }

  function openPlace(place: ContractPlace) {
    marks.goTo(place);
    onStep(stepOf(place));
  }

  function moveOn() {
    const next = nextStep(CONTRACT_STEPS, step);
    if (next && !marks.markHere()) goTo(next);
  }

  function send() {
    if (blanks.length) missing.current?.querySelector("button")?.focus();
    else delivery.send();
  }

  const paper = {
    ...draft,
    reference: contract.reference,
    signatures: [],
    signers: { agency: null, client: null },
    isDraft: true,
  };

  return (
    <ContractFormProvider value={{ draft, edit, client, marked: marks.marked }}>
      <TextEditorProvider value={{ text: draft.text, edit: editText, marked: marks.marked }}>
        <FormHeading
          title={t("contracts.form.editTitle")}
          description={
            <>
              <bdi>{titleOf(draft)}</bdi> · <span dir="ltr">{contract.reference}</span>
            </>
          }
          actions={<PreviewButton contract={paper} onEdit={openPlace} />}
        />
        <StepLayout step={step} onStep={goTo} onSubmit={moveOn}>
          <DraftProblem work={work} onReload={onReload} />
          <div ref={marks.container}>
            <StepQuestion step={step}>
              {step === "client" && (
                <ClientQuestion
                  client={client}
                  onPick={pick}
                  locked={contract.released}
                  draft={draft}
                  edit={edit}
                />
              )}
              {step === "send" && (
                <>
                  <div ref={missing}>
                    <MissingList blanks={blanks} onOpen={openPlace} />
                  </div>
                  <FormPart part="signatures">
                    <DeliveryCard state={delivery} />
                  </FormPart>
                </>
              )}
              {step !== "client" && step !== "send" && (
                <StepAnswers step={step} language={draft.language} />
              )}
            </StepQuestion>
          </div>
          <StepButtons
            step={step}
            onStep={goTo}
            onNext={moveOn}
            canSkip={marks.isMarked && marks.marked.length > 0}
            close={<CloseLink />}
            status={<DraftStatus work={work} />}
            finish={
              <Button
                key="send"
                type="button"
                onClick={send}
                disabled={delivery.isSending || !delivery.canSend}
                aria-busy={delivery.isSending}
              >
                <Send aria-hidden className="rtl:-scale-x-100" />
                {t("contracts.form.send.submit")}
              </Button>
            }
          />
        </StepLayout>
        <LeaveDialog when={() => work.state === "failed" && work.isPending()} />
      </TextEditorProvider>
    </ContractFormProvider>
  );
}
