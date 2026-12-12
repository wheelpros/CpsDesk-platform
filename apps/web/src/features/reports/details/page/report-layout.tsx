import type { ActivityReport } from "@cpsdesk/contracts";
import { useNavigate, useSearch } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { cn } from "@/shared/lib/cn";
import { PageHeader } from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { ReportActions } from "../actions/report-actions";
import { REPORT_PAGE_TABS, type ReportPageTab } from "../report-page-tabs";
import { HistoryPanel } from "./history-panel";
import { ReportFacts } from "./report-facts";
import { ReportSubtitle } from "./report-subtitle";

interface ReportLayoutProps {
  report: ActivityReport;
  activities: ReactNode;
  endOfDay: ReactNode;
  /** What the viewer does with the report, held at the bottom on phones. */
  footer?: ReactNode;
}

/**
 * The facts across the top, then the activities, the end of day and the
 * history in tabs. Tabs stay mounted, so nothing typed in one is lost.
 */
export function ReportLayout({ report, activities, endOfDay, footer }: ReportLayoutProps) {
  const { t } = useTranslation();
  const me = useSignedInUser();
  const { tab = "activities" } = useSearch({ from: "/app/activity-reports/$id" });
  const navigate = useNavigate({ from: "/activity-reports/$id" });
  const openTab = (next: ReportPageTab) =>
    void navigate({ search: { tab: next === "activities" ? undefined : next }, replace: true });
  const panels: Record<ReportPageTab, ReactNode> = {
    activities,
    endOfDay,
    history: <HistoryPanel history={report.history} />,
  };
  const isMine = report.author.id === me.id;

  return (
    <section className={cn("grid gap-4 wide:gap-5.5", footer && "pb-24 tablet:pb-0")}>
      <PageHeader
        title={report.title}
        description={<ReportSubtitle report={report} isMine={isMine} />}
        back={
          isMine
            ? { to: "/activity-reports", label: t("reports.back.mine") }
            : { to: "/activity-reports", search: { tab: "team" }, label: t("reports.back.team") }
        }
        actions={<ReportActions report={report} />}
        className="mb-0"
      />
      <ReportFacts report={report} />
      <Tabs
        value={tab}
        onValueChange={(next) => openTab(next as ReportPageTab)}
        className="grid gap-4"
      >
        <TabsList
          aria-label={t("reports.details.tabs.label")}
          className="max-w-full justify-self-start overflow-x-auto"
        >
          {REPORT_PAGE_TABS.map((id) => (
            <TabsTrigger key={id} value={id}>
              {t(`reports.details.tabs.${id}`)}
            </TabsTrigger>
          ))}
        </TabsList>
        {REPORT_PAGE_TABS.map((id) => (
          <TabsContent key={id} value={id} forceMount className="data-[state=inactive]:hidden">
            {panels[id]}
          </TabsContent>
        ))}
      </Tabs>
      {footer}
    </section>
  );
}
