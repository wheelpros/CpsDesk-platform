import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { listenLive } from "@/shared/live/live-stream";
import { notificationPreferencesQuery, refreshNotifications } from "../notifications-queries";
import { applyNotificationsEvent } from "./apply-notifications-event";
import { playArrivalSound } from "./arrival-sound";

/** Only the tab the person is looking at chimes, so several open tabs don't all play. */
async function chime(queryClient: QueryClient): Promise<void> {
  if (document.visibilityState !== "visible") return;
  const preferences = await queryClient.fetchQuery(notificationPreferencesQuery);
  if (preferences.sound) playArrivalSound();
}

/**
 * Keeps the Notifications badge and list current on every page, and plays
 * the arrival sound when one comes in. After a reconnect, the count and the
 * list are loaded again.
 */
export function useNotificationsStream(enabled: boolean): void {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    return listenLive({
      event(data) {
        const event = applyNotificationsEvent(queryClient, data);
        if (event?.arrived) chime(queryClient).catch(() => undefined);
      },
      reconnected: () => void refreshNotifications(queryClient),
    });
  }, [enabled, queryClient]);
}
