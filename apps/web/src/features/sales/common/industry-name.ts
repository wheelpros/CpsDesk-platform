import type { DemoRequest } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";

/** The visitor's industry, or that they didn't say. */
export function useIndustryName() {
  const { t } = useTranslation();
  return ({ industry }: Pick<DemoRequest, "industry">) =>
    t(industry ? `sales.industries.${industry}` : "sales.noIndustry");
}
