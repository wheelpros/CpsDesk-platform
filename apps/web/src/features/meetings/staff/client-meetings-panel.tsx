import type { Meeting } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  monthGrid,
  monthOfDate,
  today,
  weekStartFor,
} from "@/features/projects/calendar/calendar-grid";
import { LoadFailure } from "@/features/projects/load-failure";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { MeetingFormDialog } from "../meeting-form-dialog";
import { MeetingList } from "../meeting-list";
import { clientProfileMeetingsQuery } from "../meetings-queries";
import { useMeetingDialogs } from "../use-meeting-dialogs";

/** A client profile's meetings this month; what the viewer may do follows their permissions. */
export function ClientMeetingsPanel({ clientId }: { clientId: string }) {
  const { t, i18n } = useTranslation();
  const days = monthGrid(monthOfDate(today()), weekStartFor(i18n.language)).flat();
  const meetings = useQuery(clientProfileMeetingsQuery(clientId, days[0]!.date, days.at(-1)!.date));
  const [editing, setEditing] = useState<Meeting | null>(null);
  const { openDetails, onAction, dialogs } = useMeetingDialogs("staff", setEditing);
  return (
    <Card aria-labelledby="client-meetings-title" className="mb-5.5">
      <CardHeader>
        <div>
          <CardTitle id="client-meetings-title">{t("meetings.profile.title")}</CardTitle>
          <CardDescription>{t("meetings.profile.hint")}</CardDescription>
        </div>
      </CardHeader>
      <div className="px-4 py-4 tablet:px-6">
        {meetings.isError ? (
          <LoadFailure error={meetings.error} />
        ) : meetings.data ? (
          <MeetingList
            meetings={meetings.data.items}
            side="staff"
            empty={t("meetings.profile.none")}
            onOpen={openDetails}
            onAction={onAction}
          />
        ) : (
          <Skeleton className="h-24" />
        )}
      </div>
      {dialogs}
      <MeetingFormDialog
        open={editing !== null}
        meeting={editing}
        onOpenChange={(open) => !open && setEditing(null)}
      />
    </Card>
  );
}
