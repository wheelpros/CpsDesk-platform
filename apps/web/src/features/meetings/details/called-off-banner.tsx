import type { CalledOff } from "@cpsdesk/contracts";
import { CalendarX2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { useFormatDate } from "@/shared/lib/time/dates";

/** The first thing to read on a cancelled or declined meeting: who, when and why. */
export function CalledOffBanner({ calledOff }: { calledOff: CalledOff }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const { how, by, at, reason } = calledOff;
  return (
    <div className="flex gap-3 rounded-control bg-danger-soft px-4 py-3 text-[13px]">
      <CalendarX2 aria-hidden className="mt-0.5 size-4.5 shrink-0 text-danger" />
      <div className="grid min-w-0 gap-1">
        <p className="font-bold text-danger">
          {by
            ? t(`meetings.calledOff.${how}By`, { name: isolate(by) })
            : t(`meetings.calledOff.${how}`)}
        </p>
        {at && <p className="text-ink">{formatDate(at)}</p>}
        <p className="break-words text-ink">
          <span className="font-bold">{t("meetings.reason")}: </span>
          {reason ? (
            <bdi className="whitespace-pre-line">{reason}</bdi>
          ) : (
            t("meetings.calledOff.noReason")
          )}
        </p>
      </div>
    </div>
  );
}
