import type { AuditQuery } from "@cpsdesk/contracts";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { trackingApi } from "./tracking-api";

const TRACKING = ["tracking"] as const;

export const trackingPageQuery = (query: AuditQuery) =>
  queryOptions({
    queryKey: [...TRACKING, "page", query],
    queryFn: () => trackingApi.page(query),
    placeholderData: keepPreviousData,
  });

export const trackingFiltersQuery = queryOptions({
  queryKey: [...TRACKING, "filters"],
  queryFn: trackingApi.filters,
  staleTime: 60_000,
});
