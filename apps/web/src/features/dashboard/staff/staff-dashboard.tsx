import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { ContractNotices } from "@/features/contracts/dashboard/contract-notices";
import { MeetingRequestsSlot } from "@/features/meetings/staff/meeting-requests-slot";
import { Badge } from "@/shared/ui/badge";
import { PageHeader } from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { myWorkQuery, teamWorkQuery } from "../dashboard-queries";
import { HEADER_ROW, HEADER_TABS } from "@/shared/ui/header-tabs";
import { TeamWorkView } from "../team/team-work-view";
import { MyWorkView } from "./my-work-view";

type View = "mine" | "team";

/**
 * The staff dashboard: what the signed-in person is working on and, for
 * those with team.overview, a Team tasks tab that opens first.
 */
export function StaffDashboard() {
  const { t } = useTranslation();
  const seesTeam = useCan()("team.overview");
  const [view, setView] = useState<View>(seesTeam ? "team" : "mine");
  const shown = seesTeam ? view : "mine";
  const header = (tabs?: ReactNode) => (
    <PageHeader
      title={t("nav.dashboard")}
      description={t(shown === "team" ? "dashboard.subtitle.team" : "dashboard.subtitle.mine")}
      actionsClassName={HEADER_ROW}
      actions={tabs}
    />
  );
  if (!seesTeam) {
    return (
      <section>
        {header()}
        <MeetingRequestsSlot />
        <ContractNotices />
        <MyWorkView />
      </section>
    );
  }
  // The tabs sit at the header's end, beside the title; on a phone they wrap under it, full width.
  return (
    <Tabs value={view} onValueChange={(next) => setView(next as View)} asChild>
      <section>
        {header(
          <TabsList aria-label={t("dashboard.tabs.label")} className={HEADER_TABS}>
            <ViewTab value="mine" />
            <ViewTab value="team" />
          </TabsList>,
        )}
        <MeetingRequestsSlot />
        <ContractNotices />
        <TabsContent value="mine">
          <MyWorkView />
        </TabsContent>
        <TabsContent value="team">
          <TeamWorkView />
        </TabsContent>
      </section>
    </Tabs>
  );
}

/** A tab with how many tasks it holds, once they have loaded. */
function ViewTab({ value }: { value: View }) {
  const { t } = useTranslation();
  const mine = useQuery({ ...myWorkQuery, enabled: value === "mine" });
  const team = useQuery(teamWorkQuery(null, value === "team"));
  const total = (value === "mine" ? mine.data : team.data)?.items.length;
  return (
    <TabsTrigger
      value={value}
      className="max-tablet:h-auto max-tablet:min-h-10 max-tablet:min-w-0 max-tablet:px-2 max-tablet:py-1 max-tablet:whitespace-normal max-tablet:wrap-anywhere"
    >
      {t(value === "mine" ? "dashboard.tabs.mine" : "dashboard.tabs.team")}
      {total !== undefined && (
        <Badge variant="count" size="sm" className="tabular-nums">
          {total}
        </Badge>
      )}
    </TabsTrigger>
  );
}
