import type { Meeting } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { Badge } from "@/shared/ui/badge";
import { stateLabel, stateTone } from "./meeting-labels";
import type { MeetingSide } from "../meetings-api";

export function MeetingBadge({ meeting, side }: { meeting: Meeting; side: MeetingSide }) {
  const { t } = useTranslation();
  const agency = useAgencyName();
  return (
    <Badge variant={stateTone[meeting.viewerState]} size="sm">
      {stateLabel(meeting, side, t, agency)}
    </Badge>
  );
}
