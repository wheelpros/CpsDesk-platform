import type { Meeting, MeetingAction } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import type { MeetingSide } from "../meetings-api";
import { calledOffMeetingsQuery } from "../meetings-queries";
import { MeetingList } from "./meeting-list";

interface CalledOffListProps {
  side: MeetingSide;
  onOpen: (meeting: Meeting) => void;
  onAction: (action: MeetingAction, meeting: Meeting) => void;
}

/** What was cancelled or declined lately, latest first, with the reasons given. */
export function CalledOffList({ side, onOpen, onAction }: CalledOffListProps) {
  const { t } = useTranslation();
  const meetings = useQuery(calledOffMeetingsQuery(side));
  if (meetings.isError) return <LoadFailure error={meetings.error} />;
  if (!meetings.data) return <Skeleton className="h-32" />;
  return (
    <MeetingList
      meetings={meetings.data}
      side={side}
      empty={t("meetings.empty.cancelled")}
      onOpen={onOpen}
      onAction={onAction}
    />
  );
}
