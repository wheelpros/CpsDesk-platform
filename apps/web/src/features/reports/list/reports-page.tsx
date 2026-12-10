import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { HEADER_ROW } from "@/shared/ui/header-tabs";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { Tabs, TabsContent } from "@/shared/ui/tabs";
import { reportOptionsQuery } from "../reports-queries";
import { TemplatesTab } from "../templates/templates-tab";
import { MyReportsTab } from "./my-reports-tab";
import { NewReportLink } from "./new-report-link";
import { ReportTabs, tabsFor } from "./report-tabs";
import type { ReportTab } from "./reports-search";
import { TeamReportsTab } from "./team/team-reports-tab";
import { useReportsSearch } from "./use-reports-search";

/** My reports, the team's and the templates: a tab for each the viewer may open. */
export function ReportsPage() {
  const { t } = useTranslation();
  const { search, openTab } = useReportsSearch();
  const options = useQuery(reportOptionsQuery);
  if (options.isError && !options.data) return <LoadFailure error={options.error} />;
  if (!options.data) return <Skeleton className="h-96 rounded-panel" />;

  const tabs = tabsFor(options.data.can);
  const tab = search.tab && tabs.includes(search.tab) ? search.tab : "mine";
  return (
    <Tabs value={tab} onValueChange={(next) => openTab(next as ReportTab)} asChild>
      <section>
        <PageHeader
          title={t("nav.activityReports")}
          description={t(`reports.subtitle.${tab}`)}
          actionsClassName={`${HEADER_ROW} items-center`}
          actions={
            <>
              {tabs.length > 1 && <ReportTabs tabs={tabs} toReview={options.data.toReview} />}
              <NewReportLink tab={tab} can={options.data.can} />
            </>
          }
        />
        <TabsContent value="mine">
          <MyReportsTab can={options.data.can} />
        </TabsContent>
        <TabsContent value="team">
          <TeamReportsTab options={options.data} />
        </TabsContent>
        <TabsContent value="templates">
          <TemplatesTab />
        </TabsContent>
      </section>
    </Tabs>
  );
}
