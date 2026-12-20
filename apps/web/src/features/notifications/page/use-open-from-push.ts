import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useCan } from "@/features/auth/use-session";
import { notificationsApi } from "../notifications-api";
import { refreshNotifications } from "../notifications-queries";
import { noticeLink } from "./notice-link";

/**
 * A browser push lands on /notifications?open=<id>: the notice is read and
 * the person goes on to what it is about. A notice that is gone, or not
 * theirs, leaves them on the page.
 */
export function useOpenFromPush(open: string | undefined, side: "staff" | "client") {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const opensClients = useCan()("clients.details");
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const stay = () => void navigate({ to: "/notifications", replace: true });
    notificationsApi
      .one(open)
      .then(async (item) => {
        if (!item.read) await notificationsApi.setRead(item.id, true);
        void refreshNotifications(queryClient);
        const link = noticeLink(item, side, opensClients);
        if (cancelled) return;
        if (link) void navigate({ ...link, replace: true });
        else stay();
      })
      .catch(() => !cancelled && stay());
    return () => {
      cancelled = true;
    };
  }, [open, side, opensClients, navigate, queryClient]);
}
