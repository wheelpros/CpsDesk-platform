import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarClock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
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
    <section
      aria-labelledby="meeting-requests-title"
      className="mb-5.5 flex flex-wrap items-center gap-3 rounded-card border border-warn/40 bg-warn-soft/40 px-4 py-3.5 tablet:px-6"
    >
      <CalendarClock className="size-5 text-warn" aria-hidden />
      <div className="grid min-w-0 flex-1 gap-0.5">
        <h2 id="meeting-requests-title" className="font-bold">
          {t("meetings.staffSlot.title")}
        </h2>
        <p className="text-[13px] text-ink-muted">
          {t("meetings.staffSlot.text", { count: waiting })}
        </p>
      </div>
      <Button asChild variant="secondary" size="sm" className="w-full tablet:w-auto">
        <Link to="/appointments">{t("meetings.staffSlot.open")}</Link>
      </Button>
    </section>
  );
}
