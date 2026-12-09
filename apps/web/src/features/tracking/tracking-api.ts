import {
  auditFiltersSchema,
  auditPageSchema,
  type AuditFilters,
  type AuditPage,
  type AuditQuery,
} from "@cpsdesk/contracts";
import { request } from "@/shared/lib/api";

function pageUrl(query: AuditQuery): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  return `/audit-events?${search}`;
}

/** The agency's change history and what it can be filtered by. */
export const trackingApi = {
  page: (query: AuditQuery): Promise<AuditPage> => request(auditPageSchema, pageUrl(query)),
  filters: (): Promise<AuditFilters> => request(auditFiltersSchema, "/audit-events/filters"),
};
