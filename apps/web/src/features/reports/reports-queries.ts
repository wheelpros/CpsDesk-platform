import type { TeamReportsQuery } from "@cpsdesk/contracts";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { reportsApi } from "./reports-api";

/** Every report query starts with this key, so one invalidation refreshes them all. */
export const REPORTS = ["reports"] as const;

export const myReportsQuery = (page: number) =>
  queryOptions({
    queryKey: [...REPORTS, "mine", page],
    queryFn: () => reportsApi.mine(page),
    placeholderData: keepPreviousData,
  });

export const teamReportsQuery = (query: TeamReportsQuery) =>
  queryOptions({
    queryKey: [...REPORTS, "team", query],
    queryFn: () => reportsApi.team(query),
    placeholderData: keepPreviousData,
  });

export const reportOptionsQuery = queryOptions({
  queryKey: [...REPORTS, "options"],
  queryFn: reportsApi.options,
});

export const reportQuery = (id: string) =>
  queryOptions({ queryKey: [...REPORTS, "report", id], queryFn: () => reportsApi.get(id) });

export const reportTemplatesQuery = queryOptions({
  queryKey: [...REPORTS, "templates"],
  queryFn: reportsApi.templates,
});

/**
 * For a record opened in a form: fetched anew as the form opens, then left
 * alone, so the version it saves against is the one its fields show.
 */
export const TO_EDIT = {
  refetchOnMount: "always",
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
} as const;

/** Changes to one open report run one after another, so the last answer holds all of them. */
export const changesTo = (id: string) => ({ scope: { id: `report-${id}` } });
