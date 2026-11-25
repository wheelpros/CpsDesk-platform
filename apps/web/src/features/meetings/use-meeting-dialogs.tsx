import type { Meeting, MeetingAction } from "@cpsdesk/contracts";
import { useState, type ReactNode } from "react";
import { MeetingDetailsDialog } from "./details/meeting-details-dialog";
import type { MeetingSide } from "./meetings-api";
import { useMeetingActions } from "./use-meeting-actions";

/**
 * The details pop-up and the action confirmations for one page. Choosing an
 * action from the details closes them first, so the confirmation stands alone.
 */
export function useMeetingDialogs(side: MeetingSide, onEdit: (meeting: Meeting) => void) {
  const [open, setOpen] = useState<Meeting | null>(null);
  const { act, dialogs } = useMeetingActions(side, onEdit);
  const onAction = (action: MeetingAction, meeting: Meeting) => {
    setOpen(null);
    act(action, meeting);
  };
  const node: ReactNode = (
    <>
      <MeetingDetailsDialog
        meeting={open}
        side={side}
        onClose={() => setOpen(null)}
        onAction={onAction}
      />
      {dialogs}
    </>
  );
  return { openDetails: setOpen, onAction, dialogs: node };
}
