import type { ContractDetail, ContractDraft } from "@cpsdesk/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import { useSaveAsTyped } from "@/shared/hooks/use-save-as-typed";
import { ApiRequestError } from "@/shared/lib/api";
import { contractsApi } from "../../data/contracts-api";
import { contractQuery, useRefreshContracts } from "../../data/contracts-queries";
import { draftOf } from "./contract-draft";

/** A contract as it is being written, saved shortly after each change. */
export function useContractDraft(contract: ContractDetail) {
  const queryClient = useQueryClient();
  const refresh = useRefreshContracts();
  const [draft, setDraft] = useState(() => draftOf(contract));
  /** Each save answers with the version the next one starts from. */
  const version = useRef(contract.version);

  const take = useCallback(
    (saved: ContractDetail) => {
      version.current = saved.version;
      queryClient.setQueryData(contractQuery(saved.id).queryKey, saved);
    },
    [queryClient],
  );

  const saving = useSaveAsTyped<ContractDraft>({
    value: draft,
    save: async (latest) => {
      take(await contractsApi.update(contract.id, { ...latest, version: version.current }));
    },
    onLeft: refresh,
  });
  const { flush, close } = saving;

  /** Waits for the last change to be in, and names the version it made. */
  const settle = useCallback(async () => {
    await flush();
    return version.current;
  }, [flush]);

  return {
    draft,
    edit: useCallback((change: (draft: ContractDraft) => ContractDraft) => setDraft(change), []),
    settle,
    flush,
    /** Goes on from a version made some other way than by typing. */
    take,
    close,
    state: saving.state,
    error: saving.error,
    isPending: saving.isPending,
    /** Someone else saved it first. Nothing typed here can be saved until it is loaded again. */
    isStale: saving.error instanceof ApiRequestError && saving.error.status === 409,
  };
}
export type ContractDraftState = ReturnType<typeof useContractDraft>;
