import { BellOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useBrowserPush } from "@/shared/push/use-browser-push";
import { Button } from "@/shared/ui/button";

/** Push choices only reach this device once its browser notifications are on. */
export function PushBanner() {
  const { t } = useTranslation();
  const push = useBrowserPush();
  if (!push.available || push.subscribed) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-warn-soft px-3.5 py-2.5 text-sm">
      <span className="flex items-center gap-2">
        <BellOff className="size-4 shrink-0 text-warn" aria-hidden />
        {t(push.blocked ? "push.blocked" : "notifications.preferences.pushOff")}
      </span>
      {!push.blocked && (
        <Button
          size="sm"
          variant="secondary"
          disabled={push.toggle.isPending}
          onClick={() => push.toggle.mutate(true)}
        >
          {t("notifications.preferences.pushOn")}
        </Button>
      )}
    </div>
  );
}
