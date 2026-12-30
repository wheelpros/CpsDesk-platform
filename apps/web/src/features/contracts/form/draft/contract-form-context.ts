import type { ContractBlank, ContractDraft } from "@cpsdesk/contracts";
import { createContext, useContext } from "react";

export interface ChosenClient {
  id: string;
  name: string;
}

/** The contract being written, for the steps that ask about more than its wording. */
export interface ContractFormContext {
  draft: ContractDraft;
  edit: (change: (draft: ContractDraft) => ContractDraft) => void;
  client: ChosenClient;
  /** What is marked as missing in the step on show. */
  marked: readonly ContractBlank[];
}

const FormContext = createContext<ContractFormContext | null>(null);
export const ContractFormProvider = FormContext.Provider;

export function useContractForm(): ContractFormContext {
  const form = useContext(FormContext);
  if (!form) throw new Error("useContractForm outside ContractFormProvider");
  return form;
}
