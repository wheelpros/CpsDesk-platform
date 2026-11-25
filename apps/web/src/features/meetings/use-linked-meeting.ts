import type { Meeting } from "@cpsdesk/contracts";
import { useEffect, useState } from "react";

/** ?meeting= from an email opens that meeting once its list arrives. */
export function useLinkedMeeting(
  meetings: readonly Meeting[] | undefined,
  open: (meeting: Meeting) => void,
) {
  const [linked, setLinked] = useState(() =>
    new URLSearchParams(window.location.search).get("meeting"),
  );
  useEffect(() => {
    if (!linked || !meetings) return;
    const found = meetings.find((m) => m.id === linked);
    if (found) open(found);
    setLinked(null);
  }, [linked, meetings, open]);
}
