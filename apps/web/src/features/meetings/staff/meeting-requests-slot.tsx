import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarClock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { AttentionNotice } from "@/shared/ui/attention-notice";
import { Button } from "@/shared/ui/button";
import { upcomingMeetingsQuery } from "../meetings-queries";

/** On the staff dashboard: how many meetings wait on this person's answer, once there are any. */
export function MeetingRequestsSlot() {
  const { t } = useTranslation();
  const books = useCan()("calendar.use");
  const upcoming = useQuery(upcomingMeetingsQuery("staff", books));
  const waiting = upcoming.data?.counts.needsAnswer ?? 0;
  if (!books || waiting === 0) return null;
  return (
    <AttentionNotice
      icon={CalendarClock}
      title={t("meetings.staffSlot.title")}
      className="mb-5.5"
      action={
        <Button asChild variant="secondary" size="sm" className="w-full tablet:w-auto">
          <Link to="/appointments">{t("meetings.staffSlot.open")}</Link>
        </Button>
      }
    >
      {t("meetings.staffSlot.text", { count: waiting })}
    </AttentionNotice>
  );
}
