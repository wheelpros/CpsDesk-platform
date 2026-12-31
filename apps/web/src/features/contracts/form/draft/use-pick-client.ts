import type { ContractDraft } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { contractsApi } from "../../data/contracts-api";
import type { ChosenClient } from "./contract-form-context";

/** Moves the contract to another client, with that client's details in place of the last one's. */
export function usePickClient(
  first: ChosenClient,
  edit: (change: (draft: ContractDraft) => ContractDraft) => void,
) {
  const { t } = useTranslation();
  const [client, setClient] = useState(first);
  const parties = useMutation({
    mutationFn: contractsApi.parties,
    onSuccess: (found) => {
      setClient(found.client);
      edit((draft) => ({
        ...draft,
        clientId: found.client.id,
        secondParty: found.secondParty,
      }));
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });
  return {
    client,
    pick: ({ id }: ChosenClient) => id !== client.id && parties.mutate(id),
  };
}
