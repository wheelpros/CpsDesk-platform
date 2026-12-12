import type { MyReportsPage, ReportOptions } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import { ClipboardCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/card";
import { EmptyState } from "@/shared/ui/empty-state";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { myReportsQuery } from "../reports-queries";
import { NewReportLink } from "./new-report-link";
import { ReportRows, type ReportGroup } from "./rows/report-rows";
import { useReportsSearch } from "./use-reports-search";

const SENT = ["review", "reviewed"];

/** What needs the viewer comes first, as the API orders it; a page may hold both groups. */
function groupsOf({ items, needsYou }: MyReportsPage, t: TFunction): ReportGroup[] {
  const groups = [
    {
      id: "needs-you",
      title: t("reports.groups.needsYou", { total: needsYou }),
      reports: items.filter((report) => !SENT.includes(report.stage)),
    },
    {
      id: "sent",
      title: t("reports.groups.sent"),
      reports: items.filter((report) => SENT.includes(report.stage)),
    },
  ];
  return groups.filter((group) => group.reports.length > 0);
}

/** The viewer's own reports: what still needs them, then what they sent. */
export function MyReportsTab({ can }: { can: ReportOptions["can"] }) {
  const { t } = useTranslation();
  const { search, setPage } = useReportsSearch();
  const reports = useQuery(myReportsQuery(search.page ?? 1));
  const data = reports.data;
  return (
    <Card aria-label={t("reports.tabs.mine")} aria-busy={reports.isFetching}>
      {reports.isError && !data ? (
        <LoadFailure error={reports.error} />
      ) : !data ? (
        <LoadingRows rows={5} />
      ) : data.total === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={t("reports.empty.mine.title")}
          body={t(can.createOwn ? "reports.empty.mine.canCreate" : "reports.empty.mine.wait")}
          action={can.createOwn && <NewReportLink tab="mine" can={can} variant="secondary" />}
        />
      ) : (
        <>
          <ReportRows groups={groupsOf(data, t)} />
          <ListPager {...data} onPage={setPage} label={t("reports.pager.mine")} />
        </>
      )}
    </Card>
  );
}
