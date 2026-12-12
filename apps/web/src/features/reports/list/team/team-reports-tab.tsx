import type { ReportOptions } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { teamReportsQuery } from "../../reports-queries";
import { activeFilters, teamQueryOf } from "../reports-search";
import { ReportRows } from "../rows/report-rows";
import { useReportsSearch } from "../use-reports-search";
import { TeamEmpty } from "./team-empty";
import { TeamTiles } from "./team-tiles";
import { TeamToolbar } from "./team-toolbar";

/** Other people's reports the viewer may see, with what waits for review on top. */
export function TeamReportsTab({ options }: { options: ReportOptions }) {
  const { t } = useTranslation();
  const { search, set, setPage, clear } = useReportsSearch();
  const reports = useQuery(teamReportsQuery(teamQueryOf(search, options.today)));
  const data = reports.data;
  const filtered = activeFilters(search) > 0 || Boolean(search.q);
  return (
    <>
      <TeamTiles
        counts={data?.counts}
        status={search.status}
        onStatus={(status) => set({ status })}
      />
      <TeamToolbar
        people={options.people}
        search={search}
        set={set}
        clear={clear}
        total={data?.total}
      />
      <Card aria-label={t("reports.tabs.team")} aria-busy={reports.isFetching}>
        {reports.isError && !data ? (
          <LoadFailure error={reports.error} />
        ) : !data ? (
          <LoadingRows rows={6} />
        ) : data.items.length === 0 ? (
          <TeamEmpty can={options.can} onClear={filtered ? clear : undefined} />
        ) : (
          <>
            <ReportRows groups={[{ id: "team", reports: data.items }]} withPeople />
            <ListPager {...data} onPage={setPage} label={t("reports.pager.team")} />
          </>
        )}
      </Card>
    </>
  );
}
