import { REPORT_STATUS_FILTERS, type TeamReportsQuery } from "@cpsdesk/contracts";
import { z } from "zod";
import { daysOf, timeSearch } from "@/shared/ui/filters/time-range";

export const REPORT_TABS = ["mine", "team", "templates"] as const;
export type ReportTab = (typeof REPORT_TABS)[number];

/** The tab and the Team list's filters as they sit in the address, so a reload keeps them. */
export const reportsSearchSchema = z.object({
  tab: z.enum(REPORT_TABS).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
  q: z.string().max(150).optional().catch(undefined),
  person: z.uuid().optional().catch(undefined),
  status: z.enum(REPORT_STATUS_FILTERS).optional().catch(undefined),
  ...timeSearch,
});
export type ReportsSearch = z.infer<typeof reportsSearchSchema>;

const FILTER_KEYS = ["person", "status", "time"] as const;

export const activeFilters = (search: ReportsSearch) =>
  FILTER_KEYS.filter((key) => search[key] !== undefined).length;

/** What the API is asked for the filters in the address. `today` is the agency's day. */
export const teamQueryOf = (search: ReportsSearch, today: string): TeamReportsQuery => ({
  page: search.page ?? 1,
  search: search.q?.trim() || undefined,
  person: search.person,
  status: search.status,
  ...daysOf(search, today),
});
