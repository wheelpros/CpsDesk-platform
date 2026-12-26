import { staffRoleSchema, staffStatusSchema } from "@cpsdesk/contracts";
import { z } from "zod";
import type { StaffFilters } from "./staff-api";

/** The Staff list's filters as they sit in the address, so a reload or Back keeps them. */
export const staffSearchSchema = z.object({
  q: z.string().max(100).optional().catch(undefined),
  role: staffRoleSchema.optional().catch(undefined),
  department: z.uuid().optional().catch(undefined),
  status: staffStatusSchema.optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
});
export type StaffSearch = z.infer<typeof staffSearchSchema>;

const FILTER_KEYS = ["role", "department", "status"] as const;

/** How many filters are on, which the phone's button counts. */
export const activeFilters = (search: StaffSearch) =>
  FILTER_KEYS.filter((key) => search[key] !== undefined).length;

export const isFiltered = (search: StaffSearch) =>
  Boolean(search.q?.trim()) || activeFilters(search) > 0;

export const staffFiltersOf = (search: StaffSearch): StaffFilters => ({
  search: search.q?.trim() || undefined,
  role: search.role,
  departmentId: search.department,
  status: search.status,
});
