import { calledOffOf, type Meeting, type MeetingAction } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { CalledOffBanner } from "./called-off-banner";
import { attendeeLabel, memberOf } from "./meeting-labels";
import { MeetingBadge } from "./meeting-badge";
import { browserZone } from "@/shared/lib/time/time-zones";
import { useMeetingWhen } from "../use-meeting-when";
import type { MeetingSide } from "../meetings-api";

interface MeetingDetailsDialogProps {
  meeting: Meeting | null;
  side: MeetingSide;
  onClose: () => void;
  onAction: (action: MeetingAction, meeting: Meeting) => void;
}

const BUTTON_ORDER: MeetingAction[] = [
  "withdraw",
  "cancel",
  "edit",
  "decline",
  "set_time",
  "confirm",
];
const BUTTON_VARIANT: Partial<Record<MeetingAction, "primary" | "secondary">> = {
  confirm: "primary",
  set_time: "primary",
  edit: "secondary",
};

/** One meeting in full, as a pop-up, with whatever the reader may do with it. */
export function MeetingDetailsDialog({
  meeting,
  side,
  onClose,
  onAction,
}: MeetingDetailsDialogProps) {
  const { t } = useTranslation();
  const whenIs = useMeetingWhen();
  const calledOff = meeting && calledOffOf(meeting);
  const member = meeting && memberOf(meeting.attendee);
  return (
    <Dialog open={meeting !== null} onOpenChange={(open) => !open && onClose()}>
      {meeting && (
        <DialogContent closeLabel={t("shared.close")}>
          <DialogHeader>
            <DialogTitle>
              <bdi>{meeting.topic}</bdi>
            </DialogTitle>
            <DialogDescription>{whenIs(meeting)}</DialogDescription>
          </DialogHeader>
          {calledOff && <CalledOffBanner calledOff={calledOff} />}
          <dl className="grid gap-3 text-[13px] tablet:grid-cols-[8rem_1fr]">
            <Fact label={t("meetings.with")}>
              {side === "client" ? (
                <bdi>{meeting.host?.name ?? t("meetings.hostNone")}</bdi>
              ) : (
                <>
                  <bdi>{attendeeLabel(meeting.attendee)}</bdi>
                  {meeting.attendee.kind === "guest" && (
                    <>
                      {" · "}
                      <span dir="ltr">{meeting.attendee.email}</span>
                    </>
                  )}
                </>
              )}
            </Fact>
            {side === "client" && member && (
              <Fact label={t("meetings.fromYourTeam")}>
                <bdi>{member.name}</bdi>
              </Fact>
            )}
            {side === "staff" && (
              <Fact label={t("meetings.host")}>
                <bdi>{meeting.host?.name ?? t("meetings.hostNone")}</bdi>
              </Fact>
            )}
            {meeting.durationMinutes && (
              <Fact label={t("meetings.duration")}>
                {t("meetings.minutes", { count: meeting.durationMinutes })}
              </Fact>
            )}
            <Fact label={t("meetings.time")}>
              <span className="flex flex-wrap items-center gap-2">
                <MeetingBadge meeting={meeting} side={side} />
                {meeting.startsAt && (
                  <span className="text-ink-muted">
                    {t("meetings.timesIn", { zone: isolate(browserZone()) })}
                  </span>
                )}
              </span>
            </Fact>
            {meeting.notes && (
              <Fact label={t("meetings.notes")}>
                <bdi className="whitespace-pre-line">{meeting.notes}</bdi>
              </Fact>
            )}
            {meeting.attendeeMessage && calledOff?.how !== "declined" && (
              <Fact label={t("meetings.message")}>
                <bdi className="whitespace-pre-line">{meeting.attendeeMessage}</bdi>
                {meeting.answeredBy && (
                  <span className="block text-ink-muted">
                    {t("meetings.answeredBy", { name: isolate(meeting.answeredBy.name) })}
                  </span>
                )}
              </Fact>
            )}
          </dl>
          {meeting.actions.length > 0 && (
            <DialogFooter>
              {BUTTON_ORDER.filter((action) => meeting.actions.includes(action)).map((action) => (
                <Button
                  key={action}
                  variant={BUTTON_VARIANT[action] ?? "ghost"}
                  className={
                    action === "cancel" || action === "withdraw" || action === "decline"
                      ? "text-danger"
                      : undefined
                  }
                  onClick={() => onAction(action, meeting)}
                >
                  {t(`meetings.actions.${action}`)}
                </Button>
              ))}
            </DialogFooter>
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="font-bold text-ink-muted">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}
