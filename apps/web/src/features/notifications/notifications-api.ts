import {
  notificationPageSchema,
  notificationPreferencesSchema,
  notificationSchema,
  type NotificationCategory,
  type NotificationItem,
  type NotificationPage,
  type NotificationPreferences,
  type NotificationPreferencesInput,
  type NotificationsQuery,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";

const nothing = z.null();

function pageUrl({ page, status, category }: NotificationsQuery): string {
  const search = new URLSearchParams({ page: String(page), status });
  if (category) search.set("category", category);
  return `/notifications?${search}`;
}

/** The person's notifications and how they hear about them. */
export const notificationsApi = {
  page: (query: NotificationsQuery): Promise<NotificationPage> =>
    request(notificationPageSchema, pageUrl(query)),
  one: (id: string): Promise<NotificationItem> =>
    request(notificationSchema, `/notifications/${id}`),
  setRead: (id: string, read: boolean) =>
    request(nothing, `/notifications/${id}/${read ? "read" : "unread"}`, send("POST", {})),
  readAll: (category?: NotificationCategory) =>
    request(nothing, "/notifications/read-all", send("POST", { category })),
  preferences: (): Promise<NotificationPreferences> =>
    request(notificationPreferencesSchema, "/notifications/preferences"),
  savePreferences: (input: NotificationPreferencesInput): Promise<NotificationPreferences> =>
    request(notificationPreferencesSchema, "/notifications/preferences", send("PUT", input)),
};
