import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/current-locale";
import { contractTemplatesQuery } from "../data/contracts-queries";
import { emptyStart, type ContractStart } from "../form/draft/contract-draft";
import { isStarter, startFromStarter } from "./starter-templates";

interface LoadedStart {
  data: ContractStart | undefined;
  error: unknown;
}

/** What a new contract or template starts from: nothing, a starter, or a template of the agency's. */
export function useContractStart(template: string | undefined): LoadedStart {
  const { t } = useTranslation();
  const language = useLocale();
  const isSaved = Boolean(template) && !isStarter(template);
  const saved = useQuery({ ...contractTemplatesQuery, enabled: isSaved });
  if (isStarter(template)) {
    return { data: startFromStarter(template, language, t), error: null };
  }
  if (!isSaved) return { data: emptyStart(language), error: null };
  if (!saved.data) return { data: undefined, error: saved.error };
  // A template deleted since the link was made leaves an empty contract.
  const found = saved.data.items.find(({ id }) => id === template);
  return { data: found ?? emptyStart(language), error: null };
}
