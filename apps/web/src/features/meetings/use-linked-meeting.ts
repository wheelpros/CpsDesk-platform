import type { Meeting } from "@cpsdesk/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/shared/ui/sonner";
import { linkedMeetingError } from "./meeting-errors";
import type { MeetingSide } from "./meetings-api";
import { meetingQuery } from "./meetings-queries";

/**
 * ?meeting= from a notice or an email opens that meeting, whatever its status:
 * a cancelled or past one is on none of the page's lists. It is always read
 * fresh, since the link usually says that it just changed.
 */
export function useLinkedMeeting(side: MeetingSide, open: (meeting: Meeting) => void) {
  const { t } = useTranslation();
  const { meeting: id } = useSearch({ strict: false });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!id) return;
    let left = false;
    queryClient
      .fetchQuery({ ...meetingQuery(side, id), staleTime: 0 })
      .then(
        (meeting) => !left && open(meeting),
        (error) => !left && toast.error(linkedMeetingError(error, t)),
      )
      .finally(() => {
        if (left) return;
        const search = (prev: object) => ({ ...prev, meeting: undefined });
        void navigate({ to: ".", search, replace: true });
      });
    return () => {
      left = true;
    };
  }, [id, side, open, navigate, queryClient, t]);
}
