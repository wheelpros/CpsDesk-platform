import { notificationsEventSchema, type NotificationsEvent } from "@cpsdesk/contracts";
import type { QueryClient } from "@tanstack/react-query";
import { shellCountsQuery } from "@/app/shell/shell-queries";
import { NOTIFICATIONS } from "../notifications-queries";

function parse(data: string): NotificationsEvent | null {
  try {
    const parsed = notificationsEventSchema.safeParse(JSON.parse(data));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Applies one live event, if it is about notifications: the badge takes the
 * new count and the list reloads. Answers the event, or null for anything else.
 */
export function applyNotificationsEvent(
  queryClient: QueryClient,
  data: string,
): NotificationsEvent | null {
  const event = parse(data);
  if (!event) return null;
  queryClient.setQueryData(shellCountsQuery.queryKey, (counts) =>
    counts ? { ...counts, notifications: event.unread } : counts,
  );
  void queryClient.invalidateQueries({ queryKey: [...NOTIFICATIONS, "page"] });
  return event;
}
