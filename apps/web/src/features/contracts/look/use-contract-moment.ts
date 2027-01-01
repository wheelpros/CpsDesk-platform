import { useTranslation } from "react-i18next";
import { useAgency } from "@/shared/agency/agency-context";
import { formatDateTime } from "@/shared/lib/time/dates";

/** When something happened to a contract, on the agency's clock as its paper says it. */
export function useContractMoment(): (iso: string) => string {
  const { i18n } = useTranslation();
  const { timeZone } = useAgency();
  return (iso) => formatDateTime(iso, i18n.language, timeZone);
}
