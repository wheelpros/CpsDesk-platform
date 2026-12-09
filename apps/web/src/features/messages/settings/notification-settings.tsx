import { Settings2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { SwitchRow } from "@/shared/ui/switch-row";
import { useBrowserPush } from "@/shared/push/use-browser-push";
import { useEmailUnread } from "./use-email-unread";

/** How this person hears about new messages when they aren't looking at the chat. */
export function NotificationSettings() {
  const { t } = useTranslation();
  const push = useBrowserPush();
  const email = useEmailUnread();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("messages.notify.title")}
          title={t("messages.notify.title")}
        >
          <Settings2 aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="grid w-80 gap-4">
        <h2 className="text-[15px] font-bold">{t("messages.notify.title")}</h2>
        {push.available ? (
          <SwitchRow
            label={t("messages.notify.push")}
            hint={t(push.blocked ? "push.blocked" : "messages.notify.pushHint")}
            checked={push.subscribed}
            onChange={(on) => push.toggle.mutate(on)}
            disabled={push.toggle.isPending || (push.blocked && !push.subscribed)}
          />
        ) : (
          <p className="text-xs text-ink-muted">{t("messages.notify.pushUnavailable")}</p>
        )}
        {email.settings.data && (
          <SwitchRow
            label={t("messages.notify.email")}
            hint={t("messages.notify.emailHint")}
            checked={email.settings.data.emailUnread}
            onChange={(on) => email.save.mutate(on)}
            disabled={email.save.isPending}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}
