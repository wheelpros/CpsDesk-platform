import type { NotificationsQuery } from "@cpsdesk/contracts";
import { keepPreviousData, queryOptions, type QueryClient } from "@tanstack/react-query";
import { shellCountsQuery } from "@/app/shell/shell-queries";
import { notificationsApi } from "./notifications-api";

export const NOTIFICATIONS = ["notifications"] as const;

export const notificationPageQuery = (query: NotificationsQuery) =>
  queryOptions({
    queryKey: [...NOTIFICATIONS, "page", query],
    queryFn: () => notificationsApi.page(query),
    placeholderData: keepPreviousData,
  });

export const notificationPreferencesQuery = queryOptions({
  queryKey: [...NOTIFICATIONS, "preferences"],
  queryFn: notificationsApi.preferences,
  staleTime: 5 * 60_000,
});

/** The list and the menu badge, after anything that changes what is unread. */
export async function refreshNotifications(queryClient: QueryClient): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: [...NOTIFICATIONS, "page"] }),
    queryClient.invalidateQueries({ queryKey: shellCountsQuery.queryKey }),
  ]);
}
