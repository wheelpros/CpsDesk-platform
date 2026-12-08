import type { Meeting, MeetingAction } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { dateLocaleOf } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { whenOf } from "../meeting-time";

interface WaitingOnYouProps {
  meetings: readonly Meeting[];
  onOpen: (meeting: Meeting) => void;
  onAction: (action: MeetingAction, meeting: Meeting) => void;
}

/** What the team asked the client's owner to confirm, as cards with the answer buttons on them. */
export function WaitingOnYou({ meetings, onOpen, onAction }: WaitingOnYouProps) {
  const { t, i18n } = useTranslation();
  const agency = useAgencyName();
  if (meetings.length === 0) return null;
  const locale = dateLocaleOf(i18n.language);
  return (
    <Card aria-labelledby="waiting-on-you-title" className="mb-5.5">
      <CardHeader>
        <div>
          <CardTitle id="waiting-on-you-title">{t("meetings.waitingOnYou")}</CardTitle>
          <CardDescription>{t("meetings.waitingOnYouHint", { agency })}</CardDescription>
        </div>
      </CardHeader>
      <ul className="grid gap-3 px-4 py-4 tablet:grid-cols-2 tablet:px-6 wide:grid-cols-3">
        {meetings.map((meeting) => (
          <li
            key={meeting.id}
            className="grid gap-3 rounded-xl border border-warn/40 bg-warn-soft/40 p-4"
          >
            <div className="grid gap-1">
              <span className="font-bold">
                <bdi>{meeting.topic}</bdi>
              </span>
              <span className="text-xs text-ink-muted">
                {whenOf(meeting.startsAt, meeting.endsAt, locale)}
              </span>
              {meeting.host && (
                <span className="text-xs text-ink-muted">
                  {t("meetings.with")} <bdi>{meeting.host.name}</bdi>
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="success" onClick={() => onAction("confirm", meeting)}>
                {t("meetings.actions.confirm")}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => onAction("decline", meeting)}>
                {t("meetings.actions.decline")}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onOpen(meeting)}>
                {t("meetings.actions.details")}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
