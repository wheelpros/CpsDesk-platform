import { hasTime, type Meeting } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { dateLocaleOf } from "@/shared/lib/time/dates";
import { whenOf } from "./meeting-time";

/** Says when a meeting is, or that a client's request still has no time. */
export function useMeetingWhen() {
  const { t, i18n } = useTranslation();
  const locale = dateLocaleOf(i18n.language);
  return (meeting: Meeting): string =>
    hasTime(meeting) ? whenOf(meeting.startsAt, meeting.endsAt, locale) : t("meetings.noTime");
}
