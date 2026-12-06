import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { errorMessage } from "@/shared/lib/error-message";
import { currentSubscription, pushSupported, subscribeBrowser } from "@/shared/push/browser-push";
import { messagesApi } from "../messages-api";
import { pushKeyQuery } from "../messages-queries";

const blocked = () => pushSupported() && Notification.permission === "denied";

/** This browser's notifications for new messages: whether they can be on, are on, and the switch. */
export function useBrowserPush() {
  const { t } = useTranslation();
  const key = useQuery(pushKeyQuery);
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    if (!pushSupported()) return;
    void currentSubscription().then((subscription) => setSubscribed(subscription !== null));
  }, []);

  const toggle = useMutation({
    mutationFn: async (on: boolean) => {
      const publicKey = key.data?.publicKey;
      if (on && publicKey) {
        await messagesApi.subscribePush(await subscribeBrowser(publicKey));
        return on;
      }
      const subscription = await currentSubscription();
      if (subscription) {
        await messagesApi.unsubscribePush({ endpoint: subscription.endpoint });
        await subscription.unsubscribe();
      }
      return on;
    },
    onSuccess: (on) => {
      setSubscribed(on);
      toast.success(t(on ? "messages.notify.pushOn" : "messages.notify.pushOff"));
    },
    onError: (error) =>
      toast.error(
        blocked()
          ? t("messages.notify.blocked")
          : errorMessage(error, t, {}, "messages.notify.failed"),
      ),
  });

  return {
    available: pushSupported() && Boolean(key.data?.publicKey),
    blocked: blocked(),
    subscribed,
    toggle,
  };
}
