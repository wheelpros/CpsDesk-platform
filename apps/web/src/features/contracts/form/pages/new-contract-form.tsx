import type { ContractParties } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { FormAlert } from "@/shared/ui/form-alert";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { useUnsavedWork } from "@/shared/ui/use-unsaved-work";
import { contractsApi } from "../../data/contracts-api";
import { contractQuery } from "../../data/contracts-queries";
import { CloseLink } from "../close-link";
import { newDraft, type ContractStart } from "../draft/contract-draft";
import type { ChosenClient } from "../draft/contract-form-context";
import { ClientQuestion } from "../questions/client-question";
import type { ContractStep } from "../steps/contract-steps";
import { StepButtons } from "../steps/step-buttons";
import { StepLayout } from "../steps/step-layout";
import { StepQuestion } from "../steps/step-question";

interface NewContractFormProps {
  parties: ContractParties;
  start: ContractStart;
  onPick: (client: ChosenClient) => void;
}

/** Both sides' details, before the draft exists. Any other question makes it first. */
export function NewContractForm({ parties, start, onPick }: NewContractFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [first] = useState(() => newDraft(parties, start));
  const [draft, setDraft] = useState(first);
  const work = useUnsavedWork(draft !== first);
  const creating = useMutation({
    mutationFn: async (step: ContractStep) => ({
      step,
      contract: await contractsApi.create(draft),
    }),
    onSuccess: ({ step, contract }) => {
      work.release();
      queryClient.setQueryData(contractQuery(contract.id).queryKey, contract);
      return navigate({
        to: "/documents/contracts/$id/edit",
        params: { id: contract.id },
        search: { step },
        replace: true,
      });
    },
  });
  const open = (step: ContractStep) => {
    if (step !== "client" && !creating.isPending) creating.mutate(step);
  };
  return (
    <StepLayout step="client" onStep={open} onSubmit={() => open("name")}>
      <StepQuestion step="client">
        <ClientQuestion client={parties.client} onPick={onPick} draft={draft} edit={setDraft} />
      </StepQuestion>
      {creating.isError && <FormAlert>{errorMessage(creating.error, t)}</FormAlert>}
      <StepButtons
        step="client"
        onStep={open}
        onNext={() => open("name")}
        canSkip={false}
        isMoving={creating.isPending}
        close={<CloseLink />}
        finish={null}
      />
      <LeaveDialog when={work.isUnsaved} />
    </StepLayout>
  );
}
