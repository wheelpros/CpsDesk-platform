/** The kinds of company a demo can be filled for. Matches DEMO_BUSINESS_TYPES in @cpsdesk/contracts. */
export const BUSINESS_TYPES = ["marketing_agency"] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];
