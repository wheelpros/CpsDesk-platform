import type { Meeting, MeetingAction } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { BookingLinksList } from "../booking-links/booking-links-list";
import { CalledOffList } from "../details/called-off-list";
import { MeetingList } from "../details/meeting-list";

const LIST_TABS = ["needs", "waiting", "upcoming"] as const;
type ListKey = (typeof LIST_TABS)[number];
type ListTab = ListKey | "cancelled" | "links";

const STATE_OF = {
  needs: "needs_answer",
  waiting: "waiting_on_them",
  upcoming: "confirmed",
} as const satisfies Record<ListKey, Meeting["viewerState"]>;

interface MeetingListsCardProps {
  /** Upcoming meetings; undefined while they load. */
  meetings: Meeting[] | undefined;
  error: Error | null;
  onOpen: (meeting: Meeting) => void;
  onAction: (action: MeetingAction, meeting: Meeting) => void;
}

/** What waits on the team or on clients, what is confirmed or called off, and the booking links sent. */
export function MeetingListsCard({ meetings, error, onOpen, onAction }: MeetingListsCardProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<ListTab>("needs");
  const listOf = (key: ListKey) =>
    (meetings ?? []).filter((meeting) => meeting.viewerState === STATE_OF[key]);

  return (
    <Card aria-labelledby="meeting-lists-title">
      <Tabs value={tab} onValueChange={(next) => setTab(next as ListTab)}>
        <CardHeader className="flex-wrap gap-3">
          <CardTitle id="meeting-lists-title" className="sr-only">
            {t("meetings.tabs.label")}
          </CardTitle>
          <TabsList aria-label={t("meetings.tabs.label")} className="max-w-full overflow-x-auto">
            {LIST_TABS.map((key) => (
              <TabsTrigger key={key} value={key} className="gap-1.5">
                {t(`meetings.tabs.${key}`)}
                {meetings && (
                  <Badge variant="count" size="sm">
                    {listOf(key).length}
                  </Badge>
                )}
              </TabsTrigger>
            ))}
            <TabsTrigger value="cancelled">{t("meetings.tabs.cancelled")}</TabsTrigger>
            <TabsTrigger value="links">{t("meetings.tabs.links")}</TabsTrigger>
          </TabsList>
        </CardHeader>
        <div className="px-4 py-4 tablet:px-6">
          {error ? (
            <LoadFailure error={error} />
          ) : (
            LIST_TABS.map((key) => (
              <TabsContent key={key} value={key}>
                <MeetingList
                  meetings={listOf(key)}
                  side="staff"
                  empty={t(`meetings.empty.${key}`)}
                  onOpen={onOpen}
                  onAction={onAction}
                />
              </TabsContent>
            ))
          )}
          <TabsContent value="cancelled">
            <CalledOffList side="staff" onOpen={onOpen} onAction={onAction} />
          </TabsContent>
          <TabsContent value="links">
            <BookingLinksList />
          </TabsContent>
        </div>
      </Tabs>
    </Card>
  );
}
