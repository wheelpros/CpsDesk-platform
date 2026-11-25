import type { Meeting, MeetingAction } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { MeetingList } from "../details/meeting-list";

type Tab = "upcoming" | "pending";

interface YourMeetingsProps {
  meetings: readonly Meeting[];
  onOpen: (meeting: Meeting) => void;
  onAction: (action: MeetingAction, meeting: Meeting) => void;
}

/** The client's meetings still to come: the confirmed ones, and the requests waiting on the team. */
export function YourMeetings({ meetings, onOpen, onAction }: YourMeetingsProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>("upcoming");
  const lists: Record<Tab, Meeting[]> = {
    upcoming: meetings.filter((m) => m.viewerState === "confirmed"),
    pending: meetings.filter((m) => m.viewerState === "waiting_on_them"),
  };
  return (
    <Card aria-labelledby="your-meetings-title" className="mt-5.5">
      <Tabs value={tab} onValueChange={(next) => setTab(next as Tab)}>
        <CardHeader className="flex-wrap gap-3">
          <CardTitle id="your-meetings-title">{t("meetings.yourMeetings")}</CardTitle>
          <TabsList aria-label={t("meetings.yourMeetings")}>
            {(["upcoming", "pending"] as const).map((key) => (
              <TabsTrigger key={key} value={key} className="gap-1.5">
                {t(`meetings.tabs.${key}`)}
                <Badge variant="count" size="sm">
                  {lists[key].length}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>
        </CardHeader>
        <div className="px-4 py-4 tablet:px-6">
          {(["upcoming", "pending"] as const).map((key) => (
            <TabsContent key={key} value={key}>
              <MeetingList
                meetings={lists[key]}
                side="client"
                empty={t(`meetings.empty.${key}`)}
                onOpen={onOpen}
                onAction={onAction}
              />
            </TabsContent>
          ))}
        </div>
      </Tabs>
    </Card>
  );
}
