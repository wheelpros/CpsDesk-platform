export const COMPANY_TABS = ["company", "team"] as const;
export type CompanyTab = (typeof COMPANY_TABS)[number];
