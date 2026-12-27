import type { DemoBusinessType } from "../../schema";

/** The kinds of company that have sample data. */
export const BUSINESS_TYPES = [
  "marketing_agency",
  "creative_studio",
  "consultancy",
  "accounting",
  "law_firm",
  "architecture",
] as const satisfies readonly DemoBusinessType[];
export type BusinessType = (typeof BUSINESS_TYPES)[number];
