import type { DemoLink, DemoLinkState } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { timeLeft } from "@/features/demo/time-left";
import { useNow } from "@/shared/calendar/use-now";
import { useFormatDate } from "@/shared/lib/time/dates";
import { StatusMark, type StatusTone } from "../common/status-mark";

const TONES: Record<DemoLinkState, StatusTone> = {
  preparing: "moving",
  failed: "bad",
  not_opened: "waiting",
  active: "good",
  ended: "over",
  stopped: "over",
};

/** Where the demo stands, and how long that lasts. */
export function DemoStatus({ demo }: { demo: DemoLink }) {
  const { t } = useTranslation();
  const detail = useDetail(demo);
  return (
    <div className="grid gap-0.5">
      <StatusMark tone={TONES[demo.state]} label={t(`sales.demos.states.${demo.state}`)} />
      {detail && <span className="ps-4.5 text-xs text-ink-muted">{detail}</span>}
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
      return t("sales.demos.openUntil", { date: formatDate(endsAt) });
    case "ended":
      return formatDate(endsAt);
    case "failed":
      return t("sales.demos.failedHelp");
    default:
      return undefined;
  }
}
