export const REPORT_PAGE_TABS = ["activities", "endOfDay", "history"] as const;
export type ReportPageTab = (typeof REPORT_PAGE_TABS)[number];
