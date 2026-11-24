import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { dashboardApi } from "./dashboard-api";

/** Every dashboard query starts with this key, so a status change refreshes them all. */
export const DASHBOARD = ["dashboard"] as const;

export const myWorkQuery = queryOptions({
  queryKey: [...DASHBOARD, "my-work"],
  queryFn: dashboardApi.myWork,
});

export const teamWorkQuery = (person: string | null, enabled = true) =>
  queryOptions({
    queryKey: [...DASHBOARD, "team-work", person],
    queryFn: () => dashboardApi.teamWork(person),
    placeholderData: keepPreviousData,
    enabled,
  });

export const clientCalendarQuery = (from: string, to: string) =>
  queryOptions({
    queryKey: [...DASHBOARD, "calendar", from, to],
    queryFn: () => dashboardApi.calendar(from, to),
    placeholderData: keepPreviousData,
  });
