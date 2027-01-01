import { contractBlanks, type ContractDetail } from "@cpsdesk/contracts";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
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
import { FormPart } from "./parts/form-part";
import { PreviewButton } from "./preview-button";
import { ClientQuestion } from "./questions/client-question";
import { StepAnswers } from "./questions/step-answers";
import { DeliveryCard } from "./send/delivery-card";
import { FinishButton } from "./send/finish-button";
import { LeftToWrite } from "./send/left-to-write";
import { useDelivery } from "./send/use-delivery";
import type { ContractStep } from "./steps/contract-steps";
import { StepButtons } from "./steps/step-buttons";
import { StepLayout } from "./steps/step-layout";
import { StepQuestion } from "./steps/step-question";
import { useContractSteps } from "./steps/use-contract-steps";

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
  const steps = useContractSteps({ step, onStep, blanks });

  const editText = (change: TextEdit) =>
    edit((current) => ({ ...current, text: change(current.text) }));

  const paper = {
    ...draft,
    reference: contract.reference,
    signatures: [],
    signers: { agency: null, client: null },
    isDraft: true,
  };

  return (
    <ContractFormProvider value={{ draft, edit, client, marked: steps.marked }}>
      <TextEditorProvider value={{ text: draft.text, edit: editText, marked: steps.marked }}>
        <FormHeading
          title={t("contracts.form.editTitle")}
          description={
            <>
              <bdi>{titleOf(draft)}</bdi> · <span dir="ltr">{contract.reference}</span>
            </>
          }
          actions={<PreviewButton contract={paper} onEdit={steps.openPlace} />}
        />
        <StepLayout
          step={step}
          onStep={steps.goTo}
          unfinished={steps.unfinished}
          onSubmit={steps.moveOn}
        >
          <DraftProblem work={work} onReload={onReload} />
          <div ref={steps.container}>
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
                  <LeftToWrite blanks={blanks} onOpen={steps.openPlace} />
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
            onStep={steps.goTo}
            onNext={steps.moveOn}
            onSkip={steps.marked.length ? steps.skip : undefined}
            close={<CloseLink />}
            status={<DraftStatus work={work} />}
            finish={
              <FinishButton
                isComplete={!blanks.length}
                onFillIn={steps.openFirstBlank}
                delivery={delivery}
              />
            }
          />
        </StepLayout>
        <LeaveDialog when={() => work.state === "failed" && work.isPending()} />
      </TextEditorProvider>
    </ContractFormProvider>
  );
}
