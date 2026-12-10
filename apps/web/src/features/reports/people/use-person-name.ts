import type { ReportPerson } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";

/** Someone's name, or that they have left once their account is deleted. */
export function usePersonName() {
  const { t } = useTranslation();
  return (person: Pick<ReportPerson, "name">) => person.name ?? t("reports.formerMember");
}
