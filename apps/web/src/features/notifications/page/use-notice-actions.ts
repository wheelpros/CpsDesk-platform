import type { NotificationCategory, NotificationItem } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "@/shared/ui/sonner";
import { notificationsApi } from "../notifications-api";
import { refreshNotifications } from "../notifications-queries";

/** Read, unread and read-all, each followed by the list and the menu badge. */
export function useNoticeActions() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const refresh = () => refreshNotifications(queryClient);
  const failed = () => toast.error(t("notifications.actions.failed"));

  const setRead = useMutation({
    mutationFn: ({ item, read }: { item: NotificationItem; read: boolean }) =>
      notificationsApi.setRead(item.id, read),
    onSettled: refresh,
    onError: failed,
  });
  const readAll = useMutation({
    mutationFn: (category?: NotificationCategory) => notificationsApi.readAll(category),
    onSuccess: () => toast.success(t("notifications.actions.allRead")),
    onSettled: refresh,
    onError: failed,
  });

  return {
    /** Opening a notice reads it, quietly. */
    opened: (item: NotificationItem) => {
      if (!item.read) setRead.mutate({ item, read: true });
    },
    toggle: (item: NotificationItem) =>
      setRead.mutate(
        { item, read: !item.read },
        {
          onSuccess: () =>
            toast.success(
              t(
                item.read
                  ? "notifications.actions.markedUnread"
                  : "notifications.actions.markedRead",
              ),
            ),
        },
      ),
    readAll: (category?: NotificationCategory) => readAll.mutate(category),
    readingAll: readAll.isPending,
  };
}
