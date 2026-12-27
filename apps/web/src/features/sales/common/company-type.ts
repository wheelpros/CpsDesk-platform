import type { DemoRequest } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";

/** The kind of company they chose, or that none of them fitted. */
export function useCompanyType() {
  const { t } = useTranslation();
  return ({ businessType }: Pick<DemoRequest, "businessType">) =>
    t(`sales.types.${businessType ?? "other"}`);
}
