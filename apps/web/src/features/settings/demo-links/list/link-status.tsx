import type { DemoLink, DemoLinkState } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { timeLeft } from "@/features/demo/time-left";
import { useNow } from "@/shared/calendar/use-now";
import { isolate } from "@/shared/lib/bidi";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";

const VARIANTS = {
  preparing: "neutral",
  failed: "danger",
  not_opened: "neutral",
  active: "success",
  ended: "warn",
  stopped: "warn",
} as const satisfies Record<DemoLinkState, string>;

/** Where the demo stands, and how long that lasts. */
export function LinkStatus({ link }: { link: DemoLink }) {
  const { t } = useTranslation();
  const detail = useDetail(link);
  return (
    <div className="grid justify-items-start gap-1">
      <Badge variant={VARIANTS[link.state]}>{t(`settings.demoLinks.states.${link.state}`)}</Badge>
      {detail && <span className="text-xs text-ink-muted">{detail}</span>}
    </div>
  );
}

function useDetail({ state, endsAt }: DemoLink): string | undefined {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const { unit, count } = timeLeft(endsAt, useNow());
  switch (state) {
    case "active":
      return t(unit === "days" ? "demo.daysLeft" : "demo.hoursLeft", { count });
    case "not_opened":
      return t("settings.demoLinks.openUntil", { date: isolate(formatDate(endsAt)) });
    case "ended":
      return formatDate(endsAt);
    case "failed":
      return t("settings.demoLinks.failedHelp");
    default:
      return undefined;
  }
}
